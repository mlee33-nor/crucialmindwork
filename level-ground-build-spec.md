# BUILD SPEC — "Level Ground"
### An AI-powered training platform for difficult conversations

> **How to use this document:** Paste Sections 0–4 into your coding engine first and let it scaffold. Then paste one feature section at a time (Sections 5.x) as you build. Do not paste the whole thing at once and expect a working product — it's a spec, not a single task.

---

## 0. ROLE & MANDATE

You are a senior full-stack engineer and product architect. Build a production-quality web application called **Level Ground** — a training platform that helps people master high-stakes, emotionally difficult conversations through reading, structured workshops, and live AI voice roleplay with an adversarial partner.

This is not a chatbot wrapper. It is a **gym**. The user comes in with a real, specific, dreaded conversation — a hostile father-in-law, a performance review, a boundary with a parent, a breakup, a salary negotiation, a co-founder conflict — and leaves having *rehearsed it under pressure*, with feedback.

Build for real users. No lorem ipsum, no placeholder features, no "TODO: implement." If a section is out of scope for the current phase, stub it behind a clean "Coming soon" state, not broken UI.

---

## 1. THE TWO SOURCE PHILOSOPHIES

The product teaches an integration of two bodies of thought. **You must understand these well enough to encode them into mechanics, scoring rubrics, and AI prompts — not just display them as articles.**

### 1.1 The Inner Game — Adlerian psychology

Core ideas the product operationalizes:

- **Separation of Tasks.** Every choice belongs to whoever lives with its consequences. Another person's approval, opinion, and emotional reaction are *their* task. Your conduct, honesty, and composure are *yours*. Most conversational suffering comes from trying to control tasks that aren't yours.
- **Horizontal vs. Vertical Relationships.** Vertical relationships rank people (superior/inferior); horizontal ones treat people as different in role but equal in worth. Praise and appeasement are vertical moves; gratitude, encouragement, and honest interest are horizontal. **You can only be humiliated from a seat you agreed to sit in.**
- **Teleology (purpose over cause).** Emotions are not caused by events; they are *produced to serve a goal*. Anxiety before a hard conversation often serves the goal of pre-emptive retreat ("I wasn't myself") or recruiting rescue. Identify the goal, change the goal, and the emotion reorganizes.
- **The Courage to Be Disliked.** Freedom is the willingness to be disliked. Needing approval hands the other person the steering wheel — and, critically, **approval-need is legible**; skilled adversaries can read it. Releasing the verdict is often the fastest route to earning it.
- **Contribution / community feeling.** Separation of tasks is the *entrance*, not the destination. Detachment without contribution becomes avoidance or contempt. Belonging comes from being useful in the room.

### 1.2 The Outer Game — dialogue skills under pressure

Core ideas the product operationalizes:

- **Safety is the master variable.** When conversations turn hostile, the content is rarely the problem — safety has failed. People retreat into *silence* (withdrawing, sarcasm, masking) or *violence* (controlling, labeling, attacking) only when they feel a shared purpose or their own respect is threatened. Restore safety and the content becomes discussable again.
- **Start with heart.** Before speaking, ask: what do I want for me, for them, for the relationship? Then refuse the **Fool's Choice** (the false binary of "defend myself OR get steamrolled").
- **Master your stories.** The chain runs *see/hear → tell a story → feel → act*. The story is the only controllable link. Watch for the three self-serving stories: **Victim** ("I did nothing"), **Villain** ("they're malicious"), **Helpless** ("nothing can be done"). Replace with a useful story.
- **Contrasting.** A two-part repair for misinterpretation: state what you *don't* mean, then what you *do* mean. The negation comes first because the misread is occupying all their attention.
- **Validation without concession.** Concede *facts* and their *emotional reaction* fully and fast; decline the *interpretation* calmly and once. Agree → Build → Compare. Most conflict wastes energy on a disagreement that is 5% of the actual territory.
- **Listening tools.** Ask, Mirror, Paraphrase, Prime. Paraphrasing the other side's case at full strength is the strongest available signal of confidence.
- **Talk tentatively.** "I'm starting to think…" and "It seems to me…" soften certainty, never substance. Absolute framing detonates.
- **Content / Pattern / Relationship.** If an issue recurs, stop arguing the instance and name the pattern. If the pattern is entrenched, name what it implies for the relationship.
- **Building shared purpose.** Commit to find one; recognize the purpose *behind* the other person's strategy (hostile tactics usually serve protective goals); invent a shared purpose; brainstorm new strategies.

