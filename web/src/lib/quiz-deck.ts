import { translate as tr } from "./locale-string";

// The Sex Quiz deck — the static set of desire cards each partner rates.
//
// The server only ever stores ratings keyed by `id`; everything human-facing
// (label, emoji, copy, role/edge flags) lives here on the client. Cards are
// listed in deal order: gentle first, edge last, so the quiz eases couples in.
//
// - role: true  -> the card shows a Give / Receive / Both choice. Every card
//   written in first person ("…on me", "make me…") needs it, otherwise the
//   partner who'd be doing it has no honest way to answer.
// - edge: true  -> "edge" card. Carries a consent line; a Pass on an edge card
//   can be filed to Limits, and edge cards sort to the end of the deck.
//
// Voice: explicit and direct. This is an adult app and the cards say exactly
// what they mean.
//
// Ids are permanent. Stored ratings are keyed by id, so rewording a card keeps
// its id; a card that is folded into another or dropped moves its id to
// RETIRED_QUIZ_CARD_IDS and that id is never used again.

export type QuizInterest = "pass" | "curious" | "into";
export type QuizRole = "give" | "receive" | "both";

// Bumped whenever cards are added. Partners who answered an older deck get a
// "rate the new cards" prompt instead of a full retake.
export const QUIZ_DECK_VERSION = 2;

export interface QuizCard {
  id: string;
  category: string;
  label: string;
  emoji: string;
  desc: string;
  role: boolean;
  edge: boolean;
}

export interface QuizCategory {
  id: string;
  title: string;
}

export const QUIZ_CATEGORIES: QuizCategory[] = [
  { id: "warmup", get title() { return tr("Warm-up & tease"); } },
  { id: "mouths", get title() { return tr("Mouths, hands & tits"); } },
  { id: "positions", get title() { return tr("Positions & places"); } },
  { id: "tempo", get title() { return tr("Tempo & energy"); } },
  { id: "power", get title() { return tr("Power play"); } },
  { id: "restraint", get title() { return tr("Restraint & sensation"); } },
  { id: "roleplay", get title() { return tr("Roleplay & games"); } },
  { id: "toys", get title() { return tr("Toys & props"); } },
  { id: "watch", get title() { return tr("Watching"); } },
  { id: "capture", get title() { return tr("Nudes, sexting & filming"); } },
  { id: "words", get title() { return tr("Dirty talk"); } },
  { id: "requests", get title() { return tr("Do this to me"); } },
  { id: "cumplay", get title() { return tr("Orgasms & cum"); } },
  { id: "anal", get title() { return tr("Anal"); } },
  { id: "others", get title() { return tr("Other people"); } },
  { id: "heavier", get title() { return tr("Heavier kink"); } },
];

