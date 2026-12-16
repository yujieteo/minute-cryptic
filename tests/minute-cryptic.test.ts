import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import {
  createInitialState,
  downwardEncompassings,
  earlyRepDiscount,
  isNodeUnlocked,
  recallAt,
  recordReview,
  scaffoldingLevel,
  selectNextClue,
  simulateCompression,
  upwardDependents,
} from "../src/fire.ts";
import { AVOIDED_FEELINGS, NOW_FEELINGS, buildDoubleBlindReset, noShameMessage, paceWhisper } from "../src/hudson.ts";
import { SETTERS, SYLLABUS_NODES, decodeCompactCorpus, type CompactCorpusFile, type CorpusFile } from "../src/schema.ts";
import { WORKBENCH_CSS } from "../src/ui.ts";
import { evaluateOp, formatParseEquation, verifyClue, verifyKnowledgeGraph } from "../src/verify.ts";

const corpus = JSON.parse(
  readFileSync(join(import.meta.dir, "..", "data", "clues.json"), "utf8"),
) as CorpusFile;

test("Guardian syllabus Knowledge Graph is a valid acyclic DAG", () => {
  expect(verifyKnowledgeGraph()).toEqual([]);
  expect(SYLLABUS_NODES.length).toBe(18);
});

test("every curated Guardian clue passes deterministic Ximenean parse-AST verification", () => {
  expect(corpus.clues.length).toBeGreaterThanOrEqual(190);
  const errors = corpus.clues.flatMap(verifyClue);
  expect(errors).toEqual([]);

  const ids = new Set(corpus.clues.map((c) => c.id));
  expect(ids.size).toBe(corpus.clues.length);

  for (const clue of corpus.clues) {
    expect(clue.parse).toBeDefined();
    expect(evaluateOp(clue.parse!)).toBe(clue.answer);
    expect(formatParseEquation(clue.parse!).length).toBeGreaterThan(3);
  }
});

test("10,000-clue gzipped Guardian corpus decodes cleanly with valid enumerations, definitions, and full syllabus coverage", () => {
  const gz = readFileSync(join(import.meta.dir, "..", "data", "clues.json.gz"));
  const compact = JSON.parse(gunzipSync(gz).toString("utf8")) as CompactCorpusFile;
  const decoded = decodeCompactCorpus(compact);
  expect(decoded.length).toBe(10_000);
  expect(new Set(decoded.map((c) => c.id)).size).toBe(10_000);
  expect(new Set(decoded.map((c) => c.node)).size).toBe(SYLLABUS_NODES.length);
  expect(decoded.filter((c) => c.proven).length).toBeGreaterThan(4000);
  for (const c of decoded) {
    expect(/^[A-Z]{4,12}$/.test(c.answer)).toBe(true);
    expect(c.clue.endsWith(`(${c.answer.length})`)).toBe(true);
    expect(c.definition.length).toBeGreaterThan(0);
  }
});

test("corpus covers all 18 Guardian syllabus nodes (>=3 clues each) and all 17 favourite setters", () => {
  for (const node of SYLLABUS_NODES) {
    const count = corpus.clues.filter((c) => c.node === node.id).length;
    expect(count, `node ${node.id} should have >=3 verified clues`).toBeGreaterThanOrEqual(3);
  }
  for (const setter of SETTERS) {
    const count = corpus.clues.filter((c) => c.setter === setter.name).length;
    expect(count, `setter ${setter.name} should have >=1 verified clue`).toBeGreaterThanOrEqual(1);
  }
});

test("FIRe downward fractional implicit credit propagates like lightning bolts from compound clues", () => {
  const start = Date.UTC(2026, 0, 1);
  const state = createInitialState();
  const venom = corpus.clues.find((c) => c.answer === "VENOM")!;
  expect(venom.node).toBe("compound-container");

  const anc = downwardEncompassings("compound-container");
  expect(anc.get("container")).toBe(0.85);
  expect(anc.get("abbreviations")).toBe(0.65);
  expect(anc.get("reversal")).toBe(0.5);

  const res = recordReview(state, venom, { passed: true, quality: 1.0, spottedDefinition: true }, start);
  expect(res.nextState.nodes["compound-container"].reps).toBe(1);
  expect(res.nextState.nodes["container"].reps).toBeCloseTo(0.85, 2);
  expect(res.nextState.nodes["abbreviations"].reps).toBeCloseTo(0.65, 2);
  expect(res.nextState.nodes["reversal"].reps).toBeCloseTo(0.5, 2);
  expect(res.nextState.totalImplicitCredit).toBeGreaterThan(1.5);
  expect(res.flows.some((f) => f.direction === "downward-credit")).toBe(true);
});