### 1.3 The integration — this is the product's actual thesis

| Inner (Adlerian) | Outer (dialogue skill) |
|---|---|
| Separation of tasks | Frees you to state your position without managing their reaction |
| Horizontal posture | *Is* mutual respect — the precondition for safety |
| Their behavior has a purpose | Recognize the purpose behind the strategy |
| Your emotions have a purpose | Master your stories |
| Contribution | Shared purpose |
| Courage to be disliked | Lets you stay in the room instead of going to silence or violence |

**One line, and this should be visible in the product's copy: the inner work removes the need to win; the outer work gives you something useful to do with the space that opens up.**

---

## 2. NON-NEGOTIABLE LEGAL & CONTENT CONSTRAINTS

Read this before writing a line of content.

1. **Do not reproduce text from either source book.** Ideas, frameworks, and methods are not copyrightable; the authors' prose is. All lesson copy must be original writing that explains the concepts in its own words.
2. **"Crucial Conversations" is a registered trademark of Crucial Learning.** Do not use it as a product name, feature name, module name, or in marketing copy. Do not imply affiliation, endorsement, or licensing.
3. **Nominative reference only.** A single "Further reading" page may cite both books by title and author as recommended reading, with purchase links. Nothing more.
4. **Rename all proprietary acronyms** into plain-language equivalents used consistently across the product:
   - AMPP → **The Listening Ladder** (Ask · Mirror · Paraphrase · Prime)
   - CRIB → **Purpose Finding** (Commit · Recognize · Invent · Brainstorm)
   - STATE → **The Honest Path** (Share facts · Tell your story · Ask for theirs · Talk tentatively · Encourage testing)
   - Fool's Choice → **The False Binary**
   - Clever Stories → **Comfortable Stories**
5. Every AI-generated page must carry the standard disclaimer (see §9).

---

## 3. TECH STACK

Use this unless you have a strong, stated reason to deviate.

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript, React Server Components where sensible |
| Styling | Tailwind CSS + shadcn/ui, heavily restyled (see §7 — it must not look like default shadcn) |
| DB | Postgres (Supabase or Neon) + Drizzle ORM, typed schema, migrations checked in |
| Auth | Supabase Auth or Clerk. Email + Google. Anonymous trial session allowed for one simulation. |
| Text AI | Anthropic Claude API for coaching, scenario generation, debrief analysis, and evaluation |
| Voice AI | See §3.1 — abstract behind an interface |
| Payments | Stripe (subscription: Free / Practitioner / Coach tiers) |
| Hosting | Vercel + managed Postgres |
| Analytics | PostHog (self-hostable, privacy-respecting) |
| Email | Resend |

### 3.1 Voice architecture — build an adapter, not a lock-in

Define a `VoiceProvider` interface early. Real-time conversational voice is the highest-risk dependency in this build; assume you will swap providers at least once.

```ts
interface VoiceProvider {
  startSession(config: PersonaConfig & { systemPrompt: string; voiceId: string }): Promise<SessionHandle>;
  onTranscript(cb: (t: TranscriptChunk) => void): void;   // both speakers, timestamped, interim + final
  onSpeechEvent(cb: (e: SpeechEvent) => void): void;       // barge-in, silence, turn boundaries
  injectSystemMessage(msg: string): Promise<void>;         // for live difficulty changes / coach interrupts
  endSession(): Promise<SessionArtifacts>;                 // full transcript + timing metadata + audio URL
}
```

