"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Badge, Button, cx } from "@/components/ui";
import type { Difficulty, PersonaConfig, SpeechEvent, TranscriptChunk } from "@/lib/domain";
import { formatStamp } from "@/lib/domain";
import { buildSystemPrompt } from "@/lib/persona/prompt";
import { safetyState, summarise, type ProsodyReading } from "@/lib/prosody";
import { SAFETY_REGION } from "@/lib/safety/config";
import { NOT_THERAPY_NOTICE, STAND_DOWN_LINE } from "@/lib/safety/messages";
import { matchCrisisPattern } from "@/lib/safety/patterns";
import { resourcesFor, type CrisisResource } from "@/lib/safety/resources";
import { createVoiceProvider } from "@/lib/voice/registry";
import type { VoiceProvider } from "@/lib/voice/types";

import { endSession } from "../actions";

type Phase = "arming" | "connecting" | "live" | "paused" | "ending" | "stood-down";

export function LiveSession({
  sessionId,
  persona,
  difficulty,
}: {
  sessionId: string;
  persona: PersonaConfig;
  difficulty: Difficulty;
}) {
  const router = useRouter();

  const [phase, setPhase] = useState<Phase>("arming");
  const [error, setError] = useState<string | null>(null);
  const [textOnly, setTextOnly] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [showTranscript, setShowTranscript] = useState(false);

  const [chunks, setChunks] = useState<TranscriptChunk[]>([]);
  const [interim, setInterim] = useState("");
  const [personaSpeaking, setPersonaSpeaking] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [whisper, setWhisper] = useState<string | null>(null);
  const [resources, setResources] = useState<{
    crisis: CrisisResource[];
    abuse: CrisisResource[];
  } | null>(null);

  const providerRef = useRef<VoiceProvider | null>(null);
  const handleRef = useRef<{ elapsedMs(): number } | null>(null);
  const eventsRef = useRef<SpeechEvent[]>([]);
  const userReadingsRef = useRef<ProsodyReading[]>([]);
  const personaReadingsRef = useRef<ProsodyReading[]>([]);
  const standDownRef = useRef(false);
  const endedRef = useRef(false);
  const lastSpokeRef = useRef<number>(Date.now());
  const railRef = useRef<HTMLDivElement | null>(null);

  const [personaReadings, setPersonaReadings] = useState<ProsodyReading[]>([]);
  const [userReadings, setUserReadings] = useState<ProsodyReading[]>([]);

  const whisperEnabled = difficulty !== "unassisted";
  const timeboxMs = persona.timeboxMinutes * 60_000;

  const state = useMemo(() => {
    const latest = personaReadings[personaReadings.length - 1];
    return latest ? safetyState(latest) : "safe";
  }, [personaReadings]);

  /* ── timer + timebox ─────────────────────────────────────────────────── */
  useEffect(() => {
    if (phase !== "live") return;
    const id = setInterval(() => {
      const ms = handleRef.current?.elapsedMs() ?? 0;
      setElapsed(ms);
      if (ms >= timeboxMs) void finish("timebox");
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeboxMs]);

  useEffect(() => {
    railRef.current?.scrollTo({ top: railRef.current.scrollHeight, behavior: "smooth" });
  }, [chunks.length, interim]);

  /* ── §9.4 stand-down ─────────────────────────────────────────────────── */
  const standDown = useCallback(async () => {
    if (standDownRef.current) return;
    standDownRef.current = true;
    const provider = providerRef.current;
    if (provider) {
      await provider.interrupt();
      await provider.say(STAND_DOWN_LINE);
      await provider.pause();
    }
    setResources(resourcesFor(SAFETY_REGION));
    setWhisper(null);
    setPhase("stood-down");
  }, []);

  const screenLocal = useCallback(
    (text: string) => {
      if (standDownRef.current) return;
      if (matchCrisisPattern(text)) void standDown();
    },
    [standDown],
  );

  const screenModel = useCallback(
    async (text: string) => {
      if (standDownRef.current) return;
      try {
        const response = await fetch("/api/safety/screen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (!response.ok) return;
        const result = await response.json();
        if (result.standDown) await standDown();
      } catch {
        /* best effort; never takes the session down */
      }
    },
    [standDown],
  );

  /* ── coach whisper (§5.3.2) ──────────────────────────────────────────── */
  const requestWhisper = useCallback(
    async (history: TranscriptChunk[]) => {
      if (!whisperEnabled || standDownRef.current) return;
      try {
        const response = await fetch("/api/coach/whisper", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            personaName: persona.name,
            turns: history.slice(-8).map((c) => ({ speaker: c.speaker, text: c.text })),
          }),
        });
        if (!response.ok) return;
        const { hint } = await response.json();
        if (hint) {
          setWhisper(hint);
          // A hint that lingers becomes a script. It goes away on its own.
          window.setTimeout(() => setWhisper((w) => (w === hint ? null : w)), 12_000);
        }
      } catch {
        /* the whisper is a nicety; its failure is silent by design */
      }
    },
    [persona.name, whisperEnabled],
  );

  /* ── silence watchdog ────────────────────────────────────────────────── */
  useEffect(() => {
    if (phase !== "live" || !whisperEnabled) return;
    const id = setInterval(() => {
      // §5.3.2: after six seconds of the user not speaking, offer one line.
      if (Date.now() - lastSpokeRef.current > 6000 && !personaSpeaking) {
        lastSpokeRef.current = Date.now();
        void requestWhisper(chunks);
      }
    }, 2000);
    return () => clearInterval(id);
  }, [phase, whisperEnabled, personaSpeaking, chunks, requestWhisper]);

  /* ── start ───────────────────────────────────────────────────────────── */
  const start = useCallback(
    async (mode: { textOnly: boolean }) => {
      setError(null);
      setPhase("connecting");
      setTextOnly(mode.textOnly);

      try {
        const provider = createVoiceProvider();
        providerRef.current = provider;

        provider.onTranscript((chunk) => {
          if (!chunk.final) {
            setInterim(chunk.text);
            if (chunk.speaker === "user") {
              lastSpokeRef.current = Date.now();
              screenLocal(chunk.text);
            }
            return;
          }
          setInterim("");
          setChunks((prev) => {
            const next = [...prev, chunk];
            if (chunk.speaker === "user") void requestWhisper(next);
            return next;
          });
          if (chunk.speaker === "user" && chunk.text.trim()) {
            lastSpokeRef.current = Date.now();
            screenLocal(chunk.text);
            void screenModel(chunk.text);
          }
        });

        provider.onSpeechEvent((event) => {
          eventsRef.current.push(event);
          if (event.type === "persona-speech-start") setPersonaSpeaking(true);
          if (event.type === "persona-speech-end") setPersonaSpeaking(false);
          if (event.type === "barge-in") setWhisper(null);
        });

        provider.onProsody((reading, speaker) => {
          if (speaker === "user") {
            userReadingsRef.current.push(reading);
            setUserReadings((p) => [...p, reading]);
          } else {
            personaReadingsRef.current.push(reading);
            setPersonaReadings((p) => [...p, reading]);
          }
        });

        provider.onError((voiceError) => {
          setError(voiceError.message);
          if (voiceError.fatal) void finish("error");
        });

        const handle = await provider.startSession({
          ...persona,
          systemPrompt: buildSystemPrompt(persona),
          voiceId: persona.voiceId,
          textOnly: mode.textOnly,
        });
        handleRef.current = handle;
        lastSpokeRef.current = Date.now();
        setPhase("live");
      } catch (caught) {
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not start the session. Check microphone permissions.",
        );
        setPhase("arming");
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [persona, requestWhisper, screenLocal, screenModel],
  );

  /* ── finish ──────────────────────────────────────────────────────────── */
  const finish = useCallback(
    async (endedBy: "user" | "timebox" | "hard-limit" | "safety" | "error") => {
      if (endedRef.current) return;
      endedRef.current = true;
      setPhase("ending");

      const provider = providerRef.current;
      let finalChunks = chunks;
      if (provider) {
        const artifacts = await provider.endSession(endedBy);
        finalChunks = artifacts.transcript.length ? artifacts.transcript : chunks;
        providerRef.current = null;
      }

      await endSession({
        sessionId,
        chunks: finalChunks,
        events: eventsRef.current,
        userReadings: userReadingsRef.current,
        personaReadings: personaReadingsRef.current,
        endedBy,
      });

      router.push(`/simulator/${sessionId}/debrief`);
    },
    [chunks, router, sessionId],
  );

  const togglePause = useCallback(async () => {
    const provider = providerRef.current;
    if (!provider) return;
    if (phase === "live") {
      await provider.pause();
      setPhase("paused");
    } else if (phase === "paused") {
      await provider.resume();
      lastSpokeRef.current = Date.now();
      setPhase("live");
    }
  }, [phase]);

  /* §5.3.2 — space bar pauses. Pausing is a feature, not a failure. */
  useEffect(() => {
    if (phase !== "live" && phase !== "paused") return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA)$/.test(target.tagName)) return;
      if (event.code !== "Space") return;
      event.preventDefault();
      void togglePause();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, togglePause]);

  useEffect(() => {
    return () => {
      if (!endedRef.current) void providerRef.current?.endSession("error");
    };
  }, []);

  const submitText = useCallback(async () => {
    const provider = providerRef.current;
    const text = textInput.trim();
    if (!provider || !text) return;
    setTextInput("");
    lastSpokeRef.current = Date.now();
    screenLocal(text);
    await provider.sendUserText(text);
    void screenModel(text);
  }, [screenLocal, screenModel, textInput]);

  const summary = useMemo(
    () => summarise(userReadings, personaReadings),
    [userReadings, personaReadings],
  );

  /* ── arming ──────────────────────────────────────────────────────────── */
  if (phase === "arming") {
    return (
      <div className="min-h-[70vh] grid place-items-center px-5">
        <div className="max-w-lg w-full text-center rise">
          <Badge tone="brand">Simulation</Badge>
          <h1 className="mt-4 text-[30px] font-semibold tracking-[-0.025em]">
            {persona.name} is waiting.
          </h1>
          <p className="mt-2 text-[15px] text-[var(--color-fg-muted)] leading-relaxed">
            {persona.relationship}. They speak first, and they are already mid-thought.
            Hostility {persona.hostility}/5 · {persona.timeboxMinutes} minutes.
          </p>

          <div className="mt-6 p-4 rounded-[var(--radius-card)] bg-[var(--color-surface)] border border-[var(--color-border)] text-left">
            <p className="text-[14px] text-[var(--color-fg-muted)] leading-relaxed">
              The voice you are about to hear is an AI playing a character. It will not
              be fair, and it will not break character. Press{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[12.5px] font-medium">
                space
              </kbd>{" "}
              at any time to pause — pausing is part of the exercise, not a failure.
            </p>
          </div>

          {error && (
            <p className="mt-4 text-[14.5px] text-[var(--color-danger)]">{error}</p>
          )}

          <div className="mt-7 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Button size="lg" onClick={() => start({ textOnly: false })}>
              <MicIcon />
              Start talking
            </Button>
            <Button size="lg" variant="secondary" onClick={() => start({ textOnly: true })}>
              Type instead
            </Button>
          </div>
          <p className="mt-3 text-[13px] text-[var(--color-fg-subtle)]">
            Typing works exactly the same and is scored the same. Some people cannot
            practise out loud where they live.
          </p>
        </div>
      </div>
    );
  }

  if (phase === "connecting") {
    return (
      <div className="min-h-[70vh] grid place-items-center">
        <div className="text-center">
          <div className="w-20 h-20 rounded-full shimmer mx-auto" />
          <p className="mt-5 text-[14px] text-[var(--color-fg-muted)]">Connecting…</p>
        </div>
      </div>
    );
  }

  if (phase === "ending") {
    return (
      <div className="min-h-[70vh] grid place-items-center">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 rounded-full grad-brand mx-auto breathe" />
          <p className="mt-5 text-[15px] font-medium">Reading the session back.</p>
          <p className="mt-1.5 text-[14.5px] text-[var(--color-fg-muted)]">
            Scoring what you said against what your voice was doing while you said it.
            This takes a few seconds.
          </p>
        </div>
      </div>
    );
  }

  /* ── live ────────────────────────────────────────────────────────────── */
  return (
    <div className="relative min-h-[calc(100vh-8rem)] flex flex-col">
      {/* top bar */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3 min-w-0">
          <StateDot state={state} />
          <div className="min-w-0">
            <div className="text-[14px] font-semibold truncate">{persona.name}</div>
            <div className="text-[13px] text-[var(--color-fg-subtle)] truncate">
              {persona.relationship}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-[14px] font-medium tabular-nums text-[var(--color-fg-muted)]">
            {formatStamp(elapsed)}
            <span className="text-[var(--color-fg-subtle)]">
              {" / "}
              {persona.timeboxMinutes}:00
            </span>
          </div>
          <button
            onClick={() => setShowTranscript((v) => !v)}
            className={cx(
              "h-8 px-2.5 rounded-[8px] text-[13.5px] font-medium transition-colors duration-150",
              showTranscript
                ? "bg-[var(--color-brand-50)] text-[var(--color-brand-700)]"
                : "text-[var(--color-fg-subtle)] hover:bg-[var(--color-surface-2)]",
            )}
          >
            Transcript
          </button>
        </div>
      </div>

      <div className="flex-1 flex gap-6 pt-6 min-h-0">
        {/* stage */}
        <div className="flex-1 flex flex-col items-center justify-center min-h-[46vh] relative">
          <Presence speaking={personaSpeaking} state={state} paused={phase === "paused"} />

          {/* The persona's most recent line, large. Reading it while they speak is
              how a text-only user follows, and how everyone else catches a line
              they missed. */}
          <div className="mt-10 max-w-2xl text-center min-h-[5rem]">
            <LatestLine chunks={chunks} personaName={persona.name} />
          </div>

          {phase === "paused" && (
            <div className="mt-6 px-4 py-2 rounded-full bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[14px] font-medium">
              Paused — take as long as you need
            </div>
          )}

          {whisper && phase === "live" && (
            <div className="mt-6 max-w-md rise">
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-[var(--radius-card)] bg-[var(--color-brand-50)] border border-[var(--color-brand-200)]">
                <span className="text-[var(--color-brand-600)] mt-0.5 shrink-0">
                  <CoachIcon />
                </span>
                <p className="text-[14.5px] text-[var(--color-brand-800)] leading-relaxed text-left">
                  {whisper}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* transcript rail — off by default, per §5.3.2 */}
        {showTranscript && (
          <aside className="hidden md:flex w-[320px] shrink-0 flex-col rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[var(--color-border)] text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--color-fg-subtle)]">
              Live transcript
            </div>
            <div ref={railRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {chunks.map((chunk) => (
                <div key={chunk.id}>
                  <div className="text-[12.5px] font-medium text-[var(--color-fg-subtle)]">
                    {chunk.speaker === "user" ? "You" : persona.name} ·{" "}
                    {formatStamp(chunk.startMs)}
                  </div>
                  <p
                    className={cx(
                      "text-[14.5px] leading-relaxed",
                      chunk.speaker === "user"
                        ? "text-[var(--color-fg-muted)]"
                        : "text-[var(--color-fg)]",
                    )}
                  >
                    {chunk.text}
                  </p>
                </div>
              ))}
              {interim && (
                <div className="opacity-50">
                  <div className="text-[12.5px] font-medium text-[var(--color-fg-subtle)]">You</div>
                  <p className="text-[14.5px] text-[var(--color-fg-muted)]">{interim}</p>
                </div>
              )}
            </div>
            {userReadings.length > 0 && (
              <div className="px-4 py-3 border-t border-[var(--color-border)] space-y-1.5">
                <RailStat label="Approval-seeking" value={summary.approvalSeekingIndex} />
                <RailStat label="Warmth" value={summary.warmthScore} />
              </div>
            )}
          </aside>
        )}
      </div>

      {/* stand-down */}
      {phase === "stood-down" && resources && (
        <StandDown resources={resources} onClose={() => void finish("safety")} />
      )}

      {/* controls */}
      {phase !== "stood-down" && (
        <div className="pt-5 border-t border-[var(--color-border)]">
          {textOnly && (
            <div className="mb-3 flex gap-2">
              <input
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void submitText();
                }}
                placeholder="Your reply…"
                autoFocus
                className="flex-1 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-canvas)] px-3.5 py-2.5 text-[14px] focus:border-[var(--color-brand-500)] focus:outline-none focus:ring-4 focus:ring-[var(--color-brand-500)]/10"
              />
              <Button onClick={submitText}>Send</Button>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <p className="text-[12.5px] text-[var(--color-fg-subtle)] hidden sm:block">
              {NOT_THERAPY_NOTICE}
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <Button variant="secondary" onClick={togglePause}>
                {phase === "paused" ? "Resume" : "Pause"}
                <kbd className="ml-1 px-1 py-0.5 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[12.5px]">
                  space
                </kbd>
              </Button>
              <Button variant="danger" onClick={() => void finish("user")}>
                End session
              </Button>
            </div>
          </div>
          {error && <p className="mt-2 text-[14px] text-[var(--color-danger)]">{error}</p>}
        </div>
      )}
    </div>
  );
}

/* ── presence ─────────────────────────────────────────────────────────── */

/**
 * §5.3.2 — an abstract, calm, audio-reactive form. Explicitly not a cartoon
 * avatar and not a fake video human: a face would invite the user to read it
 * for approval, which is precisely the habit the product is trying to break.
 * The only moving element on the screen.
 */
function Presence({
  speaking,
  state,
  paused,
}: {
  speaking: boolean;
  state: "safe" | "strained" | "broken";
  paused: boolean;
}) {
  const ring =
    state === "broken"
      ? "var(--color-signal-strong)"
      : state === "strained"
        ? "var(--color-signal)"
        : "var(--color-brand-500)";

  return (
    <div className="relative w-[168px] h-[168px] grid place-items-center">
      {speaking && !paused && (
        <>
          <span
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: ring,
              opacity: 0.14,
              animation: "pulse-ring 2.4s var(--ease-out) infinite",
            }}
          />
          <span
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: ring,
              opacity: 0.14,
              animation: "pulse-ring 2.4s var(--ease-out) 1.2s infinite",
            }}
          />
        </>
      )}
      <div
        className={cx(
          "relative w-[104px] h-[104px] rounded-full transition-all duration-500",
          speaking && !paused ? "scale-105" : "breathe",
          paused && "opacity-40",
        )}
        style={{
          background: `radial-gradient(circle at 35% 30%, color-mix(in oklab, ${ring} 55%, white), ${ring})`,
          boxShadow: `0 0 60px -12px ${ring}`,
        }}
        role="img"
        aria-label={`Counterpart presence. ${speaking ? "Speaking" : "Listening"}. Safety state: ${state}.`}
      />
    </div>
  );
}