export const QUIZ_DECK: QuizCard[] = [
  // Warm-up & tease
  { id: "makeouts", category: "warmup", get label() { return tr("Long, filthy makeouts"); }, emoji: "💋", get desc() { return tr("Kissing as the main event."); }, role: false, edge: false },
  { id: "massage", category: "warmup", get label() { return tr("Sensual massage that doesn't stay sensual"); }, emoji: "💆", get desc() { return tr("Oil, hands, and wherever they wander."); }, role: true, edge: false },
  { id: "striptease", category: "warmup", get label() { return tr("Striptease"); }, emoji: "🔥", get desc() { return tr("Undressing slowly while you watch."); }, role: true, edge: false },
  { id: "teasing", category: "warmup", get label() { return tr("Tease me until I beg"); }, emoji: "⏳", get desc() { return tr("Edging, stopping, starting again."); }, role: true, edge: false },
  { id: "shower", category: "warmup", get label() { return tr("Shower sex"); }, emoji: "🚿", get desc() { return tr("Wet, soapy, pressed against the tile."); }, role: false, edge: false },
  { id: "dryhump", category: "warmup", get label() { return tr("Grinding with clothes on"); }, emoji: "👖", get desc() { return tr("Dry humping until it's not enough."); }, role: false, edge: false },
  { id: "undresseachother", category: "warmup", get label() { return tr("Undress each other slowly"); }, emoji: "🎀", get desc() { return tr("One piece at a time."); }, role: true, edge: false },
  { id: "neckkissing", category: "warmup", get label() { return tr("Neck and ear kissing"); }, emoji: "👂", get desc() { return tr("The spots that make me melt."); }, role: true, edge: false },
  { id: "lingerie", category: "warmup", get label() { return tr("Lingerie reveal"); }, emoji: "🩲", get desc() { return tr("Dressed up to be torn off."); }, role: true, edge: false },
  { id: "stockings", category: "warmup", get label() { return tr("Stockings and heels on during sex"); }, emoji: "👠", get desc() { return tr("Keep them on."); }, role: true, edge: false },

  // Mouths, hands & tits
  { id: "oral", category: "mouths", get label() { return tr("Oral"); }, emoji: "👅", get desc() { return tr("Sucking cock or eating pussy."); }, role: true, edge: false },
  { id: "sixtynine", category: "mouths", label: "69", emoji: "😋", get desc() { return tr("Mouths on each other at once."); }, role: false, edge: false },
  { id: "handwork", category: "mouths", get label() { return tr("Handjob or fingering"); }, emoji: "✋", get desc() { return tr("Hands doing all the work."); }, role: true, edge: false },
  { id: "facesitting", category: "mouths", get label() { return tr("Face-sitting"); }, emoji: "🪑", get desc() { return tr("Sit on my face."); }, role: true, edge: false },
  { id: "mutualmasturbation", category: "mouths", get label() { return tr("Get ourselves off side by side"); }, emoji: "🤲", get desc() { return tr("Watching each other do it."); }, role: false, edge: false },
  { id: "wakemeup", category: "mouths", get label() { return tr("Wake me up with your mouth"); }, emoji: "🌙", get desc() { return tr("Oral before I'm even awake."); }, role: true, edge: false },
  { id: "eatmeoutshaking", category: "mouths", get label() { return tr("Eat me out until I'm shaking"); }, emoji: "💦", get desc() { return tr("Don't stop at the first one."); }, role: true, edge: false },
  { id: "mouthfingersher", category: "mouths", get label() { return tr("Tongue and fingers on me at once"); }, emoji: "👅", get desc() { return tr("Mouth and hands together."); }, role: true, edge: false },
  { id: "gspot", category: "mouths", get label() { return tr("Finger my G-spot"); }, emoji: "👆", get desc() { return tr("Come-hither until I lose it."); }, role: true, edge: false },
  { id: "ballplay", category: "mouths", get label() { return tr("Ball play"); }, emoji: "🍒", get desc() { return tr("Licking and sucking my balls."); }, role: true, edge: false },
  { id: "titfuck", category: "mouths", get label() { return tr("Fuck my tits"); }, emoji: "🍈", get desc() { return tr("Cock between them."); }, role: true, edge: false },
  { id: "nippleplay", category: "mouths", get label() { return tr("Nipple play"); }, emoji: "🌸", get desc() { return tr("Sucking, licking, pinching."); }, role: true, edge: false },

  // Positions & places
  { id: "newposition", category: "positions", get label() { return tr("Try a position we've never done"); }, emoji: "🤸", get desc() { return tr("Something new, tonight."); }, role: false, edge: false },
  { id: "frombehind", category: "positions", get label() { return tr("From behind"); }, emoji: "🍑", get desc() { return tr("Doggy, bent over the table, or face-down flat."); }, role: false, edge: false },
  { id: "ontop", category: "positions", get label() { return tr("Riding"); }, emoji: "🤠", get desc() { return tr("On top, facing me or facing away."); }, role: true, edge: false },
  { id: "standing", category: "positions", get label() { return tr("Against the wall"); }, emoji: "🧍", get desc() { return tr("Standing, or picked up and carried."); }, role: false, edge: false },
  { id: "deepmissionary", category: "positions", get label() { return tr("Deep missionary"); }, emoji: "😮‍💨", get desc() { return tr("Legs on shoulders, edge of the bed, as deep as it goes."); }, role: false, edge: false },
  { id: "spooning", category: "positions", get label() { return tr("Spooning sex"); }, emoji: "🥄", get desc() { return tr("On our sides, tangled up."); }, role: false, edge: false },
  { id: "lotus", category: "positions", get label() { return tr("Lotus"); }, emoji: "🧘", get desc() { return tr("Wrapped around each other, sitting up."); }, role: false, edge: false },
  { id: "piledriver", category: "positions", get label() { return tr("Pile driver"); }, emoji: "🤸", get desc() { return tr("Hips up, legs over my head."); }, role: false, edge: false },
  { id: "quickie", category: "positions", get label() { return tr("Quickie"); }, emoji: "⚡", get desc() { return tr("Fast, urgent, five minutes."); }, role: false, edge: false },
  { id: "morning", category: "positions", get label() { return tr("Morning sex"); }, emoji: "🌅", get desc() { return tr("Before we get out of bed."); }, role: false, edge: false },
  { id: "notbed", category: "positions", get label() { return tr("Anywhere but the bed"); }, emoji: "🛋️", get desc() { return tr("Couch, floor, kitchen counter."); }, role: false, edge: false },
  { id: "carsex", category: "positions", get label() { return tr("Car sex"); }, emoji: "🚗", get desc() { return tr("Cramped and steamy."); }, role: false, edge: false },
  { id: "outdoors", category: "positions", get label() { return tr("Outdoors"); }, emoji: "🌲", get desc() { return tr("Open air."); }, role: false, edge: false },
  { id: "hotel", category: "positions", get label() { return tr("A hotel night just to fuck"); }, emoji: "🏨", get desc() { return tr("Fresh sheets, no one next door we know."); }, role: false, edge: false },
  { id: "nopanties", category: "positions", get label() { return tr("No underwear when we go out"); }, emoji: "🤫", get desc() { return tr("A secret only you know about."); }, role: true, edge: false },
  { id: "semipublic", category: "positions", get label() { return tr("Somewhere we could get caught"); }, emoji: "🫣", get desc() { return tr("Semi-public, heart pounding."); }, role: false, edge: true },

  // Tempo & energy
  { id: "slow", category: "tempo", get label() { return tr("Slow and sensual"); }, emoji: "🐢", get desc() { return tr("Unhurried, drawn out."); }, role: false, edge: false },
  { id: "romantic", category: "tempo", get label() { return tr("Passionate, eyes-open sex"); }, emoji: "💞", get desc() { return tr("Candles, eye contact, feeling it."); }, role: false, edge: false },
  { id: "tantric", category: "tempo", get label() { return tr("Tantric"); }, emoji: "👁️", get desc() { return tr("Slow breath, locked eyes, hours."); }, role: false, edge: false },
  { id: "frantic", category: "tempo", get label() { return tr("Frantic, clothes half-on"); }, emoji: "🌪️", get desc() { return tr("Can't wait long enough to undress."); }, role: false, edge: false },
  { id: "lazysex", category: "tempo", get label() { return tr("Lazy, half-asleep sex"); }, emoji: "😴", get desc() { return tr("Barely moving."); }, role: false, edge: false },
  { id: "makeupsex", category: "tempo", get label() { return tr("Make-up sex"); }, emoji: "💢", get desc() { return tr("The heat right after a fight."); }, role: false, edge: false },
  { id: "allnighter", category: "tempo", get label() { return tr("All night"); }, emoji: "🌙", get desc() { return tr("No finish line."); }, role: false, edge: false },
  { id: "rough", category: "tempo", get label() { return tr("Rough, hard sex"); }, emoji: "🔥", get desc() { return tr("More force, less gentle."); }, role: true, edge: true },

  // Power play
  { id: "control", category: "power", get label() { return tr("Take control of me"); }, emoji: "🎚️", get desc() { return tr("One leads, one follows."); }, role: true, edge: false },
  { id: "orders", category: "power", get label() { return tr("Give me orders"); }, emoji: "🫡", get desc() { return tr("Tell me what to do and I do it."); }, role: true, edge: false },
  { id: "begging", category: "power", get label() { return tr("Make me beg for it"); }, emoji: "🙏", get desc() { return tr("Out loud, more than once."); }, role: true, edge: false },
  { id: "orgasmcontrol", category: "power", get label() { return tr("I only cum when you say"); }, emoji: "⏸️", get desc() { return tr("Orgasm control."); }, role: true, edge: false },
  { id: "brat", category: "power", get label() { return tr("Brat and tamer"); }, emoji: "😼", get desc() { return tr("Mouthing off until I get put in my place."); }, role: true, edge: false },
  { id: "worship", category: "power", get label() { return tr("Worship my body"); }, emoji: "🙇", get desc() { return tr("Every inch, on your knees."); }, role: true, edge: false },
  { id: "daddy-dynamic", category: "power", get label() { return tr("\"Daddy\" and \"good girl\" dynamic"); }, emoji: "👑", get desc() { return tr("Or \"good boy\". Either way round."); }, role: true, edge: false },
  { id: "pinned", category: "power", get label() { return tr("Pin me down and fuck me"); }, emoji: "✊", get desc() { return tr("Held in place."); }, role: true, edge: true },
  { id: "cnc-ravish", category: "power", get label() { return tr("Take me like I have no say"); }, emoji: "😈", get desc() { return tr("Consensual ravishment. The safeword is always real."); }, role: true, edge: true },
  { id: "freeuse", category: "power", get label() { return tr("Free use"); }, emoji: "🔓", get desc() { return tr("Use me whenever you want, within our rules."); }, role: true, edge: true },
  { id: "chastity", category: "power", get label() { return tr("Chastity, kept on edge"); }, emoji: "🔒", get desc() { return tr("Locked up or denied until you decide."); }, role: true, edge: true },

  // Restraint & sensation
  { id: "blindfold", category: "restraint", get label() { return tr("Blindfolded"); }, emoji: "🙈", get desc() { return tr("Sight gone, maybe sound too."); }, role: true, edge: false },
  { id: "hairpulling", category: "restraint", get label() { return tr("Hair pulling"); }, emoji: "💁", get desc() { return tr("A fistful while you fuck me."); }, role: true, edge: false },
  { id: "sensory", category: "restraint", get label() { return tr("Sensory teasing"); }, emoji: "🪶", get desc() { return tr("Feathers, nails, ice, silk."); }, role: true, edge: false },
  { id: "tickling", category: "restraint", get label() { return tr("Tickling"); }, emoji: "😆", get desc() { return tr("Squirming and helpless."); }, role: true, edge: false },
  { id: "footplay", category: "restraint", get label() { return tr("Foot play"); }, emoji: "🦶", get desc() { return tr("Worship, footjobs, all of it."); }, role: true, edge: false },
  { id: "bondage", category: "restraint", get label() { return tr("Tie me up"); }, emoji: "🪢", get desc() { return tr("Cuffs, rope, or tied to the bed."); }, role: true, edge: true },
  { id: "rope", category: "restraint", get label() { return tr("Proper rope bondage"); }, emoji: "🧵", get desc() { return tr("Shibari, slow and tight."); }, role: true, edge: true },
  { id: "spanking", category: "restraint", get label() { return tr("Spank me"); }, emoji: "🖐️", get desc() { return tr("Over your knee, or while I ride you."); }, role: true, edge: true },
  { id: "biting", category: "restraint", get label() { return tr("Biting and marking"); }, emoji: "🦷", get desc() { return tr("Teeth, hickeys, marks that last."); }, role: true, edge: true },
  { id: "temperature", category: "restraint", get label() { return tr("Wax or ice"); }, emoji: "🧊", get desc() { return tr("Heat and cold on skin."); }, role: true, edge: true },
  { id: "nippleclamps", category: "restraint", get label() { return tr("Nipple clamps"); }, emoji: "🗜️", get desc() { return tr("That bite of pressure."); }, role: true, edge: true },
  { id: "gagged", category: "restraint", get label() { return tr("Gag me"); }, emoji: "🤐", get desc() { return tr("A hand or a gag."); }, role: true, edge: true },
  { id: "breath", category: "restraint", get label() { return tr("Choking"); }, emoji: "🤏", get desc() { return tr("A hand on the sides of the throat, never the front. Never drunk."); }, role: true, edge: true },

  // Roleplay & games
  { id: "roleplay", category: "roleplay", get label() { return tr("Roleplay a scene"); }, emoji: "🎭", get desc() { return tr("Characters, a setup, a script."); }, role: false, edge: false },
  { id: "fantasyscene", category: "roleplay", get label() { return tr("Act out my specific fantasy"); }, emoji: "✨", get desc() { return tr("The one I replay."); }, role: true, edge: false },
  { id: "costumes", category: "roleplay", get label() { return tr("Costumes and uniforms"); }, emoji: "👗", get desc() { return tr("Dressed as someone else."); }, role: true, edge: false },
  { id: "pickup", category: "roleplay", get label() { return tr("Strangers"); }, emoji: "😏", get desc() { return tr("Pick me up at a bar like we've never met."); }, role: false, edge: false },
  { id: "rp-teacher", category: "roleplay", get label() { return tr("Teacher and student"); }, emoji: "🍎", get desc() { return tr("Stay after class."); }, role: true, edge: false },
  { id: "rp-boss", category: "roleplay", get label() { return tr("Boss and assistant"); }, emoji: "💼", get desc() { return tr("Office-hours power."); }, role: true, edge: false },
  { id: "rp-doctor", category: "roleplay", get label() { return tr("Doctor and patient"); }, emoji: "🩺", get desc() { return tr("A very thorough exam."); }, role: true, edge: false },
  { id: "rp-masseuse", category: "roleplay", get label() { return tr("Massage with a happy ending"); }, emoji: "💆", get desc() { return tr("Masseuse and client."); }, role: true, edge: false },
  { id: "rp-firsttime", category: "roleplay", get label() { return tr("Our first time again"); }, emoji: "💘", get desc() { return tr("Nervous and new."); }, role: false, edge: false },
  { id: "stripgame", category: "roleplay", get label() { return tr("Strip poker, sex dice, dirty dares"); }, emoji: "🎲", get desc() { return tr("Lose and get naked."); }, role: false, edge: false },
  { id: "roleplayother", category: "roleplay", get label() { return tr("Roleplay me with someone else"); }, emoji: "🎭", get desc() { return tr("Act out the story."); }, role: true, edge: true },
  { id: "petplay", category: "roleplay", get label() { return tr("Pet play"); }, emoji: "🐾", get desc() { return tr("Collar, leash, kitten or pup."); }, role: true, edge: true },

  // Toys & props
  { id: "vibrator", category: "toys", get label() { return tr("Vibrator"); }, emoji: "📳", get desc() { return tr("On me or on you."); }, role: true, edge: false },
  { id: "vibeduring", category: "toys", get label() { return tr("A vibrator on me while you fuck me"); }, emoji: "📳", get desc() { return tr("Both at once."); }, role: true, edge: false },
  { id: "wand", category: "toys", get label() { return tr("Wand"); }, emoji: "🪄", get desc() { return tr("The heavy-duty rumble."); }, role: true, edge: false },
  { id: "suctiontoy", category: "toys", get label() { return tr("Clit sucker"); }, emoji: "🌬️", get desc() { return tr("Hands-free air-pulse toy."); }, role: true, edge: false },
  { id: "dildo", category: "toys", get label() { return tr("Dildo"); }, emoji: "🍆", get desc() { return tr("Fuck me with it."); }, role: true, edge: false },
  { id: "stroker", category: "toys", get label() { return tr("Stroker or sleeve"); }, emoji: "🧴", get desc() { return tr("A toy for my cock."); }, role: true, edge: false },
  { id: "cockring", category: "toys", get label() { return tr("Cock ring"); }, emoji: "💍", get desc() { return tr("Harder, for longer."); }, role: true, edge: false },
  { id: "remotetoy", category: "toys", get label() { return tr("Remote-control toy"); }, emoji: "🎮", get desc() { return tr("You hold the app, maybe in public."); }, role: true, edge: false },
  { id: "newtoy", category: "toys", get label() { return tr("Buy a new toy together"); }, emoji: "🎁", get desc() { return tr("Something neither of us has tried."); }, role: false, edge: false },
  { id: "lube", category: "toys", get label() { return tr("Lube, warming gels, massage oil"); }, emoji: "💧", get desc() { return tr("Slick everything."); }, role: false, edge: false },
  { id: "sexpillow", category: "toys", get label() { return tr("Wedge, pillow, or sex swing"); }, emoji: "📐", get desc() { return tr("Better angles."); }, role: false, edge: false },
  { id: "foodplay", category: "toys", get label() { return tr("Food play"); }, emoji: "🍯", get desc() { return tr("Whipped cream, honey, licked off."); }, role: true, edge: false },
  { id: "impacttoy", category: "toys", get label() { return tr("Paddle, crop, or flogger"); }, emoji: "🪵", get desc() { return tr("A real impact tool."); }, role: true, edge: true },

  // Watching
  { id: "mirrors", category: "watch", get label() { return tr("Fuck in front of a mirror"); }, emoji: "🪞", get desc() { return tr("Watch us."); }, role: false, edge: false },
  { id: "lightson", category: "watch", get label() { return tr("Lights all the way on"); }, emoji: "💡", get desc() { return tr("Fully seen."); }, role: false, edge: false },
  { id: "watchporn", category: "watch", get label() { return tr("Watch porn together"); }, emoji: "📺", get desc() { return tr("Put it on and copy it."); }, role: false, edge: false },
  { id: "erotica", category: "watch", get label() { return tr("Audio porn or erotica, read out loud"); }, emoji: "🎧", get desc() { return tr("Filthy words in our ears."); }, role: false, edge: false },
  { id: "recreatescene", category: "watch", get label() { return tr("Recreate a porn scene"); }, emoji: "🎥", get desc() { return tr("One we both liked."); }, role: false, edge: false },
  { id: "lapdance", category: "watch", get label() { return tr("Lap dance"); }, emoji: "💃", get desc() { return tr("You sit still, I perform."); }, role: true, edge: false },

  // Nudes, sexting & filming
  { id: "sexting", category: "capture", get label() { return tr("Send nudes, clips, and voice notes"); }, emoji: "📱", get desc() { return tr("Wherever we are."); }, role: true, edge: false },
  { id: "videosex", category: "capture", get label() { return tr("Video sex when we're apart"); }, emoji: "📞", get desc() { return tr("Camera on, both of us."); }, role: false, edge: false },
  { id: "boudoir", category: "capture", get label() { return tr("A filthy photo shoot"); }, emoji: "📸", get desc() { return tr("Styled, posed, explicit."); }, role: true, edge: false },
  { id: "film", category: "capture", get label() { return tr("Film us fucking"); }, emoji: "📹", get desc() { return tr("Kept in the encrypted Vault."); }, role: false, edge: false },
  { id: "cumoncamera", category: "capture", get label() { return tr("Cum on camera"); }, emoji: "🎥", get desc() { return tr("Film it or snap it right after."); }, role: true, edge: true },

  // Dirty talk
  { id: "dirtytalk", category: "words", get label() { return tr("Dirty talk while you fuck me"); }, emoji: "🗣️", get desc() { return tr("In my ear, narrating everything."); }, role: true, edge: false },
  { id: "praise", category: "words", get label() { return tr("Praise me"); }, emoji: "🥰", get desc() { return tr("Tell me how good I am."); }, role: true, edge: false },
  { id: "instructme", category: "words", get label() { return tr("Tell me exactly what to do"); }, emoji: "🗣️", get desc() { return tr("Step by step."); }, role: true, edge: false },
  { id: "saywhatyouwant", category: "words", get label() { return tr("Say what you want out loud"); }, emoji: "💭", get desc() { return tr("Name it in the moment."); }, role: false, edge: false },
  { id: "tellmewet", category: "words", get label() { return tr("Tell me how wet or hard you are for me"); }, emoji: "💬", get desc() { return tr("Out loud, in detail."); }, role: true, edge: false },
  { id: "tellmecum", category: "words", get label() { return tr("Tell me when you're about to cum"); }, emoji: "💬", get desc() { return tr("Warn me."); }, role: true, edge: false },
  { id: "beloud", category: "words", get label() { return tr("Be loud, let me hear you"); }, emoji: "🔊", get desc() { return tr("No holding back."); }, role: true, edge: false },
  { id: "stayquiet", category: "words", get label() { return tr("Stay quiet so we don't get caught"); }, emoji: "🤫", get desc() { return tr("Hand over the mouth."); }, role: false, edge: false },
  { id: "tellpictured", category: "words", get label() { return tr("Tell me what you think about when you get yourself off"); }, emoji: "💭", get desc() { return tr("Your last solo fantasy."); }, role: true, edge: false },
  { id: "breedingtalk", category: "words", get label() { return tr("\"Breed me\" and \"fill me up\" talk"); }, emoji: "🤰", get desc() { return tr("The fantasy, out loud."); }, role: true, edge: true },

  // Do this to me
  { id: "kissworkdown", category: "requests", get label() { return tr("Kiss me, then work your way down"); }, emoji: "💋", get desc() { return tr("Lips down my body."); }, role: true, edge: false },
  { id: "lookupblow", category: "requests", get label() { return tr("Look up at me while you suck my cock"); }, emoji: "👀", get desc() { return tr("Eyes on me the whole time."); }, role: true, edge: false },
  { id: "strokeandsuck", category: "requests", get label() { return tr("Stroke and suck at the same time"); }, emoji: "🤤", get desc() { return tr("Mouth and hand together."); }, role: true, edge: false },
  { id: "playwhileblow", category: "requests", get label() { return tr("Play with yourself while you suck me"); }, emoji: "🫦", get desc() { return tr("Turned on while you do it."); }, role: true, edge: false },
  { id: "praisemycock", category: "requests", get label() { return tr("Tell me how much you love my cock or pussy while your mouth's on it"); }, emoji: "🗣️", get desc() { return tr("Worship it out loud."); }, role: true, edge: false },
  { id: "spitonit", category: "requests", get label() { return tr("Spit on it"); }, emoji: "💦", get desc() { return tr("Messy and wet."); }, role: true, edge: false },
  { id: "kissinside", category: "requests", get label() { return tr("Kiss me while you're inside me"); }, emoji: "💞", get desc() { return tr("Mouths together, deep."); }, role: true, edge: false },
  { id: "clitwhilefuck", category: "requests", get label() { return tr("Rub my clit while you fuck me"); }, emoji: "👆", get desc() { return tr("Fingers and hips at once."); }, role: true, edge: false },
  { id: "slowdeepkiss", category: "requests", get label() { return tr("Slow and deep while we make out"); }, emoji: "🐢", get desc() { return tr("Unhurried, mouths locked."); }, role: false, edge: false },
  { id: "biteneckgrind", category: "requests", get label() { return tr("Bite my neck while you grind into me"); }, emoji: "🦷", get desc() { return tr("Teeth on my neck."); }, role: true, edge: false },
  { id: "handthroatfuck", category: "requests", get label() { return tr("Hand on my throat while you fuck me"); }, emoji: "🤏", get desc() { return tr("Held just right."); }, role: true, edge: true },
  { id: "keepgoingafter", category: "requests", get label() { return tr("Keep fucking me after you cum"); }, emoji: "🔁", get desc() { return tr("Don't stop."); }, role: true, edge: true },

  // Orgasms & cum
  { id: "finishtogether", category: "cumplay", get label() { return tr("Cum at the same time"); }, emoji: "🎆", get desc() { return tr("Timed together."); }, role: false, edge: false },
  { id: "hercumfirst", category: "cumplay", get label() { return tr("Make me cum first"); }, emoji: "💦", get desc() { return tr("My orgasm before yours."); }, role: true, edge: false },
  { id: "hercummore", category: "cumplay", get label() { return tr("Make me cum more than once"); }, emoji: "💦", get desc() { return tr("Don't stop at one."); }, role: true, edge: false },
  { id: "roundtwo", category: "cumplay", get label() { return tr("Round two right after"); }, emoji: "🔁", get desc() { return tr("Go again."); }, role: false, edge: false },
  { id: "squirting", category: "cumplay", get label() { return tr("Make me squirt"); }, emoji: "💦", get desc() { return tr("Soak the sheets."); }, role: true, edge: true },
  { id: "overstimher", category: "cumplay", get label() { return tr("Overstimulate me past the edge"); }, emoji: "💥", get desc() { return tr("Keep going after I cum."); }, role: true, edge: true },
  { id: "ruinedorgasm", category: "cumplay", get label() { return tr("Ruin my orgasm"); }, emoji: "🚫", get desc() { return tr("Pushed over, then stopped cold."); }, role: true, edge: true },
  { id: "facial", category: "cumplay", get label() { return tr("Facial"); }, emoji: "💦", get desc() { return tr("Cum on my face."); }, role: true, edge: true },
  { id: "cumonbody", category: "cumplay", get label() { return tr("Cum on me wherever I want it"); }, emoji: "💦", get desc() { return tr("Tits, ass, stomach, back."); }, role: true, edge: true },
  { id: "cuminmouth", category: "cumplay", get label() { return tr("Cum in my mouth"); }, emoji: "👄", get desc() { return tr("Swallow it, or hold it and show you."); }, role: true, edge: true },
  { id: "creampie", category: "cumplay", get label() { return tr("Creampie"); }, emoji: "🍯", get desc() { return tr("Cum inside me."); }, role: true, edge: true },
  { id: "cumplay", category: "cumplay", get label() { return tr("Play with the cum after"); }, emoji: "💧", get desc() { return tr("Rub it in, lick it up."); }, role: true, edge: true },

  // Anal
  { id: "analfingering", category: "anal", get label() { return tr("A finger in my ass"); }, emoji: "🫳", get desc() { return tr("Slow, during everything else."); }, role: true, edge: true },
  { id: "rimming", category: "anal", get label() { return tr("Rimming"); }, emoji: "👅", get desc() { return tr("Tongue on my ass."); }, role: true, edge: true },
  { id: "buttplug", category: "anal", get label() { return tr("Butt plug or beads"); }, emoji: "🔌", get desc() { return tr("In while we fuck."); }, role: true, edge: true },
  { id: "analtraining", category: "anal", get label() { return tr("Work up to anal slowly"); }, emoji: "📈", get desc() { return tr("Toys first, over weeks."); }, role: true, edge: true },
  { id: "analsex", category: "anal", get label() { return tr("Anal sex"); }, emoji: "🍑", get desc() { return tr("Fuck my ass."); }, role: true, edge: true },
  { id: "prostate", category: "anal", get label() { return tr("Prostate play"); }, emoji: "👆", get desc() { return tr("Fingers or a toy on the P-spot."); }, role: true, edge: true },
  { id: "pegging", category: "anal", get label() { return tr("Pegging"); }, emoji: "🍆", get desc() { return tr("Strap-on."); }, role: true, edge: true },

  // Other people
  { id: "othersfantasytalk", category: "others", get label() { return tr("Talk about fucking other people"); }, emoji: "💭", get desc() { return tr("Fantasy only, out loud."); }, role: false, edge: true },
  { id: "threesome-mfm", category: "others", get label() { return tr("Threesome with another man"); }, emoji: "👥", get desc() { return tr("MFM."); }, role: false, edge: true },
  { id: "threesome-ffm", category: "others", get label() { return tr("Threesome with another woman"); }, emoji: "👥", get desc() { return tr("FFM."); }, role: false, edge: true },
  { id: "group", category: "others", get label() { return tr("Group sex"); }, emoji: "🫂", get desc() { return tr("Four or more."); }, role: false, edge: true },
  { id: "softswap", category: "others", get label() { return tr("Soft swap"); }, emoji: "🤝", get desc() { return tr("Play with another couple, no full sex."); }, role: false, edge: true },
  { id: "swap", category: "others", get label() { return tr("Full swap"); }, emoji: "🔄", get desc() { return tr("Swinging with another couple."); }, role: false, edge: true },
  { id: "watchpartner", category: "others", get label() { return tr("Watch you fuck someone else"); }, emoji: "👁️", get desc() { return tr("Or be watched doing it."); }, role: true, edge: true },
  { id: "lifestyleclub", category: "others", get label() { return tr("Go to a sex club or party"); }, emoji: "🎉", get desc() { return tr("See the scene together."); }, role: false, edge: true },
  { id: "postvideos", category: "others", get label() { return tr("Post our videos online"); }, emoji: "📲", get desc() { return tr("Strangers watching us."); }, role: false, edge: true },

  // Heavier kink
  { id: "deepthroat", category: "heavier", get label() { return tr("Deepthroat and throat fucking"); }, emoji: "😮", get desc() { return tr("Gagging on it."); }, role: true, edge: true },
  { id: "spitting", category: "heavier", get label() { return tr("Spitting"); }, emoji: "💧", get desc() { return tr("In my mouth or on my face."); }, role: true, edge: true },
  { id: "degradation", category: "heavier", get label() { return tr("Degradation and dirty names"); }, emoji: "😈", get desc() { return tr("Slut, whore, whatever gets me off."); }, role: true, edge: true },
  { id: "humiliation", category: "heavier", get label() { return tr("Humiliation play"); }, emoji: "🥵", get desc() { return tr("Embarrassment as a turn-on."); }, role: true, edge: true },
  { id: "doublepen", category: "heavier", get label() { return tr("Double penetration"); }, emoji: "✌️", get desc() { return tr("Two at once, toy or person."); }, role: true, edge: true },
  { id: "fisting", category: "heavier", get label() { return tr("Fisting"); }, emoji: "✊", get desc() { return tr("Slow, lots of prep."); }, role: true, edge: true },
  { id: "watersports", category: "heavier", get label() { return tr("Piss play"); }, emoji: "💛", get desc() { return tr("Golden showers."); }, role: true, edge: true },
  { id: "feminization", category: "heavier", get label() { return tr("Feminization or sissy play"); }, emoji: "💄", get desc() { return tr("Dressed up and played as the other."); }, role: true, edge: true },
];

