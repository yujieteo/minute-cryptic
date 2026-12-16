// Hierarchical Spaced Repetition System (HSRS) with Fractional Implicit Repetition (FIRe)
// Implemented directly from Justin Skycak, "The Math Academy Way" (Ch. 4, 18, 19, 29):
//   - Downward fractional implicit repetition credit ("lightning bolts") along encompassing DAG edges
//   - Upward failure penalty propagation ("growing trees") + targeted key-prerequisite remediation
//   - Early-repetition discounting so premature implicit reps do not artificially inflate intervals
//   - Student-topic learning speed calibration (Ch. 29)
//   - Interleaved scheduling (Ch. 19) to prevent blocked-practice illusion of fluency
//   - Adaptive scaffolding fading as node mastery rises (Ch. 15–16)

import { NODE_MAP, SYLLABUS_NODES, type CuratedClue, type NodeId, type SetterName } from "./schema.ts";

export interface NodeMemory {
  /** Cumulative effective repetitions (explicit + discounted FIRe implicit credit). */
  reps: number;
  /** Half-life stability in days (time until recall decays to 0.5). */
  stabilityDays: number;
  /** Last review timestamp in ms (0 if unseen). */
  lastReviewMs: number;
  /** Calibrated student-topic learning speed multiplier in [0.6, 1.8]. */
  learningSpeed: number;
  attempts: number;
  successes: number;
  /** True if flagged for targeted prerequisite remediation after a compound failure. */
  needsRemediation: boolean;
}

export interface LearnerState {
  version: number;
  nodes: Record<NodeId, NodeMemory>;
  /** Recent clue IDs to avoid immediate repeats. */
  recentClueIds: string[];
  /** Clue IDs solved by the learner (for exercise picker checkmarks). */
  solvedClueIds: string[];
  /** Recent syllabus nodes to enforce interleaving (Ch. 19). */
  recentNodes: NodeId[];
  /** Recent setters to keep Guardian voices varied. */
  recentSetters: SetterName[];
  /** Cumulative explicit reviews vs. implicit FIRe credits earned (for compression metrics). */
  totalExplicitReps: number;
  totalImplicitCredit: number;
  /** Number of sessions completed without shame or streak coercion. */
  cluesExplored: number;
  /** Definition-boundary accuracy tracker (parse discrimination metric). */
  defChecks: number;
  defHits: number;
}

export interface FIReFlowStep {
  node: NodeId;
  direction: "direct" | "downward-credit" | "upward-penalty";
  weight: number;
  effectiveDelta: number;
  stabilityBefore: number;
  stabilityAfter: number;
}

export interface ReviewOutcome {
  passed: boolean;
  /** Quality in [0, 1]: 1.0 = unassisted solve, 0.75 = solved with 1 step, 0.45 = solved with 2 steps, 0 = revealed/missed. */
  quality: number;
  /** Whether the user spotted the definition boundary before checking/revealing. */
  spottedDefinition?: boolean;
}

export interface ReviewResult {
  nextState: LearnerState;
  flows: FIReFlowStep[];
  remediationTargets: NodeId[];
}

const MS_PER_DAY = 86_400_000;
const BASE_STABILITY_DAYS = 1.0;
const DUE_RECALL_THRESHOLD = 0.85;
const MASTERY_REPS_UNLOCK = 0.8;

export function createInitialState(): LearnerState {
  const nodes = {} as Record<NodeId, NodeMemory>;
  for (const n of SYLLABUS_NODES) {
    nodes[n.id] = {
      reps: 0,
      stabilityDays: 0,
      lastReviewMs: 0,
      learningSpeed: 1.0,
      attempts: 0,
      successes: 0,
      needsRemediation: false,
    };
  }
  return {
    version: 1,
    nodes,
    recentClueIds: [],
    solvedClueIds: [],
    recentNodes: [],
    recentSetters: [],
    totalExplicitReps: 0,
    totalImplicitCredit: 0,
    cluesExplored: 0,
    defChecks: 0,
    defHits: 0,
  };
}

