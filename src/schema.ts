// Guardian Beginner's Guide syllabus DAG, favourite setters roster, and typed Ximenean parse AST.
// Syllabus follows Alan Connor's "How to solve cryptic crosswords – the ultimate beginner's guide"
// (The Guardian, 21 Oct 2024): https://www.theguardian.com/crosswords/crossword-blog/2024/oct/21/how-to-solve-cryptic-crosswords-the-ultimate-beginners-guide

export type NodeId =
  | "hidden"
  | "double-def"
  | "acrostic"
  | "alternation"
  | "anagram"
  | "reversal"
  | "homophone"
  | "abbreviations"
  | "charade"
  | "deletion"
  | "container"
  | "substitution"
  | "cryptic-def"
  | "spoonerism"
  | "cycling"
  | "compound-container"
  | "compound-anagram"
  | "compound-charade";

export type Tier = 1 | 2 | 3;

export interface EncompassingEdge {
  /** Simpler prerequisite node implicitly practised when solving this node. */
  id: NodeId;
  /** FIRe encompassing weight in (0, 1] (The Math Academy Way, Ch. 29). */
  weight: number;
}

export interface SyllabusNode {
  id: NodeId;
  tier: Tier;
  title: string;
  shortTitle: string;
  oneLineRule: string;
  indicators: readonly string[];
  guardianGuideUrl: string;
  /** Direct prerequisites & encompassing weights used by HSRS / FIRe. */
  encompasses: readonly EncompassingEdge[];
}

export const GUARDIAN_SYLLABUS_URL =
  "https://www.theguardian.com/crosswords/crossword-blog/2024/oct/21/how-to-solve-cryptic-crosswords-the-ultimate-beginners-guide";

