/**
 * Hume EVI wire protocol, narrowed to what this product consumes.
 *
 * Deliberately not a full transcription of Hume's schema. Tool calling, chat
 * resumption, and the built-in tools are all real parts of the API that Level
 * Ground does not use, and typing them here would imply support that does not
 * exist. When one of them is adopted, it gets added.
 */

export type HumeProsodyScores = Record<string, number>;

export type HumeInbound =
  | {
      type: "chat_metadata";
      chat_id: string;
      chat_group_id: string;
      request_id?: string;
    }
  | {
      type: "user_message";
      /** True for partial transcripts (verbose_transcription=true). */
      interim: boolean;
      from_text: boolean;
      message: { role: "user"; content: string };
      /** Milliseconds. Absent on some interim messages. */
      time?: { begin: number; end: number };
      models?: { prosody?: { scores: HumeProsodyScores } };
    }
  | {
      type: "assistant_message";
      id?: string;
      from_text: boolean;
      is_quick_response?: boolean;
      message: { role: "assistant"; content: string };
      models?: { prosody?: { scores: HumeProsodyScores } };
    }
  | {
      type: "assistant_prosody";
      id?: string;
      models: { prosody: { scores: HumeProsodyScores } };
    }
  | { type: "audio_output"; id?: string; index?: number; data: string }
  | { type: "assistant_end" }
  | { type: "user_interruption"; time: number }
  | {
      type: "error";
      code?: string;
      message: string;
      slug?: string;
      request_id?: string;
    };

export type HumeAudioSettings = {
  encoding: "linear16";
  sample_rate: number;
  channels: number;
};

export type HumeContext = {
  text: string;
  /** `temporary` applies to the next response only; `persistent` to all. */
  type: "temporary" | "persistent";
};

export type HumeOutbound =
  | { type: "audio_input"; data: string }
  | { type: "user_input"; text: string }
  | { type: "assistant_input"; text: string }
  | {
      type: "session_settings";
      system_prompt?: string;
      voice_id?: string;
      audio?: HumeAudioSettings;
      context?: HumeContext | null;
      variables?: Record<string, string>;
    }
  | { type: "pause_assistant_message" }
  | { type: "resume_assistant_message" };

export function isInbound(value: unknown): value is HumeInbound {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string"
  );
}