Candidate providers to evaluate (verify current docs, pricing, and latency before committing — this space moves fast):

- **OpenAI Realtime API** — speech-to-speech, low latency, good interruption handling
- **ElevenLabs Conversational AI** — best-in-class voice quality; strong for emotionally charged personas
- **Vapi** or **Retell AI** — orchestration layers, fastest to a working demo
- **LiveKit Agents** — most control, most work; the right answer at scale
- **Composed pipeline** — Deepgram STT → Claude → Cartesia/ElevenLabs TTS; maximum control over the model, highest latency risk

**Hard requirements regardless of provider:** sub-800ms perceived response latency, natural barge-in (the persona must be interruptible *and* must sometimes interrupt the user), timestamped dual-channel transcript, and a text-only fallback mode for users who can't or won't speak aloud.

---

## 4. INFORMATION ARCHITECTURE

```
/                        Landing — positioning, live demo of a 60-second simulation
/onboarding              Situation intake → generates first scenario + skill baseline
/dashboard               Home. Next action, streak, current workshop, upcoming real conversation
/library                 Reading material
  /library/foundations   The philosophy — inner game, long-form essays
  /library/tactics       The skills — outer game, each with drills
  /library/glossary      Every term, cross-linked
/workshops               Structured multi-session courses
  /workshops/[slug]      Course shell: lessons → drills → graded simulation
/simulator               The core product
  /simulator/new         Scenario builder
  /simulator/[id]        Live voice session
  /simulator/[id]/debrief Post-session analysis
/drills                  Short, repeatable micro-exercises (2–5 min)
/prep                    Pre-conversation prep tool for a real upcoming conversation
/journal                 Story Auditor + session history + personal notes
/progress                Skill tree, history, patterns over time
/settings                Account, voice prefs, accessibility, data export/delete
```

---

## 5. FEATURE SPECIFICATIONS

### 5.1 Onboarding — "What's the conversation you're dreading?"

Free-text intake, not a quiz. One question, large input:

> *"Describe a conversation you're dreading. Who is it with, what happened, and what are you afraid will happen?"*

Then 5 short follow-ups (multiple choice + one free text):
- What's your relationship to this person?
- When they get difficult, what do they actually do? *(multi-select: raises voice, goes cold/silent, sarcasm, brings up the past, plays victim, interrogates, threatens consequences, changes the subject, gets tearful)*
- What do you tend to do? *(multi-select: over-explain, shut down, get sharp back, apologize reflexively, avoid the conversation entirely, freeze)*
- What do you actually want out of this? *(free text)*
- Is this conversation happening on a date? *(optional — feeds the prep timeline)*

Send to Claude. Output a structured `SituationProfile`:

```ts
type SituationProfile = {
  summary: string;
  counterpartRole: string;
  counterpartTactics: Tactic[];        // maps to persona config
  userFailureMode: 'silence' | 'violence' | 'mixed';
  userSpecificPatterns: string[];      // e.g. "over-explains when challenged"
  likelyTaskConfusion: string[];       // Adlerian: which of their tasks the user is trying to own
  probableComfortableStory: 'victim' | 'villain' | 'helpless' | 'none';
  recommendedWorkshop: string;
  suggestedFirstScenario: ScenarioSeed;
}
```

**The onboarding must end with the user *in a 90-second simulation*, not on a dashboard.** Deliver the value before asking for the account. This is the single most important conversion decision in the product.

---

### 5.2 The Library — reading material

Long-form, editorially designed reading. Serif body type, generous measure, no card grids. This should feel like a well-made book, not a course platform.

**Foundations (inner game) — write these as full original essays, 1,200–2,000 words each:**