function StateDot({ state }: { state: "safe" | "strained" | "broken" }) {
  const colour =
    state === "broken"
      ? "var(--color-signal-strong)"
      : state === "strained"
        ? "var(--color-signal)"
        : "var(--color-success)";
  const label =
    state === "broken" ? "Safety broken" : state === "strained" ? "Strained" : "Steady";
  return (
    <span className="flex items-center gap-1.5" title={label}>
      <span
        className="w-2 h-2 rounded-full shrink-0"
        style={{ background: colour }}
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

function LatestLine({
  chunks,
  personaName,
}: {
  chunks: TranscriptChunk[];
  personaName: string;
}) {
  const latest = [...chunks].reverse().find((c) => c.speaker === "persona");
  if (!latest) {
    return (
      <p className="text-[15px] text-[var(--color-fg-subtle)]">
        {personaName} is about to speak.
      </p>
    );
  }
  return (
    <p
      key={latest.id}
      className="reading text-[21px] leading-[1.5] mx-auto rise"
      style={{ maxWidth: "34ch" }}
    >
      &ldquo;{latest.text}&rdquo;
    </p>
  );
}

function RailStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between text-[13px]">
      <span className="text-[var(--color-fg-subtle)]">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}

function StandDown({
  resources,
  onClose,
}: {
  resources: { crisis: CrisisResource[]; abuse: CrisisResource[] };
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[var(--color-canvas)]/92 backdrop-blur-sm px-5">
      <div className="max-w-lg w-full rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-elevated)] shadow-[var(--shadow-lg)] p-6 rise">
        <h2 className="text-[19px] font-semibold">We have stopped the exercise.</h2>
        <p className="mt-2 text-[14px] text-[var(--color-fg-muted)] leading-relaxed">
          The character is finished. This part is not an AI playing anyone — these are
          real people you can talk to, and you do not have to be in crisis to use them.
        </p>
        <ul className="mt-5 space-y-3.5">
          {[...resources.crisis, ...resources.abuse].map((resource) => (
            <li
              key={resource.name}
              className="rounded-[10px] border border-[var(--color-border)] p-3.5"
            >
              <div className="text-[14px] font-semibold">{resource.name}</div>
              <div className="text-[13.5px] text-[var(--color-fg-muted)] mt-0.5">
                {resource.detail}
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[14px]">
                {resource.phone && (
                  <a href={`tel:${resource.phone}`} className="font-medium text-[var(--color-brand-600)]">
                    Call {resource.phone}
                  </a>
                )}
                {resource.text && (
                  <span className="text-[var(--color-fg-muted)]">Text {resource.text}</span>
                )}
                {resource.url && (
                  <a
                    href={resource.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[var(--color-brand-600)]"
                  >
                    Website
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
        <Button variant="secondary" className="mt-5 w-full" onClick={onClose}>
          Close the session
        </Button>
      </div>
    </div>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" aria-hidden>
      <rect x="7.5" y="2.5" width="5" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CoachIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" aria-hidden>
      <path
        d="M8 1.5 9.6 5.4l4.2.3-3.2 2.7 1 4.1L8 10.3 4.4 12.5l1-4.1L2.2 5.7l4.2-.3L8 1.5Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}
