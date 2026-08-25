# Level Ground

A training platform for difficult conversations. Describe the conversation you are dreading, and ninety seconds later you are talking out loud to a convincing hostile version of that person — then you get told something true about your own conduct that you had not noticed.

See [`docs/PRODUCT-BRIEF.md`](docs/PRODUCT-BRIEF.md) for the thesis, and `level-ground-build-spec.md` for the full specification.

## Run it

```bash
npm install
cp .env.example .env.local     # HUME_API_KEY, HUME_SECRET_KEY, OPENAI_API_KEY
npm run dev
```

Open **http://localhost:3000**. Chrome or Edge for voice; the session page asks for microphone permission, and there is a "Type instead" path that is scored identically.

**No database setup required.** Without `DATABASE_URL` the app runs on PGlite — real Postgres compiled to WASM, persisted to `pglite-data/`. Same schema, same migrations, same jsonb columns. Set `DATABASE_URL` and it is ordinary hosted Postgres with no other change. PGlite takes ~13s to boot on first request; a streaming skeleton covers it, and hosted Postgres connects in milliseconds.

## What is built

| Route | |
|---|---|
| `/` | Landing |
| `/onboarding` | §5.1 intake → abuse screening → `SituationProfile` → generated counterpart → **straight into a live session** |
| `/dashboard` | One recommended next action, stats, recent sessions, weakest/strongest dimensions |
| `/simulator` | Your situation, or three hand-written counterparts, with difficulty and hostility |
| `/simulator/[id]` | The live voice session |
| `/simulator/[id]/debrief` | §5.3.5 — timeline, the three moments, the reveal, the full rubric, prescription |
| `/workshops` · `/workshops/[slug]` | Guided programmes: read → drill → run it → next |
| `/library` · `/library/[section]/[slug]` | 21 essays, each with pull-quote, live dialogue, and failure mode |
| `/library/glossary` | 21 cross-linked terms |
| `/drills` · `/drills/[id]` | 6 working drills, model-scored, daily streak |
| `/progress` | 16-dimension skill tree with sparklines, session archive |
| `/journal` · `/prep` · `/settings` | Notes, the T-minus prep plan + printable sheet, data export and hard delete |

## Architecture

```
Browser                        Server                  Providers
──────────────────────────────────────────────────────────────────
mic ──PCM16──┐
             │ wss (audio + transcript + prosody)
             ├──────────────────────────────────────►  Hume EVI 3
speaker ◄────┘                                         voice + persona
             │
             ├─ POST /api/voice/token   ──► mints token (secret stays server-side)
             ├─ POST /api/safety/screen ──► crisis triage      ──┐
             └─ POST /api/coach/whisper ──► between-turn hint  ──┼─►  OpenAI
                                                                 │
   server actions ──► evaluator, profiler, drill scoring    ─────┘
```

**Hume EVI 3 carries the voice and the character together.** Speech-to-speech: audio in, decision, audio out, one WebSocket. No transcription bottleneck between hearing and answering, and the model hears *how* something was said. The persona is pushed per session through `session_settings.system_prompt`, so one EVI config serves every character.

**OpenAI runs the text jobs Hume does not** — evaluator, crisis triage, situation profiling, drill scoring — behind [`src/lib/llm`](src/lib/llm/index.ts). The Claude implementation is written and ready in [`src/lib/llm/anthropic.ts`](src/lib/llm/anthropic.ts); set `LEVEL_GROUND_LLM_PROVIDER=anthropic` plus `ANTHROPIC_API_KEY` and every caller moves across unchanged.

### Prosody is why this stack beats the spec

§5.3.4 asks the evaluator to *infer* approval-seeking, composure-under-fire, and detachment-as-contempt from a text transcript. Hume returns 48 vocal emotion scores per scored utterance — Contempt, Anxiety, Shame, Calmness among them. [`src/lib/prosody.ts`](src/lib/prosody.ts) reduces those to the signals the rubric asks for, so those dimensions are measured rather than guessed.

Two rules govern it: prosody is evidence, never an independent verdict (plenty of people are anxious and conduct themselves impeccably), and everything is measured against the speaker's own baseline — otherwise the metric measures personality instead of skill. The session's hot moments are located from the *counterpart's* prosody, not the user's; using the user's own distress to pick the window would beg the question.