// Folded into another card or dropped. Never reuse these ids: stored ratings
// under them would silently attach to the new card.
export const RETIRED_QUIZ_CARD_IDS: readonly string[] = [
  "handedge", "overknee", "slapassride", "sensorydep", "tiedtobed",
  "sendnude", "dirtyvideo", "photos", "watcheachother", "filmcumming",
  "photoaftercum", "cumselfie", "dirtytalkfuck", "talkmethrough",
  "cuminmouthshow", "fantasyonly", "fantasyother", "imaginemeother",
  "forbidden", "rp-stranger", "standingbent", "bentovertable", "prone",
  "legsonshoulders", "edgeofbed", "carried", "sideentry", "reversecowgirl",
  "aftercare", "tellmehard", "tellgoodtaste",
];

export const QUIZ_CARD_BY_ID: Record<string, QuizCard> = Object.fromEntries(
  QUIZ_DECK.map((card) => [card.id, card]),
);

export function categoryTitle(id: string): string {
  return QUIZ_CATEGORIES.find((c) => c.id === id)?.title || "";
}

// Cards in the current deck this person hasn't rated yet: new cards added
// since they last played. Retired ids in their ratings are ignored.
export function unratedQuizCards(ratings: Record<string, unknown> | null | undefined): QuizCard[] {
  const rated = ratings || {};
  return QUIZ_DECK.filter((card) => !(card.id in rated));
}

