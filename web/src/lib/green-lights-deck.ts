import { translate as tr } from "./locale-string";

// Green Lights — the comfort & agreements questionnaire deck.
//
// Sibling to the Sex Quiz, but a different axis: not "does this turn me on"
// but "where do we stand on this." Answered double-blind; nothing reveals until
// both finish, then it shows where you AGREE (green lights + agreed limits) and
// the OPPOSITES — where you differ — as a "talk about these" list.
//
// ANSWER SCALES. Not every question is a yes/no. A statement forces the wrong
// frame on a preference ("quick or long?") or a want ("more often?"). So each
// card declares a `scale`, and the runner renders that scale's own buttons:
//
//   comfort — I'm good / Depends / No        (partner does X / a scenario)
//   agree   — Agree / It depends / Disagree   (a principle about how you operate)
//   want    — Yes, want this / Open to it / I'm good without  (more of something)
//   matters — A lot / Somewhat / Not really   (how much it matters to you)
//   prefer  — pole A / Either way / pole B     (this-vs-that, per-question poles)
//   cadence — frequency picker                 (reveal shows the gap, not a verdict)
//
// Option order is meaningful: index 0 is the most positive/yes pole, the last
// index the most negative/no pole (for `prefer`, the two ends are just opposite
// leanings, neither "good" nor "bad"). The reveal engine works on those
// positions, so it never hardcodes "good"/"no". Everything human-facing lives
// here; the server only stores opaque value ids keyed by card id.
//
// - heavy: true -> emotionally heavier (openness / cheating-adjacent); rendered
//   with a "worth talking through" tone and grouped toward the end.
// - valence: "concern" -> the top option admits a worry or a brake ("I feel
//   pressure to orgasm"). Both picking it is shared ground worth naming, not a
//   green light, so the reveal files it separately. Both picking the bottom
//   option (no worry) IS a green light.
//
// Ids are permanent. Stored answers are keyed by id: rewording keeps the id,
// a changed scale is safe (the reveal skips values that aren't current
// options, and the card counts as unanswered), and a dropped card's id moves
// to RETIRED_GREEN_LIGHT_IDS.

// Bumped whenever cards are added or re-scaled. Partners who answered an older
// deck get an "answer the new questions" prompt instead of a full retake.
export const GREEN_LIGHT_DECK_VERSION = 3;

export type GreenLightScale = "comfort" | "agree" | "want" | "matters" | "prefer" | "cadence" | "words";

// Kept for back-compat: the comfort scale's value ids.
export type GreenLightValue = "good" | "depends" | "no";

export interface GreenLightOption {
  id: string;
  label: string;
}

export interface GreenLightCard {
  id: string;
  category: string;
  label: string;
  heavy: boolean;
  scale: GreenLightScale;
  valence?: "concern";
  // Inline options for per-question scales (prefer, cadence, words). For the
  // shared scales (comfort/agree/want/matters) options come from
  // SHARED_SCALE_OPTIONS.
  options?: GreenLightOption[];
  // Reveal only where you overlap: a mismatch or a pass is never shown, and
  // the server never even sends the partner's answer (green-lights.js
  // overlapOnlyPartnerAnswers, which keys on the "wd-" id prefix).
  overlapOnly?: boolean;
}

// Shared option sets — ordered most-positive → most-negative.
export const SHARED_SCALE_OPTIONS: Record<"comfort" | "agree" | "want" | "matters", GreenLightOption[]> = {
  comfort: [
    { id: "good", get label() { return tr("I'm good"); } },
    { id: "depends", get label() { return tr("Depends"); } },
    { id: "no", get label() { return tr("No"); } },
  ],
  agree: [
    { id: "agree", get label() { return tr("Agree"); } },
    { id: "depends", get label() { return tr("It depends"); } },
    { id: "disagree", get label() { return tr("Disagree"); } },
  ],
  want: [
    { id: "yes", get label() { return tr("Yes, want this"); } },
    { id: "open", get label() { return tr("Open to it"); } },
    { id: "good-without", get label() { return tr("I'm good without"); } },
  ],
  matters: [
    { id: "a-lot", get label() { return tr("A lot"); } },
    { id: "somewhat", get label() { return tr("Somewhat"); } },
    { id: "not-really", get label() { return tr("Not really"); } },
  ],
};

// Cadence (frequency) options, ordered low → high; the reveal measures the gap
// as the distance between picks.
export const CADENCE_FREQUENCY_OPTIONS: GreenLightOption[] = [
  { id: "whenever", get label() { return tr("When it happens"); } },
  { id: "monthly", get label() { return tr("A few times a month"); } },
  { id: "weekly", get label() { return tr("About weekly"); } },
  { id: "few-week", get label() { return tr("A few times a week"); } },
  { id: "daily", get label() { return tr("Most days"); } },
];