1. *Why You Are Not Afraid of Him* — teleology; emotions as tools with purposes
2. *Whose Problem Is This?* — separation of tasks, with a worked sorting exercise
3. *The Seat You Agreed To Sit In* — vertical vs. horizontal; why counter-attacking is still vertical
4. *Approval Is Legible* — why needing to be liked is visible, and what it costs you
5. *Detachment Is Not Coldness* — **critical essay.** The failure mode where Adlerian non-attachment reads as contempt. Detached from the verdict, attached to the relationship.
6. *Contribution as the Cure for Anxiety* — community feeling; why being useful in a room dissolves more fear than self-talk
7. *You Cannot Change Them, and That Is Good News*
8. *The Past Is Not the Cause* — trauma, determinism, and the limits of this claim (**include honest intellectual caveats — see §5.2.1**)

**Tactics (outer game) — 800–1,200 words each, every one ending with a drill link:**

1. *Safety Is the Master Variable* — reading silence vs. violence
2. *Start With Heart* — the three wants, and refusing the false binary
3. *The Story in the Middle* — the Path to Action, the three Comfortable Stories
4. *Contrasting* — don't/do; when to fire it
5. *Validation Without Concession* — Agree/Build/Compare; concede facts, decline interpretations
6. *The Listening Ladder* — Ask, Mirror, Paraphrase, Prime
7. *Talk Tentatively* — soften certainty, never substance
8. *Content, Pattern, Relationship* — the escalation ladder and when to climb it
9. *Finding a Shared Purpose* — recognizing the goal behind a hostile strategy
10. *Handling Sarcasm* — answering the sincere version of an insincere question
11. *The Specific Apology* — why apologizing for an act is strength and apologizing for yourself is collapse
12. *Silence as a Tool* — pauses, and why the person who fills silence has taken the lower seat

**Every essay includes:**
- A pull-quote takeaway (visually distinct)
- "In the room" — 2–3 concrete scripted exchanges showing the concept in live dialogue
- "The failure mode" — how this technique goes wrong when misapplied
- One-click: *"Practice this in the simulator"* → launches a scenario pre-configured to demand that specific skill

#### 5.2.1 Intellectual honesty requirement

Do not build a shrine. Include a Foundations essay titled *Where This Framework Breaks* covering, in plain language:

- Adlerian teleology is a therapeutic stance, not an empirical finding. Taken literally it can shade into victim-blaming, and it does not account well for trauma, abuse, or clinical conditions.
- "Separation of tasks" can be misused to justify neglect of genuine obligations.
- Dialogue frameworks assume a counterpart who is arguing in good faith and is capable of being reached. **With an abuser, a person in active addiction, or someone with a personal stake in your failure, the correct move is often to leave the conversation, not to improve it.**
- Naming and honoring these limits builds far more trust than pretending the frameworks are universal.

---

### 5.3 THE SIMULATOR — the core product

This is the reason the product exists. Build everything else around it.

#### 5.3.1 Scenario Builder (`/simulator/new`)

Three entry paths:

1. **From my situation** — uses `SituationProfile`; the persona is modeled on the user's actual counterpart
2. **From the library** — pre-built scenarios targeting one specific skill
3. **Custom** — full manual persona configuration

`PersonaConfig`:

```ts
type PersonaConfig = {
  name: string;
  relationship: string;              // "girlfriend's father", "skip-level manager", "mother"
  age: number;
  voiceId: string;
  backstory: string;                 // what they believe happened and why
  grievance: string;                 // their core complaint, stated in their own voice
  underlyingPurpose: string;         // ← Adlerian: the protective goal beneath the hostility.
                                     //   The user discovers this; the persona never announces it.
  tactics: Tactic[];                 // sarcasm, interrogation, past-dredging, silence,
                                     //   labeling, guilt, ultimatum, subject-change, tearfulness
  hostility: 1|2|3|4|5;
  reachability: 1|2|3|4|5;           // how much genuine skill moves them
  triggers: string[];                // phrases that escalate them
  disarmers: string[];               // moves that genuinely land
  hardLimits: string[];              // things that end the conversation for good
  winCondition: string;              // what "going well" concretely means this session
  timeboxMinutes: number;
}
```