/** Exponential forgetting curve R(t) = 2^(-dt / S). Returns 0 for unseen nodes. */
export function recallAt(mem: NodeMemory, nowMs: number): number {
  if (mem.reps <= 0 || mem.stabilityDays <= 0 || mem.lastReviewMs <= 0) return 0;
  const elapsedDays = Math.max(0, (nowMs - mem.lastReviewMs) / MS_PER_DAY);
  return Math.pow(2, -elapsedDays / mem.stabilityDays);
}

/**
 * Early-repetition discount (Math Academy Way, Ch. 29):
 * Repetitions arriving while recall is already near 1.0 carry less spacing benefit
 * than repetitions arriving near the forgetting boundary (R <= 0.80).
 */
export function earlyRepDiscount(recall: number, isFirstRep: boolean): number {
  if (isFirstRep) return 1.0;
  const deficit = Math.max(0, 1 - recall);
  return Math.min(1.0, Math.max(0.2, deficit / 0.2));
}

/**
 * Compute all transitive downward encompassing weights from a source node
 * ("credit travels downwards through the knowledge graph like lightning bolts").
 * Takes maximum multiplicative path weight per ancestor to prevent diamond double-counting.
 */
export function downwardEncompassings(source: NodeId): Map<NodeId, number> {
  const best = new Map<NodeId, number>();
  const queue: Array<{ id: NodeId; weight: number }> = [{ id: source, weight: 1.0 }];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const node = NODE_MAP.get(cur.id);
    if (!node) continue;
    for (const edge of node.encompasses) {
      const nextWeight = cur.weight * edge.weight;
      if (nextWeight < 0.05) continue;
      if (nextWeight > (best.get(edge.id) ?? 0)) {
        best.set(edge.id, nextWeight);
        queue.push({ id: edge.id, weight: nextWeight });
      }
    }
  }
  return best;
}

/**
 * Compute all transitive upward dependents of a failed node
 * ("penalties travel upwards through the knowledge graph like growing trees").
 */
export function upwardDependents(source: NodeId): Map<NodeId, number> {
  const reverseAdj = new Map<NodeId, Array<{ id: NodeId; weight: number }>>();
  for (const n of SYLLABUS_NODES) {
    for (const e of n.encompasses) {
      const list = reverseAdj.get(e.id) ?? [];
      list.push({ id: n.id, weight: e.weight });
      reverseAdj.set(e.id, list);
    }
  }

  const best = new Map<NodeId, number>();
  const queue: Array<{ id: NodeId; weight: number }> = [{ id: source, weight: 1.0 }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const parent of reverseAdj.get(cur.id) ?? []) {
      const nextWeight = cur.weight * parent.weight;
      if (nextWeight < 0.05) continue;
      if (nextWeight > (best.get(parent.id) ?? 0)) {
        best.set(parent.id, nextWeight);
        queue.push({ id: parent.id, weight: nextWeight });
      }
    }
  }
  return best;
}

/** Whether a node's direct prerequisites are mastered enough to unlock it on the frontier. */
export function isNodeUnlocked(state: LearnerState, id: NodeId): boolean {
  const node = NODE_MAP.get(id);
  if (!node) return false;
  if (node.encompasses.length === 0) return true;
  return node.encompasses.every((e) => state.nodes[e.id].reps >= MASTERY_REPS_UNLOCK);
}

/** Adaptive scaffolding level (0 = explicit Quick Cryptic hint, 1 = on-demand, 2 = unlabelled Guardian mode). */
export function scaffoldingLevel(state: LearnerState, id: NodeId): 0 | 1 | 2 {
  const mem = state.nodes[id];
  if (mem.reps < 1.2) return 0;
  if (mem.reps < 2.8) return 1;
  return 2;
}

