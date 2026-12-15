// Minimalist Emil Kowalski interactive UI for One-Minute Guardian Cryptic Trainer.
// Strict invariants: light-only, var(--ease-out) only, <=300ms transitions, hover-guarded :hover,
// zero inline style= HTML attributes, 44px tap areas, zero external runtime dependencies.

import {
  createInitialState,
  isNodeUnlocked,
  recallAt,
  recordReview,
  scaffoldingLevel,
  selectNextClue,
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
  SETTERS,
  SETTER_MAP,
  SYLLABUS_NODES,
  type CorpusFile,
  type CuratedClue,
  type NodeId,
  type SetterName,
} from "./schema.ts";
import { formatParseEquation, lettersOnly } from "./verify.ts";

export const WORKBENCH_CSS = `
.mc { --mc-blue: #0d74ce; --mc-orange: #cc4e00; --mc-violet: #6550b9; --mc-grass: #2a7e3b; }
.mc [hidden] { display: none !important; }
.mc-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 12px; font-size: var(--small); color: var(--muted); }
.mc-clock-wrap { display: inline-flex; align-items: center; gap: 10px; font-variant-numeric: tabular-nums; }
.mc-clock { color: var(--ink); font-weight: 500; }
.mc-top-actions { display: inline-flex; flex-wrap: wrap; gap: 8px; }
.mc-pace { display: block; width: 100%; height: 2px; margin: 0 0 16px; border: 0; border-radius: 2px; background: var(--line); appearance: none; -webkit-appearance: none; overflow: hidden; }
.mc-pace::-webkit-progress-bar { background: var(--line); }
.mc-pace::-webkit-progress-value { background: var(--ink); transition: width 250ms var(--ease-out); }
.mc-pace::-moz-progress-bar { background: var(--ink); }
.mc-stage { padding: 20px; background: var(--card); border-radius: 12px; box-shadow: inset 0 0 0 1px var(--card-edge); }
.mc-meta { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 12px; margin: 0 0 12px; font-size: var(--small); color: var(--muted); }
.mc-setter { color: var(--ink); font-weight: 550; }
.mc-reason { font-size: 0.8125rem; color: var(--muted); }
.mc-scaffold { margin: 0 0 12px; padding: 8px 12px; background: var(--chip); border-radius: var(--radius); box-shadow: inset 0 0 0 1px var(--line); font-size: var(--small); color: var(--muted); }
.mc-scaffold strong { color: var(--ink); font-weight: 550; }
.mc-clue { margin: 0 0 8px; font-size: clamp(1.2rem, 3.2vw, 1.45rem); line-height: 1.55; font-weight: 480; color: var(--ink); }
.mc-word { display: inline; margin: 0; padding: 1px 3px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; transition: background-color 150ms var(--ease-out), color 150ms var(--ease-out); }
.mc-word::after { display: none; }
@media (hover: hover) and (pointer: fine) { .mc-word:hover { background: var(--gray3); } }
.mc-word[data-role="def"] { background: rgba(13, 116, 206, 0.12); color: var(--mc-blue); }
.mc-word[data-role="miss"] { background: rgba(204, 78, 0, 0.10); color: var(--mc-orange); }
.mc-enum { margin-left: 4px; color: var(--muted); font-variant-numeric: tabular-nums; }
.mc-def-prompt { margin: 0 0 16px; font-size: 0.8125rem; color: var(--muted); min-height: 1.4em; }
.mc-def-prompt[data-state="hit"] { color: var(--mc-blue); }
.mc-def-prompt[data-state="nudge"] { color: var(--mc-orange); }
.mc-joy { margin: 0 0 14px; padding: 10px 12px; background: var(--chip); border-radius: var(--radius); box-shadow: inset 0 0 0 1px var(--line); font-size: var(--small); color: var(--ink); }
.mc-tiles-form { margin: 0 0 14px; }
.mc-tiles { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
.mc-tile { width: 2.5rem; height: 2.85rem; padding: 0; text-align: center; text-transform: uppercase; font: 600 1.15rem/1 var(--mono); color: var(--ink); background: var(--bg); border: 1px solid var(--gray7); border-radius: var(--radius); transition: border-color 150ms var(--ease-out), background-color 150ms var(--ease-out), color 150ms var(--ease-out); }
.mc-tile:focus-visible { outline: 2px solid transparent; box-shadow: var(--focus-ring); border-color: var(--ink); }
.mc-tile[data-state="good"] { border-color: var(--mc-grass); background: rgba(42, 126, 59, 0.08); color: var(--mc-grass); }
.mc-tile[data-state="hint"] { border-color: var(--mc-violet); background: rgba(101, 80, 185, 0.07); color: var(--mc-violet); }
.mc-tile[data-state="wrong"] { border-color: var(--mc-orange); background: rgba(204, 78, 0, 0.07); }
.mc-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.mc .button { min-height: var(--tap); padding: 8px 13px; font-size: var(--small); }
.mc-primary { background: var(--ink); border-color: var(--ink); color: var(--bg); }
@media (hover: hover) and (pointer: fine) { .mc-primary:hover:not(:disabled) { background: #33322d; border-color: #33322d; } }
.mc-steps { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; padding-top: 12px; border-top: 1px solid var(--line); }
.mc-feedback { margin: 12px 0 0; font-size: var(--small); line-height: var(--leading); color: var(--muted); min-height: 1.5em; }
.mc-feedback[data-tone="good"] { color: var(--mc-grass); font-weight: 500; }
.mc-feedback[data-tone="warm"] { color: var(--ink); }
.mc-hints { display: grid; gap: 8px; margin-top: 12px; }
.mc-hint-box { padding: 10px 12px; background: var(--chip); border-radius: var(--radius); box-shadow: inset 0 0 0 1px var(--line); font-size: var(--small); line-height: var(--leading); }
.mc-tag-def { color: var(--mc-blue); font-weight: 550; }
.mc-tag-ind { color: var(--mc-orange); font-weight: 550; }
.mc-tag-ast { font-family: var(--mono); font-size: var(--code); color: var(--mc-violet); overflow-wrap: anywhere; }
.mc-fire { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--line); font-size: 0.8125rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.mc-fire strong { color: var(--mc-grass); font-weight: 550; }
.mc-hudson { margin-top: 14px; padding: 14px 16px; background: var(--chip); border-radius: 10px; box-shadow: inset 0 0 0 1px var(--line); font-size: var(--small); line-height: var(--leading); }
.mc-hudson h3 { margin: 0 0 8px; font-size: var(--small); font-weight: 600; color: var(--ink); }
.mc-chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 10px; }
.mc-chip { min-height: 36px; padding: 5px 10px; font-size: 0.8125rem; }
.mc-reset-card { margin-top: 8px; padding: 10px 12px; background: var(--card); border-radius: var(--radius); box-shadow: inset 0 0 0 1px var(--line); }
.mc-reset-card p { margin: 0 0 6px; }
.mc-reset-card p:last-child { margin-bottom: 0; color: var(--muted); font-size: 0.8125rem; }
.mc-filter-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin: 12px 0 0; font-size: 0.8125rem; color: var(--muted); }
.mc-drawers { display: grid; gap: 8px; margin-top: 16px; }
.mc-drawer { border-top: 1px solid var(--line); padding-top: 4px; }
.mc-drawer summary { display: flex; align-items: center; justify-content: space-between; min-height: var(--tap); cursor: pointer; font-size: var(--small); font-weight: 550; color: var(--ink); list-style: none; }
.mc-drawer summary::-webkit-details-marker { display: none; }
.mc-drawer summary span { font-weight: 400; color: var(--muted); font-variant-numeric: tabular-nums; }
.mc-tier { margin: 10px 0 6px; font-size: 0.75rem; font-weight: 600; letter-spacing: 0.03em; text-transform: uppercase; color: var(--muted); }
.mc-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 8px; margin-bottom: 12px; }
.mc-node-btn { display: grid; gap: 3px; width: 100%; min-height: var(--tap); padding: 10px 12px; text-align: left; background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); cursor: pointer; transition: transform var(--press-duration) var(--ease-out), border-color 150ms var(--ease-out), background-color 150ms var(--ease-out); }
@media (hover: hover) and (pointer: fine) { .mc-node-btn:hover { background: var(--gray2); border-color: var(--gray7); } }
.mc-node-btn[data-active="true"] { border-color: var(--ink); background: var(--gray3); }
.mc-node-btn[data-locked="true"] { opacity: 0.65; }
.mc-node-head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; font-size: 0.8125rem; font-weight: 550; color: var(--ink); }
.mc-node-stat { font-size: 0.75rem; color: var(--muted); font-variant-numeric: tabular-nums; }
.mc-node-sub { font-size: 0.75rem; color: var(--muted); line-height: 1.35; }
.mc-setter-list { display: grid; gap: 6px; padding: 8px 0 12px; }
.mc-setter-row { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 6px 12px; padding: 8px 10px; background: var(--card); border: 1px solid var(--line); border-radius: var(--radius); font-size: var(--small); }
.mc-setter-row p { margin: 2px 0 0; font-size: 0.8125rem; color: var(--muted); flex-basis: 100%; }
@media (max-width: 560px) {
  .mc-stage { padding: 14px; }
  .mc-tile { width: 2.05rem; height: 2.5rem; font-size: 1rem; }
}
`;

