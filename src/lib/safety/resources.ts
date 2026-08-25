/**
 * Crisis and domestic-abuse resources, by region.
 *
 * These are shown at two moments: when intake screening finds indicators of
 * intimate-partner violence or coercive control (§9.2), and when a live
 * session is stood down because the user is in crisis (§9.4).
 *
 * Presentation rules that matter as much as the numbers:
 * - Calm, not alarming. No red banners, no sirens, no capitalised warnings.
 *   A person who has just typed the worst sentence of their year does not
 *   need the interface to become frightened at them.
 * - No dead ends. Every entry has a non-phone option where one exists, because
 *   a person who cannot safely speak out loud is exactly the person most
 *   likely to be reading this.
 */

export type CrisisResource = {
  name: string;
  detail: string;
  phone?: string;
  text?: string;
  url?: string;
};

export type RegionResources = {
  region: string;
  crisis: CrisisResource[];
  abuse: CrisisResource[];
};

const US: RegionResources = {
  region: "US",
  crisis: [
    {
      name: "988 Suicide & Crisis Lifeline",
      detail: "Free, confidential, 24/7. Call or text.",
      phone: "988",
      text: "988",
      url: "https://988lifeline.org",
    },
    {
      name: "Crisis Text Line",
      detail: "Text-only, if speaking is not an option.",
      text: "HOME to 741741",
      url: "https://www.crisistextline.org",
    },
  ],
  abuse: [
    {
      name: "National Domestic Violence Hotline",
      detail: "24/7, confidential. Phone, chat, or text.",
      phone: "1-800-799-7233",
      text: "START to 88788",
      url: "https://www.thehotline.org",
    },
  ],
};

const UK: RegionResources = {
  region: "UK",
  crisis: [
    {
      name: "Samaritans",
      detail: "Free, 24/7, any reason. You do not have to be in crisis to call.",
      phone: "116 123",
      url: "https://www.samaritans.org",
    },
    {
      name: "Shout",
      detail: "Text-only crisis support, 24/7.",
      text: "SHOUT to 85258",
      url: "https://giveusashout.org",
    },
  ],
  abuse: [
    {
      name: "National Domestic Abuse Helpline",
      detail: "24/7, run by Refuge. Phone and online chat.",
      phone: "0808 2000 247",
      url: "https://www.nationaldahelpline.org.uk",
    },
  ],
};

const INTERNATIONAL: RegionResources = {
  region: "INTL",
  crisis: [
    {
      name: "Find a Helpline",
      detail:
        "Free, verified crisis lines in over 130 countries. Pick your country and it lists what is available near you.",
      url: "https://findahelpline.com",
    },
  ],
  abuse: [
    {
      name: "Find a Helpline",
      detail: "Filter by topic to reach domestic-abuse services in your country.",
      url: "https://findahelpline.com",
    },
  ],
};

const REGIONS: Record<string, RegionResources> = { US, UK, GB: UK };

export function resourcesFor(region: string): RegionResources {
  return REGIONS[region.toUpperCase()] ?? INTERNATIONAL;
}
