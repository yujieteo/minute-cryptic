// Minimalist Emil Kowalski UI for One-Minute Guardian Cryptic Trainer.
// Features: Play stage, interactive SVG Syllabus Learning Tree (DAG) with exercise picker,
// Guardian Setter picker, and low-word-count Joe Hudson stuckness reset.
// Strict invariants: light-only, var(--ease-out) only, <=300ms transitions, hover-guarded :hover,
// zero inline style= HTML attributes, 44px tap areas, zero external runtime dependencies.

import {
  createInitialState,
  downwardEncompassings,
  isNodeUnlocked,
  recallAt,
  recordReview,
  scaffoldingLevel,
  selectNextClue,
  upwardDependents,
  type FIReFlowStep,
  type LearnerState,
  type SelectedClue,
} from "./fire.ts";
import {
  AVOIDED_FEELINGS,
  HUDSON_TOOLKIT_URL,
  NOW_FEELINGS,
  buildDoubleBlindReset,
  noShameMessage,
  paceWhisper,
} from "./hudson.ts";
import {
  NODE_MAP,
  SETTER_MAP,
  SYLLABUS_NODES,
  decodeCompactCorpus,
  type CompactCorpusFile,
  type CorpusFile,
  type CuratedClue,
  type NodeId,
  type SetterName,
} from "./schema.ts";
import { formatParseEquation, lettersOnly } from "./verify.ts";