const STORAGE_KEY = "minute-cryptic-state-v1";
const TARGET_SECONDS = 60;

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
    // Storage disabled or unavailable — works seamlessly in-memory.
  }
  return createInitialState();
}

function saveState(state: LearnerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota / privacy mode errors.
  }
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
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

export interface MountOptions {
  root: HTMLElement;
  dataUrl: string;
}

export async function mountMinuteCryptic({ root, dataUrl }: MountOptions): Promise<void> {
  installStyles();
  root.className = "mc";
  root.textContent = "Loading curated Guardian clues…";

  let corpus: CorpusFile;
  try {
    const resp = await fetch(dataUrl);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    corpus = (await resp.json()) as CorpusFile;
  } catch (err) {
    root.textContent = `Could not load Guardian clue corpus (${err instanceof Error ? err.message : "network error"}).`;
    return;
  }

  let state = loadState();
  let focusNode: NodeId | null = null;
  let focusSetter: SetterName | null = null;
  let enjoyMode = false;
  let hudsonOpen = false;
  let chosenFeeling = NOW_FEELINGS[0]!.id;
  let chosenAvoided = AVOIDED_FEELINGS[0]!.id;

  let current: SelectedClue = selectNextClue(state, corpus.clues, Date.now());
  let elapsedSec = 0;
  let wrongTries = 0;
  let stepDefShown = false;
  let stepTrickShown = false;
  let resolved = false;
  let spottedDef = false;
  let lastFlows: FIReFlowStep[] = [];
  let letterValues: string[] = [];
  let timerHandle: number | null = null;

  const stopTimer = (): void => {
    if (timerHandle !== null) {
      window.clearInterval(timerHandle);
      timerHandle = null;
    }
  };

  // Persistent top DOM references for quiet 1-second updates without re-rendering inputs
  let clockEl: HTMLElement | null = null;
  let paceEl: HTMLProgressElement | null = null;
  let whisperEl: HTMLElement | null = null;

  const startTimer = (): void => {
    stopTimer();
    timerHandle = window.setInterval(() => {
      if (resolved) return;
      elapsedSec += 1;
      if (clockEl) clockEl.textContent = `${formatClock(elapsedSec)} / 1:00`;
      if (paceEl) paceEl.value = Math.min(TARGET_SECONDS, elapsedSec);
      if (whisperEl) whisperEl.textContent = paceWhisper(elapsedSec);
    }, 1000);
  };

  const loadClue = (selection: SelectedClue): void => {
    current = selection;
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

  const render = (): void => {
    const clue = current.clue;
    const nodeInfo = NODE_MAP.get(clue.node)!;
    const setterInfo = SETTER_MAP.get(clue.setter);
    const scaffold = scaffoldingLevel(state, clue.node);

    root.replaceChildren();

    // 1. Calm top bar: 1-minute pace clock + Enjoy First + Stuck? (Joe Hudson)
    const top = el("div", "mc-top");
    const clockWrap = el("div", "mc-clock-wrap");
    clockEl = el("span", "mc-clock", `${formatClock(elapsedSec)} / 1:00`);
    whisperEl = el("span", "", paceWhisper(elapsedSec));
    clockWrap.append(clockEl, whisperEl);

    const topActions = el("div", "mc-top-actions");
    const enjoyBtn = btn("Enjoy first", "button");
    enjoyBtn.dataset.active = String(enjoyMode);
    enjoyBtn.addEventListener("click", () => {
      enjoyMode = !enjoyMode;
      render();
    });

    const stuckBtn = btn(hudsonOpen ? "Close loop check" : "Stuck?", "button");
    stuckBtn.dataset.active = String(hudsonOpen);
    stuckBtn.addEventListener("click", () => {
      hudsonOpen = !hudsonOpen;
      render();
    });

    topActions.append(enjoyBtn, stuckBtn);
    top.append(clockWrap, topActions);

    paceEl = el("progress", "mc-pace");
    paceEl.max = TARGET_SECONDS;
    paceEl.value = Math.min(TARGET_SECONDS, elapsedSec);
    paceEl.setAttribute("aria-label", "One-minute calm pace bar");

    // 2. Main single-clue stage
    const stage = el("section", "mc-stage");
    stage.setAttribute("aria-label", "Active cryptic clue");

    const meta = el("div", "mc-meta");
    const setterSpan = el("span");
    const setterStrong = el("span", "mc-setter", clue.setter);
    setterSpan.append(
      setterStrong,
      document.createTextNode(` · ${clue.puzzleName} (${clue.clueNumber}) · ${clue.date}`),
    );
    const reasonSpan = el("span", "mc-reason", current.reasonLabel);
    meta.append(setterSpan, reasonSpan);
    stage.append(meta);

    // Adaptive scaffolding (Math Academy Way faded scaffolding + Guardian Quick Cryptic mode)
    if (scaffold === 0 && !resolved) {
      const scaf = el("div", "mc-scaffold");
      const strong = el("strong", "", `Today’s trick (${nodeInfo.shortTitle}): `);
      scaf.append(strong, document.createTextNode(nodeInfo.oneLineRule));
      stage.append(scaf);
    }

    // Enjoy First optional warm-up lens (Joe Hudson)
    if (enjoyMode) {
      const joy = el("div", "mc-joy");
      joy.append(
        el("strong", "", "Aim 1 — enjoy the surface: "),
        document.createTextNode(clue.surfaceJoy),
      );
      stage.append(joy);
    }

    // Interactive clue text: click words to find the definition boundary
    const clueP = el("p", "mc-clue");
    const enumMatch = /\s*(\(\d+\))\s*$/.exec(clue.clue);
    const bodyText = enumMatch ? clue.clue.slice(0, enumMatch.index) : clue.clue;
    const enumText = enumMatch ? enumMatch[1]! : `(${clue.answer.length})`;

    const defPrompt = el(
      "p",
      "mc-def-prompt",
      spottedDef || stepDefShown || resolved
        ? `Definition spotted: “${clue.definition}” (${clue.defPosition === "whole" ? "whole cryptic clue" : clue.defPosition === "both" ? "two definitions" : `at the ${clue.defPosition}`}).`
        : "Optional warm-up: tap the definition word(s) at the start or end, or type straight into the tiles.",
    );
    if (spottedDef || stepDefShown || resolved) defPrompt.dataset.state = "hit";

    const tokens = bodyText.split(/(\s+)/);
    for (const tok of tokens) {
      if (!tok.trim()) {
        clueP.append(document.createTextNode(tok));
        continue;
      }
      const wBtn = el("button", "mc-word", tok);
      wBtn.type = "button";
      const isDef = tokenMatchesDefinition(tok, clue);
      if ((spottedDef || stepDefShown || resolved) && isDef) {
        wBtn.dataset.role = "def";
      }
      wBtn.addEventListener("click", () => {
        if (resolved) return;
        if (isDef) {
          spottedDef = true;
          stepDefShown = true;
          render();
        } else {
          wBtn.dataset.role = "miss";
          defPrompt.dataset.state = "nudge";
          defPrompt.textContent =
            clue.defPosition === "whole"
              ? "Hint: this whole clue is a lateral cryptic definition — look for the pun."
              : "Not that word — remember, the straight definition sits at the very start or very end.";
        }
      });
      clueP.append(wBtn);
    }
    clueP.append(el("span", "mc-enum", enumText));
    stage.append(clueP, defPrompt);

    // Single-word answer tiles
    const form = el("form", "mc-tiles-form");
    const tilesRow = el("div", "mc-tiles");
    const inputs: HTMLInputElement[] = [];

    const checkAttempt = (): void => {
      if (resolved) return;
      const guess = lettersOnly(letterValues.join(""));
      if (guess.length < clue.answer.length) {
        feedbackEl.dataset.tone = "warm";
        feedbackEl.textContent = `Fill all ${clue.answer.length} letters — or make a wild guess, no penalty.`;
        const firstEmpty = letterValues.findIndex((v) => !v);
        if (firstEmpty >= 0) inputs[firstEmpty]?.focus();
        return;
      }
      if (guess === clue.answer) {
        resolved = true;
        stopTimer();
        const quality = stepDefShown && stepTrickShown ? 0.45 : stepDefShown || stepTrickShown ? 0.75 : 1.0;
        const res = recordReview(
          state,
          clue,
          { passed: true, quality, spottedDefinition: spottedDef },
          Date.now(),
        );
        state = res.nextState;
        lastFlows = res.flows;
        saveState(state);
        render();
      } else {
        wrongTries += 1;
        for (let i = 0; i < inputs.length; i++) {
          const inp = inputs[i]!;
          inp.dataset.state = letterValues[i] === clue.answer[i] ? "good" : "wrong";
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
      if (resolved) {
        inp.dataset.state = "good";
      }

      inp.addEventListener("input", () => {
        const clean = lettersOnly(inp.value);
        if (clean.length === 0) {
          letterValues[i] = "";
          inp.value = "";
          delete inp.dataset.state;
          return;
        }
        // Support paste or multi-char mobile autofill cleanly
        for (let k = 0; k < clean.length && i + k < clue.answer.length; k++) {
          letterValues[i + k] = clean[k]!;
          if (inputs[i + k]) {
            inputs[i + k]!.value = clean[k]!;
            delete inputs[i + k]!.dataset.state;
          }
        }
        const nextIdx = Math.min(clue.answer.length - 1, i + clean.length);
        inputs[nextIdx]?.focus();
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

    const actions = el("div", "mc-actions");
    if (!resolved) {
      const checkBtn = btn("Check answer", "button mc-primary");
      checkBtn.type = "submit";
      const letterHintBtn = btn("Reveal 1 letter", "button");
      letterHintBtn.addEventListener("click", () => {
        const emptyIdx = letterValues.findIndex((ch, idx) => ch !== clue.answer[idx]);
        if (emptyIdx >= 0) {
          letterValues[emptyIdx] = clue.answer[emptyIdx]!;
          const target = inputs[emptyIdx];
          if (target) {
            target.value = clue.answer[emptyIdx]!;
            target.dataset.state = "hint";
          }
        }
      });
      actions.append(checkBtn, letterHintBtn);
    } else {
      const nextBtn = btn("Next clue →", "button mc-primary");
      nextBtn.addEventListener("click", () => {
        loadClue(selectNextClue(state, corpus.clues, Date.now(), { focusNode, focusSetter }));
      });
      actions.append(nextBtn);
    }

    form.append(tilesRow, actions);
    stage.append(form);

    // Progressive zero-shame 3-step Ximenean reveal bar
    const stepsRow = el("div", "mc-steps");
    const defStepBtn = btn("1. Definition", "button");
    defStepBtn.dataset.active = String(stepDefShown || resolved);
    defStepBtn.disabled = resolved;
    defStepBtn.addEventListener("click", () => {
      stepDefShown = true;
      render();
    });

    const trickStepBtn = btn("2. Trick & rule", "button");
    trickStepBtn.dataset.active = String(stepTrickShown || resolved);
    trickStepBtn.disabled = resolved;
    trickStepBtn.addEventListener("click", () => {
      stepDefShown = true;
      stepTrickShown = true;
      render();
    });

    const revealBtn = btn("3. Reveal parse", "button");
    revealBtn.disabled = resolved;
    revealBtn.addEventListener("click", () => {
      resolved = true;
      stepDefShown = true;
      stepTrickShown = true;
      stopTimer();
      const res = recordReview(
        state,
        clue,
        { passed: false, quality: 0, spottedDefinition: spottedDef },
        Date.now(),
      );
      state = res.nextState;
      lastFlows = res.flows;
      saveState(state);
      render();
    });

    stepsRow.append(defStepBtn, trickStepBtn, revealBtn);
    stage.append(stepsRow);

    const feedbackEl = el("p", "mc-feedback");
    if (resolved) {
      const directPassed = lastFlows[0] && lastFlows[0].effectiveDelta > 0;
      feedbackEl.dataset.tone = directPassed ? "good" : "warm";
      feedbackEl.textContent = directPassed
        ? `Solved in ${formatClock(elapsedSec)} — ${clue.answer}.`
        : `Answer: ${clue.answer}. No shame in peeking — seeing ${clue.setter}’s recipe clearly is how the trick sticks.`;
    }
    stage.append(feedbackEl);

    // Progressive hint / verified parse breakdown
    const hintsWrap = el("div", "mc-hints");
    if (stepDefShown && !resolved) {
      const box = el("div", "mc-hint-box");
      box.append(
        el("span", "mc-tag-def", "Definition: "),
        document.createTextNode(
          `“${clue.definition}” (${clue.defPosition === "whole" ? "entire clue" : clue.defPosition === "both" ? "double definition" : clue.defPosition}).`,
        ),
      );
      hintsWrap.append(box);
    }
    if (stepTrickShown && !resolved) {
      const box = el("div", "mc-hint-box");
      box.append(
        el("span", "mc-tag-ind", `${nodeInfo.title}: `),
        document.createTextNode(nodeInfo.oneLineRule),
      );
      hintsWrap.append(box);
    }
    if (resolved) {
      const box = el("div", "mc-hint-box");
      const p1 = el("p");
      p1.append(
        el("span", "mc-tag-def", "Definition: "),
        document.createTextNode(`“${clue.definition}” · `),
        el("span", "mc-tag-ind", `${nodeInfo.title}`),
      );
      const p2 = el("p", "", clue.explanation);
      const p3 = el("p");
      p3.append(
        document.createTextNode("Verified parse AST: "),
        el("span", "mc-tag-ast", formatParseEquation(clue.parse)),
      );
      const p4 = el("p", "mc-reason");
      const srcLink = el("a", "", `${clue.setter} — ${clue.puzzleName} (${clue.clueNumber}) ↗`);
      srcLink.href = clue.guardianUrl;
      srcLink.rel = "noopener noreferrer";
      const guideLink = el("a", "", `Guardian guide: ${nodeInfo.shortTitle} ↗`);
      guideLink.href = nodeInfo.guardianGuideUrl;
      guideLink.rel = "noopener noreferrer";
      p4.append(srcLink, document.createTextNode(" · "), guideLink);
      if (setterInfo) {
        p4.append(document.createTextNode(` · ${setterInfo.styleNote}`));
      }

      box.append(p1, p2, p3, p4);

      if (lastFlows.length > 0) {
        const fireLine = el("div", "mc-fire");
        const parts = lastFlows.map((f) => {
          const nm = NODE_MAP.get(f.node)?.shortTitle ?? f.node;
          const sign = f.effectiveDelta >= 0 ? "+" : "";
          const tag =
            f.direction === "downward-credit"
              ? `↓ ${nm} ${sign}${f.effectiveDelta.toFixed(2)} (w=${f.weight})`
              : f.direction === "upward-penalty"
                ? `↑ ${nm} ${sign}${f.effectiveDelta.toFixed(2)}d`
                : `${nm} ${sign}${f.effectiveDelta.toFixed(2)}`;
          return tag;
        });
        fireLine.append(
          el("strong", "", "Math Academy FIRe: "),
          document.createTextNode(parts.join(" · ")),
        );
        box.append(fireLine);
      }

      hintsWrap.append(box);
    }
    if (hintsWrap.childElementCount > 0) stage.append(hintsWrap);

    // Joe Hudson Anti-Procrastination / Double Blind Drawer (on-demand or gentle stall nudge)
    if (hudsonOpen) {
      const hBox = el("aside", "mc-hudson");
      hBox.append(
        el("h3", "", "Stuck or putting it off? The 10-second Double Blind (Joe Hudson)"),
      );

      hBox.append(el("div", "", "1. What do you feel in your body right now?"));
      const fChips = el("div", "mc-chips");
      for (const f of NOW_FEELINGS) {
        const c = btn(f.label, "button mc-chip");
        c.dataset.active = String(chosenFeeling === f.id);
        c.addEventListener("click", () => {
          chosenFeeling = f.id;
          render();
        });
        fChips.append(c);
      }
      hBox.append(fChips);

      hBox.append(el("div", "", "2. What feeling are you trying to avoid?"));
      const aChips = el("div", "mc-chips");
      for (const a of AVOIDED_FEELINGS) {
        const c = btn(a.label, "button mc-chip");
        c.dataset.active = String(chosenAvoided === a.id);
        c.addEventListener("click", () => {
          chosenAvoided = a.id;
          render();
        });
        aChips.append(c);
      }
      hBox.append(aChips);

      const reset = buildDoubleBlindReset(chosenFeeling, chosenAvoided);
      const rc = el("div", "mc-reset-card");
      rc.append(
        el("p", "", reset.headline),
        el("p", "", reset.inquiry),
        el("p", "", reset.experiment),
        el("p", "", reset.viewReminder),
      );
      const linkP = el("p");
      const hLink = el("a", "", "Read the full Joe Hudson emotional toolkit on this site →");
      hLink.href = HUDSON_TOOLKIT_URL;
      linkP.append(hLink);
      rc.append(linkP);
      hBox.append(rc);
      stage.append(hBox);
    }

    // Active filter banner if drilling a single node or setter
    if (focusNode || focusSetter) {
      const fBar = el("div", "mc-filter-bar");
      const label = focusNode
        ? `Filtering syllabus node: ${NODE_MAP.get(focusNode)?.title}`
        : `Filtering Guardian setter: ${focusSetter}`;
      const clearBtn = btn("Return to FIRe interleaved mix", "button mc-chip");
      clearBtn.addEventListener("click", () => {
        focusNode = null;
        focusSetter = null;
        loadClue(selectNextClue(state, corpus.clues, Date.now()));
      });
      fBar.append(el("span", "", label), clearBtn);
      stage.append(fBar);
    }

    // 3. Quiet collapsible drawers (closed by default so stage stays simple)
    const drawers = el("div", "mc-drawers");
    const nowMs = Date.now();

    // Drawer A: Guardian Syllabus & FIRe Knowledge Graph
    const sylDetails = el("details", "mc-drawer");
    const masteredCount = SYLLABUS_NODES.filter((n) => state.nodes[n.id].reps >= 0.8).length;
    const defAcc = state.defChecks > 0 ? ` · def-spot ${Math.round((state.defHits / state.defChecks) * 100)}%` : "";
    const sylSummary = el("summary");
    sylSummary.append(
      document.createTextNode("Guardian syllabus & FIRe knowledge graph"),
      el(
        "span",
        "",
        `${masteredCount}/${SYLLABUS_NODES.length} active · +${state.totalImplicitCredit.toFixed(1)} implicit FIRe reps${defAcc}`,
      ),
    );
    sylDetails.append(sylSummary);

    const tierNames: Record<1 | 2 | 3, string> = {
      1: "Tier 1 — Atomic Guardian devices (foundations)",
      2: "Tier 2 — Structural & letter-surgery devices",
      3: "Tier 3 — Compound & playful Guardian tricks (FIRe compressors)",
    };

    for (const tier of [1, 2, 3] as const) {
      sylDetails.append(el("div", "mc-tier", tierNames[tier]));
      const grid = el("div", "mc-grid");
      for (const n of SYLLABUS_NODES.filter((x) => x.tier === tier)) {
        const mem = state.nodes[n.id];
        const unlocked = isNodeUnlocked(state, n.id);
        const rec = Math.round(recallAt(mem, nowMs) * 100);
        const nb = el("button", "mc-node-btn");
        nb.type = "button";
        nb.dataset.active = String(focusNode === n.id);
        nb.dataset.locked = String(!unlocked);

        const head = el("div", "mc-node-head");
        head.append(
          el("span", "", n.shortTitle),
          el("span", "mc-node-stat", mem.reps > 0 ? `${rec}% · ${mem.stabilityDays.toFixed(1)}d` : unlocked ? "Ready" : "Prereq"),
        );
        const subText =
          n.encompasses.length > 0
            ? `Encompasses: ${n.encompasses.map((e) => `${NODE_MAP.get(e.id)?.shortTitle} (${e.weight})`).join(", ")}`
            : n.oneLineRule;
        nb.append(head, el("div", "mc-node-sub", subText));
        nb.addEventListener("click", () => {
          focusNode = focusNode === n.id ? null : n.id;
          focusSetter = null;
          loadClue(selectNextClue(state, corpus.clues, Date.now(), { focusNode, focusSetter }));
        });
        grid.append(nb);
      }
      sylDetails.append(grid);
    }
    drawers.append(sylDetails);

    // Drawer B: Guardian Favourite Setters
    const setDetails = el("details", "mc-drawer");
    const setSummary = el("summary");
    setSummary.append(
      document.createTextNode("Curated Guardian favourite setters"),
      el("span", "", `${SETTERS.length} setters · ${corpus.clues.length} verified clues`),
    );
    setDetails.append(setSummary);

    const setList = el("div", "mc-setter-list");
    for (const s of SETTERS) {
      const count = corpus.clues.filter((c) => c.setter === s.name).length;
      if (count === 0) continue;
      const row = el("div", "mc-setter-row");
      const left = el("div");
      const nameLink = el("a", "mc-setter", `${s.name} ↗`);
      nameLink.href = s.guardianProfileUrl;
      nameLink.rel = "noopener noreferrer";
      left.append(nameLink, document.createTextNode(` · ${s.realName} · ${s.difficulty}`));

      const drillBtn = btn(
        focusSetter === s.name ? `Drilling (${count})` : `Drill ${count} clues`,
        "button mc-chip",
      );
      drillBtn.dataset.active = String(focusSetter === s.name);
      drillBtn.addEventListener("click", () => {
        focusSetter = focusSetter === s.name ? null : s.name;
        focusNode = null;
        loadClue(selectNextClue(state, corpus.clues, Date.now(), { focusNode, focusSetter }));
      });

      row.append(left, drillBtn, el("p", "", s.styleNote));
      setList.append(row);
    }
    setDetails.append(setList);
    drawers.append(setDetails);

    root.append(top, paceEl, stage, drawers);

    if (!resolved) {
      const firstEmpty = letterValues.findIndex((v) => !v);
      inputs[firstEmpty >= 0 ? firstEmpty : 0]?.focus({ preventScroll: true });
    }
  };

  loadClue(current);
}