// Two-pole preference options (generic ids; per-card labels live on the card).
function prefer(poleA: string, poleB: string): GreenLightOption[] {
  return [
    { id: "a", get label() { return tr(poleA); } },
    { id: "either", get label() { return tr("Either way"); } },
    { id: "b", get label() { return tr(poleB); } },
  ];
}

// "Words I like" answers: a yes, or a pass that is never revealed. The ids
// ("yes" / "pass") are what the server's overlap filter checks.
function words(yesLabel: string): GreenLightOption[] {
  return [
    { id: "yes", get label() { return tr(yesLabel); } },
    { id: "pass", get label() { return tr("Pass"); } },
  ];
}
const CALL_ME = words("Yes, call me that");
const USE_IT = words("Yes, I'd love to");

export interface GreenLightCategory {
  id: string;
  title: string;
}

export const GREEN_LIGHT_CATEGORIES: GreenLightCategory[] = [
  { id: "amount", get title() { return tr("Amount & cadence"); } },
  { id: "pleasure", get title() { return tr("Pleasure & balance"); } },
  { id: "turnons", get title() { return tr("Turn-ons & turn-offs"); } },
  { id: "initiation", get title() { return tr("Initiation"); } },
  { id: "affection", get title() { return tr("Affection beyond sex"); } },
  { id: "talking", get title() { return tr("Talking about sex"); } },
  { id: "novelty", get title() { return tr("Novelty & growth"); } },
  { id: "confidence", get title() { return tr("Confidence & being desired"); } },
  { id: "solo", get title() { return tr("Solo & autonomy"); } },
  { id: "timing", get title() { return tr("Timing & life"); } },
  { id: "health", get title() { return tr("Health & care"); } },
  { id: "digital", get title() { return tr("Attention elsewhere"); } },
  { id: "trust", get title() { return tr("Telling & trust"); } },
  { id: "others", get title() { return tr("Physical with others"); } },
  { id: "sharing", get title() { return tr("Sharing & compersion"); } },
  { id: "words", get title() { return tr("Words I like"); } },
];