/** Apply one clue review and propagate FIRe credit (downward) or penalty (upward). */
export function recordReview(
  state: LearnerState,
  clue: CuratedClue,
  outcome: ReviewOutcome,
  nowMs: number,
): ReviewResult {
  const nextNodes = {} as Record<NodeId, NodeMemory>;
  for (const n of SYLLABUS_NODES) {
    nextNodes[n.id] = { ...state.nodes[n.id] };
  }

  const flows: FIReFlowStep[] = [];
  const remediationTargets: NodeId[] = [];
  const target = nextNodes[clue.node];
  const prevStability = target.stabilityDays;
  const rBefore = recallAt(target, nowMs);
  const isFirst = target.reps === 0;

  target.attempts += 1;

  let implicitCreditEarned = 0;

  if (outcome.passed) {
    target.successes += 1;
    target.needsRemediation = false;
    const discount = earlyRepDiscount(rBefore, isFirst);
    const repGain = Math.max(0.25, outcome.quality) * discount;
    target.learningSpeed = Math.min(1.8, target.learningSpeed * (outcome.quality >= 0.9 ? 1.07 : 1.02));
    target.reps = Number((target.reps + repGain).toFixed(4));
    const growth = 1 + (1.35 * outcome.quality * target.learningSpeed) * discount;
    target.stabilityDays = Number(
      (prevStability <= 0 ? BASE_STABILITY_DAYS * target.learningSpeed : prevStability * growth).toFixed(3),
    );
    target.lastReviewMs = nowMs;

    flows.push({
      node: clue.node,
      direction: "direct",
      weight: 1.0,
      effectiveDelta: Number(repGain.toFixed(3)),
      stabilityBefore: prevStability,
      stabilityAfter: target.stabilityDays,
    });

    // FIRe downward credit propagation ("lightning bolts")
    for (const [ancId, weight] of downwardEncompassings(clue.node)) {
      const anc = nextNodes[ancId];
      const ancPrevS = anc.stabilityDays;
      const ancR = recallAt(anc, nowMs);
      const ancDiscount = earlyRepDiscount(ancR, anc.reps === 0);
      const credit = Number((weight * outcome.quality * ancDiscount).toFixed(4));
      if (credit <= 0) continue;

      anc.reps = Number((anc.reps + credit).toFixed(4));
      const ancGrowth = 1 + 1.15 * credit * anc.learningSpeed;
      anc.stabilityDays = Number(
        (ancPrevS <= 0 ? BASE_STABILITY_DAYS * Math.max(0.6, weight) : ancPrevS * ancGrowth).toFixed(3),
      );
      anc.lastReviewMs = nowMs;
      if (anc.reps >= MASTERY_REPS_UNLOCK) anc.needsRemediation = false;
      implicitCreditEarned += credit;

      flows.push({
        node: ancId,
        direction: "downward-credit",
        weight: Number(weight.toFixed(2)),
        effectiveDelta: Number(credit.toFixed(3)),
        stabilityBefore: ancPrevS,
        stabilityAfter: anc.stabilityDays,
      });
    }
  } else {
    // Miss or full reveal: gently shrink stability without shaming, and apply upward FIRe penalty.
    target.learningSpeed = Math.max(0.6, Number((target.learningSpeed * 0.92).toFixed(3)));
    target.stabilityDays = Number(Math.max(0.5, prevStability * 0.55).toFixed(3));
    target.lastReviewMs = nowMs;
    target.reps = Number(Math.max(0.25, target.reps * 0.75).toFixed(4));

    flows.push({
      node: clue.node,
      direction: "direct",
      weight: 1.0,
      effectiveDelta: -Number((prevStability - target.stabilityDays).toFixed(3)),
      stabilityBefore: prevStability,
      stabilityAfter: target.stabilityDays,
    });

    // FIRe upward penalty propagation ("growing trees")
    for (const [depId, weight] of upwardDependents(clue.node)) {
      const dep = nextNodes[depId];
      if (dep.reps <= 0) continue;
      const depPrevS = dep.stabilityDays;
      const penaltyFactor = Math.max(0.5, 1 - 0.45 * weight);
      dep.stabilityDays = Number(Math.max(0.5, depPrevS * penaltyFactor).toFixed(3));
      flows.push({
        node: depId,
        direction: "upward-penalty",
        weight: Number(weight.toFixed(2)),
        effectiveDelta: -Number((depPrevS - dep.stabilityDays).toFixed(3)),
        stabilityBefore: depPrevS,
        stabilityAfter: dep.stabilityDays,
      });
    }

    // Targeted Key-Prerequisite Remediation (Math Academy Way, Ch. 4):
    // When a compound/Tier 2-3 clue fails, flag its weakest direct prerequisite for a quick refresher.
    const nodeDef = NODE_MAP.get(clue.node);
    if (nodeDef && nodeDef.encompasses.length > 0) {
      const weakest = [...nodeDef.encompasses]
        .sort((a, b) => recallAt(nextNodes[a.id], nowMs) - recallAt(nextNodes[b.id], nowMs))[0];
      if (weakest) {
        nextNodes[weakest.id].needsRemediation = true;
        remediationTargets.push(weakest.id);
      }
    }
  }

  const nextState: LearnerState = {
    version: state.version,
    nodes: nextNodes,
    recentClueIds: [clue.id, ...state.recentClueIds.filter((x) => x !== clue.id)].slice(0, 16),
    solvedClueIds: outcome.passed
      ? Array.from(new Set([...state.solvedClueIds, clue.id]))
      : state.solvedClueIds,
    recentNodes: [clue.node, ...state.recentNodes].slice(0, 6),
    recentSetters: [clue.setter, ...state.recentSetters].slice(0, 6),
    totalExplicitReps: state.totalExplicitReps + 1,
    totalImplicitCredit: Number((state.totalImplicitCredit + implicitCreditEarned).toFixed(3)),
    cluesExplored: state.cluesExplored + 1,
    defChecks: state.defChecks + (outcome.spottedDefinition !== undefined ? 1 : 0),
    defHits: state.defHits + (outcome.spottedDefinition ? 1 : 0),
  };

  return { nextState, flows, remediationTargets };
}

