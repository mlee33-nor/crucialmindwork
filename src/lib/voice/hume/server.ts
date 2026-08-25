import "server-only";

/**
 * Server-side Hume concerns: minting short-lived access tokens and making sure
 * an EVI config exists to connect against.
 *
 * The secret key stays here. The browser receives a bearer token that expires
 * in about half an hour and a config id, which is all it needs to open the
 * socket. Putting the API key in the client — which Hume's own query-parameter
 * auth would happily accept — would hand anyone with devtools an unmetered key.
 */

const TOKEN_URL = "https://api.hume.ai/oauth2-cc/token";
const CONFIGS_URL = "https://api.hume.ai/v0/evi/configs";
const CONFIG_NAME = "Level Ground — simulator";

function credentials(): { apiKey: string; secretKey: string } {
  const apiKey = process.env.HUME_API_KEY;
  const secretKey = process.env.HUME_SECRET_KEY;
  if (!apiKey || !secretKey) {
    throw new Error(
      "HUME_API_KEY and HUME_SECRET_KEY must be set. See .env.example.",
    );
  }
  return { apiKey, secretKey };
}

let cachedToken: { value: string; expiresAt: number } | null = null;

export async function getAccessToken(): Promise<string> {
  // Refresh a minute early. A token that expires between the fetch and the
  // socket upgrade fails the connection with an opaque error.
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.value;
  }

  const { apiKey, secretKey } = credentials();
  const basic = Buffer.from(`${apiKey}:${secretKey}`).toString("base64");

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Hume token request failed: ${response.status}`);
  }

  const json = (await response.json()) as {
    access_token: string;
    expires_in: number;
  };
  cachedToken = {
    value: json.access_token,
    expiresAt: Date.now() + json.expires_in * 1000,
  };
  return cachedToken.value;
}

type HumeConfig = { id: string; name: string; version: number };

let cachedConfigId: string | null = null;

/**
 * The product uses exactly one EVI config. Every persona difference — the
 * character, the voice — is pushed per session through `session_settings`, so
 * there is no reason to create a config per persona and every reason not to:
 * configs are a versioned resource, and one per session would leave thousands
 * of them on the account within a week.
 *
 * What the config does own is the session envelope: EVI version, and the
 * timeouts that have to accommodate a deliberately slow conversation.
 */
export async function getConfigId(): Promise<string> {
  if (process.env.HUME_CONFIG_ID) return process.env.HUME_CONFIG_ID;
  if (cachedConfigId) return cachedConfigId;

  const { apiKey } = credentials();
  const headers = { "X-Hume-Api-Key": apiKey };

  const listed = await fetch(`${CONFIGS_URL}?page_size=50`, {
    headers,
    cache: "no-store",
  });
  if (listed.ok) {
    const json = (await listed.json()) as { configs_page?: HumeConfig[] };
    const existing = json.configs_page?.find((c) => c.name === CONFIG_NAME);
    if (existing) {
      cachedConfigId = existing.id;
      return existing.id;
    }
  }

  const created = await fetch(CONFIGS_URL, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({
      name: CONFIG_NAME,
      evi_version: "3",
      // Placeholders. Every session overrides both the prompt and the voice in
      // session_settings before the first word is spoken — but EVI 3 refuses
      // to create a config without a voice spec, so one is named here.
      prompt: { text: "You are a character in a training exercise." },
      voice: { provider: "HUME_AI", name: "Kora" },
      event_messages: {
        // Disabled deliberately. EVI's generated opening turn is built to
        // greet and orient, which is the opposite of what this product needs —
        // it kept producing self-introductions to people the character has
        // known for years. The adapter speaks the persona's authored opening
        // line instead, so the first thing the user hears is written, not
        // improvised.
        on_new_chat: { enabled: false },
        on_inactivity_timeout: { enabled: false },
        on_max_duration_timeout: { enabled: false },
      },
      timeouts: {
        // The default two minutes is wrong for this product. Silence is a
        // tool here — §5.2 has an entire essay on it — and a user who sits
        // with a hard question for three minutes is doing the exercise
        // correctly, not idling.
        inactivity: { enabled: true, duration_secs: 600 },
        max_duration: { enabled: true, duration_secs: 1800 },
      },
    }),
  });

  if (!created.ok) {
    throw new Error(
      `Could not create Hume EVI config: ${created.status} ${await created.text()}`,
    );
  }

  const config = (await created.json()) as HumeConfig;
  cachedConfigId = config.id;
  return config.id;
}
