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
    oneLineRule: "Answer sits verbatim across consecutive clue words.",
    indicators: ["in part", "some", "admitted by", "taste of", "somewhat", "piece of", "entertained by"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2011/oct/06/cryptic-crosswords-beginners-hidden-answers",
    encompasses: [],
  },
  {
    id: "double-def",
    tier: 1,
    title: "Double definitions",
    shortTitle: "Double def",
    oneLineRule: "Two independent definitions side by side, no wordplay.",
    indicators: ["(no indicator — look for two short halves)"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2011/nov/17/cryptic-crosswords-for-beginners-double-definitions",
    encompasses: [],
  },
  {
    id: "acrostic",
    tier: 1,
    title: "Initial letters",
    shortTitle: "Initials",
    oneLineRule: "First letter of each consecutive fodder word.",
    indicators: ["initially", "primarily", "starts to", "principally", "tips to", "leaders of"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/jan/27/cryptic-crosswords-for-beginners-initial-letters",
    encompasses: [],
  },
  {
    id: "alternation",
    tier: 1,
    title: "Alternate letters",
    shortTitle: "Alternation",
    oneLineRule: "Read every other letter (odd or even) through the fodder.",
    indicators: ["regularly", "oddly", "at regular intervals", "periodically", "evenly"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2013/jan/17/cryptic-crosswords-beginners-alternate-letters",
    encompasses: [],
  },
  {
    id: "anagram",
    tier: 1,
    title: "Anagrams",
    shortTitle: "Anagram",
    oneLineRule: "Rearrange the exact fodder letters to match the count.",
    indicators: ["cooked", "awful", "disturbed", "strangely", "wild", "tangled", "cast", "freely"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/series/cryptic-crosswords-for-beginners",
    encompasses: [],
  },
  {
    id: "reversal",
    tier: 1,
    title: "Backwards clues",
    shortTitle: "Reversal",
    oneLineRule: "Spell a synonym or hidden substring backwards.",
    indicators: ["upside down", "about", "served up", "back", "suffering setback", "receding", "reversed"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/jul/05/cryptic-crossword-beginners-backwards-clues",
    encompasses: [],
  },
  {
    id: "homophone",
    tier: 1,
    title: "Homophones & soundalikes",
    shortTitle: "Homophone",
    oneLineRule: "Synonym that sounds identical when spoken aloud.",
    indicators: ["we hear", "in audition", "loudly", "announced", "reporting", "when speaking", "you say", "say"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2011/dec/08/cryptic-crosswords-for-beginners-soundalikes",
    encompasses: [],
  },
  {
    id: "abbreviations",
    tier: 1,
    title: "Guardian bits & bobs",
    shortTitle: "Abbrevs",
    oneLineRule: "Standard shorthand: Roman numerals, compass, church, music, self.",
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
    oneLineRule: "Join synonyms or abbreviations end-to-end.",
    indicators: ["with", "after", "before", "on", "in front of", "(direct juxtaposition)"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/article/2024/jul/01/cryptic-crosswords-for-beginners-one-thing-on-top-of-another",
    encompasses: [{ id: "abbreviations", weight: 0.45 }],
  },
  {
    id: "deletion",
    tier: 2,
    title: "Letter surgery & deletions",
    shortTitle: "Deletion",
    oneLineRule: "Trim letters: behead, curtail, gut, or strip ends.",
    indicators: ["tailless", "without … to begin with", "heartless", "missing start", "not good", "lacking", "ignoring"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2019/oct/28/cryptic-crosswords-for-beginners-taking-most-of-a-word",
    encompasses: [{ id: "abbreviations", weight: 0.35 }],
  },
  {
    id: "container",
    tier: 2,
    title: "Containers & insertions",
    shortTitle: "Container",
    oneLineRule: "Place one word or abbreviation inside another.",
    indicators: ["in", "found in", "containing", "crossing", "carries", "entered in", "hampering"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2012/apr/19/cryptic-crosswords-for-beginners-containers",
    encompasses: [{ id: "abbreviations", weight: 0.5 }],
  },
  {
    id: "substitution",
    tier: 2,
    title: "Replacing one thing with another",
    shortTitle: "Substitution",
    oneLineRule: "Swap one letter or fragment inside a synonym.",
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
    oneLineRule: "Whole clue is one punning definition, often with ‘?’.",
    indicators: ["?", "punning literal reading"],
    guardianGuideUrl: "https://www.theguardian.com/crosswords/crossword-blog/2021/mar/15/cryptic-crosswords-for-beginners-cryptic-definitions",
    encompasses: [{ id: "double-def", weight: 0.5 }],
  },
  {
    id: "spoonerism",
    tier: 3,
    title: "Spoonerisms",
    shortTitle: "Spoonerism",
    oneLineRule: "Swap opening sounds of two synonyms.",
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
    oneLineRule: "Rotate letters cyclically from one end to the other.",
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
    oneLineRule: "Insertion combined with reversal, alternation, or abbreviations.",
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
    oneLineRule: "Delete or add an abbreviation, then anagram.",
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
    oneLineRule: "Charade with a reversed, deleted, or initialled chunk.",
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

export type SetterName = string;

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
    styleNote: "Crisp, welcoming Quick Cryptic clarity.",
    difficulty: "Gentle",
  },
  {
    name: "Picaroon",
    realName: "James Brydon",
    guardianProfileUrl: "https://www.theguardian.com/profile/picaroon",
    styleNote: "Pristine Ximenean precision, effortless surfaces.",
    difficulty: "Classic",
  },
  {
    name: "Rufus",
    realName: "Roger Squires (1932–2023)",
    guardianProfileUrl: "https://www.theguardian.com/profile/rufus",
    styleNote: "Monday legend: brief puns and cryptic definitions.",
    difficulty: "Gentle",
  },
  {
    name: "Everyman",
    realName: "Observer Sunday series (since 1945)",
    guardianProfileUrl: "https://www.theguardian.com/crosswords/series/everyman",
    styleNote: "Friendly Observer Sunday classic since 1945.",
    difficulty: "Gentle",
  },
  {
    name: "Vulcan",
    realName: "Monday regular",
    guardianProfileUrl: "https://www.theguardian.com/profile/vulcan",
    styleNote: "Accessible Monday charades and wry double meanings.",
    difficulty: "Gentle",
  },
  {
    name: "Araucaria",
    realName: "Rev. John Graham (1921–2013)",
    guardianProfileUrl: "https://www.theguardian.com/profile/araucaria",
    styleNote: "Legendary Guardian giant of wit and invention.",
    difficulty: "Classic",
  },
  {
    name: "Paul",
    realName: "John Halpern",
    guardianProfileUrl: "https://www.theguardian.com/profile/paul",
    styleNote: "Mischievous humour and bold lateral definitions.",
    difficulty: "Classic",
  },
  {
    name: "Nutmeg",
    realName: "Margaret Irvine (1947–2023)",
    guardianProfileUrl: "https://www.theguardian.com/profile/nutmeg",
    styleNote: "Understated fairness and silk-smooth surfaces.",
    difficulty: "Classic",
  },
  {
    name: "Philistine",
    realName: "Samer Nashef",
    guardianProfileUrl: "https://www.theguardian.com/profile/philistine",
    styleNote: "Surgical precision with sparkling dry wit.",
    difficulty: "Classic",
  },
  {
    name: "Boatman",
    realName: "Ashley Knowles",
    guardianProfileUrl: "https://www.theguardian.com/profile/boatman",
    styleNote: "Thematic wordplay, cycling clues, maritime mischief.",
    difficulty: "Classic",
  },
  {
    name: "Tramp",
    realName: "Neil Walker",
    guardianProfileUrl: "https://www.theguardian.com/profile/tramp",
    styleNote: "Airtight construction and lively modern surfaces.",
    difficulty: "Classic",
  },
  {
    name: "Brummie",
    realName: "Graham Nash",
    guardianProfileUrl: "https://www.theguardian.com/profile/brummie",
    styleNote: "Punchy mid-week clues and neat misdirection.",
    difficulty: "Classic",
  },
  {
    name: "Qaos",
    realName: "Guardian mathematical setter",
    guardianProfileUrl: "https://www.theguardian.com/profile/qaos",
    styleNote: "Clean swaps, spoonerisms, and tight wordplay.",
    difficulty: "Classic",
  },
  {
    name: "Puck",
    realName: "Guardian playful setter",
    guardianProfileUrl: "https://www.theguardian.com/profile/puck",
    styleNote: "Playful puns and tight container wordplay.",
    difficulty: "Classic",
  },
  {
    name: "Brendan",
    realName: "Brian Greer",
    guardianProfileUrl: "https://www.theguardian.com/profile/brendan",
    styleNote: "Elegant, mathematically fair clues.",
    difficulty: "Classic",
  },
  {
    name: "Pasquale",
    realName: "Don Manley",
    guardianProfileUrl: "https://www.theguardian.com/profile/pasquale",
    styleNote: "Rigorous traditional Ximenean craftsmanship.",
    difficulty: "Devious",
  },
  {
    name: "Vlad",
    realName: "Guardian Friday/Prize specialist",
    guardianProfileUrl: "https://www.theguardian.com/profile/vlad",
    styleNote: "Devious, concise surfaces with huge ‘aha’ clicks.",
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
  /** Mechanically verified Ximenean parse AST (present on full-AST gold clues). */
  parse?: WordplayOp;
  /** Pre-formatted parse equation (for compact 10k corpus rows). */
  parseEquation?: string;
  /** True when letter operations were mechanically proven to equal answer. */
  proven?: boolean;
}

export interface CorpusFile {
  version: string;
  generatedAt: string;
  syllabusSource: string;
  clues: CuratedClue[];
}

export type CompactRow = [
  string, // 0: id
  string, // 1: clue
  string, // 2: answer
  string, // 3: definition
  number, // 4: defPosIdx
  number, // 5: nodeIdx
  1 | 2 | 3, // 6: difficulty
  number, // 7: setterIdx
  string, // 8: puzzleName
  string, // 9: clueNumber
  string, // 10: date
  string, // 11: guardianUrl
  string, // 12: parseEquation
  string, // 13: explanation
  0 | 1, // 14: provenFlag
];

export interface CompactCorpusFile {
  version: string;
  generatedAt: string;
  nodes: NodeId[];
  defPositions: Array<CuratedClue["defPosition"]>;
  setters: string[];
  rows: CompactRow[];
}

export function decodeCompactCorpus(compact: CompactCorpusFile): CuratedClue[] {
  const out: CuratedClue[] = new Array(compact.rows.length);
  for (let i = 0; i < compact.rows.length; i++) {
    const r = compact.rows[i]!;
    out[i] = {
      id: r[0],
      clue: r[1],
      answer: r[2],
      definition: r[3],
      defPosition: compact.defPositions[r[4]] ?? "start",
      node: compact.nodes[r[5]] ?? "charade",
      difficulty: r[6],
      setter: compact.setters[r[7]] ?? "Guardian",
      puzzleName: r[8],
      clueNumber: r[9],
      date: r[10],
      guardianUrl: r[11],
      parseEquation: r[12],
      explanation: r[13],
      surfaceJoy: `Read ${compact.setters[r[7]] ?? "the setter"}’s surface first, then strip it back to wordplay.`,
      proven: r[14] === 1,
    };
  }
  return out;
}