export interface SelectionOptions {
  focusNode?: NodeId | null;
  focusSetter?: SetterName | null;
}

export interface SelectedClue {
  clue: CuratedClue;
  reason: "remediation" | "review-due" | "frontier" | "focus" | "interleaved-practice";
  reasonLabel: string;
}

/**
 * Interleaved HSRS scheduler (Math Academy Way Ch. 19 + 29):
 * Priority:
 *   1. User filter (specific syllabus node or Guardian setter)
 *   2. Targeted prerequisite remediation after a compound miss
 *   3. Overdue spaced reviews (recall < 0.85), preferring higher-tier nodes that compress multiple due ancestors!
 *   4. Unlocked frontier nodes (minimum effective dose progression from Tier 1 -> 2 -> 3)
 *   5. Interleaved practice across unlocked nodes
 * Strict interleaving guard: never repeat the immediately preceding node when >= 2 eligible nodes exist.
 */
export function selectNextClue(
  state: LearnerState,
  corpus: readonly CuratedClue[],
  nowMs: number,
  options: SelectionOptions = {},
): SelectedClue {
  const recentIds = new Set(state.recentClueIds.slice(0, 8));
  const lastNode = state.recentNodes[0] ?? null;
  const lastSetter = state.recentSetters[0] ?? null;

  const pickBestClue = (candidates: readonly CuratedClue[]): CuratedClue => {
    const solvedSet = new Set(state.solvedClueIds);
    const unsolved = candidates.filter((c) => !solvedSet.has(c.id));
    const base = unsolved.length > 0 ? unsolved : candidates;
    const fresh = base.filter((c) => !recentIds.has(c.id));
    const pool = fresh.length > 0 ? fresh : base;
    const variedSetter = pool.filter((c) => c.setter !== lastSetter);
    const finalPool = variedSetter.length > 0 ? variedSetter : pool;
    // Prefer mechanically proven clues & gentle difficulty on early nodes, rising with reps
    let best = finalPool[0]!;
    let bestScore = Infinity;
    for (let i = 0; i < finalPool.length; i++) {
      const c = finalPool[i]!;
      const reps = state.nodes[c.node].reps;
      const targetDiff = reps < 1.2 ? 1 : reps < 2.5 ? 2 : 3;
      const score = Math.abs(c.difficulty - targetDiff) * 4 + (c.proven ? 0 : 2);
      if (score < bestScore) {
        bestScore = score;
        best = c;
        if (score === 0) break;
      }
    }
    return best;
  };

  if (options.focusNode) {
    const pool = corpus.filter((c) => c.node === options.focusNode);
    if (pool.length > 0) {
      const clue = pickBestClue(pool);
      const title = NODE_MAP.get(options.focusNode)?.title ?? options.focusNode;
      return { clue, reason: "focus", reasonLabel: `Focused drill: ${title}` };
    }
  }

  if (options.focusSetter) {
    const pool = corpus.filter((c) => c.setter === options.focusSetter);
    if (pool.length > 0) {
      const clue = pickBestClue(pool);
      return { clue, reason: "focus", reasonLabel: `Curated setter: ${options.focusSetter}` };
    }
  }

  const eligibleByNode = (nodeId: NodeId): CuratedClue[] => corpus.filter((c) => c.node === nodeId);

  const interleaveFilter = (nodeIds: NodeId[]): NodeId[] => {
    const nonRepeat = nodeIds.filter((id) => id !== lastNode);
    return nonRepeat.length > 0 ? nonRepeat : nodeIds;
  };

  // 1. Targeted prerequisite remediation
  const remNodes = interleaveFilter(
    SYLLABUS_NODES.map((n) => n.id).filter((id) => state.nodes[id].needsRemediation && eligibleByNode(id).length > 0),
  );
  if (remNodes.length > 0) {
    const chosenNode = remNodes[0]!;
    return {
      clue: pickBestClue(eligibleByNode(chosenNode)),
      reason: "remediation",
      reasonLabel: `Targeted prerequisite refresher: ${NODE_MAP.get(chosenNode)?.shortTitle}`,
    };
  }

  // 2. Overdue reviews — exploit Spaced Repetition Compression!
  // If an unlocked compound node encompasses multiple due prerequisites, reviewing it compresses them in one clue.
  const dueNodes = SYLLABUS_NODES.map((n) => n.id).filter((id) => {
    const m = state.nodes[id];
    return m.reps > 0 && recallAt(m, nowMs) < DUE_RECALL_THRESHOLD && eligibleByNode(id).length > 0;
  });

  if (dueNodes.length > 0) {
    const dueSet = new Set(dueNodes);
    const unlockedCompressors = interleaveFilter(
      SYLLABUS_NODES.map((n) => n.id).filter((id) => {
        if (!isNodeUnlocked(state, id) || eligibleByNode(id).length === 0) return false;
        const anc = downwardEncompassings(id);
        let covered = dueSet.has(id) ? 1 : 0;
        for (const [aId, w] of anc) {
          if (dueSet.has(aId) && w >= 0.45) covered += w;
        }
        return covered >= 1.15;
      }),
    );

    if (unlockedCompressors.length > 0) {
      const bestCompressor = unlockedCompressors.sort((a, b) => {
        const score = (id: NodeId): number => {
          let s = dueSet.has(id) ? 1 : 0;
          for (const [aId, w] of downwardEncompassings(id)) if (dueSet.has(aId)) s += w;
          return s;
        };
        return score(b) - score(a);
      })[0]!;
      return {
        clue: pickBestClue(eligibleByNode(bestCompressor)),
        reason: "review-due",
        reasonLabel: `FIRe compressed review: ${NODE_MAP.get(bestCompressor)?.shortTitle}`,
      };
    }

    const dueFiltered = interleaveFilter(dueNodes).sort(
      (a, b) => recallAt(state.nodes[a], nowMs) - recallAt(state.nodes[b], nowMs),
    );
    const nextDue = dueFiltered[0]!;
    return {
      clue: pickBestClue(eligibleByNode(nextDue)),
      reason: "review-due",
      reasonLabel: `Spaced review due: ${NODE_MAP.get(nextDue)?.shortTitle}`,
    };
  }

  // 3. Frontier: unlocked unseen or below-mastery nodes, preferring lower tiers first and interleaving
  const frontier = interleaveFilter(
    SYLLABUS_NODES.filter(
      (n) => isNodeUnlocked(state, n.id) && state.nodes[n.id].reps < 1.5 && eligibleByNode(n.id).length > 0,
    )
      .sort((a, b) => a.tier - b.tier || state.nodes[a.id].reps - state.nodes[b.id].reps)
      .map((n) => n.id),
  );
  if (frontier.length > 0) {
    const chosen = frontier[0]!;
    const node = NODE_MAP.get(chosen)!;
    return {
      clue: pickBestClue(eligibleByNode(chosen)),
      reason: "frontier",
      reasonLabel: state.nodes[chosen].reps === 0 ? `New syllabus device: ${node.shortTitle}` : `Consolidating: ${node.shortTitle}`,
    };
  }

  // 4. Interleaved mastery maintenance across all unlocked nodes
  const allUnlocked = interleaveFilter(
    SYLLABUS_NODES.map((n) => n.id).filter((id) => isNodeUnlocked(state, id) && eligibleByNode(id).length > 0),
  ).sort((a, b) => recallAt(state.nodes[a], nowMs) - recallAt(state.nodes[b], nowMs));

  const chosen = allUnlocked[0] ?? corpus[0]!.node;
  return {
    clue: pickBestClue(eligibleByNode(chosen)),
    reason: "interleaved-practice",
    reasonLabel: `Interleaved Guardian drill: ${NODE_MAP.get(chosen)?.shortTitle}`,
  };
}