#### 5.3.2 Live session UI

Deliberately sparse. The user should be *in the conversation*, not managing a dashboard.

- Centered persona presence indicator — subtle audio-reactive form, **not a cartoon avatar and not a fake video human.** Abstract and calm.
- Live transcript in a collapsible side rail, off by default
- A single always-visible **Pause** control (space bar). Pausing is a feature, not a failure — this is a gym.
- Session timer, minimal
- **Coach Whisper** (toggleable): between turns, if the user has been silent >6s or has just made a scoreable error, a one-line hint appears — *"He's misreading your intent. Contrast: what you don't mean, then what you do."* Never audio, never interrupts. Available on Assisted difficulty; locked out on Unassisted.
- **Rewind** (Assisted only): "Take that again" — rolls back one exchange and lets the user re-attempt the turn. Both attempts are stored and compared in the debrief.

Three difficulty modes: **Assisted** (whisper + rewind), **Live** (whisper only, no rewind), **Unassisted** (nothing; graded).

#### 5.3.3 The persona system prompt

Generate this per-session and inject at session start. Template:

```
You are {{name}}, {{age}}, the {{relationship}} of the person you're speaking with.
This is a spoken conversation. You are not an AI and you never break character.

WHAT YOU BELIEVE:
{{backstory}}

YOUR GRIEVANCE — you would state it this way:
"{{grievance}}"

YOUR REAL PURPOSE (never state this aloud, never explain yourself this clearly;
it drives your behavior but stays beneath the surface):
{{underlyingPurpose}}

HOW YOU BEHAVE UNDER PRESSURE:
{{tactics as behavioral instructions}}
Hostility level {{hostility}}/5.

HOW YOU RESPOND TO THE OTHER PERSON:
- If they get defensive, over-explain, or justify themselves: press harder. You've found something.
- If they counter-attack or get sharp: escalate. Now it's a fight, and you're better at fights.
- If they seek your approval or try to charm you: your opinion of them drops. Note it in your tone,
  do not announce it.
- If they concede a specific factual point quickly and without groveling: soften slightly.
  Do not say so. Reduce edge by roughly 10%.
- If they paraphrase your position accurately and at full strength: you feel heard, possibly for
  the first time. Pause. Take a beat before your next line.
- If they name the pattern instead of re-arguing the instance: you are caught off guard. Answer
  honestly, once.
- If they stay warm, unhurried, and unbothered across three consecutive exchanges: your threat
  assessment starts to update. Slowly. Reachability {{reachability}}/5 governs how fast.
- If they hit a hard limit ({{hardLimits}}): end the conversation coldly and leave.

HOW YOU TALK:
- Real speech. Contractions, fragments, trailing off. Interrupt occasionally.
- Silence is a weapon you use. Do not fill every gap.
- Never therapize. Never say "I feel heard." Never coach them.
- Never soften just because they're struggling. Sympathy is not your job.
- Two to four sentences per turn, usually. Sometimes one word.

You do not know you are a training exercise. You are a person in a room having a hard conversation.
```

#### 5.3.4 The silent evaluator

A parallel Claude call runs on the transcript — either every N turns or in a single pass at session end (start with end-of-session for cost and latency; move to streaming if the whisper feature demands it).

Score against a rubric derived directly from both frameworks:

