// Builds and mechanically verifies data/clues.json from primary Guardian crossword metadata.
// Every clue is checked by verifyClue() before being written.

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  GUARDIAN_SYLLABUS_URL,
  type CorpusFile,
  type CuratedClue,
} from "../src/schema.ts";
import { verifyClue, verifyKnowledgeGraph } from "../src/verify.ts";

interface Meta {
  setter: CuratedClue["setter"];
  puzzleName: string;
  clueNumber: string;
  date: string;
  guardianUrl: string;
  clue: string;
  answer: string;
}

const metaPath = process.argv[2] ?? "picked_meta.json";
const rawMeta = JSON.parse(readFileSync(metaPath, "utf8")) as Record<string, Meta>;

function unescapeHtml(s: string): string {
  return s.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'");
}

function fromGuardian(
  key: string,
  extra: Omit<CuratedClue, "id" | "clue" | "answer" | "setter" | "puzzleName" | "clueNumber" | "date" | "guardianUrl">,
): CuratedClue {
  const m = rawMeta[key];
  if (!m) throw new Error(`Missing Guardian metadata for ${key}`);
  return {
    id: key.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    clue: unescapeHtml(m.clue),
    answer: m.answer,
    setter: m.setter,
    puzzleName: m.puzzleName,
    clueNumber: m.clueNumber,
    date: m.date,
    guardianUrl: m.guardianUrl,
    ...extra,
  };
}