// Ratings minus any retired or unknown ids, so a resubmit doesn't carry dead
// cards forward.
export function activeQuizRatings<T>(ratings: Record<string, T> | null | undefined): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [id, rating] of Object.entries(ratings || {})) {
    if (QUIZ_CARD_BY_ID[id]) out[id] = rating;
  }
  return out;
}

export interface QuizCategoryOverlap {
  category: string;
  title: string;
  matches: number;
  curious: number;
}

// Where your overlap clusters, busiest category first. Built only from what the
// reveal already shares (matches and curious-together), never from passes.
export function quizOverlapByCategory(
  matches: ReadonlyArray<{ cardId: string }>,
  curiousTogether: ReadonlyArray<{ cardId: string }>,
): QuizCategoryOverlap[] {
  const counts = new Map<string, { matches: number; curious: number }>();
  const bump = (cardId: string, field: "matches" | "curious") => {
    const card = QUIZ_CARD_BY_ID[cardId];
    if (!card) return;
    const entry = counts.get(card.category) || { matches: 0, curious: 0 };
    entry[field] += 1;
    counts.set(card.category, entry);
  };
  matches.forEach((m) => bump(m.cardId, "matches"));
  curiousTogether.forEach((c) => bump(c.cardId, "curious"));
  return QUIZ_CATEGORIES
    .filter((category) => counts.has(category.id))
    .map((category) => ({ category: category.id, title: category.title, ...counts.get(category.id)! }))
    .sort((a, b) => (b.matches + b.curious) - (a.matches + a.curious) || b.matches - a.matches);
}

// One-tap "propose this": deep-link to the Ask composer pre-noted with a card, so
// a quiz match / curious item turns straight into an Ask. Shared by the quiz
// reveal and the Sexboard "what you're both into" strip.
export function proposeHref(label: string): string {
  return `/ask?note=${encodeURIComponent(tr("From our Sex Quiz: {label}", { label }))}`;
}