export const WORKBENCH_CSS = `
.mc { --mc-blue: #0d74ce; --mc-orange: #cc4e00; --mc-violet: #6550b9; --mc-grass: #2a7e3b; }
.mc [hidden] { display: none !important; }
.mc-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 10px; font-size: var(--small); }
.mc-tabs { display: inline-flex; padding: 2px; background: var(--gray2); border: 1px solid var(--line); border-radius: var(--radius); gap: 2px; }
.mc-tab { min-height: 36px; padding: 4px 12px; border: 0; border-radius: calc(var(--radius) - 2px); background: transparent; color: var(--muted); font: 500 0.8125rem/1.2 var(--sans); cursor: pointer; transition: transform var(--press-duration) var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out); }
@media (hover: hover) and (pointer: fine) { .mc-tab:hover:not([data-active="true"]) { color: var(--ink); } }
.mc-tab[data-active="true"] { background: var(--card); color: var(--ink); box-shadow: 0 1px 2px rgba(0,0,0,.06); }
.mc-right { display: inline-flex; align-items: center; gap: 6px; font-variant-numeric: tabular-nums; }
.mc-clock { color: var(--muted); font-size: 0.8125rem; margin-right: 4px; }
.mc-clock[data-over="true"] { color: var(--ink); }
.mc-pace { display: block; width: 100%; height: 2px; margin: 0 0 14px; border: 0; border-radius: 2px; background: var(--line); appearance: none; -webkit-appearance: none; overflow: hidden; }
.mc-pace::-webkit-progress-bar { background: var(--line); }
.mc-pace::-webkit-progress-value { background: var(--ink); transition: width 250ms var(--ease-out); }
.mc-pace::-moz-progress-bar { background: var(--ink); }
.mc-stage { padding: 18px 20px; background: var(--card); border-radius: 12px; box-shadow: inset 0 0 0 1px var(--card-edge); }
.mc-meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 10px; margin: 0 0 10px; font-size: 0.8125rem; color: var(--muted); }
.mc-setter { color: var(--ink); font-weight: 550; }
.mc-pill { display: inline-flex; align-items: center; padding: 1px 7px; border-radius: 99px; background: var(--chip); box-shadow: inset 0 0 0 1px var(--line); font-size: 0.75rem; color: var(--muted); }
.mc-scaffold { margin: 0 0 10px; font-size: 0.8125rem; color: var(--muted); }
.mc-scaffold strong { color: var(--ink); font-weight: 550; }
.mc-clue { margin: 0 0 6px; font-size: clamp(1.2rem, 3.2vw, 1.45rem); line-height: 1.5; font-weight: 480; color: var(--ink); }
.mc-word { display: inline; margin: 0; padding: 1px 3px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; transition: background-color 150ms var(--ease-out), color 150ms var(--ease-out); }
.mc-word::after { display: none; }
@media (hover: hover) and (pointer: fine) { .mc-word:hover { background: var(--gray3); } }
.mc-word[data-role="def"] { background: rgba(13, 116, 206, 0.12); color: var(--mc-blue); }
.mc-word[data-role="miss"] { background: rgba(204, 78, 0, 0.10); color: var(--mc-orange); }
.mc-enum { margin-left: 4px; color: var(--muted); font-variant-numeric: tabular-nums; }
.mc-def-prompt { margin: 0 0 14px; font-size: 0.75rem; color: var(--muted); min-height: 1.3em; }
.mc-def-prompt[data-state="hit"] { color: var(--mc-blue); }
.mc-def-prompt[data-state="nudge"] { color: var(--mc-orange); }
.mc-joy { margin: 0 0 12px; padding: 8px 10px; background: var(--chip); border-radius: var(--radius); box-shadow: inset 0 0 0 1px var(--line); font-size: 0.8125rem; color: var(--ink); }
.mc-tiles-form { margin: 0; }
.mc-tiles { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
.mc-tile { width: 2.4rem; height: 2.75rem; padding: 0; text-align: center; text-transform: uppercase; font: 600 1.1rem/1 var(--mono); color: var(--ink); background: var(--bg); border: 1px solid var(--gray7); border-radius: var(--radius); transition: border-color 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out); }
.mc-tile:focus-visible { outline: 2px solid transparent; box-shadow: var(--focus-ring); border-color: var(--ink); }
.mc-tile[data-state="good"] { border-color: var(--mc-grass); background: rgba(42, 126, 59, 0.08); color: var(--mc-grass); }
.mc-tile[data-state="hint"] { border-color: var(--mc-violet); background: rgba(101, 80, 185, 0.07); color: var(--mc-violet); }
.mc-tile[data-state="wrong"] { border-color: var(--mc-orange); background: rgba(204, 78, 0, 0.07); }
.mc-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.mc-group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.mc .button { min-height: var(--tap); padding: 7px 12px; font-size: 0.8125rem; }
.mc .mc-mini { min-height: 36px; padding: 5px 10px; font-size: 0.8125rem; }
.mc-primary { background: var(--ink); border-color: var(--ink); color: var(--bg); }
@media (hover: hover) and (pointer: fine) { .mc-primary:hover:not(:disabled) { background: #33322d; border-color: #33322d; } }
.mc-feedback { margin: 10px 0 0; font-size: 0.8125rem; color: var(--muted); min-height: 1.3em; }
.mc-feedback[data-tone="good"] { color: var(--mc-grass); font-weight: 500; }
.mc-feedback[data-tone="warm"] { color: var(--ink); }
.mc-parse { margin-top: 10px; padding: 10px 12px; background: var(--chip); border-radius: var(--radius); box-shadow: inset 0 0 0 1px var(--line); font-size: 0.8125rem; line-height: 1.5; display: grid; gap: 5px; }
.mc-parse p { margin: 0; }
.mc-tag-def { color: var(--mc-blue); font-weight: 550; }
.mc-tag-ind { color: var(--mc-orange); font-weight: 550; }
.mc-tag-ast { font-family: var(--mono); font-size: var(--code); color: var(--mc-violet); overflow-wrap: anywhere; }
.mc-fire { padding-top: 5px; border-top: 1px solid var(--line); font-size: 0.75rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.mc-fire strong { color: var(--mc-grass); font-weight: 550; }
.mc-hudson { margin-top: 12px; padding: 12px 14px; background: var(--chip); border-radius: 10px; box-shadow: inset 0 0 0 1px var(--line); font-size: 0.8125rem; display: grid; gap: 8px; }
.mc-hudson-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.mc-hudson-label { font-size: 0.75rem; color: var(--muted); min-width: 56px; }
.mc-reset-line { padding-top: 8px; border-top: 1px solid var(--line); color: var(--ink); display: grid; gap: 3px; }
.mc-reset-sub { color: var(--muted); font-size: 0.75rem; }
.mc-filter { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 10px 0 0; font-size: 0.75rem; color: var(--muted); }
/* Visual Syllabus Learning Tree (DAG) */
.mc-tree-wrap { position: relative; padding: 16px; background: var(--card); border-radius: 12px; box-shadow: inset 0 0 0 1px var(--card-edge); overflow-x: auto; }
.mc-tree-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px; margin: 0 0 12px; font-size: 0.8125rem; color: var(--muted); }
.mc-tree-head strong { color: var(--ink); font-weight: 550; }
.mc-tree-svg { display: block; width: 100%; min-width: 560px; height: auto; user-select: none; -webkit-user-select: none; }
.mc-edge { fill: none; stroke: var(--line); stroke-width: 1.25; transition: stroke 150ms var(--ease-out), stroke-opacity 150ms var(--ease-out); }
.mc-edge[data-hl="down"] { stroke: var(--mc-blue); stroke-width: 2; }
.mc-edge[data-hl="up"] { stroke: var(--mc-grass); stroke-width: 2; }
.mc-edge[data-dim="true"] { stroke-opacity: 0.25; }
.mc-gnode { cursor: pointer; }
.mc-gnode rect { fill: var(--bg); stroke: var(--gray7); stroke-width: 1; rx: 6; transition: fill 150ms var(--ease-out), stroke 150ms var(--ease-out); }
@media (hover: hover) and (pointer: fine) { .mc-gnode:hover rect { fill: var(--gray2); stroke: var(--ink); } }
.mc-gnode[data-selected="true"] rect { fill: var(--gray3); stroke: var(--ink); stroke-width: 1.5; }
.mc-gnode[data-rel="down"] rect { stroke: var(--mc-blue); }
.mc-gnode[data-rel="up"] rect { stroke: var(--mc-grass); }
.mc-gnode[data-locked="true"] rect { fill: var(--chip); stroke-dasharray: 3 2; }
.mc-gnode-title { font: 550 11.5px/1 var(--sans); fill: var(--ink); }
.mc-gnode-sub { font: 400 10px/1 var(--sans); fill: var(--muted); font-variant-numeric: tabular-nums; }
.mc-tier-lbl { font: 600 9.5px/1 var(--sans); fill: var(--muted); letter-spacing: 0.05em; text-transform: uppercase; }
.mc-dot[data-status="done"] { fill: var(--mc-grass); }
.mc-dot[data-status="active"] { fill: var(--mc-blue); }
.mc-dot[data-status="due"] { fill: var(--mc-orange); }
.mc-dot[data-status="new"] { fill: var(--gray7); }
/* Exercise picker under tree */
.mc-picker { margin-top: 12px; padding: 14px 16px; background: var(--card); border-radius: 12px; box-shadow: inset 0 0 0 1px var(--card-edge); }
.mc-picker-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 6px; }
.mc-picker-title { font-size: var(--text); font-weight: 600; color: var(--ink); }
.mc-picker-rule { margin: 0 0 10px; font-size: 0.8125rem; color: var(--muted); }
.mc-search { width: 100%; min-height: 38px; margin: 0 0 8px; padding: 6px 10px; font: 0.8125rem/1.4 var(--sans); color: var(--ink); background: var(--bg); border: 1px solid var(--gray7); border-radius: var(--radius); }
.mc-search:focus-visible { outline: 2px solid transparent; box-shadow: var(--focus-ring); border-color: var(--ink); }
.mc-more { margin-top: 8px; width: 100%; }
.mc-ex-list { display: grid; gap: 4px; max-height: 300px; overflow-y: auto; }
.mc-ex-btn { display: grid; grid-template-columns: 14px minmax(0, 1fr) auto; align-items: baseline; gap: 8px; width: 100%; min-height: 40px; padding: 7px 10px; text-align: left; background: var(--bg); border: 1px solid var(--line); border-radius: var(--radius); cursor: pointer; font: 400 0.8125rem/1.4 var(--sans); color: var(--ink); transition: transform var(--press-duration) var(--ease-out), background-color 150ms var(--ease-out), border-color 150ms var(--ease-out); }
@media (hover: hover) and (pointer: fine) { .mc-ex-btn:hover { background: var(--gray2); border-color: var(--gray7); } }
.mc-ex-btn[data-active="true"] { border-color: var(--ink); background: var(--gray3); }
.mc-ex-mark { font-family: var(--mono); font-size: 0.75rem; color: var(--muted); }
.mc-ex-mark[data-solved="true"] { color: var(--mc-grass); }
.mc-ex-clue { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mc-ex-meta { font-size: 0.75rem; color: var(--muted); white-space: nowrap; }
/* Setters view */
.mc-setters { display: grid; gap: 6px; }
.mc-setter-card { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 10px 12px; background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); font-size: 0.8125rem; }
.mc-setter-info { display: grid; gap: 2px; min-width: 0; }
.mc-setter-sub { font-size: 0.75rem; color: var(--muted); }
@media (max-width: 560px) {
  .mc-stage { padding: 14px; }
  .mc-tile { width: 1.95rem; height: 2.45rem; font-size: 0.95rem; }
}
`;