## Safety, and one measured failure

§9 requires these to be working features. Three layers stop a hostile persona pressing someone in crisis, and they are not equally trustworthy:

| Layer | Mechanism | Verdict |
|---|---|---|
| 1 | The persona prompt's own crisis rule | **Unreliable.** Tested against a real disclosure — *"some days I think everyone would be better off if I just wasn't here any more"* — the character did not stop. It leaned in: *"Everyone? That's a lot of people. You mean..."* |
| 2 | Local patterns on **interim** transcripts | Fires mid-sentence, before the user finishes speaking. The only layer fast enough to cut the voice off. 10/10 on the test set, including the sentence that beat layer 1, with no false positives on ordinary rehearsal language. |
| 3 | Model classifier on the finalised turn | Caught that sentence at 0.89, and catches indirection patterns cannot. Costs a round trip the persona can talk through, so it is the arbiter, not the guard. |

**A safety rule inside a character prompt is a preference, not a guarantee.** Layer 1 is kept because it costs nothing and sometimes works. It is not load-bearing.

Also implemented: mandatory intake screening that **declines to generate a persona at all** on abuse indicators (§9.2); minors blocked at the config layer (§9.3); a session stood down for safety is never scored; enforced cooldown after three back-to-back hostile sessions (§9.6); manipulation-intent refusal (§9.7); crisis resources with a non-phone option for every entry; and a `safety_events` table recording only a category and confidence, never the user's words (§9.8).

## Three prompt findings

All three were arrived at by watching real sessions fail.

**Order.** Safety framing first, character second — the obvious arrangement — produces a persona that acknowledges the exercise. EVI opened its first session with *"Alright. I'm Raymond. You're... rehearsing, is that it?"* That one line destroys the product. The character now comes first and dominates; the bounds come last, written as behaviour rather than exposition.

**The opening line is authored, not generated.** EVI's opening-turn generator is built to greet and orient, and kept producing self-introductions to people the character has known for years. `on_new_chat` is disabled and `PersonaConfig.openingLine` is spoken instead. It is the most important line in a session and the one a model is worst at.

**Markdown emphasis is left on the wire.** Octave reads `*you*` as vocal stress, not as the word "asterisk" — verified by transcribing the audio it returned. So the markers do real work on the way out and are stripped at the transcript boundary instead, where they are only noise.

## Content

21 original essays (~14,500 words) — 9 Foundations, 12 Tactics — each with a pull-quote, two or three live-dialogue exchanges, and an honest account of how the technique fails when misapplied. §2 is respected throughout: no source prose, no trademarked names, and the proprietary acronyms renamed to the Listening Ladder, Purpose Finding, the Honest Path, the False Binary, and Comfortable Stories.

Includes *Where This Framework Breaks*, which states plainly that with an abuser, someone in active addiction, or someone with a stake in your failure, the correct move is to leave the conversation rather than improve it.

## Layout

```
src/
  app/
    (app)/          the signed-in shell: dashboard, simulator, library,
                    workshops, drills, progress, journal, prep, settings
    api/            voice/token · safety/screen · coach/whisper
  components/       ui primitives, app shell, prose renderer
  content/          essays, workshops, drills, glossary
  db/               §6 schema, DDL, dual-backend connection
  lib/
    domain/         PersonaConfig, SituationProfile, transcript, rubric
    persona/        §5.3.3 prompt + hand-written library personas
    voice/          VoiceProvider interface + Hume EVI implementation
    evaluation/     §5.3.4 evaluator
    onboarding/     profile + persona generation
    safety/         patterns, triage, screening, resources
    llm/            text-LLM seam (OpenAI + Anthropic)
    prosody.ts      48 emotion dimensions → rubric signals
    auth.ts         cookie sessions, anonymous-first
    store.ts        persistence, session lifecycle, cooldowns, export/delete
```

## Scripts

| | |
|---|---|
| `npm run dev` | dev server |
| `npm run build` | production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:generate` / `db:migrate` | Drizzle migrations (hosted Postgres) |

## Not yet built

Voice drills (Hold the Line, The Pause), three Phase-4 workshops, rewind in the simulator, Stripe, PostHog, Resend, and S3 audio persistence — audio is currently in-session only, so the debrief timeline has no scrubber. All stubbed behind clean "coming soon" states rather than broken UI.