export const GREEN_LIGHT_DECK: GreenLightCard[] = [
  // Amount & cadence
  { id: "am-ideal-freq", category: "amount", get label() { return tr("Ideally, how often would we have sex?"); }, heavy: false, scale: "cadence", options: CADENCE_FREQUENCY_OPTIONS },
  { id: "am-happy", category: "amount", get label() { return tr("I'm happy with how often we have sex right now"); }, heavy: false, scale: "agree" },
  { id: "am-more", category: "amount", get label() { return tr("I'd like sex more often than we do"); }, heavy: false, scale: "want" },
  { id: "am-quality", category: "amount", get label() { return tr("Quality matters more to me than quantity"); }, heavy: false, scale: "agree" },
  { id: "am-dryspell", category: "amount", get label() { return tr("A dry spell doesn't mean something's wrong"); }, heavy: false, scale: "agree" },
  { id: "am-maintenance", category: "amount", get label() { return tr("Sex when I'm not fully in the mood, just to stay connected, is okay"); }, heavy: false, scale: "comfort" },
  { id: "am-schedule", category: "amount", get label() { return tr("Scheduling sex is okay"); }, heavy: false, scale: "comfort" },
  { id: "am-quickvslong", category: "amount", get label() { return tr("Quick & frequent, or long & occasional?"); }, heavy: false, scale: "prefer", options: prefer("Quick & frequent", "Long & occasional") },
  { id: "am-spontaneous", category: "amount", get label() { return tr("Spontaneous, or planned?"); }, heavy: false, scale: "prefer", options: prefer("Spontaneous", "Planned") },

  // Desire & libido — different drives are normal; a lower one isn't "broken"
  { id: "li-less-love", category: "amount", get label() { return tr("Wanting sex less often doesn't mean wanting you any less"); }, heavy: false, scale: "agree" },
  { id: "li-fluctuates", category: "amount", get label() { return tr("My drive rises and falls with stress, sleep, and life"); }, heavy: false, scale: "agree" },
  { id: "li-not-owed", category: "amount", get label() { return tr("Sex should never feel like something we owe each other"); }, heavy: false, scale: "agree" },

  // Her pleasure & balance
  { id: "pl-orgasm-equity", category: "pleasure", get label() { return tr("Both our orgasms matter equally"); }, heavy: false, scale: "agree" },
  { id: "pl-her-session", category: "pleasure", get label() { return tr("A whole session just on getting one of us off is fair game"); }, heavy: false, scale: "agree" },
  { id: "pl-buildup", category: "pleasure", get label() { return tr("I want more build-up before we get to penetration"); }, heavy: false, scale: "want" },
  { id: "pl-okay-nofinish", category: "pleasure", get label() { return tr("Not finishing sometimes is okay — sex is still good without it"); }, heavy: false, scale: "agree" },
  { id: "pl-pressure", category: "pleasure", get label() { return tr("I feel pressure to orgasm, or to make you orgasm"); }, heavy: false, scale: "agree", valence: "concern" },

  // Turn-ons & turn-offs — what switches desire on, and what slams the brakes
  { id: "tn-wanted", category: "turnons", get label() { return tr("Feeling wanted by you is my biggest turn-on"); }, heavy: false, scale: "agree" },
  { id: "tn-filthy-words", category: "turnons", get label() { return tr("Explicit, filthy words turn me on"); }, heavy: false, scale: "agree" },
  { id: "tn-unrushed", category: "turnons", get label() { return tr("I need to feel unrushed to get there"); }, heavy: false, scale: "agree" },
  { id: "tn-clean", category: "turnons", get label() { return tr("I need to feel clean before sex"); }, heavy: false, scale: "agree" },
  { id: "tn-mess", category: "turnons", get label() { return tr("A messy house or a long to-do list kills my mood"); }, heavy: false, scale: "agree", valence: "concern" },

  // Initiation
  { id: "in-initiate", category: "initiation", get label() { return tr("I'm comfortable being the one to initiate"); }, heavy: false, scale: "comfort" },
  { id: "in-wantmore", category: "initiation", get label() { return tr("I want my partner to initiate more"); }, heavy: false, scale: "want" },
  { id: "in-anytime", category: "initiation", get label() { return tr("Either of us can initiate anytime"); }, heavy: false, scale: "agree" },
  { id: "in-notonight", category: "initiation", get label() { return tr("\"Not tonight\" isn't rejection"); }, heavy: false, scale: "agree" },
  { id: "in-raincheck", category: "initiation", get label() { return tr("A rain check is fine, as long as it actually happens"); }, heavy: false, scale: "comfort" },
  { id: "in-how-initiated", category: "initiation", get label() { return tr("I most like being initiated with — a touch, or words?"); }, heavy: false, scale: "prefer", options: prefer("A touch", "Words") },

  // Affection beyond sex
  { id: "af-daily", category: "affection", get label() { return tr("Daily kissing & cuddling"); }, heavy: false, scale: "matters" },
  { id: "af-nonsexual", category: "affection", get label() { return tr("Non-sexual touch that doesn't have to lead to sex"); }, heavy: false, scale: "want" },
  { id: "af-sleep", category: "affection", get label() { return tr("Falling asleep tangled up"); }, heavy: false, scale: "want" },
  { id: "af-public", category: "affection", get label() { return tr("Affection in public"); }, heavy: false, scale: "comfort" },
  { id: "af-after", category: "affection", get label() { return tr("After sex: cuddle, or clean up and sleep?"); }, heavy: false, scale: "prefer", options: prefer("Cuddle", "Clean up and sleep") },

  // Talking about sex
  { id: "tk-inmoment", category: "talking", get label() { return tr("I'm comfortable saying what I want mid-sex"); }, heavy: false, scale: "comfort" },
  { id: "tk-feedback", category: "talking", get label() { return tr("More direction / feedback during"); }, heavy: false, scale: "want" },
  { id: "tk-laugh", category: "talking", get label() { return tr("We can laugh when it gets awkward"); }, heavy: false, scale: "agree" },
  { id: "tk-notworking", category: "talking", get label() { return tr("I can say what's not working without it becoming a fight"); }, heavy: false, scale: "agree" },
  { id: "tk-outside", category: "talking", get label() { return tr("Talking about sex outside the bedroom isn't weird"); }, heavy: false, scale: "comfort" },
  { id: "tk-embarrass", category: "talking", get label() { return tr("I'd share a fantasy even if it feels embarrassing to say"); }, heavy: false, scale: "want" },

  // Novelty & growth
  { id: "nv-new", category: "novelty", get label() { return tr("Keep trying new things together"); }, heavy: false, scale: "want" },
  { id: "nv-greatesthits", category: "novelty", get label() { return tr("I'm happy with our greatest hits — novelty optional"); }, heavy: false, scale: "agree" },
  { id: "nv-toys", category: "novelty", get label() { return tr("More toys / props in the mix"); }, heavy: false, scale: "want" },
  { id: "nv-trip", category: "novelty", get label() { return tr("A night or trip just for sex"); }, heavy: false, scale: "want" },
  { id: "nv-learn", category: "novelty", get label() { return tr("Learning together (porn, guides) to get better"); }, heavy: false, scale: "want" },
  { id: "nv-record", category: "novelty", get label() { return tr("Recording ourselves is fine — it stays with us"); }, heavy: false, scale: "comfort" },
  { id: "nv-power-dynamic", category: "novelty", get label() { return tr("I'm curious to explore a power dynamic — one leading, one following"); }, heavy: false, scale: "want" },
  { id: "nv-bdsm", category: "novelty", get label() { return tr("I'd like to try some light BDSM together (restraints, blindfold, impact)"); }, heavy: false, scale: "want" },
  { id: "nv-roleplay", category: "novelty", get label() { return tr("Open to acting out a roleplay or character together"); }, heavy: false, scale: "want" },

  // Confidence & being desired
  { id: "cf-lightson", category: "confidence", get label() { return tr("Lights on, fully seen, is fine"); }, heavy: false, scale: "comfort" },
  { id: "cf-reassure", category: "confidence", get label() { return tr("Reassurance when I feel self-conscious"); }, heavy: false, scale: "want" },
  { id: "cf-praise", category: "confidence", get label() { return tr("Praise during sex"); }, heavy: false, scale: "matters" },
  { id: "cf-wanted", category: "confidence", get label() { return tr("Feeling wanted, not just available"); }, heavy: false, scale: "matters" },
  { id: "cf-bodyconscious", category: "confidence", get label() { return tr("I sometimes feel self-conscious about my body during sex"); }, heavy: false, scale: "agree", valence: "concern" },
  { id: "cf-bodychange", category: "confidence", get label() { return tr("My body has changed and I'm still getting used to it in bed"); }, heavy: false, scale: "agree", valence: "concern" },

  // Solo & autonomy
  { id: "sl-masturbate", category: "solo", get label() { return tr("My partner masturbating whenever"); }, heavy: false, scale: "comfort" },
  { id: "sl-porn", category: "solo", get label() { return tr("My partner watching porn"); }, heavy: false, scale: "comfort" },
  { id: "sl-toys", category: "solo", get label() { return tr("My partner using toys solo"); }, heavy: false, scale: "comfort" },
  { id: "sl-fantasize", category: "solo", get label() { return tr("My partner getting off thinking about someone else"); }, heavy: false, scale: "comfort" },
  { id: "sl-private", category: "solo", get label() { return tr("Keeping a few fantasies private"); }, heavy: false, scale: "comfort" },
  { id: "sl-show-howto", category: "solo", get label() { return tr("I'd show you exactly how I get myself off"); }, heavy: false, scale: "want" },
  // Solo pleasure is healthy — guilt-free, takes nothing from us
  { id: "sl-healthy", category: "solo", get label() { return tr("Masturbation is healthy and normal, even when we're happy and active"); }, heavy: false, scale: "agree" },
  // Getting off side by side — casual, no big deal, totally normal
  { id: "sl-sidebyside", category: "solo", get label() { return tr("Getting myself off next to you — while you read or scroll — should be totally normal"); }, heavy: false, scale: "agree" },
  // Solo disclosure — a preference, never an obligation (pairs with "keep some private")
  { id: "sl-horny-reach", category: "solo", get label() { return tr("When I'm horny: reach for you first, or handle it solo?"); }, heavy: false, scale: "prefer", options: prefer("Reach for you", "Handle it solo") },
  { id: "sl-tell-after", category: "solo", get label() { return tr("After you get yourself off: tell me, or no need?"); }, heavy: false, scale: "prefer", options: prefer("Tell me", "No need") },
  { id: "sl-cam", category: "solo", get label() { return tr("My partner watching cam models or paying for OnlyFans"); }, heavy: false, scale: "comfort" },

  // Timing & life
  { id: "tm-drinking", category: "timing", get label() { return tr("Sex while drinking / a little high"); }, heavy: false, scale: "comfort" },
  { id: "tm-stressed", category: "timing", get label() { return tr("Sex when we're stressed or tired"); }, heavy: false, scale: "comfort" },
  { id: "tm-period", category: "timing", get label() { return tr("Period sex"); }, heavy: false, scale: "comfort" },
  { id: "tm-home", category: "timing", get label() { return tr("Sex with kids or roommates home"); }, heavy: false, scale: "comfort" },
  { id: "tm-apart", category: "timing", get label() { return tr("Keeping it going when we're apart (phone / video)"); }, heavy: false, scale: "want" },
  { id: "tm-morning", category: "timing", get label() { return tr("More in the mood: morning, or night?"); }, heavy: false, scale: "prefer", options: prefer("Morning", "Night") },
  { id: "tm-makeup", category: "timing", get label() { return tr("Make-up sex after a fight"); }, heavy: false, scale: "comfort" },
  { id: "tm-tension", category: "timing", get label() { return tr("I can't get in the mood when something's unresolved between us"); }, heavy: false, scale: "agree", valence: "concern" },

  // Health & care
  { id: "hl-protection", category: "health", get label() { return tr("We're aligned on protection / birth control"); }, heavy: false, scale: "agree" },
  { id: "hl-testing", category: "health", get label() { return tr("Regular STI testing matters to me"); }, heavy: true, scale: "agree" },
  { id: "hl-aftercare", category: "health", get label() { return tr("We check in and take care of each other after intense stuff"); }, heavy: false, scale: "agree" },
  { id: "hl-safeword", category: "health", get label() { return tr("We have a safeword"); }, heavy: false, scale: "agree" },
  { id: "hl-safeword-stops", category: "health", get label() { return tr("When the safeword is said, everything stops. No questions."); }, heavy: false, scale: "agree" },
  { id: "hl-stopanytime", category: "health", get label() { return tr("Either of us can stop mid-sex for any reason, no hurt feelings"); }, heavy: false, scale: "agree" },
  { id: "hl-hurts-stop", category: "health", get label() { return tr("If something hurts, I'll say so right away"); }, heavy: false, scale: "agree" },
  { id: "hl-meds", category: "health", get label() { return tr("If my drive drops because of health or meds, I'll tell you"); }, heavy: false, scale: "agree" },
  { id: "hl-showered", category: "health", get label() { return tr("Freshly showered, or come-as-you-are?"); }, heavy: false, scale: "prefer", options: prefer("Freshly showered", "Come-as-you-are") },
  { id: "hl-grooming", category: "health", get label() { return tr("We're aligned on grooming / shaving preferences"); }, heavy: false, scale: "agree" },
  { id: "hl-lube", category: "health", get label() { return tr("Reaching for lube is normal, not a sign anything's wrong"); }, heavy: false, scale: "agree" },

  // Eyes on others
  { id: "ey-attractive", category: "digital", get label() { return tr("My partner finding others attractive — and saying so"); }, heavy: false, scale: "comfort" },
  { id: "ey-flirt", category: "digital", get label() { return tr("My partner harmlessly flirting"); }, heavy: false, scale: "comfort" },
  { id: "ey-closefriend", category: "digital", get label() { return tr("A close friendship with someone they're attracted to"); }, heavy: false, scale: "comfort" },

  // Digital
  { id: "dg-sext", category: "digital", get label() { return tr("My partner sexting or trading nudes with someone else"); }, heavy: true, scale: "comfort" },
  { id: "dg-ex", category: "digital", get label() { return tr("My partner texting an ex"); }, heavy: false, scale: "comfort" },
  { id: "dg-apps", category: "digital", get label() { return tr("My partner on dating apps \"just to look\""); }, heavy: true, scale: "comfort" },
  { id: "dg-onlyfans", category: "digital", get label() { return tr("An OnlyFans / posting content"); }, heavy: true, scale: "comfort" },
  { id: "dg-ourvids", category: "digital", get label() { return tr("Our videos only ever staying between us"); }, heavy: false, scale: "agree" },
  { id: "dg-phones", category: "digital", get label() { return tr("Phones: kept private, or open to each other?"); }, heavy: false, scale: "prefer", options: prefer("Kept private", "Open to each other") },

  // Telling & trust
  { id: "tr-tellbefore", category: "trust", get label() { return tr("Tell me before anything happens with someone else"); }, heavy: false, scale: "agree" },
  { id: "tr-dadt", category: "trust", get label() { return tr("I'd rather not know the details (don't ask, don't tell)"); }, heavy: true, scale: "agree" },
  { id: "tr-honesty", category: "trust", get label() { return tr("Full honesty even when it's hard"); }, heavy: false, scale: "agree" },
  { id: "tr-jealousy", category: "trust", get label() { return tr("Jealousy is something we talk through, not bottle up"); }, heavy: false, scale: "agree" },
  { id: "tr-whitelie", category: "trust", get label() { return tr("A small white lie to spare feelings is okay"); }, heavy: false, scale: "agree" },
  { id: "tr-define-cheat", category: "trust", get label() { return tr("We've actually talked about what counts as cheating for us"); }, heavy: false, scale: "agree" },
  { id: "tr-friends", category: "trust", get label() { return tr("What we do in bed stays between us, not our friends"); }, heavy: false, scale: "agree" },
  { id: "tr-pastpartners", category: "trust", get label() { return tr("Talking about past partners is fine"); }, heavy: false, scale: "comfort" },
  { id: "tr-emotional-affair", category: "trust", get label() { return tr("An emotional affair would hurt me as much as a physical one"); }, heavy: false, scale: "agree" },

  // Physical with others
  { id: "ot-kiss", category: "others", get label() { return tr("My partner kissing someone else"); }, heavy: true, scale: "comfort" },
  { id: "ot-sex-noemo", category: "others", get label() { return tr("Sex with someone else — no emotional connection"); }, heavy: true, scale: "comfort" },
  { id: "ot-sex-emo", category: "others", get label() { return tr("Sex with someone else — feelings allowed"); }, heavy: true, scale: "comfort" },
  { id: "ot-threesome", category: "others", get label() { return tr("A threesome we both choose"); }, heavy: true, scale: "comfort" },
  { id: "ot-open", category: "others", get label() { return tr("An open / non-monogamous arrangement"); }, heavy: true, scale: "comfort" },
  { id: "ot-watch", category: "others", get label() { return tr("Watching my partner with someone else"); }, heavy: true, scale: "comfort" },

  // Sharing & compersion (fantasy + taking joy in your partner's pleasure)
  { id: "sh-imagine-you", category: "sharing", get label() { return tr("I like imagining you with someone else, with no plan to act on it"); }, heavy: true, scale: "agree" },
  { id: "sh-stays-talk", category: "sharing", get label() { return tr("Fantasy talk about others stays just talk unless we both choose more"); }, heavy: true, scale: "agree" },
  { id: "sh-past-hot", category: "sharing", get label() { return tr("Hearing about a past experience of yours can be hot, not threatening"); }, heavy: true, scale: "agree" },
  { id: "sh-freepass-impact", category: "sharing", get label() { return tr("Sex with someone else — even a one-time free pass — would change things between us"); }, heavy: true, scale: "agree" },
  { id: "sh-together-only", category: "sharing", get label() { return tr("If we ever bring someone else in, it's only ever together — never apart"); }, heavy: true, scale: "agree" },
  { id: "sh-wish-experience", category: "sharing", get label() { return tr("Part of me wishes you could experience other people too"); }, heavy: true, scale: "want" },
  { id: "sh-pleasure-mine", category: "sharing", get label() { return tr("Your pleasure turns me on as much as my own"); }, heavy: false, scale: "agree" },
  { id: "sh-pleasure-others", category: "sharing", get label() { return tr("Your pleasure — even with someone else — would turn me on more than make me jealous"); }, heavy: true, scale: "agree" },
  { id: "sh-watch-me", category: "sharing", get label() { return tr("The thought of you watching me with someone else turns me on"); }, heavy: true, scale: "agree" },
  // Compersion, the gentle end — taking joy in your partner's own (solo) pleasure
  // What they picture while solo (you / others)

  // Words I like — affectionate, then explicit, then dominant/submissive.
  // Each person picks the words for themselves; only shared yeses ever show.
  // Self-chosen labels are the version that can feel empowering rather than
  // demeaning (Galinsky et al. 2013), so nothing here is applied by default.
  { id: "wd-call-baby", category: "words", get label() { return tr("Being called “baby”"); }, heavy: false, scale: "words", options: CALL_ME, overlapOnly: true },
  { id: "wd-call-gorgeous", category: "words", get label() { return tr("Being called “gorgeous”"); }, heavy: false, scale: "words", options: CALL_ME, overlapOnly: true },
  { id: "wd-call-dirty", category: "words", get label() { return tr("Being called “dirty” or “filthy”"); }, heavy: false, scale: "words", options: CALL_ME, overlapOnly: true },
  { id: "wd-call-slut", category: "words", get label() { return tr("Being called a “slut”"); }, heavy: false, scale: "words", options: CALL_ME, overlapOnly: true },
  { id: "wd-call-good", category: "words", get label() { return tr("Being called a “good girl” or “good boy”"); }, heavy: false, scale: "words", options: CALL_ME, overlapOnly: true },
  { id: "wd-call-mine", category: "words", get label() { return tr("Being told “you're mine”"); }, heavy: false, scale: "words", options: CALL_ME, overlapOnly: true },
  { id: "wd-call-toy", category: "words", get label() { return tr("Being called your “toy”"); }, heavy: false, scale: "words", options: CALL_ME, overlapOnly: true },
  { id: "wd-use-praise", category: "words", get label() { return tr("Telling you how good you feel, in detail"); }, heavy: false, scale: "words", options: USE_IT, overlapOnly: true },
  { id: "wd-use-explicit", category: "words", get label() { return tr("Saying the explicit words out loud"); }, heavy: false, scale: "words", options: USE_IT, overlapOnly: true },
  { id: "wd-use-beg", category: "words", get label() { return tr("Begging you for it"); }, heavy: false, scale: "words", options: USE_IT, overlapOnly: true },
  { id: "wd-use-names", category: "words", get label() { return tr("Calling you dirty names in bed"); }, heavy: false, scale: "words", options: USE_IT, overlapOnly: true },
  { id: "wd-use-orders", category: "words", get label() { return tr("Telling you exactly what to do"); }, heavy: false, scale: "words", options: USE_IT, overlapOnly: true },
];

