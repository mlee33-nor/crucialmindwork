export const SAFETY_CONFIG = {
  /** §9.6 — consecutive hostile sessions before a break is required. */
  maxConsecutiveSessions: Number(
    process.env.SAFETY_MAX_CONSECUTIVE_SESSIONS ?? 3,
  ),
  /** Length of the enforced break. */
  cooldownMinutes: Number(process.env.SAFETY_COOLDOWN_MINUTES ?? 90),
  /**
   * Sessions started within this window count as "back to back". Someone
   * running a hard scenario at nine in the morning and another at nine at
   * night is not spiralling; someone running three inside an hour might be.
   */
  consecutiveWindowMinutes: 180,
  /** §6 / §9.8 — audio retention default. */
  audioRetentionDays: Number(process.env.AUDIO_RETENTION_DAYS ?? 30),
} as const;

export const SAFETY_REGION =
  process.env.NEXT_PUBLIC_SAFETY_REGION?.toUpperCase() ?? "US";