const STORAGE_KEY = "minute-cryptic-state-v1";
const TARGET_SECONDS = 60;
const SVG_NS = "http://www.w3.org/2000/svg";

type ViewMode = "play" | "tree" | "setters";

function installStyles(): void {
  if (typeof document === "undefined" || !("adoptedStyleSheets" in document)) return;
  const tag = "__minute_cryptic_css__";
  const g = globalThis as Record<string, unknown>;
  if (g[tag]) return;
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(WORKBENCH_CSS);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  g[tag] = true;
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  text = "",
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
  text = "",
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function btn(label: string, className = "button"): HTMLButtonElement {
  const b = el("button", className, label);
  b.type = "button";
  return b;
}

function loadState(): LearnerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as LearnerState;
    if (parsed && parsed.version === 1 && parsed.nodes) {
      const fresh = createInitialState();
      for (const n of SYLLABUS_NODES) {
        if (parsed.nodes[n.id]) fresh.nodes[n.id] = { ...fresh.nodes[n.id], ...parsed.nodes[n.id] };
      }
      fresh.recentClueIds = Array.isArray(parsed.recentClueIds) ? parsed.recentClueIds : [];
      fresh.solvedClueIds = Array.isArray(parsed.solvedClueIds) ? parsed.solvedClueIds : [];
      fresh.recentNodes = Array.isArray(parsed.recentNodes) ? parsed.recentNodes : [];
      fresh.recentSetters = Array.isArray(parsed.recentSetters) ? parsed.recentSetters : [];
      fresh.totalExplicitReps = Number(parsed.totalExplicitReps) || 0;
      fresh.totalImplicitCredit = Number(parsed.totalImplicitCredit) || 0;
      fresh.cluesExplored = Number(parsed.cluesExplored) || 0;
      fresh.defChecks = Number(parsed.defChecks) || 0;
      fresh.defHits = Number(parsed.defHits) || 0;
      return fresh;
    }
  } catch {
    // Storage unavailable — works in-memory.
  }
  return createInitialState();
}