export const GREEN_LIGHT_BY_ID: Record<string, GreenLightCard> = Object.fromEntries(
  GREEN_LIGHT_DECK.map((card) => [card.id, card]),
);

// Dropped or folded cards. Never reuse these ids.
export const RETIRED_GREEN_LIGHT_IDS: readonly string[] = ["sl-no-need-tell", "in-no-warmth"];

// Cards this person has no usable answer for: never answered, or answered
// under an older scale whose value is no longer one of the card's options.
export function unansweredGreenLightCards(answers: Record<string, { value: string } | undefined> | null | undefined): GreenLightCard[] {
  const given = answers || {};
  return GREEN_LIGHT_DECK.filter((card) => {
    const answer = given[card.id];
    return !answer || !optionsForCard(card).some((option) => option.id === answer.value);
  });
}

// Answers for current cards with current values only, so a resubmit drops
// retired cards and stale-scale values.
export function activeGreenLightAnswers<T extends { value: string }>(answers: Record<string, T> | null | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [id, answer] of Object.entries(answers || {})) {
    const card = GREEN_LIGHT_BY_ID[id];
    if (card && optionsForCard(card).some((option) => option.id === answer?.value)) out[id] = answer;
  }
  return out;
}

export function greenLightCategoryTitle(id: string): string {
  return GREEN_LIGHT_CATEGORIES.find((c) => c.id === id)?.title || "";
}

