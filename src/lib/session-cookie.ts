/**
 * Session cookie signing, shared between middleware and server components.
 *
 * Web Crypto rather than `node:crypto` because middleware runs on the edge
 * runtime, and both sides have to produce byte-identical signatures — a
 * mismatch would silently sign every visitor out on their second request.
 * `globalThis.crypto.subtle` exists in both runtimes.
 */

export const SESSION_COOKIE = "lg_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 365;

let warned = false;

function secret(): string {
  const configured = process.env.SESSION_SECRET;
  if (configured) return configured;

  if (process.env.NODE_ENV === "production") {
    /*
     * This throws, and the throw is correct: a hardcoded signing key means
     * anyone can forge a session cookie and read another person's
     * transcripts, which is the worst failure this product could have.
     *
     * But it throws inside middleware, which runs on every request — so an
     * unset secret takes the whole site down, static pages included, with a
     * bare 500 and nothing in the response explaining why. The log line is
     * what makes that survivable for whoever is on the other end of it.
     */
    if (!warned) {
      warned = true;
      console.error(
        [
          "",
          "[FATAL] SESSION_SECRET is not set.",
          "Every request will fail until it is, static pages included.",
          "Generate one with:",
          "  node -e \"console.log(require('crypto').randomBytes(32).toString('base64url'))\"",
          "and set it in the environment. See .env.example.",
          "",
        ].join("\n"),
      );
    }
    throw new Error("SESSION_SECRET must be set in production.");
  }

  // Dev-stable so sessions survive a restart without any setup.
  return "level-ground-development-secret-not-for-production";
}

let keyPromise: Promise<CryptoKey> | null = null;

function key(): Promise<CryptoKey> {
  if (!keyPromise) {
    keyPromise = crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret()),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
  }
  return keyPromise;
}

function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function sign(userId: string): Promise<string> {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await key(),
    new TextEncoder().encode(userId),
  );
  return `${userId}.${toBase64Url(signature)}`;
}

/** Returns the user id, or null when the cookie is absent or tampered with. */
export async function verify(raw: string | undefined): Promise<string | null> {
  if (!raw) return null;
  const index = raw.lastIndexOf(".");
  if (index < 1) return null;

  const userId = raw.slice(0, index);
  const provided = raw.slice(index + 1);
  const expected = (await sign(userId)).slice(userId.length + 1);

  // Constant-time compare. A naive === leaks signature bytes through timing,
  // and this cookie is the only thing between a visitor and someone else's
  // transcripts.
  if (provided.length !== expected.length) return null;
  let mismatch = 0;
  for (let i = 0; i < provided.length; i++) {
    mismatch |= provided.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return mismatch === 0 ? userId : null;
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  path: "/",
  maxAge: SESSION_MAX_AGE,
} as const;