const CLUES: CuratedClue[] = [
  // === 1. HIDDEN ANSWERS ===
  fromGuardian("Carpathian:EDGE:8a", {
    definition: "Limit",
    defPosition: "start",
    node: "hidden",
    difficulty: 1,
    surfaceJoy: "A crisp Quick Cryptic No. 1 opener — ignore the moralising phrase and scan the seams between words.",
    explanation: "Hidden ('in part') inside 'unwarrantED GEnerosity' → EDGE ('Limit').",
    parse: { op: "hidden", fodder: "unwarranted generosity", result: "EDGE", indicator: "in part" },
  }),
  fromGuardian("Picaroon:ARSON:1d", {
    definition: "Crime",
    defPosition: "start",
    node: "hidden",
    difficulty: 1,
    surfaceJoy: "Scandalous clerical surface from Picaroon — 'admitted by' quietly means 'contained inside'.",
    explanation: "Hidden ('admitted by') inside 'vicARS ONce' → ARSON ('Crime').",
    parse: { op: "hidden", fodder: "vicars once", result: "ARSON", indicator: "admitted by" },
  }),
  fromGuardian("Araucaria:LEONORA:18d", {
    definition: "Overture",
    defPosition: "start",
    node: "hidden",
    difficulty: 2,
    surfaceJoy: "Classic 1981 Araucaria magic: two giant historical names conceal Beethoven's overture right across the gap.",
    explanation: "Hidden ('for' / inside) across 'NapoLEON OR Alexander' → LEONORA (Beethoven's overture).",
    parse: { op: "hidden", fodder: "Napoleon or Alexander", result: "LEONORA", indicator: "for" },
  }),
  fromGuardian("Paul:CREDO:20d", {
    definition: "one could believe it",
    defPosition: "end",
    node: "hidden",
    difficulty: 2,
    surfaceJoy: "Paul cooks up garlic and red onion just to slip a Latin statement of belief under your nose.",
    explanation: "Hidden ('Taste of') inside 'garliC RED Onion' → CREDO ('one could believe it').",
    parse: { op: "hidden", fodder: "garlic, red onion", result: "CREDO", indicator: "Taste of" },
  }),
  fromGuardian("Puck:SYBIL:10a", {
    definition: "hotelier's wife",
    defPosition: "end",
    node: "hidden",
    difficulty: 2,
    surfaceJoy: "A Fawlty Towers nod from Puck — 'somewhat' signals a hidden substring.",
    explanation: "Hidden ('Somewhat') inside 'brasSY BILious' → SYBIL (Basil Fawlty's wife).",
    parse: { op: "hidden", fodder: "brassy, bilious", result: "SYBIL", indicator: "Somewhat" },
  }),
  fromGuardian("Boatman:EXTRA:17a", {
    definition: "more",
    defPosition: "end",
    node: "hidden",
    difficulty: 2,
    surfaceJoy: "Watch how the question mark hides the seam right between 'text' and 'Rather'.",
    explanation: "Hidden ('A piece of') inside 'tEXT RAther' → EXTRA ('more').",
    parse: { op: "hidden", fodder: "text? Rather", result: "EXTRA", indicator: "A piece of" },
  }),

  // === 2. DOUBLE DEFINITIONS ===
  fromGuardian("Picaroon:SWEDE:7a", {
    definition: "European / vegetable",
    defPosition: "both",
    node: "double-def",
    difficulty: 1,
    surfaceJoy: "Just two words — the purest possible Guardian double definition.",
    explanation: "Two straight definitions: a European (person from Sweden) and a root vegetable → SWEDE.",
    parse: { op: "double_def", def1: "European", def2: "vegetable", result: "SWEDE" },
  }),
  fromGuardian("Picaroon:PINES:18a", {
    definition: "Yearns for / trees",
    defPosition: "both",
    node: "double-def",
    difficulty: 1,
    surfaceJoy: "A poetic three-word miniature: a tree-lover's lament.",
    explanation: "Two definitions: 'Yearns for' (pines) and 'trees' (pines) → PINES.",
    parse: { op: "double_def", def1: "Yearns for", def2: "trees", result: "PINES" },
  }),
  fromGuardian("Brummie:CRIBBED:5a", {
    definition: "Was a cheat / put into a cot?",
    defPosition: "both",
    node: "double-def",
    difficulty: 2,
    surfaceJoy: "Brummie turns exam cheating into a nursery scene with one cheeky verb.",
    explanation: "Two definitions: 'Was a cheat' (copied/cribbed) and playfully 'put into a cot' (crib) → CRIBBED.",
    parse: { op: "double_def", def1: "Was a cheat", def2: "put into a cot?", result: "CRIBBED" },
  }),
  fromGuardian("Philistine:INSTANT:22a", {
    definition: "Second / coffee?",
    defPosition: "both",
    node: "double-def",
    difficulty: 2,
    surfaceJoy: "Two words that read like a café offer, hiding two unrelated meanings.",
    explanation: "Two definitions: a 'Second' (moment/instant) and a type of 'coffee' (instant) → INSTANT.",
    parse: { op: "double_def", def1: "Second", def2: "coffee?", result: "INSTANT" },
  }),
  fromGuardian("Nutmeg:DONS:8d", {
    definition: "Puts on robes / academics",
    defPosition: "both",
    node: "double-def",
    difficulty: 2,
    surfaceJoy: "Nutmeg's trademark silk-smooth Oxford surface — reads as one clause, splits cleanly in two.",
    explanation: "Two definitions: 'Puts on robes' (dons) and 'academics' (university dons) → DONS.",
    parse: { op: "double_def", def1: "Puts on robes", def2: "academics", result: "DONS" },
  }),

  // === 3. INITIAL LETTERS (ACROSTICS) ===
  fromGuardian("Picaroon:MONET:19a", {
    definition: "Artist",
    defPosition: "start",
    node: "acrostic",
    difficulty: 1,
    surfaceJoy: "Reads like an art-school review while secretly spelling out the Impressionist master.",
    explanation: "First letters ('starts to') of Mull Over New Exciting Techniques → MONET ('Artist').",
    parse: {
      op: "acrostic",
      words: ["mull", "over", "new", "exciting", "techniques"],
      result: "MONET",
      indicator: "starts to",
    },
  }),
  fromGuardian("Nutmeg:DIVA:13a", {
    definition: "Leading lady",
    defPosition: "start",
    node: "acrostic",
    difficulty: 2,
    surfaceJoy: "Notice how 'Leading lady' sets the stage while 'starts to' quietly hands you the initials.",
    explanation: "First letters ('starts to') of Dominate In Vaudeville Act → DIVA ('Leading lady').",
    parse: {
      op: "acrostic",
      words: ["dominate", "in", "vaudeville", "act"],
      result: "DIVA",
      indicator: "starts to",
    },
  }),
  fromGuardian("Boatman:TACIT:28a", {
    definition: "without words",
    defPosition: "end",
    node: "acrostic",
    difficulty: 2,
    surfaceJoy: "Sounds like a corporate productivity slogan — 'Tips' simply means first letters.",
    explanation: "First letters ('Tips to') of Transform Any Communication Instantly Try → TACIT ('without words').",
    parse: {
      op: "acrostic",
      words: ["transform", "any", "communication", "instantly", "try"],
      result: "TACIT",
      indicator: "Tips",
    },
  }),
  fromGuardian("Everyman:RATIO:23a", {
    definition: "odds?",
    defPosition: "end",
    node: "acrostic",
    difficulty: 2,
    surfaceJoy: "Every word in the sentence does double duty as an &lit-flavoured acrostic.",
    explanation: "First letters ('Principally') of Relative Association That Indicates Odds → RATIO ('odds?').",
    parse: {
      op: "acrostic",
      words: ["relative", "association", "that", "indicates", "odds"],
      result: "RATIO",
      indicator: "Principally",
    },
  }),

  // === 4. ALTERNATE LETTERS ===
  fromGuardian("Picaroon:EMUS:9a", {
    definition: "Aussie natives that can’t fly",
    defPosition: "end",
    node: "alternation",
    difficulty: 1,
    surfaceJoy: "A surreal dessert instruction ('Get mousse regularly') that hides flightless birds.",
    explanation: "Even letters ('regularly') of 'gEt MoUsSe' → EMUS ('Aussie natives that can’t fly').",
    parse: { op: "alternation", fodder: "Get mousse", parity: "even", result: "EMUS", indicator: "regularly" },
  }),
  fromGuardian("Picaroon:LOCUM:16a", {
    definition: "stand-in doctor",
    defPosition: "end",
    node: "alternation",
    difficulty: 1,
    surfaceJoy: "What on earth is 'floor chummy'? When a phrase sounds absurd, suspect letter selection!",
    explanation: "Even letters ('At regular intervals') of 'fLoOr ChUmMy' → LOCUM ('stand-in doctor').",
    parse: {
      op: "alternation",
      fodder: "floor chummy",
      parity: "even",
      result: "LOCUM",
      indicator: "At regular intervals",
    },
  }),
  fromGuardian("Carpathian:IDLE:3d", {
    definition: "not working",
    defPosition: "end",
    node: "alternation",
    difficulty: 2,
    surfaceJoy: "Only four words long — 'Oddly' is doing pure surgical work here.",
    explanation: "Odd letters ('Oddly') of 'InDuLgEs' → IDLE ('not working').",
    parse: { op: "alternation", fodder: "indulges", parity: "odd", result: "IDLE", indicator: "Oddly" },
  }),
  fromGuardian("Everyman:UGLY:22d", {
    definition: "Revolting",
    defPosition: "start",
    node: "alternation",
    difficulty: 2,
    surfaceJoy: "An opera review in five words — rejecting the odd letters of 'sung play' leaves the verdict.",
    explanation: "Even letters ('regularly rejected') of 'sUnG pLaY' → UGLY ('Revolting').",
    parse: {
      op: "alternation",
      fodder: "sung play",
      parity: "even",
      result: "UGLY",
      indicator: "regularly rejected",
    },
  }),

  // === 5. ANAGRAMS ===
  fromGuardian("Carpathian:ARBITER:6a", {
    definition: "Judge",
    defPosition: "start",
    node: "anagram",
    difficulty: 1,
    surfaceJoy: "Five words, one tasty Welsh cheese toastie — 'cooked' is your anagram signal.",
    explanation: "Anagram ('cooked') of RAREBIT (7 letters) → ARBITER ('Judge').",
    parse: { op: "anagram", fodder: "rarebit", result: "ARBITER", indicator: "cooked" },
  }),
  fromGuardian("Carpathian:TACIT:13a", {
    definition: "Silent",
    defPosition: "start",
    node: "anagram",
    difficulty: 1,
    surfaceJoy: "A haunted-house miniature in just three words.",
    explanation: "Anagram ('disturbed') of ATTIC → TACIT ('Silent').",
    parse: { op: "anagram", fodder: "attic", result: "TACIT", indicator: "disturbed" },
  }),
  fromGuardian("Rufus:AGNOSTIC:23a", {
    definition: "In a religious sense, he believes",
    defPosition: "start",
    node: "anagram",
    difficulty: 2,
    surfaceJoy: "Rufus's gentle Monday wit: a sceptic who simply coasts freely.",
    explanation: "Anagram ('freely') of COASTING → AGNOSTIC.",
    parse: { op: "anagram", fodder: "coasting", result: "AGNOSTIC", indicator: "freely" },
  }),
  fromGuardian("Araucaria:ANTLER:5d", {
    definition: "a horn",
    defPosition: "end",
    node: "anagram",
    difficulty: 2,
    surfaceJoy: "Five-word 1981 Araucaria gem — 'to make' is a classic light anagram indicator.",
    explanation: "Anagram ('to make') of LEARNT → ANTLER ('a horn').",
    parse: { op: "anagram", fodder: "Learnt", result: "ANTLER", indicator: "to make" },
  }),
  fromGuardian("Tramp:EDELWEISS:15a", {
    definition: "Flower",
    defPosition: "start",
    node: "anagram",
    difficulty: 2,
    surfaceJoy: "Count the letters in 'lies' + 'weeds' (4 + 5 = 9) and watch the Alpine bloom appear.",
    explanation: "Anagram ('tangled up') of LIES + WEEDS → EDELWEISS ('Flower').",
    parse: { op: "anagram", fodder: "lies weeds", result: "EDELWEISS", indicator: "tangled up" },
  }),
  fromGuardian("Brummie:INELASTIC:11a", {
    definition: "not resilient",
    defPosition: "end",
    node: "anagram",
    difficulty: 2,
    surfaceJoy: "Notice 'cast' doing double duty as a dramatic surface word and a crisp anagram indicator.",
    explanation: "Anagram ('cast') of LIT IN CASE → INELASTIC ('not resilient').",
    parse: { op: "anagram", fodder: "Lit, in case", result: "INELASTIC", indicator: "cast" },
  }),
  fromGuardian("Vulcan:EVILDOER:14a", {
    definition: "criminal",
    defPosition: "end",
    node: "anagram",
    difficulty: 1,
    surfaceJoy: "An &lit-style plea to boo the villain — all 8 letters sit right at the start.",
    explanation: "Anagram ('criminal') of DO REVILE → EVILDOER ('criminal').",
    parse: { op: "anagram", fodder: "Do revile", result: "EVILDOER", indicator: "criminal" },
  }),

  // === 6. REVERSALS ===
  fromGuardian("Carpathian:STRAP:2d", {
    definition: "Belt",
    defPosition: "start",
    node: "reversal",
    difficulty: 1,
    surfaceJoy: "It's a Down clue, so 'upside down' literally flips PARTS upwards.",
    explanation: "PARTS ('pieces') reversed ('upside down') → STRAP ('Belt').",
    parse: {
      op: "reverse",
      inner: { op: "literal", text: "PARTS", gloss: "pieces" },
      indicator: "upside down",
    },
  }),
  fromGuardian("Carpathian:GARB:4d", {
    definition: "outfit",
    defPosition: "end",
    node: "reversal",
    difficulty: 1,
    surfaceJoy: "Just three words — 'about' means turn it around, not 'concerning'.",
    explanation: "BRAG ('Boast') reversed ('about') → GARB ('outfit').",
    parse: {
      op: "reverse",
      inner: { op: "literal", text: "BRAG", gloss: "Boast" },
      indicator: "about",
    },
  }),
  fromGuardian("Paul:PLUG:24d", {
    definition: "Favourably mention",
    defPosition: "start",
    node: "reversal",
    difficulty: 2,
    surfaceJoy: "Down clue + pub surface: a drink 'served up' goes bottom-to-top.",
    explanation: "GULP ('drink') reversed ('served up' in a Down clue) → PLUG ('Favourably mention').",
    parse: {
      op: "reverse",
      inner: { op: "literal", text: "GULP", gloss: "drink" },
      indicator: "served up",
    },
  }),
  fromGuardian("Pasquale:TESLA:17a", {
    definition: "Unit",
    defPosition: "start",
    node: "reversal",
    difficulty: 2,
    surfaceJoy: "Pasquale hides a physics unit backwards right inside 'false teeth'!",
    explanation: "Hidden backwards ('involved in … suffering setback') inside 'fALSE Teeth' → TESLA ('Unit').",
    parse: {
      op: "hidden",
      fodder: "false teeth",
      result: "TESLA",
      indicator: "suffering setback",
      reversed: true,
    },
  }),
  fromGuardian("Vulcan:TIER:27a", {
    definition: "level",
    defPosition: "end",
    node: "reversal",
    difficulty: 2,
    surfaceJoy: "Short and sneaky — 'receding, not entirely' means hidden backwards.",
    explanation: "Hidden backwards ('receding, not entirely') inside 'wheRE IT’s' → TIER ('level').",
    parse: {
      op: "hidden",
      fodder: "Where it's",
      result: "TIER",
      indicator: "receding",
      reversed: true,
    },
  }),

  // === 7. HOMOPHONES ===
  fromGuardian("Carpathian:DAZE:9a", {
    definition: "confusion",
    defPosition: "end",
    node: "homophone",
    difficulty: 1,
    surfaceJoy: "Say 'Monday and Sunday' as a group out loud — hear it?",
    explanation: "Sounds like ('We hear') DAYS ('Monday and Sunday') → DAZE ('confusion').",
    parse: { op: "homophone", soundsLike: "DAYS", result: "DAZE", indicator: "We hear" },
  }),
  fromGuardian("Carpathian:REIGN:12a", {
    definition: "Rule",
    defPosition: "start",
    node: "homophone",
    difficulty: 1,
    surfaceJoy: "'In audition' is a wonderful homophone indicator — literally 'in hearing'.",
    explanation: "Sounds like ('in audition') REIN ('check') → REIGN ('Rule').",
    parse: { op: "homophone", soundsLike: "REIN", result: "REIGN", indicator: "in audition" },
  }),
  fromGuardian("Picaroon:GUEST:7a", {
    definition: "Invitee",
    defPosition: "start",
    node: "homophone",
    difficulty: 1,
    surfaceJoy: "Wait till you see Vlad's mirror-twin clue for the exact reverse pair!",
    explanation: "Sounds like ('loudly') GUESSED ('made suppositions') → GUEST ('Invitee').",
    parse: { op: "homophone", soundsLike: "GUESSED", result: "GUEST", indicator: "loudly" },
  }),
  fromGuardian("Vlad:GUESSED:29a", {
    definition: "Had a hunch",
    defPosition: "start",
    node: "homophone",
    difficulty: 2,
    surfaceJoy: "Vlad flips Picaroon's homophone right around: 'reporting' = spoken aloud.",
    explanation: "Sounds like ('reporting') GUEST ('visitor') → GUESSED ('Had a hunch').",
    parse: { op: "homophone", soundsLike: "GUEST", result: "GUESSED", indicator: "reporting" },
  }),
  fromGuardian("Philistine:LESSENS:14a", {
    definition: "cuts",
    defPosition: "end",
    node: "homophone",
    difficulty: 2,
    surfaceJoy: "Three-word newspaper headline from Philistine — pure economy.",
    explanation: "Sounds like ('Announced') LESSONS ('education') → LESSENS ('cuts').",
    parse: { op: "homophone", soundsLike: "LESSONS", result: "LESSENS", indicator: "Announced" },
  }),
  fromGuardian("Tramp:RAISE:6d", {
    definition: "Increase",
    defPosition: "start",
    node: "homophone",
    difficulty: 2,
    surfaceJoy: "'Level' here is the verb 'to raze to the ground' — lovely part-of-speech misdirection.",
    explanation: "Sounds like ('when speaking') RAZE ('level') → RAISE ('Increase').",
    parse: { op: "homophone", soundsLike: "RAZE", result: "RAISE", indicator: "when speaking" },
  }),

  // === 8. GUARDIAN BITS & BOBS (ABBREVIATIONS & SELF-REFERENCE) ===
  fromGuardian("Everyman:EYEWASH:7d", {
    definition: "Baloney!",
    defPosition: "end",
    node: "abbreviations",
    difficulty: 2,
    surfaceJoy: "Classic Guardian self-reference: when the setter's own name ('Everyman') appears, read it as 'I'!",
    explanation: "Everyman = I (setter self-reference) + WASH ('practises hygiene') → 'I WASH', sounding like ('you say') EYEWASH ('Baloney!').",
    parse: { op: "homophone", soundsLike: "I WASH", result: "EYEWASH", indicator: "you say" },
  }),
  fromGuardian("Philistine:IMPULSE:13a", {
    definition: "Spontaneity",
    defPosition: "start",
    node: "abbreviations",
    difficulty: 2,
    surfaceJoy: "A cardiothoracic surgeon joking about his own pulse — 'this compiler is' = I'M!",
    explanation: "IM ('this compiler is' = I'M) + PULSE ('a sign of life') → IMPULSE ('Spontaneity').",
    parse: {
      op: "charade",
      parts: [
        { op: "abbrev", clueToken: "this compiler is", value: "IM", category: "setter self-reference" },
        { op: "literal", text: "PULSE", gloss: "a sign of life" },
      ],
    },
  }),
  fromGuardian("Boatman:ISLAND:2d", {
    definition: "Man perhaps",
    defPosition: "start",
    node: "abbreviations",
    difficulty: 2,
    surfaceJoy: "Two Guardian staples at once: 'Man perhaps' defines by example (Isle of Man), and 'left' = L.",
    explanation: "IS + L ('left') + AND ('in addition') → ISLAND (e.g. Isle of Man, 'Man perhaps').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "IS", gloss: "is" },
        { op: "abbrev", clueToken: "left", value: "L", category: "direction" },
        { op: "literal", text: "AND", gloss: "in addition" },
      ],
    },
  }),
  fromGuardian("Vlad:FIST:1d", {
    definition: "Duke",
    defPosition: "start",
    node: "abbreviations",
    difficulty: 2,
    surfaceJoy: "Four words, zero fat: 'Duke' is boxing slang ('put up your dukes'), and King = R (Rex)!",
    explanation: "FIRST ('initially') minus ('ignoring') R ('King', Latin Rex) → FIST ('Duke').",
    parse: {
      op: "delete",
      from: { op: "literal", text: "FIRST", gloss: "initially" },
      mode: "sub",
      remove: "R",
      indicator: "ignoring",
    },
  }),

  // === 9. CHARADES ===
  fromGuardian("Rufus:TEMPORISE:25a", {
    definition: "Procrastinate",
    defPosition: "start",
    node: "charade",
    difficulty: 1,
    surfaceJoy: "A real Rufus clue literally about procrastination — notice how light it feels when you play with the words.",
    explanation: "TEMPO ('time' in music) + RISE ('get up') → TEMPORISE ('Procrastinate').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "TEMPO", gloss: "time" },
        { op: "literal", text: "RISE", gloss: "get up" },
      ],
    },
  }),
  fromGuardian("Rufus:TORRID:1d", {
    definition: "It's very hot",
    defPosition: "start",
    node: "charade",
    difficulty: 1,
    surfaceJoy: "Remember in a Down clue 'X on Y' means X sits on top of Y, so Y comes first? Here 'hill' (TOR) is on top of 'clear' (RID)!",
    explanation: "TOR ('the hill') + RID ('clear') → TORRID ('It's very hot').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "TOR", gloss: "the hill" },
        { op: "literal", text: "RID", gloss: "clear" },
      ],
    },
  }),
  fromGuardian("Brummie:RAGTIME:1a", {
    definition: "that’s syncopated",
    defPosition: "end",
    node: "charade",
    difficulty: 2,
    surfaceJoy: "'Sentence' is a prison term (TIME), and 'Mock' is to tease (RAG).",
    explanation: "RAG ('Mock') + TIME ('sentence') → RAGTIME ('that’s syncopated').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "RAG", gloss: "Mock" },
        { op: "literal", text: "TIME", gloss: "sentence" },
      ],
    },
  }),
  fromGuardian("Vulcan:AVENUE:9a", {
    definition: "tree-lined road",
    defPosition: "end",
    node: "charade",
    difficulty: 1,
    surfaceJoy: "Classic gentle Monday Vulcan — almost reads straight off the page once you see A + VENUE.",
    explanation: "A + VENUE ('meeting place') → AVENUE ('tree-lined road').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "A", gloss: "A" },
        { op: "literal", text: "VENUE", gloss: "meeting place" },
      ],
    },
  }),
  fromGuardian("Philistine:TABOO:10a", {
    definition: "It’s unthinkable",
    defPosition: "end",
    node: "charade",
    difficulty: 1,
    surfaceJoy: "Three tiny sentences of dialogue hiding two British exclamations.",
    explanation: "TA ('Thanks') + BOO ('I don’t like this') → TABOO ('It’s unthinkable').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "TA", gloss: "Thanks" },
        { op: "literal", text: "BOO", gloss: "I don’t like this" },
      ],
    },
  }),
  fromGuardian("Tramp:OVERSEE:4d", {
    definition: "Direct",
    defPosition: "start",
    node: "charade",
    difficulty: 2,
    surfaceJoy: "Watch the capital 'Up' — Tramp means 'over' (finished/up), not the Pixar film!",
    explanation: "OVER ('Up', as in time is up) + SEE ('picture') → OVERSEE ('Direct').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "OVER", gloss: "Up" },
        { op: "literal", text: "SEE", gloss: "picture" },
      ],
    },
  }),

  // === 10. DELETIONS & LETTER SURGERY ===
  fromGuardian("Picaroon:CAME:14a", {
    definition: "arrived",
    defPosition: "end",
    node: "deletion",
    difficulty: 1,
    surfaceJoy: "A breezy Quick Cryptic curtailment — chop the tail off a camel.",
    explanation: "CAMEL ('ship of the desert') minus its last letter ('Tailless') → CAME ('arrived').",
    parse: {
      op: "delete",
      from: { op: "literal", text: "CAMEL", gloss: "ship of the desert" },
      mode: "last",
      indicator: "Tailless",
    },
  }),
  fromGuardian("Philistine:LUNGE:20a", {
    definition: "Jump",
    defPosition: "start",
    node: "deletion",
    difficulty: 2,
    surfaceJoy: "Classic cheeky Guardian humour — 'peeing to begin with' is just the letter P!",
    explanation: "PLUNGE ('dive') minus its first letter ('without peeing to begin with' = P) → LUNGE ('Jump').",
    parse: {
      op: "delete",
      from: { op: "literal", text: "PLUNGE", gloss: "dive" },
      mode: "first",
      indicator: "without",
    },
  }),
  fromGuardian("Philistine:DITCH:26a", {
    definition: "Dump",
    defPosition: "start",
    node: "deletion",
    difficulty: 2,
    surfaceJoy: "Think of an East London neighbourhood whose first half is a 'waterfront'.",
    explanation: "SHOREDITCH ('part of London') minus ('lacking') SHORE ('waterfront') → DITCH ('Dump').",
    parse: {
      op: "delete",
      from: { op: "literal", text: "SHOREDITCH", gloss: "part of London" },
      mode: "sub",
      remove: "SHORE",
      indicator: "lacking",
    },
  }),
  fromGuardian("Carpathian:NUDES:22d", {
    definition: "those lacking clothing",
    defPosition: "end",
    node: "deletion",
    difficulty: 2,
    surfaceJoy: "A gentle fitness warning that secretly removes G ('good') from 'nudges'.",
    explanation: "NUDGES ('Jogs', as in jogs one's memory) minus ('not') G ('good') → NUDES ('those lacking clothing').",
    parse: {
      op: "delete",
      from: { op: "literal", text: "NUDGES", gloss: "Jogs" },
      mode: "sub",
      remove: "G",
      indicator: "not",
    },
  }),

  // === 11. CONTAINERS & INSERTIONS ===
  fromGuardian("Pasquale:CAGE:5d", {
    definition: "Lock up",
    defPosition: "start",
    node: "container",
    difficulty: 2,
    surfaceJoy: "Two classic Guardian Bits & Bobs in five words: chemistry (Ag = silver) + church (CE = Church of England).",
    explanation: "AG ('silver', chemical symbol) inside ('in') CE ('church', Church of England) → CAGE ('Lock up').",
    parse: {
      op: "container",
      outer: { op: "abbrev", clueToken: "church", value: "CE", category: "church" },
      inner: { op: "abbrev", clueToken: "silver", value: "AG", category: "chemistry" },
      at: 1,
      indicator: "in",
    },
  }),
  fromGuardian("Nutmeg:THRILL:1a", {
    definition: "Delight",
    defPosition: "start",
    node: "container",
    difficulty: 1,
    surfaceJoy: "Nutmeg at her most musical: slip one letter H ('height') into birdsong.",
    explanation: "TRILL ('birdsong') containing ('crossing') H ('height') → THRILL ('Delight').",
    parse: {
      op: "container",
      outer: { op: "literal", text: "TRILL", gloss: "birdsong" },
      inner: { op: "abbrev", clueToken: "height", value: "H", category: "physics" },
      at: 1,
      indicator: "crossing",
    },
  }),
  fromGuardian("Rufus:PRETTY:26a", {
    definition: "Fine",
    defPosition: "start",
    node: "container",
    difficulty: 2,
    surfaceJoy: "In cryptic land, a 'non-drinker' is almost always TT (teetotaller)!",
    explanation: "TT ('a non-drinker', teetotaller) inside ('found in') PREY ('the quarry') → PRETTY ('Fine').",
    parse: {
      op: "container",
      outer: { op: "literal", text: "PREY", gloss: "the quarry" },
      inner: { op: "abbrev", clueToken: "a non-drinker", value: "TT", category: "alcohol" },
      at: 3,
      indicator: "found in",
    },
  }),
  fromGuardian("Puck:QUAINT:22a", {
    definition: "Charmingly old-fashioned",
    defPosition: "start",
    node: "container",
    difficulty: 2,
    surfaceJoy: "A nod to 1960s fashion icon Mary Quant carrying a Roman numeral.",
    explanation: "QUANT ('designer', Mary Quant) containing ('carries') I ('one') → QUAINT ('Charmingly old-fashioned').",
    parse: {
      op: "container",
      outer: { op: "literal", text: "QUANT", gloss: "designer (Mary Quant)" },
      inner: { op: "abbrev", clueToken: "one", value: "I", category: "Roman numerals" },
      at: 3,
      indicator: "carries",
    },
  }),

  // === 12. SUBSTITUTIONS ===
  fromGuardian("Qaos:FIRE:9a", {
    definition: "Light",
    defPosition: "start",
    node: "substitution",
    difficulty: 2,
    surfaceJoy: "Five words of pure elegance: 'exchanging hands' means swap L (left) for R (right)!",
    explanation: "FILE ('document') exchanging L for R ('exchanging hands') → FIRE ('Light').",
    parse: {
      op: "substitute",
      base: { op: "literal", text: "FILE", gloss: "document" },
      replace: "L",
      withText: "R",
      indicator: "exchanging",
    },
  }),
  {
    id: "brendan-derision-9a",
    clue: "Ridicule resolution to replace Conservative by monarch (8)",
    answer: "DERISION",
    definition: "Ridicule",
    defPosition: "start",
    node: "substitution",
    difficulty: 2,
    setter: "Brendan",
    puzzleName: "Guardian Beginner's Guide (Replacing)",
    clueNumber: "9a",
    date: "2023-08-22",
    guardianUrl: "https://www.theguardian.com/crosswords/crossword-blog/2023/aug/22/cryptic-crosswords-for-beginners-replacing-one-thing-with-another",
    surfaceJoy: "Featured in Alan Connor's official Guardian syllabus for substitution — two British political abbreviations in one swap.",
    explanation: "DECISION ('resolution') replacing C ('Conservative') with R ('monarch', Rex/Regina) → DERISION ('Ridicule').",
    parse: {
      op: "substitute",
      base: { op: "literal", text: "DECISION", gloss: "resolution" },
      replace: "C",
      withText: "R",
      indicator: "replace",
    },
  },
  {
    id: "pasquale-daringly-4d",
    clue: "Cleaner? Phone for one, taking a risk (8)",
    answer: "DARINGLY",
    definition: "taking a risk",
    defPosition: "end",
    node: "substitution",
    difficulty: 3,
    setter: "Pasquale",
    puzzleName: "Guardian Genius (Beginner's Guide)",
    clueNumber: "4d",
    date: "2023-08-22",
    guardianUrl: "https://www.theguardian.com/crosswords/crossword-blog/2023/aug/22/cryptic-crosswords-for-beginners-replacing-one-thing-with-another",
    surfaceJoy: "From Pasquale's Genius series — substitution doesn't have to swap a single letter!",
    explanation: "DAILY ('Cleaner') replacing I ('one') with RING ('Phone') ('for') → DARINGLY ('taking a risk').",
    parse: {
      op: "substitute",
      base: { op: "literal", text: "DAILY", gloss: "Cleaner" },
      replace: "I",
      withText: "RING",
      indicator: "for",
    },
  },

  // === 13. CRYPTIC DEFINITIONS ===
  fromGuardian("Rufus:EYESIGHT:6d", {
    definition: "Pupil power?",
    defPosition: "whole",
    node: "cryptic-def",
    difficulty: 1,
    surfaceJoy: "Two words! Rufus makes you think of a student uprising before flipping 'pupil' to the eye.",
    explanation: "Cryptic definition: 'Pupil' isn't a schoolchild — it's the pupil of the eye, whose power is EYESIGHT.",
    parse: {
      op: "cryptic_def",
      surface: "Pupil power?",
      wordplayNote: "Punning on 'pupil' (part of the eye, not a school student) → EYESIGHT",
      result: "EYESIGHT",
    },
  }),
  fromGuardian("Paul:ONSET:15a", {
    definition: "Birth being filmed?",
    defPosition: "whole",
    node: "cryptic-def",
    difficulty: 2,
    surfaceJoy: "Classic mischievous Paul: three words, a question mark, and a literal film-studio pun.",
    explanation: "Cryptic definition: 'Birth' = beginning (ONSET), literally happening 'on set' when being filmed → ONSET.",
    parse: {
      op: "cryptic_def",
      surface: "Birth being filmed?",
      wordplayNote: "Double-layer pun: ONSET (beginning/birth) = ON SET (where filming happens)",
      result: "ONSET",
    },
  }),
  fromGuardian("Araucaria:BELONG:17a", {
    definition: "Take considerable time to feel at home?",
    defPosition: "whole",
    node: "cryptic-def",
    difficulty: 2,
    surfaceJoy: "Gentle 1981 Araucaria wordplay: split the answer into two small words and read it straight.",
    explanation: "Cryptic definition: BE LONG ('Take considerable time') = BELONG ('feel at home').",
    parse: {
      op: "cryptic_def",
      surface: "Take considerable time to feel at home?",
      wordplayNote: "Word-split pun: BE LONG ('take considerable time') → BELONG ('feel at home')",
      result: "BELONG",
    },
  }),
  fromGuardian("Puck:CALLUS:12a", {
    definition: "Bit of a thick skin that's required to contact the Guardian?",
    defPosition: "whole",
    node: "cryptic-def",
    difficulty: 2,
    surfaceJoy: "Puck breaks the fourth wall with a cheerful phone-in pun.",
    explanation: "Cryptic definition: a 'Bit of a thick skin' (CALLUS), playfully read as CALL US ('contact the Guardian').",
    parse: {
      op: "cryptic_def",
      surface: "Bit of a thick skin that's required to contact the Guardian?",
      wordplayNote: "Word-split pun: CALL US ('contact the Guardian') → CALLUS ('bit of a thick skin')",
      result: "CALLUS",
    },
  }),

  // === 14. SPOONERISMS ===
  fromGuardian("Nutmeg:LEEWAY:4d", {
    definition: "room",
    defPosition: "end",
    node: "spoonerism",
    difficulty: 2,
    surfaceJoy: "Say 'small Scottish' (WEE) + 'song' (LAY), then swap their opening sounds!",
    explanation: "Spoonerism of WEE LAY ('small Scottish song') → LEE WAY → LEEWAY ('room').",
    parse: {
      op: "spoonerism",
      phrase: "wee lay",
      swapped: "lee way",
      result: "LEEWAY",
      indicator: "Spooner's",
    },
  }),
  fromGuardian("Qaos:SEAWEED:17a", {
    definition: "algae",
    defPosition: "end",
    node: "spoonerism",
    difficulty: 2,
    surfaceJoy: "Try saying 'small' (WEE) + 'offspring' (SEED) out loud — it clicks immediately.",
    explanation: "Spoonerism of WEE SEED ('small offspring') → SEA WEED → SEAWEED ('algae').",
    parse: {
      op: "spoonerism",
      phrase: "wee seed",
      swapped: "sea weed",
      result: "SEAWEED",
      indicator: "Spooner says",
    },
  }),
  fromGuardian("Qaos:BULKHEAD:17d", {
    definition: "Part of ship",
    defPosition: "start",
    node: "spoonerism",
    difficulty: 2,
    surfaceJoy: "Qaos brings the Marvel Cinematic Universe into a nautical Spoonerism!",
    explanation: "Spoonerism of HULK BED ('where Marvel Avenger sleeps') → BULK HEAD → BULKHEAD ('Part of ship').",
    parse: {
      op: "spoonerism",
      phrase: "Hulk bed",
      swapped: "bulk head",
      result: "BULKHEAD",
      indicator: "according to Spooner",
    },
  }),

  // === 15. CYCLING CLUES ===
  fromGuardian("Boatman:EMUS:1d", {
    definition: "fast-running Australians",
    defPosition: "end",
    node: "cycling",
    difficulty: 2,
    surfaceJoy: "Picture Boatman cycling past Australian birds — move the last letter of MUSE to the front!",
    explanation: "Cycle ('cycling') the letters of MUSE ('Contemplate') — move E to the front → EMUS ('fast-running Australians').",
    parse: {
      op: "cycle",
      inner: { op: "literal", text: "MUSE", gloss: "Contemplate" },
      shift: 3,
      indicator: "cycling",
    },
  }),
  fromGuardian("Boatman:NORMA:20a", {
    definition: "Girl",
    defPosition: "start",
    node: "cycling",
    difficulty: 2,
    surfaceJoy: "A stately home on wheels — shift the first two letters of MANOR to the end.",
    explanation: "Cycle ('cycling round') MANOR ('country house') by moving MA to the back → NORMA ('Girl').",
    parse: {
      op: "cycle",
      inner: { op: "literal", text: "MANOR", gloss: "country house" },
      shift: 2,
      indicator: "cycling round",
    },
  }),
  fromGuardian("Boatman:SONAR:31a", {
    definition: "a defence against submarines",
    defPosition: "end",
    node: "cycling",
    difficulty: 2,
    surfaceJoy: "Naval warfare meets cycling wordplay — Boatman's signature maritime flair.",
    explanation: "Cycle ('Cycling round') ARSON ('raising fire') by moving AR to the back → SONAR ('a defence against submarines').",
    parse: {
      op: "cycle",
      inner: { op: "literal", text: "ARSON", gloss: "raising fire" },
      shift: 2,
      indicator: "Cycling round",
    },
  }),

  // === 16. COMPOUND: CONTAINER + TWIST (FIRe compresses container + reversal + abbreviations) ===
  fromGuardian("Araucaria:VENOM:11a", {
    definition: "Poison",
    defPosition: "start",
    node: "compound-container",
    difficulty: 3,
    surfaceJoy: "Six words of 1981 Araucaria perfection — Roman numerals flanking a backwards number!",
    explanation: "ONE reversed ('sets back') = ENO, placed inside ('in') V ('five') + M ('thousand') → V(ENO)M = VENOM ('Poison').",
    parse: {
      op: "container",
      outer: {
        op: "charade",
        parts: [
          { op: "abbrev", clueToken: "five", value: "V", category: "Roman numerals" },
          { op: "abbrev", clueToken: "thousand", value: "M", category: "Roman numerals" },
        ],
      },
      inner: {
        op: "reverse",
        inner: { op: "literal", text: "ONE", gloss: "one" },
        indicator: "sets back",
      },
      at: 1,
      indicator: "in",
    },
  }),
  fromGuardian("Pasquale:TWEET:15a", {
    definition: "message",
    defPosition: "end",
    node: "compound-container",
    difficulty: 3,
    surfaceJoy: "Pasquale takes the exact middle of 'letter' and tucks a tiny word inside it.",
    explanation: "Centre of 'leTTer' (TT) containing WEE ('small') → T(WEE)T = TWEET ('message').",
    parse: {
      op: "container",
      outer: {
        op: "delete",
        from: { op: "literal", text: "LETTER", gloss: "letter" },
        mode: "keep-middle",
        indicator: "Centre of",
      },
      inner: { op: "literal", text: "WEE", gloss: "small" },
      at: 1,
      indicator: "containing",
    },
  }),
  fromGuardian("Nutmeg:CLAMBERS:14a", {
    definition: "Moves awkwardly",
    defPosition: "start",
    node: "compound-container",
    difficulty: 3,
    surfaceJoy: "Notice 'off' anagramming 'clears' while 'hampering' wraps it around a British doctor (MB)!",
    explanation: "Anagram ('off') of CLEARS = CLAERS, wrapped around ('hampering') MB ('doctor', Bachelor of Medicine) → CLA(MB)ERS = CLAMBERS.",
    parse: {
      op: "container",
      outer: { op: "anagram", fodder: "clears", result: "CLAERS", indicator: "off" },
      inner: { op: "abbrev", clueToken: "doctor", value: "MB", category: "doctors" },
      at: 3,
      indicator: "hampering",
    },
  }),

  // === 17. COMPOUND: ANAGRAM + SURGERY/ABBREV (FIRe compresses anagram + deletion + abbreviations) ===
  fromGuardian("Carpathian:CANDLE:3d", {
    definition: "source of light",
    defPosition: "end",
    node: "compound-anagram",
    difficulty: 2,
    surfaceJoy: "Two clean steps in order: behead first, then anagram what's left.",
    explanation: "GLANCED minus its first letter ('Missing start') = LANCED, then anagrammed ('upon changing') → CANDLE ('source of light').",
    parse: {
      op: "anagram",
      fodder: {
        op: "delete",
        from: { op: "literal", text: "GLANCED", gloss: "glanced" },
        mode: "first",
        indicator: "Missing start",
      },
      result: "CANDLE",
      indicator: "upon changing",
    },
  }),
  fromGuardian("Carpathian:BLAST:5d", {
    definition: "explosion",
    defPosition: "end",
    node: "compound-anagram",
    difficulty: 2,
    surfaceJoy: "Quick Cryptic 40 teaching compound clues gently: remove the middle of 'leg' (E) from 'tables', then break!",
    explanation: "TABLES minus E ('missing middle of leg') = TABLS, anagrammed ('broken') → BLAST ('explosion').",
    parse: {
      op: "anagram",
      fodder: {
        op: "delete",
        from: { op: "literal", text: "TABLES", gloss: "Tables" },
        mode: "sub",
        remove: "E",
        indicator: "missing middle of leg",
      },
      result: "BLAST",
      indicator: "broken",
    },
  }),
  fromGuardian("Qaos:ACCEPTED:12a", {
    definition: "as usual",
    defPosition: "end",
    node: "compound-anagram",
    difficulty: 3,
    surfaceJoy: "Hospital chaos from Qaos: turn 200 into Roman numerals (CC) and throw them into the anagram!",
    explanation: "CC ('200') + A E DEPT, all anagrammed ('wasted') → ACCEPTED ('as usual').",
    parse: {
      op: "anagram",
      fodder: {
        op: "charade",
        parts: [
          { op: "abbrev", clueToken: "200", value: "CC", category: "Roman numerals" },
          { op: "literal", text: "AEDEPT", gloss: "A&E dept" },
        ],
      },
      result: "ACCEPTED",
      indicator: "wasted",
    },
  }),
  fromGuardian("Everyman:IBERIAN:25a", {
    definition: "Spanish maybe",
    defPosition: "start",
    node: "compound-anagram",
    difficulty: 2,
    surfaceJoy: "'Almost' trims the final R off 'brainier', leaving 7 letters ready to jumble.",
    explanation: "BRAINIER minus its last letter ('almost') = BRAINIE, anagrammed ('devious') → IBERIAN ('Spanish maybe').",
    parse: {
      op: "anagram",
      fodder: {
        op: "delete",
        from: { op: "literal", text: "BRAINIER", gloss: "brainier" },
        mode: "last",
        indicator: "almost",
      },
      result: "IBERIAN",
      indicator: "devious",
    },
  }),
  fromGuardian("Puck:PATINA:1d", {
    definition: "a film",
    defPosition: "end",
    node: "compound-anagram",
    difficulty: 2,
    surfaceJoy: "A cosy pub-and-cinema surface hiding an anagram + single letter.",
    explanation: "Anagram ('drunk') of A PINT = PATIN, followed by ('before') A → PATINA ('a film', surface layer).",
    parse: {
      op: "charade",
      parts: [
        { op: "anagram", fodder: "A pint", result: "PATIN", indicator: "drunk" },
        { op: "literal", text: "A", gloss: "a" },
      ],
    },
  }),

  // === 18. COMPOUND: CHARADE + SURGERY/REVERSAL (FIRe compresses charade + reversal + deletion + abbrevs) ===
  fromGuardian("Rufus:CAMISOLE:7d", {
    definition: "undergarment",
    defPosition: "end",
    node: "compound-charade",
    difficulty: 2,
    surfaceJoy: "A Down clue from Rufus: 'Scot came up' reverses MAC into CAM, then just read across!",
    explanation: "MAC ('Scot') reversed ('came up' in a Down clue) = CAM + I ('one') + SOLE ('single') → CAMISOLE ('undergarment').",
    parse: {
      op: "charade",
      parts: [
        { op: "reverse", inner: { op: "literal", text: "MAC", gloss: "Scot" }, indicator: "came up" },
        { op: "abbrev", clueToken: "one", value: "I", category: "Roman numerals" },
        { op: "literal", text: "SOLE", gloss: "single" },
      ],
    },
  }),
  fromGuardian("Tramp:RECAP:2d", {
    definition: "Go over",
    defPosition: "start",
    node: "compound-charade",
    difficulty: 2,
    surfaceJoy: "Cricket shorthand (R = run) atop a backwards speed in a Down clue.",
    explanation: "R ('run' in cricket) + PACE ('speed') reversed ('picking up' in a Down clue) = ECAP → RECAP ('Go over').",
    parse: {
      op: "charade",
      parts: [
        { op: "abbrev", clueToken: "run", value: "R", category: "cricket" },
        { op: "reverse", inner: { op: "literal", text: "PACE", gloss: "speed" }, indicator: "picking up" },
      ],
    },
  }),
  fromGuardian("Everyman:HEREDITY:8d", {
    definition: "that’s passed down",
    defPosition: "end",
    node: "compound-charade",
    difficulty: 2,
    surfaceJoy: "Everyman takes the heart right out of a 'simple tune' (DITTY → DITY).",
    explanation: "HERE ('In this place') + DITTY ('simple tune') minus its middle letter ('heartless') = DITY → HEREDITY ('that’s passed down').",
    parse: {
      op: "charade",
      parts: [
        { op: "literal", text: "HERE", gloss: "In this place" },
        { op: "delete", from: { op: "literal", text: "DITTY", gloss: "simple tune" }, mode: "middle", indicator: "heartless" },
      ],
    },
  }),
  fromGuardian("Vlad:TERROR:10a", {
    definition: "naughty boy!",
    defPosition: "end",
    node: "compound-charade",
    difficulty: 2,
    surfaceJoy: "Cheeky classic Vlad surface — 'boob' simply means a blunder (ERROR)!",
    explanation: "T ('Start to tickle') + ERROR ('boob', mistake) → TERROR ('naughty boy!').",
    parse: {
      op: "charade",
      parts: [
        { op: "acrostic", words: ["tickle"], result: "T", indicator: "Start to" },
        { op: "literal", text: "ERROR", gloss: "boob (blunder)" },
      ],
    },
  }),
];

const graphErrors = verifyKnowledgeGraph();
if (graphErrors.length > 0) {
  console.error("Knowledge Graph errors:\n" + graphErrors.join("\n"));
  process.exit(1);
}

const errors: string[] = [];
for (const clue of CLUES) {
  errors.push(...verifyClue(clue));
}
if (errors.length > 0) {
  console.error("Clue verification errors:\n" + errors.join("\n"));
  process.exit(1);
}

const out: CorpusFile = {
  version: "1.0.0",
  generatedAt: "2026-12-16",
  syllabusSource: GUARDIAN_SYLLABUS_URL,
  clues: CLUES,
};

const dest = join(import.meta.dir, "..", "data", "clues.json");
writeFileSync(dest, JSON.stringify(out, null, 2) + "\n");
console.log(`Verified and wrote ${CLUES.length} Guardian clues across ${new Set(CLUES.map((c) => c.node)).size} syllabus nodes and ${new Set(CLUES.map((c) => c.setter)).size} setters -> ${dest}`);