// The answer buttons for a card — inline options (prefer/cadence) or the shared
// set for its scale.
export function optionsForCard(card: GreenLightCard): GreenLightOption[] {
  if (card.options) return card.options;
  if (card.scale === "comfort" || card.scale === "agree" || card.scale === "want" || card.scale === "matters") {
    return SHARED_SCALE_OPTIONS[card.scale];
  }
  return [];
}

export function labelForCardValue(card: GreenLightCard, value: string): string {
  return optionsForCard(card).find((o) => o.id === value)?.label || value;
}

// Coloring signal for a button/answer. pos = top/positive (green), neg =
// bottom/negative (red), mid = the middle, pole = a `prefer`/`cadence` choice
// (neither good nor bad → neutral/accent).
export type GreenLightTone = "pos" | "mid" | "neg" | "pole";
export function valueTone(card: GreenLightCard, value: string): GreenLightTone {
  const opts = optionsForCard(card);
  const i = opts.findIndex((o) => o.id === value);
  if (card.scale === "prefer" || card.scale === "cadence") return i === 1 && card.scale === "prefer" ? "mid" : "pole";
  // A pass on a word is neutral, never a red "no".
  if (card.scale === "words") return i === 0 ? "pos" : "pole";
  if (i === 0) return "pos";
  if (i === opts.length - 1) return "neg";
  return "mid";
}

