# Register: who is across the table

## Why this document exists

An audit of the original 71 `inTheRoom` exchanges in `src/content/essays/`
found that effectively all of them were set in one register: a partner's
parents, a move, Sundays, Christmas, a flat, a phone call that did not happen.
There were no workplace exchanges and no commercial ones. The five a keyword
scan flagged as workplace were false positives on the phrase "big deal".

That mattered because the tactics track teaches general-purpose moves — safety,
contrasting, purpose-finding, the listening ladder — and then instantiated
every one of them in a single domestic scenario. A reader preparing for a
skip-level conversation or one with a business partner was shown a move that is
correct in principle and, delivered as written, wrong in their room. "I've been
dreading it for a fortnight" is the right sentence to say to your mother and
the wrong one to say to a co-founder in a dispute over equity.

The failure was not that the moves are wrong. It is that **surface form is not
portable across registers, and the library was written as though it were.**

### Current state

`register` is a required field on `Exchange`, so an untagged exchange does not
compile. Every essay that has exchanges shows the move in at least two
registers, which is the point: a tactic shown once is a script, a tactic shown
twice is a move.

| Register | Exchanges | Share |
| --- | --- | --- |
| `partners-father` | 47 | 52% |
| `partner` | 12 | 13% |
| `parent` | 11 | 12% |
| `sibling` | 9 | 10% |
| `skip-level` | 8 | 9% |
| `friend` | 3 | 3% |
| `business-partner` | 1 | 1% |

91 exchanges across 27 essays; 0 single-register essays. **90% interpersonal,
10% workplace**, which is the split the product itself implies: one of five
workshops is upward, the intake placeholder reads "My girlfriend's father", and
the voice-matching table in `src/lib/onboarding` recognises mother, wife,
girlfriend, sister, daughter, aunt and grandmother and no professional role at
all.

A first pass at this rebalancing over-corrected — sixteen of twenty new
exchanges were written as workplace scenes, which made a library about family
read like a management course. The rule that came out of it: **new exchanges
default to interpersonal.** Reach for `skip-level` only where the power gap is
the actual lesson, and `business-partner` only where equal power plus a
contract is the lesson. Neither is a persona the product ships.

## The model

### The two conditions (what does not change)

Patterson, Grenny, McMillan and Switzler's account of a crucial conversation
rests on two conditions that must hold for dialogue to continue at all:

- **Mutual Purpose** — the other person perceives you are working toward a
  common outcome and that you care about their goals, interests and values.
- **Mutual Respect** — the other person perceives you regard them as a peer in
  standing, whatever the disagreement.

When either fails, people move to **silence** (masking, sarcasm, avoiding,
withdrawing) or **violence** (controlling, labelling, attacking). Content is
never the repair; safety is. This is register-independent. Every exchange in
the library must satisfy it.

### The three variables (what does change)

Brown and Levinson model the weight of a face-threatening act — which is what
every hard conversation is made of — as:

> **W(x) = D(S,H) + P(H,S) + R(x)**

- **D** — social *distance* between speaker and hearer.
- **P** — the hearer's *power* over the speaker.
- **R** — the culturally ranked *imposition* of this particular ask.

Higher W demands more redress. Redress has a direction, and the direction is
the part that is usually got wrong:

- **Positive politeness** attends to the other's need to be liked and included
  — warmth, solidarity, disclosure, informality, "we".
- **Negative politeness** attends to the other's need not to be imposed on —
  hedging, deference, indirectness, giving them an exit, "if it's useful".

**Low D wants positive politeness. High P wants negative politeness.** These
are different axes, which is why a single "correct" reply cannot exist. Hedging
at your mother reads as coldness or evasion. Warm self-disclosure at a
skip-level manager reads as a boundary violation. The same words fail in
opposite directions.

### Where the other frameworks apply