export const SYLLABUS_NODES: readonly SyllabusNode[] = [
  // Tier 1: Atomic Foundations (zero prerequisites)
  {
    id: "hidden",
    tier: 1,
    title: "Hidden answers",
    shortTitle: "Hidden",
    oneLineRule: "The answer sits verbatim inside consecutive letters of the clue (sometimes reversed).",
    indicators: ["in part", "some", "admitted by", "taste of", "somewhat", "piece of", "entertained by"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2011/oct/06/cryptic-crosswords-beginners-hidden-answers",
    encompasses: [],
  },
  {
    id: "double-def",
    tier: 1,
    title: "Double definitions",
    shortTitle: "Double def",
    oneLineRule: "No wordplay at all — just two independent meanings of the same word side by side.",
    indicators: ["(no indicator — look for two short halves)"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2011/nov/17/cryptic-crosswords-for-beginners-double-definitions",
    encompasses: [],
  },
  {
    id: "acrostic",
    tier: 1,
    title: "Initial letters",
    shortTitle: "Initials",
    oneLineRule: "Take the first letter of each consecutive fodder word.",
    indicators: ["initially", "primarily", "starts to", "principally", "tips to", "leaders of"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/jan/27/cryptic-crosswords-for-beginners-initial-letters",
    encompasses: [],
  },
  {
    id: "alternation",
    tier: 1,
    title: "Alternate letters",
    shortTitle: "Alternation",
    oneLineRule: "Read every other letter (odd or even positions) through the fodder.",
    indicators: ["regularly", "oddly", "at regular intervals", "periodically", "evenly"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2013/jan/17/cryptic-crosswords-beginners-alternate-letters",
    encompasses: [],
  },
  {
    id: "anagram",
    tier: 1,
    title: "Anagrams",
    shortTitle: "Anagram",
    oneLineRule: "Rearrange the exact letters of the fodder; check that letter counts match the enumeration.",
    indicators: ["cooked", "awful", "disturbed", "strangely", "wild", "tangled", "cast", "freely"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/series/cryptic-crosswords-for-beginners",
    encompasses: [],
  },
  {
    id: "reversal",
    tier: 1,
    title: "Backwards clues",
    shortTitle: "Reversal",
    oneLineRule: "Spell a word or synonym backwards (or upwards in a down clue).",
    indicators: ["upside down", "about", "served up", "back", "suffering setback", "receding", "reversed"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/jul/05/cryptic-crossword-beginners-backwards-clues",
    encompasses: [],
  },
  {
    id: "homophone",
    tier: 1,
    title: "Homophones & soundalikes",
    shortTitle: "Homophone",
    oneLineRule: "Find a synonym that sounds identical to the answer when spoken aloud.",
    indicators: ["we hear", "in audition", "loudly", "announced", "reporting", "when speaking", "you say", "say"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2011/dec/08/cryptic-crosswords-for-beginners-soundalikes",
    encompasses: [],
  },
  {
    id: "abbreviations",
    tier: 1,
    title: "Guardian bits & bobs",
    shortTitle: "Abbrevs",
    oneLineRule: "Decode standard shorthand: Roman numerals (I, V, X, C, M), compass (N/E/S/W), church (CE), doctors (MB), king (R), self (I/ME).",
    indicators: ["one=I", "five=V", "king=R", "left=L", "silver=AG", "church=CE", "this compiler=IM"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2015/jan/19/cryptic-crosswords-for-beginners-roman-numerals",
    encompasses: [],
  },

  // Tier 2: Structural & Letter-Surgery Devices
  {
    id: "charade",
    tier: 2,
    title: "Charades",
    shortTitle: "Charade",
    oneLineRule: "Join two or more synonyms or standard abbreviations end-to-end in order.",
    indicators: ["with", "after", "before", "on", "in front of", "(direct juxtaposition)"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/article/2024/jul/01/cryptic-crosswords-for-beginners-one-thing-on-top-of-another",
    encompasses: [{ id: "abbreviations", weight: 0.45 }],
  },
  {
    id: "deletion",
    tier: 2,
    title: "Letter surgery & deletions",
    shortTitle: "Deletion",
    oneLineRule: "Trim letters from a word: behead (first), curtail (last/most of), gut (heartless), or strip ends (naked).",
    indicators: ["tailless", "without … to begin with", "heartless", "missing start", "not good", "lacking", "ignoring"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2019/oct/28/cryptic-crosswords-for-beginners-taking-most-of-a-word",
    encompasses: [{ id: "abbreviations", weight: 0.35 }],
  },
  {
    id: "container",
    tier: 2,
    title: "Containers & insertions",
    shortTitle: "Container",
    oneLineRule: "Place one word or abbreviation strictly inside another.",
    indicators: ["in", "found in", "containing", "crossing", "carries", "entered in", "hampering"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/apr/19/cryptic-crosswords-for-beginners-containers",
    encompasses: [{ id: "abbreviations", weight: 0.5 }],
  },
  {
    id: "substitution",
    tier: 2,
    title: "Replacing one thing with another",
    shortTitle: "Substitution",
    oneLineRule: "Swap one letter or fragment inside a synonym for another letter or synonym.",
    indicators: ["exchanging", "to replace … by", "for", "swapping"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2023/aug/22/cryptic-crosswords-for-beginners-replacing-one-thing-with-another",
    encompasses: [
      { id: "deletion", weight: 0.55 },
      { id: "abbreviations", weight: 0.55 },
    ],
  },

  // Tier 3: Playful & Compound Guardian Tricks (FIRe compression engines!)
  {
    id: "cryptic-def",
    tier: 3,
    title: "Cryptic definitions & wit",
    shortTitle: "Cryptic def",
    oneLineRule: "The whole clue is one lateral, punning definition — often tipped off by a question mark.",
    indicators: ["?", "punning literal reading"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2021/mar/15/cryptic-crosswords-for-beginners-cryptic-definitions",
    encompasses: [{ id: "double-def", weight: 0.5 }],
  },
  {
    id: "spoonerism",
    tier: 3,
    title: "Spoonerisms",
    shortTitle: "Spoonerism",
    oneLineRule: "Swap the opening sounds of two synonym words to hear the answer.",
    indicators: ["Spooner's", "Spooner says", "according to Spooner"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/mar/01/cryptic-crosswords-beginners-spoonerisms",
    encompasses: [
      { id: "homophone", weight: 0.7 },
      { id: "charade", weight: 0.5 },
    ],
  },
  {
    id: "cycling",
    tier: 3,
    title: "Cycling clues",
    shortTitle: "Cycling",
    oneLineRule: "Rotate a word's letters cyclically — moving letters from one end to the other in order.",
    indicators: ["cycling", "cycling round", "cycled"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2019/may/27/cryptic-crosswords-for-beginners-cycling-clues",
    encompasses: [
      { id: "deletion", weight: 0.5 },
      { id: "charade", weight: 0.45 },
    ],
  },
  {
    id: "compound-container",
    tier: 3,
    title: "Compound: Container + twist",
    shortTitle: "Container+",
    oneLineRule: "Combine an insertion with a reversal, anagram, middle-letter extract, or standard abbreviation.",
    indicators: ["in … sets back", "around … cooked", "centre of … containing"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/apr/19/cryptic-crosswords-for-beginners-containers",
    encompasses: [
      { id: "container", weight: 0.85 },
      { id: "reversal", weight: 0.5 },
      { id: "abbreviations", weight: 0.65 },
    ],
  },
  {
    id: "compound-anagram",
    tier: 3,
    title: "Compound: Anagram + surgery",
    shortTitle: "Anagram+",
    oneLineRule: "Add an abbreviation or delete a letter first, then anagram the resulting fodder.",
    indicators: ["missing … broken", "without … strangely", "almost devious", "enter … wasted"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2019/oct/28/cryptic-crosswords-for-beginners-taking-most-of-a-word",
    encompasses: [
      { id: "anagram", weight: 0.85 },
      { id: "deletion", weight: 0.65 },
      { id: "abbreviations", weight: 0.5 },
    ],
  },
  {
    id: "compound-charade",
    tier: 3,
    title: "Compound: Charade + surgery/reversal",
    shortTitle: "Charade+",
    oneLineRule: "Assemble pieces where at least one chunk is reversed, beheaded, heartless, or an abbreviation.",
    indicators: ["came up with", "picking up", "heartless", "start to"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2023/jan/23/cryptic-crosswords-for-beginners-mind-the-gap-when-clues-get-completely-heartless",
    encompasses: [
      { id: "charade", weight: 0.85 },
      { id: "reversal", weight: 0.55 },
      { id: "deletion", weight: 0.55 },
      { id: "abbreviations", weight: 0.55 },
    ],
  },
] as const;

export const NODE_MAP: ReadonlyMap<NodeId, SyllabusNode> = new Map(
  SYLLABUS_NODES.map((n) => [n.id, n]),
);

export type SetterName =
  | "Araucaria"
  | "Paul"
  | "Rufus"
  | "Picaroon"
  | "Nutmeg"
  | "Tramp"
  | "Philistine"
  | "Boatman"
  | "Vlad"
  | "Vulcan"
  | "Pasquale"
  | "Brummie"
  | "Qaos"
  | "Puck"
  | "Everyman"
  | "Carpathian"
  | "Brendan";

export interface SetterProfile {
  name: SetterName;
  realName: string;
  guardianProfileUrl: string;
  styleNote: string;
  difficulty: "Gentle" | "Classic" | "Devious";
}

export const SETTERS: readonly SetterProfile[] = [
  {
    name: "Carpathian",
    realName: "Quick Cryptic & Quiptic regular",
    guardianProfileUrl: "https://www.theguardian.com/profile/carpathian",
    styleNote: "Crisp, welcoming clues designed to make every single cryptic mechanism shine clearly.",
    difficulty: "Gentle",
  },
  {
    name: "Picaroon",
    realName: "James Brydon",
    guardianProfileUrl: "https://www.theguardian.com/profile/picaroon",
    styleNote: "Pristine Ximenean precision paired with effortless, witty surfaces across Quick and main Cryptics.",
    difficulty: "Classic",
  },
  {
    name: "Rufus",
    realName: "Roger Squires (1932–2023)",
    guardianProfileUrl: "https://www.theguardian.com/profile/rufus",
    styleNote: "Beloved Monday staple for decades: ultra-smooth cryptic definitions, puns, and joyful brevity.",
    difficulty: "Gentle",
  },
  {
    name: "Everyman",
    realName: "Observer Sunday series (since 1945)",
    guardianProfileUrl: "https://www.theguardian.com/crosswords/series/everyman",
    styleNote: "Friendly weekend classic famous for rhyming pairs, playful surfaces, and fair wordplay.",
    difficulty: "Gentle",
  },
  {
    name: "Vulcan",
    realName: "Monday regular",
    guardianProfileUrl: "https://www.theguardian.com/profile/vulcan",
    styleNote: "Accessible Monday successor to Rufus with clean charades, gentle anagrams, and wry double meanings.",
    difficulty: "Gentle",
  },
  {
    name: "Araucaria",
    realName: "Rev. John Graham (1921–2013)",
    guardianProfileUrl: "https://www.theguardian.com/profile/araucaria",
    styleNote: "The legendary Guardian giant: whimsical invention, sparkling wit, and unforgettable elegance.",
    difficulty: "Classic",
  },
  {
    name: "Paul",
    realName: "John Halpern",
    guardianProfileUrl: "https://www.theguardian.com/profile/paul",
    styleNote: "Mischievous, irreverent humour and bold lateral definitions that reward a playful mind.",
    difficulty: "Classic",
  },
  {
    name: "Nutmeg",
    realName: "Margaret Irvine (1947–2023)",
    guardianProfileUrl: "https://www.theguardian.com/profile/nutmeg",
    styleNote: "Admired by solvers and setters alike for understated fairness and silk-smooth surface readings.",
    difficulty: "Classic",
  },
  {
    name: "Philistine",
    realName: "Samer Nashef",
    guardianProfileUrl: "https://www.theguardian.com/profile/philistine",
    styleNote: "Cardiothoracic surgeon whose clues combine surgical precision with sparkling dry wit.",
    difficulty: "Classic",
  },
  {
    name: "Boatman",
    realName: "Ashley Knowles",
    guardianProfileUrl: "https://www.theguardian.com/profile/boatman",
    styleNote: "Playful masterclass host who loves tight thematic wordplay, cycling clues, and maritime mischief.",
    difficulty: "Classic",
  },
  {
    name: "Tramp",
    realName: "Neil Walker",
    guardianProfileUrl: "https://www.theguardian.com/profile/tramp",
    styleNote: "Mathematician known for airtight construction, lively modern surfaces, and ingenious wordplay.",
    difficulty: "Classic",
  },
  {
    name: "Brummie",
    realName: "Graham Nash",
    guardianProfileUrl: "https://www.theguardian.com/profile/brummie",
    styleNote: "Inventive mid-week setter with crisp, punchy clues and clever surface misdirection.",
    difficulty: "Classic",
  },
  {
    name: "Qaos",
    realName: "Guardian mathematical setter",
    guardianProfileUrl: "https://www.theguardian.com/profile/qaos",
    styleNote: "Science-minded compiler with crisp spoonerisms, clean swaps, and tight multi-step wordplay.",
    difficulty: "Classic",
  },
  {
    name: "Puck",
    realName: "Guardian playful setter",
    guardianProfileUrl: "https://www.theguardian.com/profile/puck",
    styleNote: "Playful, inventive clues with cheeky self-referential puns and tight container wordplay.",
    difficulty: "Classic",
  },
  {
    name: "Brendan",
    realName: "Brian Greer",
    guardianProfileUrl: "https://www.theguardian.com/profile/brendan",
    styleNote: "Former Times crossword editor celebrated for elegant, mathematically fair clues.",
    difficulty: "Classic",
  },
  {
    name: "Pasquale",
    realName: "Don Manley",
    guardianProfileUrl: "https://www.theguardian.com/profile/pasquale",
    styleNote: "The 'Don' of British crosswords: rigorous, traditional Ximenean craftsmanship and rich vocabulary.",
    difficulty: "Devious",
  },
  {
    name: "Vlad",
    realName: "Guardian Friday/Prize specialist",
    guardianProfileUrl: "https://www.theguardian.com/profile/vlad",
    styleNote: "Devious, concise, and razor-sharp — tough surfaces that click with a huge 'aha' once cracked.",
    difficulty: "Devious",
  },
] as const;

export const SETTER_MAP: ReadonlyMap<SetterName, SetterProfile> = new Map(
  SETTERS.map((s) => [s.name, s]),
);

// Typed Ximenean Cryptic Parse AST — mechanically evaluated and verified against clue.answer.
export type WordplayOp =
  | { op: "literal"; text: string; gloss: string }
  | { op: "abbrev"; clueToken: string; value: string; category: string }
  | { op: "anagram"; fodder: string | WordplayOp; result: string; indicator: string }
  | { op: "hidden"; fodder: string; result: string; indicator: string; reversed?: boolean }
  | { op: "acrostic"; words: string[]; result: string; indicator: string }
  | { op: "alternation"; fodder: string; parity: "odd" | "even"; result: string; indicator: string }
  | { op: "reverse"; inner: WordplayOp; indicator: string }
  | {
      op: "delete";
      from: WordplayOp;
      mode: "first" | "last" | "ends" | "middle" | "sub" | "keep-middle";
      remove?: string;
      indicator: string;
    }
  | { op: "container"; outer: WordplayOp; inner: WordplayOp; at: number; indicator: string }
  | { op: "charade"; parts: WordplayOp[] }
  | { op: "substitute"; base: WordplayOp; replace: string; withText: string; indicator: string }
  | { op: "cycle"; inner: WordplayOp; shift: number; indicator: string }
  | { op: "homophone"; soundsLike: string; result: string; indicator: string }
  | { op: "spoonerism"; phrase: string; swapped: string; result: string; indicator: string }
  | { op: "double_def"; def1: string; def2: string; result: string }
  | { op: "cryptic_def"; surface: string; wordplayNote: string; result: string };

export interface CuratedClue {
  id: string;
  clue: string;
  answer: string;
  /** Exact substring of clue acting as the straight definition (or full clue for cryptic_def). */
  definition: string;
  /** Where the definition sits: start, end, both (double-def), or whole (cryptic-def). */
  defPosition: "start" | "end" | "both" | "whole";
  /** Primary syllabus node trained by this clue. */
  node: NodeId;
  /** Guardian series difficulty tier: 1 (Quick Cryptic / gentle), 2 (Quiptic / Monday), 3 (Main / Prize). */
  difficulty: 1 | 2 | 3;
  setter: SetterName;
  puzzleName: string;
  clueNumber: string;
  date: string;
  guardianUrl: string;
  /** Optional playful surface-enjoyment note for Joe Hudson's "Enjoy first" lens. */
  surfaceJoy: string;
  /** Human-readable step-by-step summary generated/aligned with the verified parse AST. */
  explanation: string;
  /** Mechanically verified Ximenean parse AST. */
  parse: WordplayOp;
}

export interface CorpusFile {
  version: string;
  generatedAt: string;
  syllabusSource: string;
  clues: CuratedClue[];
}
