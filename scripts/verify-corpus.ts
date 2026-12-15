// Standalone corpus verification & Math Academy Way FIRe compression benchmark.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { simulateCompression } from "../src/fire.ts";
import { SETTERS, SYLLABUS_NODES, type CorpusFile } from "../src/schema.ts";
import { verifyClue, verifyKnowledgeGraph } from "../src/verify.ts";

const corpusPath = join(import.meta.dir, "..", "data", "clues.json");
const corpus = JSON.parse(readFileSync(corpusPath, "utf8")) as CorpusFile;

const graphErrors = verifyKnowledgeGraph();
const clueErrors = corpus.clues.flatMap(verifyClue);

if (graphErrors.length > 0 || clueErrors.length > 0) {
  console.error("VERIFICATION FAILED:");
  for (const e of [...graphErrors, ...clueErrors]) console.error(" -", e);
  process.exit(1);
}

const byNode = new Map<string, number>();
const bySetter = new Map<string, number>();
for (const c of corpus.clues) {
  byNode.set(c.node, (byNode.get(c.node) ?? 0) + 1);
  bySetter.set(c.setter, (bySetter.get(c.setter) ?? 0) + 1);
}

const bench = simulateCompression(corpus.clues, 90);

console.log(`Corpus verified: ${corpus.clues.length} single-word Guardian clues, 0 AST errors.`);
console.log(`Syllabus nodes covered: ${byNode.size}/${SYLLABUS_NODES.length}`);
console.log(`Guardian setters covered: ${bySetter.size}/${SETTERS.length}`);
console.log(
  `90-day FIRe Spaced Repetition Compression: ${bench.fireExplicitReviews} FIRe explicit reviews vs ${bench.flatExplicitReviews} flat SRS reviews (${bench.compressionRatio}x compression, +${bench.implicitCreditEarned} implicit reps).`,
);
