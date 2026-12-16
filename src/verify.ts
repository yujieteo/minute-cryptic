// Deterministic Ximenean Parse-AST Verifier & Knowledge-Graph DAG validator.
// Every clue shipped in minute-cryptic must evaluate mechanically to its exact Guardian solution.

import {
  NODE_MAP,
  SETTER_MAP,
  SYLLABUS_NODES,
  type CuratedClue,
  type NodeId,
  type WordplayOp,
} from "./schema.ts";

export function lettersOnly(text: string): string {
  return text.toUpperCase().replace(/[^A-Z]/g, "");
}

function sortedLetters(text: string): string {
  return [...lettersOnly(text)].sort().join("");
}

export function evaluateOp(op: WordplayOp): string {
  switch (op.op) {
    case "literal": {
      const val = lettersOnly(op.text);
      if (!val) throw new Error(`Empty literal text: ${op.gloss}`);
      return val;
    }
    case "abbrev": {
      const val = lettersOnly(op.value);
      if (!val) throw new Error(`Empty abbrev value for ${op.clueToken}`);
      return val;
    }
    case "anagram": {
      const fodder = typeof op.fodder === "string" ? lettersOnly(op.fodder) : evaluateOp(op.fodder);
      const result = lettersOnly(op.result);
      if (fodder.length === 0 || sortedLetters(fodder) !== sortedLetters(result)) {
        throw new Error(`Invalid anagram: "${fodder}" cannot rearrange to "${op.result}" (${result})`);
      }
      if (fodder === result) {
        throw new Error(`Trivial anagram: "${fodder}" is already "${op.result}"`);
      }
      return result;
    }
    case "hidden": {
      const fodder = lettersOnly(op.fodder);
      const result = lettersOnly(op.result);
      const haystack = op.reversed ? [...fodder].reverse().join("") : fodder;
      const idx = haystack.indexOf(result);
      if (idx < 0) {
        throw new Error(
          `Hidden word "${result}" not found inside "${op.fodder}"${op.reversed ? " (reversed)" : ""}`,
        );
      }
      if (idx === 0 && result.length === haystack.length) {
        throw new Error(`Hidden word "${result}" spans entire fodder "${op.fodder}"`);
      }
      return result;
    }
    case "acrostic": {
      const initials = op.words.map((w) => lettersOnly(w)[0] ?? "").join("");
      const result = lettersOnly(op.result);
      if (initials !== result) {
        throw new Error(`Acrostic initials "${initials}" from [${op.words.join(", ")}] != "${result}"`);
      }
      return result;
    }
    case "alternation": {
      const fodder = lettersOnly(op.fodder);
      const offset = op.parity === "odd" ? 0 : 1;
      let picked = "";
      for (let i = offset; i < fodder.length; i += 2) picked += fodder[i] ?? "";
      const result = lettersOnly(op.result);
      if (picked !== result) {
        throw new Error(`Alternation (${op.parity}) of "${op.fodder}" yields "${picked}", not "${result}"`);
      }
      return result;
    }
    case "reverse": {
      const inner = evaluateOp(op.inner);
      return [...inner].reverse().join("");
    }
    case "delete": {
      const base = evaluateOp(op.from);
      if (op.mode === "first") {
        if (base.length < 2) throw new Error(`Cannot behead "${base}"`);
        return base.slice(1);
      }
      if (op.mode === "last") {
        if (base.length < 2) throw new Error(`Cannot curtail "${base}"`);
        return base.slice(0, -1);
      }
      if (op.mode === "ends") {
        if (base.length < 3) throw new Error(`Cannot strip ends of "${base}"`);
        return base.slice(1, -1);
      }
      if (op.mode === "middle") {
        if (base.length < 3) throw new Error(`Cannot remove middle of "${base}"`);
        const mid = Math.floor(base.length / 2);
        return base.length % 2 === 1
          ? base.slice(0, mid) + base.slice(mid + 1)
          : base.slice(0, mid - 1) + base.slice(mid + 1);
      }
      if (op.mode === "keep-middle") {
        if (base.length < 3) throw new Error(`Cannot take centre of "${base}"`);
        const mid = Math.floor(base.length / 2);
        return base.length % 2 === 1 ? base[mid]! : base.slice(mid - 1, mid + 1);
      }
      const rem = lettersOnly(op.remove ?? "");
      if (!rem) throw new Error(`Deletion mode "sub" requires remove string`);
      const idx = base.indexOf(rem);
      if (idx < 0) throw new Error(`Cannot delete "${rem}" from "${base}"`);
      return base.slice(0, idx) + base.slice(idx + rem.length);
    }
    case "container": {
      const outer = evaluateOp(op.outer);
      const inner = evaluateOp(op.inner);
      if (op.at <= 0 || op.at >= outer.length) {
        throw new Error(`Container split index ${op.at} is not strictly interior to "${outer}"`);
      }
      return outer.slice(0, op.at) + inner + outer.slice(op.at);
    }
    case "charade": {
      if (op.parts.length < 2) throw new Error("Charade must combine at least 2 parts");
      return op.parts.map(evaluateOp).join("");
    }
    case "substitute": {
      const base = evaluateOp(op.base);
      const from = lettersOnly(op.replace);
      const to = lettersOnly(op.withText);
      const idx = base.indexOf(from);
      if (!from || idx < 0) {
        throw new Error(`Cannot replace "${from}" inside "${base}"`);
      }
      return base.slice(0, idx) + to + base.slice(idx + from.length);
    }
    case "cycle": {
      const inner = evaluateOp(op.inner);
      const n = inner.length;
      const k = ((op.shift % n) + n) % n;
      if (k === 0) throw new Error(`Trivial zero-shift cycle on "${inner}"`);
      return inner.slice(k) + inner.slice(0, k);
    }
    case "homophone": {
      const result = lettersOnly(op.result);
      if (!lettersOnly(op.soundsLike) || !result) throw new Error("Homophone requires soundsLike and result");
      return result;
    }
    case "spoonerism": {
      const result = lettersOnly(op.result);
      const swapped = lettersOnly(op.swapped);
      if (swapped !== result) {
        throw new Error(`Spoonerism swapped "${op.swapped}" != "${op.result}"`);
      }
      return result;
    }
    case "double_def": {
      if (!op.def1.trim() || !op.def2.trim()) throw new Error("Double definition requires two definitions");
      return lettersOnly(op.result);
    }
    case "cryptic_def": {
      if (!op.wordplayNote.trim()) throw new Error("Cryptic definition requires wordplayNote");
      return lettersOnly(op.result);
    }
  }
}