- **Stone, Patton and Heen** — every difficult conversation is three at once:
  *What Happened*, *Feelings*, and *Identity* ("what does this say about who I
  am"). The identity conversation is loudest where the relationship is
  permanent and the role is contested: family, in-laws, long partnerships. It
  is quietest in commercial disputes, where identity is not on the table and
  pretending it is reads as manipulation.
- **Gottman** — criticism, contempt, defensiveness and stonewalling; softened
  start-up; repair attempts. This is a model of *intimate* conflict and its
  findings are load-bearing for partners and family. Contempt is the single
  strongest predictor of dissolution. It transfers to workplaces as a
  description of damage, but softened start-up and repair are intimacy moves —
  they lose their meaning between counterparties who can simply leave.

## Register profiles

The counterparts the product actually ships (`src/lib/persona/library.ts`) plus
the two the library does not yet cover.

### Partner's father — high D, high P, permanent

Raymond. You barely know him and he holds a verdict on you that you cannot
appeal, cannot escape, and will keep meeting at Christmas for thirty years.

- **Redress:** negative politeness dominant. Hedge the *interpretation*, never
  the fact. Give him exits. Do not close doors — you have to walk back through
  them.
- **Identity conversation is loud.** He is not arguing about geography; he is
  arguing about whether he is being written out.
- **Forbidden:** bald-on-record refusals with no redress. "It's the one I've
  got" and "You'll believe it or you won't" are technically composed and read
  as contempt, because at high D there is no accumulated goodwill to signal
  that you do not mean them that way.
- **Time horizon:** decades. A won argument is a lost decade.

### Skip-level manager — high P, high D, professional, exit-able

Denise. Real authority, little relationship, and a structural asymmetry that
does not disappear because the conversation is going well.

- **Redress:** negative politeness, but *brief*. Deference is expressed as
  economy — you do not spend her time. Long emotional preamble is the
  imposition here.
- **Identity conversation is quiet and must stay quiet.** Keep it to interests
  and facts.
- **Fisher and Ury's separation applies hardest here:** positions vs interests,
  and know your alternative before you walk in.
- **Forbidden:** disclosure of dread, appeals to the relationship, "I'd rather
  do this than have us like this at Christmas". There is no Christmas.

### Your mother — D near zero, contested P, permanent, no exit

Margaret. Total history, no distance, and a power relation that formally
inverted at some point without either party agreeing when.

- **Redress:** positive politeness. Hedging reads as evasion because she can
  hear it. Directness *is* the respect.
- **Gottman applies in full.** Softened start-up. Repair attempts matter more
  than avoiding rupture.
- **Identity conversation is loudest of all** — for both of you.
- **Forbidden:** the professional register. Clean, boundaried, technique-shaped
  language at someone who has known you since birth reads as a wall, and she
  will say so.

### Your sister — D zero, P equal, shared history, permanent

The register with the longest memory and the least deference, and the one most
conversations about an ageing parent actually happen in. Equal standing, total
history, no exit, and both of you keeping a tally.

- **Redress:** low. She has the receipts. A careful sentence sounds like a
  lawyer, and a partial concession will be recognised as a partial one.
- **The count is your strongest instrument.** "That's the third one since
  Christmas" lands here in a way it would not with a parent, because she is
  keeping a count too and yours being accurate is what makes it answerable.
- **Identity conversation is loud** and specifically about fairness — who did
  the driving, who got the credit, who gets a vote.
- **Forbidden:** hedging, and the professional register. Also apology as a
  substitute for concession: she is usually not asking to be apologised to,
  she is asking to be believed about an asymmetry.

### Business partner / co-founder — D low-moderate, P roughly equal, high R

Rare in the library by design — one exchange, in *Finding a Shared Purpose*,
where interests-versus-positions is the whole lesson. Not a persona the product
ships. Use only when equal power plus a contract is the actual teaching point.

- **Redress:** *low*, and this is the counter-intuitive one. Equal power and
  low distance mean the weightiest thing you can do is be ambiguous. Explicit,
  documented, unhedged.
- **Identity conversation is quiet; interests are everything.** Positions vs
  interests, BATNA, and a written record.
- **Warmth is real but is not the instrument.** You can like each other and
  still need the term sheet to say what it says.
- **Forbidden:** the family register. Emotional disclosure where a number
  belongs is how partnerships end up in arbitration. "I've been dreading this"
  is true and irrelevant; "here is what I need and here is what happens if we
  can't get there" is the move.

### Romantic partner — D near zero, P equal, permanent by choice

- **Redress:** positive politeness, high warmth, low technique.
- **Gottman is the primary frame,** not Crucial Conversations. Softened
  start-up, repair attempts, and the Four Horsemen as the failure taxonomy.
- **Forbidden:** anything that reads as managed. Visible technique is itself a
  breach of intimacy — being handled is the injury.

## One move, four registers

Contrasting — the *don't/do* that separates what you are not saying from what
you are — is the clearest illustration that the move survives and the wording
does not.

**Partner's father** (high D, high P — hedge the reading, keep the door open):
> "No — I'm not saying you drove her away, and I don't think that. What I'm
> saying is she chose it, and I know that's worse in some ways, and I don't
> know what to do with that either."

**Skip-level manager** (high P — brief, interests, no emotional draw):
> "I'm not raising this to relitigate the reorg, and I'm not asking you to
> reverse it. I'm flagging that the coverage gap it left is going to surface as
> a missed date in Q3, and I'd rather you heard that from me now than in
> October."

**Mother** (D zero — direct, warm, unhedged):
> "I'm not saying you did it on purpose, Mum. I'm saying it hurt, and I've been
> carrying it around for a month instead of telling you, which is worse."

**Sister** (equal P, no distance, high R — explicit, no cushioning):
> "I'm not saying that, and I'm not asking to take anything over. What I'm
> saying is neither of us has seen the account since March, and I want us both
> on it by the end of the month."

The structure is identical in all four: negate the misreading, then state the
position, in that order, without a "but". Everything else — length, warmth,
hedging, disclosure, whether feelings appear at all — is set by D, P and R.

## Rules for writing exchanges

1. **Name the counterpart.** Every exchange carries a `register`. An exchange
   whose counterpart is unspecified is one whose surface form cannot be judged.
2. **Vary the register across an essay.** A tactic shown once is a script; a
   tactic shown in two registers is a move. Where an essay has three exchanges,
   at least two registers.
3. **Check the last line for a closed door.** The most common failure in this
   library is a final line that is composed, correct, and terminal. At low D
   that is intimacy; at high D it is contempt. If the exchange ends on a
   refusal, the register had better be one where a refusal is affordable.
4. **Fact flat, interpretation hedged.** Register changes how much you hedge
   the reading. It never licenses hedging the fact.
5. **No technique visible in intimate registers.** If the line would work as a
   template, it is wrong for a partner or a parent.
6. **The failure examples get registers too.** Half the pedagogical weight is
   in showing the right move delivered in the wrong register.

## Sources

- Patterson, Grenny, McMillan, Switzler, *Crucial Conversations* — safety, the
  two conditions, silence/violence, STATE, AMPP, CRIB, Contrasting, CPR.
- Stone, Patton, Heen, *Difficult Conversations* — the three conversations,
  contribution vs blame.
- Brown, Levinson, *Politeness: Some Universals in Language Usage* — face,
  FTAs, the weightiness variables, positive/negative politeness.
- Gottman — the Four Horsemen, softened start-up, repair attempts.
- Fisher, Ury, *Getting to Yes* — positions vs interests, BATNA.

Ideas and frameworks are not copyrightable and no source prose appears here or
in the library; see the note at the top of `src/content/essays/types.ts`.