// Kept for back-compat (comfort scale only).
export const GREEN_LIGHT_VALUE_LABEL: Record<GreenLightValue, string> = {
  get good() { return tr("I'm good"); },
  get depends() { return tr("Depends"); },
  get no() { return tr("No"); },
};

// ---------- Reveal engine (runs client-side; the deck is the source of truth) ----------

export interface GreenLightAnswerLike {
  value: string;
  note?: string;
}
export interface GreenLightRevealItem {
  id: string;
  label: string;
  valueLabel: string;
  scale: GreenLightScale;
}
export interface GreenLightPairItem {
  id: string;
  label: string;
  scale: GreenLightScale;
  mine: { value: string; label: string; note?: string };
  partner: { value: string; label: string; note?: string };
}
export interface GreenLightTalkItem extends GreenLightPairItem {
  opener: string;
}
export interface GreenLightCadenceItem extends GreenLightPairItem {
  gap: number;
}
// No score and no per-topic tally: a "% on the same page" turns agreement
// into a benchmark, and "aligned/total" is a count of differences in disguise.
export interface GreenLightsReveal {
  greenLights: GreenLightRevealItem[];
  // Words I like: only the words you BOTH said yes to. Never mismatches.
  wordsShared: GreenLightRevealItem[];
  // Both admitted the same worry or brake: common ground to name out loud.
  sharedConcerns: GreenLightRevealItem[];
  agreedLimits: GreenLightRevealItem[];
  // Only populated when both partners opted in to compare (the server sends
  // differing answers only then).
  talk: GreenLightTalkItem[];
  cadence: GreenLightCadenceItem[];
}