export interface CompressionBenchmark {
  days: number;
  fireExplicitReviews: number;
  flatExplicitReviews: number;
  compressionRatio: number;
  implicitCreditEarned: number;
}

/**
 * Deterministic simulation comparing FIRe-HSRS against a flat non-hierarchical SRS
 * maintaining recall >= 0.85 across all 18 Guardian syllabus nodes over `days` days.
 */
export function simulateCompression(corpus: readonly CuratedClue[], days = 90): CompressionBenchmark {
  let fireState = createInitialState();
  const flatMem = new Map<NodeId, NodeMemory>();
  for (const n of SYLLABUS_NODES) {
    flatMem.set(n.id, {
      reps: 0,
      stabilityDays: 0,
      lastReviewMs: 0,
      learningSpeed: 1.0,
      attempts: 0,
      successes: 0,
      needsRemediation: false,
    });
  }

  let flatReviews = 0;
  const startMs = Date.UTC(2026, 0, 1);

  for (let d = 0; d < days; d++) {
    const now = startMs + d * MS_PER_DAY;
    // FIRe learner clears any due or newly unlocked frontier items (capped at 4 clues/day)
    for (let step = 0; step < 4; step++) {
      const hasDueOrNew = SYLLABUS_NODES.some((n) => {
        if (!isNodeUnlocked(fireState, n.id)) return false;
        const m = fireState.nodes[n.id];
        return m.reps === 0 || recallAt(m, now) < DUE_RECALL_THRESHOLD;
      });
      if (!hasDueOrNew) break;
      const picked = selectNextClue(fireState, corpus, now);
      fireState = recordReview(fireState, picked.clue, { passed: true, quality: 1.0 }, now).nextState;
    }

    // Flat SRS learner must review every single node independently (no downward credit)
    for (const n of SYLLABUS_NODES) {
      const m = flatMem.get(n.id)!;
      const r = recallAt(m, now);
      if (m.reps === 0 || r < DUE_RECALL_THRESHOLD) {
        const discount = earlyRepDiscount(r, m.reps === 0);
        m.reps += discount;
        m.stabilityDays = m.stabilityDays <= 0 ? BASE_STABILITY_DAYS : m.stabilityDays * (1 + 1.35 * discount);
        m.lastReviewMs = now;
        flatReviews += 1;
      }
    }
  }

  const ratio = Number((flatReviews / Math.max(1, fireState.totalExplicitReps)).toFixed(2));
  return {
    days,
    fireExplicitReviews: fireState.totalExplicitReps,
    flatExplicitReviews: flatReviews,
    compressionRatio: ratio,
    implicitCreditEarned: Number(fireState.totalImplicitCredit.toFixed(1)),
  };
}