export function collectIndicators(op: WordplayOp): string[] {
  const out: string[] = [];
  const walk = (node: WordplayOp): void => {
    if ("indicator" in node && node.indicator.trim()) out.push(node.indicator.trim());
    if (node.op === "reverse" || node.op === "cycle") walk(node.inner);
    else if (node.op === "anagram" && typeof node.fodder !== "string") walk(node.fodder);
    else if (node.op === "delete") walk(node.from);
    else if (node.op === "container") {
      walk(node.outer);
      walk(node.inner);
    } else if (node.op === "charade") {
      for (const p of node.parts) walk(p);
    } else if (node.op === "substitute") {
      walk(node.base);
    }
  };
  walk(op);
  return out;
}

function normalizeForSubstring(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export function verifyClue(clue: CuratedClue): string[] {
  const errors: string[] = [];
  if (!/^[A-Z]{3,15}$/.test(clue.answer)) {
    errors.push(`${clue.id}: answer "${clue.answer}" must be a single uppercase word`);
  }
  const enumMatch = /\((\d+)\)\s*$/.exec(clue.clue);
  if (!enumMatch) {
    errors.push(`${clue.id}: clue missing single-word enumeration (N): "${clue.clue}"`);
  } else if (Number(enumMatch[1]) !== clue.answer.length) {
    errors.push(`${clue.id}: enumeration (${enumMatch[1]}) != answer length ${clue.answer.length}`);
  }
  if (!NODE_MAP.has(clue.node)) {
    errors.push(`${clue.id}: unknown syllabus node "${clue.node}"`);
  }
  if (!SETTER_MAP.has(clue.setter)) {
    errors.push(`${clue.id}: unknown setter "${clue.setter}"`);
  }
  if (!clue.guardianUrl.startsWith("https://www.theguardian.com/crosswords/")) {
    errors.push(`${clue.id}: guardianUrl must point to theguardian.com/crosswords/`);
  }

  const clueNorm = normalizeForSubstring(clue.clue.replace(/\(\d+\)\s*$/, ""));
  if (clue.defPosition === "both") {
    const parts = clue.definition.split("/").map((p) => normalizeForSubstring(p));
    for (const part of parts) {
      if (!part || !clueNorm.includes(part)) {
        errors.push(`${clue.id}: double-def span "${part}" not found in clue "${clue.clue}"`);
      }
    }
  } else if (clue.defPosition !== "whole") {
    const defNorm = normalizeForSubstring(clue.definition);
    if (!defNorm || !clueNorm.includes(defNorm)) {
      errors.push(`${clue.id}: definition "${clue.definition}" not found in clue "${clue.clue}"`);
    }
  }

  if (clue.parse) {
    try {
      const computed = evaluateOp(clue.parse);
      if (computed !== clue.answer) {
        errors.push(`${clue.id}: parse AST evaluated to "${computed}", expected "${clue.answer}"`);
      }
    } catch (err) {
      errors.push(`${clue.id}: parse AST error — ${err instanceof Error ? err.message : String(err)}`);
    }

    for (const ind of collectIndicators(clue.parse)) {
      const indNorm = normalizeForSubstring(ind);
      if (indNorm && !clueNorm.includes(indNorm)) {
        errors.push(`${clue.id}: indicator "${ind}" not found verbatim in clue "${clue.clue}"`);
      }
    }
  }

  return errors;
}

export function verifyKnowledgeGraph(): string[] {
  const errors: string[] = [];
  const visiting = new Set<NodeId>();
  const visited = new Set<NodeId>();

  const dfs = (id: NodeId, path: NodeId[]): void => {
    if (visiting.has(id)) {
      errors.push(`Cycle detected in syllabus DAG: ${[...path, id].join(" -> ")}`);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const node = NODE_MAP.get(id);
    if (!node) {
      errors.push(`Missing node "${id}"`);
      return;
    }
    for (const edge of node.encompasses) {
      if (edge.weight <= 0 || edge.weight > 1) {
        errors.push(`Edge ${id} -> ${edge.id} has out-of-range weight ${edge.weight}`);
      }
      if (!NODE_MAP.has(edge.id)) {
        errors.push(`Edge ${id} -> ${edge.id} targets unknown node`);
      } else {
        dfs(edge.id, [...path, id]);
      }
    }
    visiting.delete(id);
    visited.add(id);
  };

  for (const node of SYLLABUS_NODES) {
    dfs(node.id, []);
  }
  return errors;
}

/** Format a compact human-readable Ximenean derivation string from a verified AST. */
export function formatParseEquation(op: WordplayOp): string {
  switch (op.op) {
    case "literal":
      return `${op.text.toUpperCase()} (${op.gloss})`;
    case "abbrev":
      return `${op.value.toUpperCase()} (${op.clueToken} · ${op.category})`;
    case "anagram":
      return `anagram(${typeof op.fodder === "string" ? `"${op.fodder}"` : formatParseEquation(op.fodder)}) → ${op.result}`;
    case "hidden":
      return `${op.reversed ? "reversed " : ""}hidden in "${op.fodder}" → ${op.result}`;
    case "acrostic":
      return `initials(${op.words.join(" ")}) → ${op.result}`;
    case "alternation":
      return `${op.parity} letters of "${op.fodder}" → ${op.result}`;
    case "reverse":
      return `reverse(${formatParseEquation(op.inner)}) → ${evaluateOp(op)}`;
    case "delete":
      return `delete(${op.mode}${op.remove ? ` "${op.remove}"` : ""} from ${formatParseEquation(op.from)}) → ${evaluateOp(op)}`;
    case "container":
      return `${formatParseEquation(op.inner)} inside ${formatParseEquation(op.outer)} → ${evaluateOp(op)}`;
    case "charade":
      return `${op.parts.map(formatParseEquation).join(" + ")} → ${evaluateOp(op)}`;
    case "substitute":
      return `${formatParseEquation(op.base)} [${op.replace}→${op.withText}] → ${evaluateOp(op)}`;
    case "cycle":
      return `cycle(${formatParseEquation(op.inner)}) → ${evaluateOp(op)}`;
    case "homophone":
      return `sounds like "${op.soundsLike}" → ${op.result}`;
    case "spoonerism":
      return `Spooner("${op.phrase}") → "${op.swapped}" → ${op.result}`;
    case "double_def":
      return `def 1: "${op.def1}" | def 2: "${op.def2}"`;
    case "cryptic_def":
      return `${op.wordplayNote}`;
  }
}