// Green lights you could act on together: things you BOTH said you want more
// of. Statements about initiation, amount, confidence or openness are not
// something to send as an Ask, so they stay out.
const NON_ACTIONABLE_CATEGORIES = new Set(["amount", "initiation", "confidence", "sharing"]);
export function actionableGreenLights(items: GreenLightRevealItem[]): GreenLightRevealItem[] {
  return items.filter((item) => {
    const card = GREEN_LIGHT_BY_ID[item.id];
    return Boolean(card && card.scale === "want" && !card.heavy && !NON_ACTIONABLE_CATEGORIES.has(card.category));
  });
}

function gentleOpener(card: GreenLightCard, ia: number, ib: number): string {
  if (card.scale === "prefer") {
    return tr("You lean different ways here — share what each of you likes about your side. No wrong answer.");
  }
  const lo = Math.min(ia, ib);
  const hi = Math.max(ia, ib);
  if (lo === 0 && hi === 2) return tr("One of you is in, one's a clear no — start by asking what's behind the no, with zero pressure to land anywhere.");
  if (lo === 0 && hi === 1) return tr("Almost aligned — one's in, one's on the fence. Ask what would tip the maybe to a yes.");
  if (lo === 1 && hi === 2) return tr("One's out, one's on the fence — worth finding where the line is, and why.");
  if (lo === 1 && hi === 1) return tr("You're both somewhere in the middle — lay your conditions side by side and see if they meet.");
  return tr("Worth a gentle conversation — share the why behind each answer.");
}