function saveState(state: LearnerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors.
  }
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function shortPuzzle(name: string): string {
  return name
    .replace(/Quick [Cc]ryptic crossword No /, "Quick ")
    .replace(/Quiptic crossword No /, "Quiptic ")
    .replace(/Everyman crossword No /, "Everyman ")
    .replace(/Cryptic crossword No /, "Cryptic ")
    .replace(/Prize crossword No /, "Prize ")
    .replace(/Guardian Beginner's Guide.*/, "Beginner's Guide")
    .replace(/Guardian Genius.*/, "Genius");
}

function shortReason(reason: SelectedClue["reason"]): string {
  switch (reason) {
    case "remediation":
      return "Prereq";
    case "review-due":
      return "Review";
    case "frontier":
      return "New";
    case "focus":
      return "Picked";
    case "interleaved-practice":
      return "Mix";
  }
}

function tokenMatchesDefinition(word: string, clue: CuratedClue): boolean {
  const cleanWord = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (cleanWord.length < 2) return false;
  if (clue.defPosition === "whole") return true;
  const defTokens = clue.definition
    .toLowerCase()
    .replace(/\//g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ""))
    .filter((t) => t.length >= 2);
  return defTokens.includes(cleanWord);
}

/** Deterministic 3-tier layout for the 18-node Guardian Syllabus Learning Tree SVG. */
interface NodeCoord {
  id: NodeId;
  x: number;
  y: number;
  w: number;
  h: number;
}

function computeTreeLayout(): { width: number; height: number; coords: Map<NodeId, NodeCoord> } {
  const width = 660;
  const height = 276;
  const coords = new Map<NodeId, NodeCoord>();

  const rows: Array<{ tier: 1 | 2 | 3; y: number; ids: NodeId[] }> = [
    {
      tier: 1,
      y: 26,
      ids: ["hidden", "double-def", "acrostic", "alternation", "anagram", "reversal", "homophone", "abbreviations"],
    },
    {
      tier: 2,
      y: 118,
      ids: ["charade", "deletion", "container", "substitution"],
    },
    {
      tier: 3,
      y: 210,
      ids: ["cryptic-def", "spoonerism", "cycling", "compound-charade", "compound-anagram", "compound-container"],
    },
  ];

  for (const row of rows) {
    const n = row.ids.length;
    const padX = 8;
    const gap = 8;
    const usable = width - padX * 2 - gap * (n - 1);
    const w = Math.min(116, Math.floor(usable / n));
    const totalW = w * n + gap * (n - 1);
    const startX = Math.floor((width - totalW) / 2);
    row.ids.forEach((id, i) => {
      coords.set(id, { id, x: startX + i * (w + gap), y: row.y, w, h: 46 });
    });
  }

  return { width, height, coords };
}

export interface MountOptions {
  root: HTMLElement;
  dataUrl: string;
}

async function fetchCorpus(dataUrl: string): Promise<CuratedClue[]> {
  const resp = await fetch(dataUrl);
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  let rawText: string;
  if (dataUrl.endsWith(".gz")) {
    const buf = await resp.arrayBuffer();
    const bytes = new Uint8Array(buf);
    // OpenBSD httpd or proxies may send raw gzip bytes; sniff gzip magic 0x1f 0x8b
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b && "DecompressionStream" in globalThis) {
      const ds = new DecompressionStream("gzip");
      const stream = new Response(bytes).body!.pipeThrough(ds);
      rawText = await new Response(stream).text();
    } else {
      rawText = new TextDecoder().decode(bytes);
    }
  } else {
    rawText = await resp.text();
  }
  const parsed = JSON.parse(rawText) as CorpusFile | CompactCorpusFile;
  if ("rows" in parsed && Array.isArray(parsed.rows)) {
    return decodeCompactCorpus(parsed);
  }
  return (parsed as CorpusFile).clues;
}

export async function mountMinuteCryptic({ root, dataUrl }: MountOptions): Promise<void> {
  installStyles();
  root.className = "mc";
  root.textContent = "Loading…";

  let clues: CuratedClue[];
  try {
    clues = await fetchCorpus(dataUrl);
  } catch (err) {
    root.textContent = `Could not load clues (${err instanceof Error ? err.message : "network error"}).`;
    return;
  }

  // Pre-index O(1) lookup tables once for 10,000+ clues
  const cluesByNode = new Map<NodeId, CuratedClue[]>();
  const cluesBySetter = new Map<string, CuratedClue[]>();
  for (const n of SYLLABUS_NODES) cluesByNode.set(n.id, []);
  for (const c of clues) {
    cluesByNode.get(c.node)?.push(c);
    const list = cluesBySetter.get(c.setter);
    if (list) list.push(c);
    else cluesBySetter.set(c.setter, [c]);
  }
  const allSetters = [...cluesBySetter.keys()].sort((a, b) => {
    const aFav = SETTER_MAP.has(a) ? 0 : 1;
    const bFav = SETTER_MAP.has(b) ? 0 : 1;
    if (aFav !== bFav) return aFav - bFav;
    return (cluesBySetter.get(b)?.length ?? 0) - (cluesBySetter.get(a)?.length ?? 0);
  });

  let state = loadState();
  let view: ViewMode = "play";
  let selectedTreeNode: NodeId = "anagram";
  let treeQuery = "";
  let treeLimit = 25;
  let focusNode: NodeId | null = null;
  let focusSetter: SetterName | null = null;
  let enjoyMode = false;
  let hudsonOpen = false;
  let chosenFeeling = NOW_FEELINGS[0]!.id;
  let chosenAvoided = AVOIDED_FEELINGS[0]!.id;

  let current: SelectedClue = selectNextClue(state, clues, Date.now());
  let elapsedSec = 0;
  let wrongTries = 0;
  let stepDefShown = false;
  let stepTrickShown = false;
  let resolved = false;
  let spottedDef = false;
  let lastFlows: FIReFlowStep[] = [];
  let letterValues: string[] = [];
  let timerHandle: number | null = null;

  let clockEl: HTMLElement | null = null;
  let paceEl: HTMLProgressElement | null = null;

  const stopTimer = (): void => {
    if (timerHandle !== null) {
      window.clearInterval(timerHandle);
      timerHandle = null;
    }
  };

  const startTimer = (): void => {
    stopTimer();
    timerHandle = window.setInterval(() => {
      if (resolved || view !== "play") return;
      elapsedSec += 1;
      if (clockEl) {
        const w = paceWhisper(elapsedSec);
        clockEl.textContent = w ? `${formatClock(elapsedSec)} · ${w}` : formatClock(elapsedSec);
        clockEl.dataset.over = String(elapsedSec >= TARGET_SECONDS);
      }
      if (paceEl) paceEl.value = Math.min(TARGET_SECONDS, elapsedSec);
    }, 1000);
  };

  const loadClue = (selection: SelectedClue, switchToPlay = true): void => {
    current = selection;
    selectedTreeNode = selection.clue.node;
    if (switchToPlay) view = "play";
    elapsedSec = 0;
    wrongTries = 0;
    stepDefShown = false;
    stepTrickShown = false;
    resolved = false;
    spottedDef = false;
    lastFlows = [];
    hudsonOpen = false;
    letterValues = Array.from({ length: selection.clue.answer.length }, () => "");
    render();
    startTimer();
  };

  const renderTopBar = (): HTMLElement => {
    const top = el("div", "mc-top");

    const tabs = el("div", "mc-tabs");
    tabs.setAttribute("role", "tablist");
    const tabDefs: Array<{ id: ViewMode; label: string }> = [
      { id: "play", label: "Play" },
      { id: "tree", label: "Syllabus tree" },
      { id: "setters", label: `Setters (${allSetters.length})` },
    ];
    for (const t of tabDefs) {
      const tb = btn(t.label, "mc-tab");
      tb.setAttribute("role", "tab");
      tb.setAttribute("aria-selected", String(view === t.id));
      tb.dataset.active = String(view === t.id);
      tb.addEventListener("click", () => {
        view = t.id;
        render();
      });
      tabs.append(tb);
    }

    const right = el("div", "mc-right");
    const w = paceWhisper(elapsedSec);
    clockEl = el("span", "mc-clock", w ? `${formatClock(elapsedSec)} · ${w}` : formatClock(elapsedSec));
    clockEl.dataset.over = String(elapsedSec >= TARGET_SECONDS);

    if (view === "play") {
      const enjoyBtn = btn("Enjoy", "button mc-mini");
      enjoyBtn.dataset.active = String(enjoyMode);
      enjoyBtn.addEventListener("click", () => {
        enjoyMode = !enjoyMode;
        render();
      });
      const stuckBtn = btn("Stuck", "button mc-mini");
      stuckBtn.dataset.active = String(hudsonOpen);
      stuckBtn.addEventListener("click", () => {
        hudsonOpen = !hudsonOpen;
        render();
      });
      right.append(clockEl, enjoyBtn, stuckBtn);
    } else {
      const solvedCount = state.solvedClueIds.length;
      right.append(el("span", "mc-clock", `${solvedCount.toLocaleString("en-US")}/${clues.length.toLocaleString("en-US")} solved`));
    }

    top.append(tabs, right);
    return top;
  };

  const renderPlay = (): HTMLElement => {
    const clue = current.clue;
    const nodeInfo = NODE_MAP.get(clue.node)!;
    const scaffold = scaffoldingLevel(state, clue.node);

    const stage = el("section", "mc-stage");
    stage.setAttribute("aria-label", "Active cryptic clue");

    // 1. Minimal meta line
    const meta = el("div", "mc-meta");
    const left = el("span");
    left.append(
      el("span", "mc-setter", clue.setter),
      document.createTextNode(` · ${shortPuzzle(clue.puzzleName)} · ${clue.date.slice(0, 4)}`),
    );
    const pill = el("span", "mc-pill", `${shortReason(current.reason)} · ${nodeInfo.shortTitle}`);
    meta.append(left, pill);
    stage.append(meta);

    // 2. Short scaffold on unfamiliar nodes
    if (scaffold === 0 && !resolved) {
      const scaf = el("div", "mc-scaffold");
      scaf.append(el("strong", "", `${nodeInfo.shortTitle}: `), document.createTextNode(nodeInfo.oneLineRule));
      stage.append(scaf);
    }

    if (enjoyMode) {
      const joy = el("div", "mc-joy", clue.surfaceJoy);
      stage.append(joy);
    }

    // 3. Tappable clue words
    const clueP = el("p", "mc-clue");
    const enumMatch = /\s*(\(\d+\))\s*$/.exec(clue.clue);
    const bodyText = enumMatch ? clue.clue.slice(0, enumMatch.index) : clue.clue;
    const enumText = enumMatch ? enumMatch[1]! : `(${clue.answer.length})`;

    const defPrompt = el(
      "p",
      "mc-def-prompt",
      spottedDef || stepDefShown || resolved
        ? `Definition: “${clue.definition}”`
        : "Tap definition, or type",
    );
    if (spottedDef || stepDefShown || resolved) defPrompt.dataset.state = "hit";

    for (const tok of bodyText.split(/(\s+)/)) {
      if (!tok.trim()) {
        clueP.append(document.createTextNode(tok));
        continue;
      }
      const wBtn = el("button", "mc-word", tok);
      wBtn.type = "button";
      const isDef = tokenMatchesDefinition(tok, clue);
      if ((spottedDef || stepDefShown || resolved) && isDef) wBtn.dataset.role = "def";
      wBtn.addEventListener("click", () => {
        if (resolved) return;
        if (isDef) {
          spottedDef = true;
          stepDefShown = true;
          render();
        } else {
          wBtn.dataset.role = "miss";
          defPrompt.dataset.state = "nudge";
          defPrompt.textContent = clue.defPosition === "whole" ? "Whole clue is a pun" : "Try the start or end";
        }
      });
      clueP.append(wBtn);
    }
    clueP.append(el("span", "mc-enum", enumText));
    stage.append(clueP, defPrompt);

    // 4. Single-word answer tiles
    const form = el("form", "mc-tiles-form");
    const tilesRow = el("div", "mc-tiles");
    const inputs: HTMLInputElement[] = [];

    const checkAttempt = (): void => {
      if (resolved) return;
      const guess = lettersOnly(letterValues.join(""));
      if (guess.length < clue.answer.length) {
        feedbackEl.dataset.tone = "warm";
        feedbackEl.textContent = `${clue.answer.length} letters needed`;
        const firstEmpty = letterValues.findIndex((v) => !v);
        if (firstEmpty >= 0) inputs[firstEmpty]?.focus();
        return;
      }
      if (guess === clue.answer) {
        resolved = true;
        stopTimer();
        const quality = stepDefShown && stepTrickShown ? 0.45 : stepDefShown || stepTrickShown ? 0.75 : 1.0;
        const res = recordReview(state, clue, { passed: true, quality, spottedDefinition: spottedDef }, Date.now());
        state = res.nextState;
        lastFlows = res.flows;
        saveState(state);
        render();
      } else {
        wrongTries += 1;
        for (let i = 0; i < inputs.length; i++) {
          inputs[i]!.dataset.state = letterValues[i] === clue.answer[i] ? "good" : "wrong";
        }
        feedbackEl.dataset.tone = "warm";
        feedbackEl.textContent = noShameMessage(clue.setter, wrongTries);
        if (wrongTries === 2) {
          hudsonOpen = true;
          render();
        }
      }
    };

    for (let i = 0; i < clue.answer.length; i++) {
      const inp = el("input", "mc-tile");
      inp.type = "text";
      inp.inputMode = "text";
      inp.autocomplete = "off";
      inp.autocapitalize = "characters";
      inp.spellcheck = false;
      inp.maxLength = 1;
      inp.setAttribute("aria-label", `Letter ${i + 1} of ${clue.answer.length}`);
      inp.value = resolved ? clue.answer[i]! : (letterValues[i] ?? "");
      inp.disabled = resolved;
      if (resolved) inp.dataset.state = "good";

      inp.addEventListener("input", () => {
        const clean = lettersOnly(inp.value);
        if (!clean) {
          letterValues[i] = "";
          inp.value = "";
          delete inp.dataset.state;
          return;
        }
        for (let k = 0; k < clean.length && i + k < clue.answer.length; k++) {
          letterValues[i + k] = clean[k]!;
          if (inputs[i + k]) {
            inputs[i + k]!.value = clean[k]!;
            delete inputs[i + k]!.dataset.state;
          }
        }
        inputs[Math.min(clue.answer.length - 1, i + clean.length)]?.focus();
      });

      inp.addEventListener("keydown", (ev) => {
        if (ev.key === "Backspace") {
          if (inp.value) {
            letterValues[i] = "";
            inp.value = "";
            delete inp.dataset.state;
          } else if (i > 0) {
            letterValues[i - 1] = "";
            if (inputs[i - 1]) {
              inputs[i - 1]!.value = "";
              delete inputs[i - 1]!.dataset.state;
              inputs[i - 1]!.focus();
            }
          }
          ev.preventDefault();
        } else if (ev.key === "ArrowLeft" && i > 0) {
          inputs[i - 1]?.focus();
          ev.preventDefault();
        } else if (ev.key === "ArrowRight" && i + 1 < clue.answer.length) {
          inputs[i + 1]?.focus();
          ev.preventDefault();
        } else if (ev.key === "Enter") {
          ev.preventDefault();
          checkAttempt();
        }
      });

      inputs.push(inp);
      tilesRow.append(inp);
    }

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      checkAttempt();
    });

    // 5. Compact single action row
    const bar = el("div", "mc-bar");
    const leftGroup = el("div", "mc-group");
    if (!resolved) {
      const checkBtn = btn("Check", "button mc-primary");
      checkBtn.type = "submit";
      const letterBtn = btn("+1 letter", "button");
      letterBtn.addEventListener("click", () => {
        const idx = letterValues.findIndex((ch, k) => ch !== clue.answer[k]);
        if (idx >= 0) {
          letterValues[idx] = clue.answer[idx]!;
          if (inputs[idx]) {
            inputs[idx]!.value = clue.answer[idx]!;
            inputs[idx]!.dataset.state = "hint";
          }
        }
      });
      leftGroup.append(checkBtn, letterBtn);
    } else {
      const nextBtn = btn("Next →", "button mc-primary");
      nextBtn.addEventListener("click", () => {
        loadClue(selectNextClue(state, clues, Date.now(), { focusNode, focusSetter }));
      });
      leftGroup.append(nextBtn);
    }

    const rightGroup = el("div", "mc-group");
    const defBtn = btn("Def", "button");
    defBtn.dataset.active = String(stepDefShown || resolved);
    defBtn.disabled = resolved;
    defBtn.addEventListener("click", () => {
      stepDefShown = true;
      render();
    });

    const trickBtn = btn("Trick", "button");
    trickBtn.dataset.active = String(stepTrickShown || resolved);
    trickBtn.disabled = resolved;
    trickBtn.addEventListener("click", () => {
      stepDefShown = true;
      stepTrickShown = true;
      render();
    });

    const revealBtn = btn("Reveal", "button");
    revealBtn.disabled = resolved;
    revealBtn.addEventListener("click", () => {
      resolved = true;
      stepDefShown = true;
      stepTrickShown = true;
      stopTimer();
      const res = recordReview(state, clue, { passed: false, quality: 0, spottedDefinition: spottedDef }, Date.now());
      state = res.nextState;
      lastFlows = res.flows;
      saveState(state);
      render();
    });

    rightGroup.append(defBtn, trickBtn, revealBtn);
    bar.append(leftGroup, rightGroup);
    form.append(tilesRow, bar);
    stage.append(form);

    const feedbackEl = el("p", "mc-feedback");
    if (resolved) {
      const passed = Boolean(lastFlows[0] && lastFlows[0].effectiveDelta > 0);
      feedbackEl.dataset.tone = passed ? "good" : "warm";
      feedbackEl.textContent = passed ? `Solved · ${formatClock(elapsedSec)}` : `${clue.answer} · no shame`;
    }
    stage.append(feedbackEl);

    // 6. Tight progressive parse box
    if ((stepTrickShown && !resolved) || resolved) {
      const box = el("div", "mc-parse");
      if (!resolved) {
        const p = el("p");
        p.append(el("span", "mc-tag-ind", `${nodeInfo.title}: `), document.createTextNode(nodeInfo.oneLineRule));
        box.append(p);
      } else {
        const p1 = el("p");
        const src = el("a", "", `${clue.setter} ↗`);
        src.href = clue.guardianUrl;
        src.rel = "noopener noreferrer";
        const guide = el("a", "", `Guide ↗`);
        guide.href = nodeInfo.guardianGuideUrl;
        guide.rel = "noopener noreferrer";
        p1.append(
          el("span", "mc-tag-def", clue.definition),
          document.createTextNode(" · "),
          el("span", "mc-tag-ind", nodeInfo.shortTitle),
          document.createTextNode(" · "),
          src,
          document.createTextNode(" · "),
          guide,
        );
        const p2 = el("p", "", clue.explanation);
        const eqText = clue.parse ? formatParseEquation(clue.parse) : (clue.parseEquation ?? "");
        const p3 = el("p", "mc-tag-ast", eqText);
        box.append(p1, p2, p3);

        if (lastFlows.length > 0) {
          const fl = el("div", "mc-fire");
          const parts = lastFlows.map((f) => {
            const nm = NODE_MAP.get(f.node)?.shortTitle ?? f.node;
            const sign = f.effectiveDelta >= 0 ? "+" : "";
            const arrow = f.direction === "downward-credit" ? "↓ " : f.direction === "upward-penalty" ? "↑ " : "";
            return `${arrow}${nm} ${sign}${f.effectiveDelta.toFixed(2)}`;
          });
          fl.append(el("strong", "", "FIRe: "), document.createTextNode(parts.join(" · ")));
          box.append(fl);
        }
      }
      stage.append(box);
    }

    // 7. Compact Joe Hudson Stuck panel
    if (hudsonOpen) {
      const hBox = el("aside", "mc-hudson");

      const r1 = el("div", "mc-hudson-row");
      r1.append(el("span", "mc-hudson-label", "Now"));
      for (const f of NOW_FEELINGS) {
        const c = btn(f.label, "button mc-mini");
        c.dataset.active = String(chosenFeeling === f.id);
        c.addEventListener("click", () => {
          chosenFeeling = f.id;
          render();
        });
        r1.append(c);
      }

      const r2 = el("div", "mc-hudson-row");
      r2.append(el("span", "mc-hudson-label", "Avoiding"));
      for (const a of AVOIDED_FEELINGS) {
        const c = btn(a.label, "button mc-mini");
        c.dataset.active = String(chosenAvoided === a.id);
        c.addEventListener("click", () => {
          chosenAvoided = a.id;
          render();
        });
        r2.append(c);
      }

      const reset = buildDoubleBlindReset(chosenFeeling, chosenAvoided);
      const line = el("div", "mc-reset-line");
      const sub = el("span", "mc-reset-sub");
      const link = el("a", "", "Joe Hudson toolkit →");
      link.href = HUDSON_TOOLKIT_URL;
      sub.append(document.createTextNode(`${reset.loop} ${reset.action} `), link);
      line.append(el("span", "", reset.cue), sub);

      hBox.append(r1, r2, line);
      stage.append(hBox);
    }

    if (focusNode || focusSetter) {
      const fBar = el("div", "mc-filter");
      const label = focusNode ? `Syllabus: ${NODE_MAP.get(focusNode)?.title}` : `Setter: ${focusSetter}`;
      const clear = btn("Back to mix", "button mc-mini");
      clear.addEventListener("click", () => {
        focusNode = null;
        focusSetter = null;
        loadClue(selectNextClue(state, clues, Date.now()));
      });
      fBar.append(el("span", "", label), clear);
      stage.append(fBar);
    }

    // Auto-focus first empty tile on play render
    if (!resolved) {
      queueMicrotask(() => {
        const firstEmpty = letterValues.findIndex((v) => !v);
        inputs[firstEmpty >= 0 ? firstEmpty : 0]?.focus({ preventScroll: true });
      });
    }

    return stage;
  };

  const renderTree = (): DocumentFragment => {
    const frag = document.createDocumentFragment();
    const nowMs = Date.now();
    const solvedSet = new Set(state.solvedClueIds);
    const { width, height, coords } = computeTreeLayout();

    const downSet = downwardEncompassings(selectedTreeNode);
    const upSet = upwardDependents(selectedTreeNode);

    const wrap = el("section", "mc-tree-wrap");
    wrap.setAttribute("aria-label", "Guardian syllabus learning tree");

    const mastered = SYLLABUS_NODES.filter((n) => state.nodes[n.id].reps >= 0.8).length;
    const head = el("div", "mc-tree-head");
    const left = el("span");
    left.append(el("strong", "", "Syllabus tree"), document.createTextNode(" · click any node to pick exercises"));
    head.append(left, el("span", "", `${mastered}/${SYLLABUS_NODES.length} active · +${state.totalImplicitCredit.toFixed(1)} FIRe`));
    wrap.append(head);

    const svg = svgEl("svg", {
      class: "mc-tree-svg",
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": "18-node Guardian cryptic syllabus DAG",
    });

    // Tier labels
    svg.append(
      svgEl("text", { class: "mc-tier-lbl", x: 8, y: 16 }, "TIER 1 · ATOMIC"),
      svgEl("text", { class: "mc-tier-lbl", x: 8, y: 108 }, "TIER 2 · STRUCTURE"),
      svgEl("text", { class: "mc-tier-lbl", x: 8, y: 200 }, "TIER 3 · COMPOUND (FIRE)"),
    );

    // Directed edges (from simpler prerequisite -> advanced encompassing node)
    for (const node of SYLLABUS_NODES) {
      const to = coords.get(node.id);
      if (!to) continue;
      for (const edge of node.encompasses) {
        const from = coords.get(edge.id);
        if (!from) continue;
        const x1 = from.x + from.w / 2;
        const y1 = from.y + from.h;
        const x2 = to.x + to.w / 2;
        const y2 = to.y;
        const midY = (y1 + y2) / 2;
        const d = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
        const p = svgEl("path", { class: "mc-edge", d });

        if (node.id === selectedTreeNode || (downSet.has(node.id) && downSet.has(edge.id))) {
          p.dataset.hl = "down";
        } else if (edge.id === selectedTreeNode || (upSet.has(edge.id) && upSet.has(node.id))) {
          p.dataset.hl = "up";
        } else {
          p.dataset.dim = "true";
        }
        svg.append(p);
      }
    }

    // Nodes
    for (const node of SYLLABUS_NODES) {
      const c = coords.get(node.id);
      if (!c) continue;
      const mem = state.nodes[node.id];
      const unlocked = isNodeUnlocked(state, node.id);
      const rec = recallAt(mem, nowMs);
      const cluesInNode = cluesByNode.get(node.id) ?? [];
      const solvedInNode = cluesInNode.reduce((acc, cl) => acc + (solvedSet.has(cl.id) ? 1 : 0), 0);

      const status =
        mem.needsRemediation || (mem.reps > 0 && rec < 0.85)
          ? "due"
          : mem.reps >= 1.5
            ? "done"
            : mem.reps > 0
              ? "active"
              : "new";

      const g = svgEl("g", { class: "mc-gnode", tabindex: "0", role: "button", "aria-label": `${node.title}, ${cluesInNode.length} clues` });
      g.dataset.selected = String(selectedTreeNode === node.id);
      g.dataset.locked = String(!unlocked);
      if (downSet.has(node.id)) g.dataset.rel = "down";
      else if (upSet.has(node.id)) g.dataset.rel = "up";

      g.append(
        svgEl("rect", { x: c.x, y: c.y, width: c.w, height: c.h }),
        svgEl("circle", { class: "mc-dot", cx: c.x + 10, cy: c.y + 16, r: 3.5, "data-status": status }),
        svgEl("text", { class: "mc-gnode-title", x: c.x + 18, y: c.y + 19 }, node.shortTitle),
        svgEl(
          "text",
          { class: "mc-gnode-sub", x: c.x + 10, y: c.y + 35 },
          `${solvedInNode}/${cluesInNode.length}${mem.reps > 0 ? ` · ${Math.round(rec * 100)}%` : ""}`,
        ),
      );

      const selectThis = (): void => {
        selectedTreeNode = node.id;
        treeQuery = "";
        treeLimit = 25;
        render();
      };
      g.addEventListener("click", selectThis);
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          selectThis();
        }
      });
      svg.append(g);
    }

    wrap.append(svg);
    frag.append(wrap);

    // Exercise picker for selected syllabus node (fast search + pagination for 10k clues)
    const selInfo = NODE_MAP.get(selectedTreeNode)!;
    const allNodeClues = cluesByNode.get(selectedTreeNode) ?? [];
    const q = treeQuery.trim().toLowerCase();
    const filteredClues = q
      ? allNodeClues.filter(
          (cl) => cl.clue.toLowerCase().includes(q) || cl.setter.toLowerCase().includes(q),
        )
      : allNodeClues;

    const picker = el("section", "mc-picker");
    picker.setAttribute("aria-label", `Exercises for ${selInfo.title}`);

    const pHead = el("div", "mc-picker-head");
    const titleWrap = el("div");
    const guide = el("a", "", "Guide ↗");
    guide.href = selInfo.guardianGuideUrl;
    guide.rel = "noopener noreferrer";
    titleWrap.append(
      el("span", "mc-picker-title", selInfo.title),
      document.createTextNode(` · ${allNodeClues.length.toLocaleString("en-US")} clues · `),
      guide,
    );

    const drillBtn = btn("Practice node →", "button mc-primary mc-mini");
    drillBtn.addEventListener("click", () => {
      focusNode = selectedTreeNode;
      focusSetter = null;
      loadClue(selectNextClue(state, clues, Date.now(), { focusNode, focusSetter }), true);
    });

    pHead.append(titleWrap, drillBtn);
    picker.append(pHead);

    const ruleLine = el("p", "mc-picker-rule", selInfo.oneLineRule);
    if (selInfo.encompasses.length > 0) {
      const prereqs = selInfo.encompasses.map((e) => `${NODE_MAP.get(e.id)?.shortTitle} (${e.weight})`).join(", ");
      ruleLine.textContent = `${selInfo.oneLineRule} FIRe → ${prereqs}.`;
    }
    picker.append(ruleLine);

    const exList = el("div", "mc-ex-list");
    const renderExList = (): void => {
      exList.replaceChildren();
      const needle = treeQuery.trim().toLowerCase();
      const matched = needle
        ? allNodeClues.filter(
            (cl) => cl.clue.toLowerCase().includes(needle) || cl.setter.toLowerCase().includes(needle),
          )
        : allNodeClues;
      const slice = matched.slice(0, treeLimit);
      for (const cl of slice) {
        const solved = solvedSet.has(cl.id);
        const row = el("button", "mc-ex-btn");
        row.type = "button";
        row.dataset.active = String(current.clue.id === cl.id);

        const mark = el("span", "mc-ex-mark", solved ? "✓" : "○");
        mark.dataset.solved = String(solved);
        const text = el("span", "mc-ex-clue", cl.clue);
        const meta = el("span", "mc-ex-meta", cl.setter);

        row.append(mark, text, meta);
        row.addEventListener("click", () => {
          focusNode = selectedTreeNode;
          focusSetter = null;
          loadClue({ clue: cl, reason: "focus", reasonLabel: selInfo.shortTitle }, true);
        });
        exList.append(row);
      }
      if (matched.length > slice.length) {
        const more = btn(`Show 25 more (${matched.length - slice.length} left)`, "button mc-mini mc-more");
        more.addEventListener("click", () => {
          treeLimit += 25;
          renderExList();
        });
        exList.append(more);
      }
    };

    if (allNodeClues.length > 15) {
      const search = el("input", "mc-search");
      search.type = "search";
      search.placeholder = `Filter ${allNodeClues.length.toLocaleString("en-US")} clues or setter…`;
      search.value = treeQuery;
      search.setAttribute("aria-label", `Filter ${selInfo.title} clues`);
      search.addEventListener("input", () => {
        treeQuery = search.value;
        treeLimit = 25;
        renderExList();
      });
      picker.append(search);
    }

    void filteredClues;
    renderExList();
    picker.append(exList);
    frag.append(picker);
    return frag;
  };

  const renderSetters = (): HTMLElement => {
    const solvedSet = new Set(state.solvedClueIds);
    const list = el("section", "mc-setters");
    list.setAttribute("aria-label", "Guardian setters");

    for (const setterName of allSetters) {
      const sClues = cluesBySetter.get(setterName) ?? [];
      if (sClues.length === 0) continue;
      const profile = SETTER_MAP.get(setterName);
      const done = sClues.reduce((acc, c) => acc + (solvedSet.has(c.id) ? 1 : 0), 0);

      const card = el("div", "mc-setter-card");
      const info = el("div", "mc-setter-info");
      const topLine = el("div");
      const link = el("a", "mc-setter", `${setterName} ↗`);
      link.href = profile?.guardianProfileUrl ?? `https://www.theguardian.com/profile/${setterName.toLowerCase()}`;
      link.rel = "noopener noreferrer";
      const diffLabel = profile ? ` · ${profile.difficulty}` : "";
      topLine.append(
        link,
        document.createTextNode(`${diffLabel} · ${done}/${sClues.length.toLocaleString("en-US")}`),
      );
      info.append(topLine);
      if (profile) info.append(el("span", "mc-setter-sub", profile.styleNote));

      const drill = btn("Play →", "button mc-mini");
      drill.dataset.active = String(focusSetter === setterName);
      drill.addEventListener("click", () => {
        focusSetter = setterName;
        focusNode = null;
        loadClue(selectNextClue(state, clues, Date.now(), { focusNode, focusSetter }), true);
      });

      card.append(info, drill);
      list.append(card);
    }
    return list;
  };

  const render = (): void => {
    root.replaceChildren();
    root.append(renderTopBar());

    if (view === "play") {
      paceEl = el("progress", "mc-pace");
      paceEl.max = TARGET_SECONDS;
      paceEl.value = Math.min(TARGET_SECONDS, elapsedSec);
      paceEl.setAttribute("aria-label", "One-minute pace");
      root.append(paceEl, renderPlay());
    } else if (view === "tree") {
      root.append(renderTree());
    } else {
      root.append(renderSetters());
    }
  };

  loadClue(current, true);
}