test("FIRe upward penalty propagation penalises dependents and queues targeted prerequisite remediation", () => {
  const day0 = Date.UTC(2026, 0, 1);
  const day2 = day0 + 2 * 86_400_000;
  let state = createInitialState();

  const anag = corpus.clues.find((c) => c.node === "anagram")!;
  const compAnag = corpus.clues.find((c) => c.node === "compound-anagram")!;

  state = recordReview(state, anag, { passed: true, quality: 1.0 }, day0).nextState;
  state = recordReview(state, compAnag, { passed: true, quality: 1.0 }, day0).nextState;
  const compStabilityBefore = state.nodes["compound-anagram"].stabilityDays;

  // Fail prerequisite -> upward penalty travels to compound-anagram
  const deps = upwardDependents("anagram");
  expect(deps.get("compound-anagram")).toBe(0.85);
  const failPrereq = recordReview(state, anag, { passed: false, quality: 0 }, day2);
  expect(failPrereq.nextState.nodes["compound-anagram"].stabilityDays).toBeLessThan(compStabilityBefore);
  expect(failPrereq.flows.some((f) => f.direction === "upward-penalty" && f.node === "compound-anagram")).toBe(true);

  // Fail compound clue -> triggers targeted prerequisite remediation
  const failComp = recordReview(failPrereq.nextState, compAnag, { passed: false, quality: 0 }, day2);
  expect(failComp.remediationTargets.length).toBeGreaterThan(0);
  const nextPicked = selectNextClue(failComp.nextState, corpus.clues, day2);
  expect(nextPicked.reason).toBe("remediation");
});

test("early-repetition discount and adaptive scaffolding behave monotonically", () => {
  expect(earlyRepDiscount(0.98, false)).toBeLessThan(earlyRepDiscount(0.75, false));
  expect(earlyRepDiscount(0, true)).toBe(1.0);

  let state = createInitialState();
  expect(scaffoldingLevel(state, "anagram")).toBe(0);
  expect(isNodeUnlocked(state, "hidden")).toBe(true);
  expect(isNodeUnlocked(state, "compound-anagram")).toBe(false);

  const anag = corpus.clues.find((c) => c.node === "anagram")!;
  let now = Date.UTC(2026, 0, 1);
  for (let i = 0; i < 4; i++) {
    state = recordReview(state, anag, { passed: true, quality: 1.0 }, now).nextState;
    now += 3 * 86_400_000;
  }
  expect(scaffoldingLevel(state, "anagram")).toBeGreaterThanOrEqual(1);
  expect(recallAt(state.nodes["anagram"], now)).toBeGreaterThan(0.5);
});

test("interleaved scheduler never repeats the same syllabus node consecutively when alternatives exist", () => {
  let state = createInitialState();
  let now = Date.UTC(2026, 0, 1);
  let prevNode: string | null = null;
  for (let i = 0; i < 12; i++) {
    const picked = selectNextClue(state, corpus.clues, now);
    expect(picked.clue.node).not.toBe(prevNode);
    prevNode = picked.clue.node;
    state = recordReview(state, picked.clue, { passed: true, quality: 1.0 }, now).nextState;
    now += 60_000;
  }
});

test("90-day FIRe simulation achieves measurable Spaced Repetition Compression over flat SRS", () => {
  const bench = simulateCompression(corpus.clues, 90);
  expect(bench.fireExplicitReviews).toBeLessThan(bench.flatExplicitReviews);
  expect(bench.compressionRatio).toBeGreaterThan(1.2);
  expect(bench.implicitCreditEarned).toBeGreaterThan(15);
});

test("Joe Hudson anti-procrastination engine returns calm, non-shaming resets", () => {
  for (const f of NOW_FEELINGS) {
    for (const a of AVOIDED_FEELINGS) {
      const reset = buildDoubleBlindReset(f.id, a.id);
      expect(reset.loop).toContain("Golden Algorithm");
      expect(reset.action).toContain("no cheating");
    }
  }
  expect(noShameMessage("Paul", 2)).toContain("shame");
  expect(paceWhisper(10)).toBe("");
  expect(paceWhisper(65)).toContain("1 min up");
});

test("WORKBENCH_CSS upholds Emil Kowalski design invariants", () => {
  const css = WORKBENCH_CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  expect(css).not.toMatch(/prefers-color-scheme/);
  expect(css).not.toMatch(/\bease-in(?:-out)?\b/);
  expect(css).not.toMatch(/(?<![-\w])ease-out\b/);
  for (const m of css.matchAll(/(?:transition(?:-duration)?|animation(?:-duration)?)\s*:[^;{}]+/g)) {
    for (const d of m[0].matchAll(/(\d+(?:\.\d+)?)(ms|s)\b/g)) {
      const ms = d[2] === "s" ? Number(d[1]) * 1000 : Number(d[1]);
      expect(ms).toBeLessThanOrEqual(300);
    }
  }
});