export function computeGreenLightsReveal(
  mine: Record<string, GreenLightAnswerLike>,
  partner: Record<string, GreenLightAnswerLike>,
): GreenLightsReveal {
  const greenLights: GreenLightRevealItem[] = [];
  const sharedConcerns: GreenLightRevealItem[] = [];
  const agreedLimits: GreenLightRevealItem[] = [];
  const talk: GreenLightTalkItem[] = [];
  const cadence: GreenLightCadenceItem[] = [];
  const wordsShared: GreenLightRevealItem[] = [];

  for (const card of GREEN_LIGHT_DECK) {
    const a = mine[card.id];
    const b = partner[card.id];
    if (!a || !b) continue;
    const opts = optionsForCard(card);
    const ia = opts.findIndex((o) => o.id === a.value);
    const ib = opts.findIndex((o) => o.id === b.value);
    // Skip any answer that isn't a current option for the card's scale — e.g. a
    // value stored under the deck's PREVIOUS scale before a card was re-scaled.
    // It can't be compared, so it must never land in a bucket (a stale "good"
    // on an `agree` card would findIndex→-1 and leak the raw id to the UI).
    // Re-taking refreshes it.
    if (ia < 0 || ib < 0) continue;
    // Overlap-only cards stay out of every other bucket: a shared yes is all
    // they can ever say.
    if (card.overlapOnly) {
      if (a.value === "yes" && b.value === "yes") {
        wordsShared.push({ id: card.id, label: card.label, valueLabel: "", scale: card.scale });
      }
      continue;
    }
    const mineSide = { value: a.value, label: labelForCardValue(card, a.value), note: a.note };
    const partnerSide = { value: b.value, label: labelForCardValue(card, b.value), note: b.note };

    if (card.scale === "cadence") {
      cadence.push({
        id: card.id, label: card.label, scale: card.scale,
        mine: mineSide, partner: partnerSide,
        gap: ia >= 0 && ib >= 0 ? Math.abs(ia - ib) : 0,
      });
      continue;
    }

    const same = a.value === b.value;

    if (card.scale === "prefer") {
      if (same) {
        // Both lean the same way (or both "either") — on the same page.
        greenLights.push({ id: card.id, label: card.label, valueLabel: mineSide.label, scale: card.scale });
      } else {
        talk.push({ id: card.id, label: card.label, scale: card.scale, mine: mineSide, partner: partnerSide, opener: gentleOpener(card, ia, ib) });
      }
      continue;
    }

    // comfort / agree / want / matters — top = aligned-yes, bottom = shared-no.
    const last = opts.length - 1;
    if (card.valence === "concern") {
      if (ia === 0 && ib === 0) {
        sharedConcerns.push({ id: card.id, label: card.label, valueLabel: mineSide.label, scale: card.scale });
      } else if (ia === last && ib === last) {
        // Neither of you carries this worry: that's the green light.
        greenLights.push({ id: card.id, label: card.label, valueLabel: mineSide.label, scale: card.scale });
      } else {
        talk.push({ id: card.id, label: card.label, scale: card.scale, mine: mineSide, partner: partnerSide, opener: gentleOpener(card, ia, ib) });
      }
      continue;
    }
    if (ia === 0 && ib === 0) {
      greenLights.push({ id: card.id, label: card.label, valueLabel: mineSide.label, scale: card.scale });
    } else if (ia === last && ib === last) {
      agreedLimits.push({ id: card.id, label: card.label, valueLabel: mineSide.label, scale: card.scale });
    } else {
      talk.push({ id: card.id, label: card.label, scale: card.scale, mine: mineSide, partner: partnerSide, opener: gentleOpener(card, ia, ib) });
    }
  }

  return {
    greenLights,
    wordsShared,
    sharedConcerns,
    agreedLimits,
    talk,
    cadence,
  };
}