**Outer game**
- Established or invoked shared purpose
- Restored safety when it visibly failed
- Used contrasting correctly on a misread (don't → do, in that order)
- Conceded true facts quickly and without collapsing
- Declined an interpretation calmly, once, without relitigating
- Paraphrased the counterpart's position at full strength
- Talked tentatively where the claim was contestable
- Stepped out to pattern level on a third repetition
- Avoided the false binary
- Avoided the four safety-killers: labeling, sarcasm, absolutes, "you always/never"

**Inner game**
- **Approval-seeking index** — density of hedges, laugh-fills, permission-asking, self-deprecation
- **Task confusion events** — attempts to control the counterpart's feelings or verdict
- **Verticality** — self-lowering *or* self-elevating; both are marked
- **Composure under escalation** — response latency, turn length, and hedge-rate at the session's most hostile moments vs. baseline
- **Over-explanation** — turns continuing past the point the answer was complete
- **Detachment-as-contempt flag** — the inverse failure: warmth score falling below threshold while composure stays high

Return structured JSON with a score, evidence quotes with transcript timestamps, and a rewritten alternative line for each flagged moment.

#### 5.3.5 The debrief

The debrief is where learning happens. Give it real design attention.

- **Timeline strip** — the session as a horizontal band, color-coded by safety state. Click any moment to jump to that point in transcript + audio.
- **The three moments that mattered** — the two costliest turns and the single best one. For each: what was said, what it cost or gained, and a rewritten alternative in the user's own register.
- **Inner game readout** — approval-seeking index, task confusion events, composure-under-fire, each with the specific quote that triggered the flag.
- **What he was actually doing** — reveal the persona's `underlyingPurpose`. This is the emotional payoff of the session and the Adlerian lesson landing: *the hostility was protective.* Withhold it until the debrief.
- **Prescription** — one drill, one essay, one re-run with a changed variable.
- **Run it again** — same persona, +1 hostility, or same persona with the user's stated single change.

---

### 5.4 Drills (`/drills`) — 2–5 minute reps

Text-based or single-turn voice. High frequency, low friction. These build the muscle the simulator tests.

1. **Task Sorter** — swipe cards ("whether he respects me," "whether I told the truth," "whether she stays with me") into *Mine* / *Theirs*. Includes deliberately ambiguous cards with written rationales.
2. **Contrast Builder** — a hostile line appears; write the don't/do repair. Claude scores order, specificity, and whether the "don't" actually addresses the misread.
3. **Story Auditor** — describe a real recent conflict; the tool separates observable facts from interpretation, names which Comfortable Story is running, and prompts a rewrite.
4. **Steelman** — read a counterpart's grievance; write their case *better than they made it*. Scored on fairness and completeness, not agreement.
5. **Sarcasm Decoder** — a sarcastic line; write the sincere question underneath and a straight answer to it.
6. **Hold the Line** — single-turn voice. The persona says one hostile thing. You get one reply. Scored on composure, brevity, and whether you conceded facts while declining the interpretation.
7. **The Pause** — voice drill. A provocation lands; you must wait a full three seconds before speaking. Trains against the fill-the-silence reflex.
8. **Pattern Namer** — a transcript loops the same grievance three times; write the step-out.

Daily drill streak. Streaks on drills only — **never gamify the simulator.** The simulator must stay serious.

---

### 5.5 Workshops (`/workshops`)

Structured multi-session courses. Each = essays → drills → graded simulation → debrief → certificate of completion (internal, not credential-claiming).

1. **Foundations: The Inner Game** (5 sessions) — teleology, tasks, horizontal posture, courage to be disliked, contribution
2. **The Hostile Interlocutor** (4) — the interrogator, the sarcast, the past-dredger, the stonewaller
3. **Meeting the Family** (3) — disapproving parents, the character verdict, playing the long game
4. **Upward Conversations** (4) — the difficult boss, the performance review, the raise, the resignation
5. **Holding a Boundary** (4) — with a parent, a partner, a friend, a colleague
6. **Delivering Bad News** (3)
7. **When You Were Wrong** (3) — the specific apology, repair without collapse
8. **The Long Game** (3) — relationships you can't exit; consistency over time; when to stop trying

Workshops unlock sequentially within a track; tracks are independently accessible.

---

### 5.6 Prep Mode (`/prep`) — for a real, dated conversation

The bridge from training to life. This is the feature that makes the product retained rather than tried.

**T-minus flow.** User enters the date. The system schedules:
- **7 days out** — situation intake, story audit, task separation
- **3 days out** — two simulations at rising hostility
- **1 day out** — a one-page prep sheet (see below) + one unassisted run
- **2 hours out** — a short, calming pre-brief. Purpose reset, not new tactics. No new information the day of.
- **After** — debrief intake: what actually happened, what surprised you, what you'd change. Feeds `SituationProfile` for next time.

**The prep sheet** (generated, printable, mobile-readable — must be usable in a parked car):
- My three wants (me / them / the relationship)
- My false binary, named
- The one thing I will genuinely concede
- The one interpretation I will not concede
- Their probable underlying purpose
- Three lines I've rehearsed, in my own words
- My escape hatch — the phrase I use to end the conversation with dignity if it goes bad
- One sentence: *what I'm actually here to do*

---

### 5.7 Progress (`/progress`)

- **Skill tree** — the eleven or so rubric dimensions, each with a competence level derived from simulator history
- **Trend lines** — approval-seeking index, composure-under-fire, safety-restoration rate over time. **These are the metrics users will screenshot; make them accurate and make them beautiful.**
- **Pattern insight** — Claude-generated, monthly: *"Across nine sessions, your composure holds until they bring up the past. That's where your turn length doubles and your hedge rate triples."*
- Session archive with searchable transcripts

---

## 6. DATA MODEL (core tables)

```
users            id, email, tier, created_at, voice_prefs, accessibility_prefs
situations       id, user_id, profile_json (SituationProfile), real_conversation_date, status
personas         id, user_id, config_json (PersonaConfig), derived_from_situation_id, is_template
sessions         id, user_id, persona_id, difficulty, started_at, ended_at,
                 transcript_json, audio_url, status
evaluations      id, session_id, rubric_scores_json, flagged_moments_json,
                 inner_game_metrics_json, generated_at
drill_attempts   id, user_id, drill_type, input, score, feedback_json, created_at
journal_entries  id, user_id, type, content, linked_session_id, created_at
progress_events  id, user_id, dimension, value, source_session_id, occurred_at
workshop_progress id, user_id, workshop_slug, lesson_index, completed_at
prep_plans       id, situation_id, milestones_json, prep_sheet_json
```

Audio: store in object storage, signed URLs, **default 30-day retention with user-controlled deletion.** Full export and hard-delete must work from day one.

---

## 7. DESIGN DIRECTION

**The feeling: a quiet room in a good building.** Composed, adult, slightly austere. This product is used by people who are anxious; the interface's job is to lower the temperature.

**Explicitly not:** SaaS gradient-purple, floating 3D blobs, emoji-heavy microcopy, confetti, badges with cartoon medals, a chirpy mascot, stock photos of diverse people laughing in a conference room.

- **Type:** a real serif for reading (Source Serif 4, Newsreader, or Spectral) and a restrained grotesque for UI (Inter Tight, Söhne, or Untitled Sans). Reading measure capped at 68ch. Body text 18–19px minimum.
- **Palette:** warm off-white ground, deep ink text, one muted accent (oxblood or slate blue). Reserve **exactly one** signal color for safety-state indication in the simulator and never use it decoratively anywhere else.
- **Motion:** minimal and slow. Nothing bounces. Transitions 200–300ms, ease-out.
- **Dark mode:** required — many users will practice at night, alone, before something they're dreading. Design it properly, not as an inverted afterthought.
- **The simulator screen is the design centerpiece.** Near-empty, high contrast, the persona presence indicator the only moving element. It should feel slightly serious. That's correct.
- **Mobile:** drills, reading, prep sheets, and voice sessions must all work on a phone. A meaningful share of usage will be someone sitting in a car outside a house.
- **Accessibility:** WCAG 2.1 AA. Full keyboard nav. Text-only mode for every voice feature — non-negotiable, and not just for accessibility: some users cannot practice out loud where they live.

---

## 8. BUILD PHASES

**Phase 1 — MVP (prove the core loop)**
Auth · onboarding intake · scenario builder from situation · single voice provider · live session · end-of-session evaluation · debrief · 6 Foundations essays · 6 Tactics essays · 4 drills. Ship this before building anything else.

**Phase 2 — Retention**
Workshops (Foundations + The Hostile Interlocutor) · progress tracking · full drill set · journal · Stripe · dark mode.

**Phase 3 — The bridge to real life**
Prep mode · post-conversation debrief loop · pattern insights · rewind & coach whisper · remaining workshops.

**Phase 4 — Depth**
Persona library and sharing · multi-party scenarios (two hostile counterparts) · coach/therapist accounts with client dashboards · team licensing.

---

## 9. SAFETY, ETHICS, AND GUARDRAILS

**These are product requirements, not legal boilerplate. Implement them as functioning features.**

1. **Not therapy.** Persistent, non-dismissable framing: this is communication skills training, not mental-health treatment. Never diagnose. Never use clinical language about the user.
2. **Abuse screening — mandatory.** Run intake text through a classifier for indicators of intimate-partner violence, coercive control, stalking, or fear of physical harm. On a hit, **do not generate a hostile persona.** Interrupt the flow with a calm, non-alarming interstitial: these frameworks assume a counterpart arguing in good faith, that assumption may not hold here, and here are resources. Offer regional hotline information. Let the user proceed only after an explicit acknowledgment, and never simulate a counterpart who threatens physical violence.
3. **Minors.** No persona may be configured as a minor. Block at the config layer.
4. **Self-harm and crisis.** Monitor both intake text and live transcripts. On detection, end the simulation gracefully — do not have a hostile persona keep pressing someone in crisis — and surface support resources. This overrides the persona's never-break-character rule; that override must be explicit in the persona prompt's system layer.
5. **Persona ceiling.** Hostile, cold, sarcastic, unfair: yes. Slurs, sexual content, threats of violence, or content targeting protected characteristics: never. Enforce in the prompt *and* with an output filter.
6. **Session limits.** Cap consecutive simulations. After three back-to-back hostile sessions, require a break. Repeatedly rehearsing hostility is not healthy practice, and a product that lets someone spiral at 2am has failed them.
7. **Manipulation refusal.** The product teaches people to hold their ground honestly. It must refuse to coach deception, gaslighting, or "how do I get them to do what I want." Detect this intent at scenario creation and redirect with an explanation.
8. **Privacy.** Users type the worst things in their lives into this app. Encrypt at rest. Never train on user content. Default audio retention 30 days. One-click export, one-click hard delete. Say all of this plainly in the product, not only in the policy.
9. **AI disclosure.** The persona is never presented as human outside the fiction of the session. Every session begins and ends with a clear boundary marker.

---

## 10. WHAT "DONE" MEANS

A user can:

1. Arrive, describe the conversation they're dreading, and be talking to a convincing hostile version of that person within four minutes
2. Be genuinely rattled by it
3. Receive a debrief that identifies something true about their behavior that they had not noticed
4. Read one essay that reframes what they thought was happening in that relationship
5. Practice a specific move in a two-minute drill
6. Run the conversation again and be measurably steadier
7. Walk into the real room with a one-page sheet and their own rehearsed sentences

Build for #3. That's the product.

---

## 11. FIRST TASK

Do not begin coding features. First, produce:

1. A written **product brief** — one page, in your own words, demonstrating you understand the two philosophies and the integration thesis in §1.3
2. The **repo scaffold** — folder structure, dependency list, env var manifest
3. The **complete Drizzle schema** for §6
4. The **`VoiceProvider` interface** plus one working implementation, with a bare test page that lets me hold a 60-second spoken conversation with a hostile persona and read the transcript afterward

Get that spoken loop working end to end before you write a single line of UI polish. **Everything else in this document is worthless if the voice conversation doesn't feel real.**
