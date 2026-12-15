// Joe Hudson emotional learning & anti-procrastination mechanics, drawn from
// /essays/joe-hudson-toolkit/ (Art of Accomplishment: Golden Algorithm, Double Blind,
// Enjoy First, VIEW, Bracing vs. Embracing, and No-Shame Curiosity).
// Note: Coaching practices for everyday friction, not clinical therapy.

export interface FeelingOption {
  id: string;
  label: string;
  bodyCue: string;
}

export interface AvoidanceOption {
  id: string;
  label: string;
  goldenLoop: string;
}

export interface HudsonReset {
  headline: string;
  inquiry: string;
  experiment: string;
  viewReminder: string;
}

export const HUDSON_TOOLKIT_URL = "/essays/joe-hudson-toolkit/#problems-these-feelings-cause";

export const NOW_FEELINGS: readonly FeelingOption[] = [
  { id: "blank", label: "Blank / foggy", bodyCue: "Notice where the fog sits — forehead, jaw, or chest — without trying to clear it." },
  { id: "tight", label: "Tight / braced", bodyCue: "Drop your shoulders one inch. Ask: am I bracing against this clue, or embracing it?" },
  { id: "should", label: "“I should know this”", bodyCue: "That's the inner critic talking. Notice the tightness around the word ‘should’." },
  { id: "impatient", label: "Impatient / rushing", bodyCue: "Rushing is a sign of a feeling you haven't felt yet. Take one slow breath." },
  { id: "bored", label: "Restless / want to tab away", bodyCue: "That urge to switch tabs is the exact hinge of procrastination. Stay curious for 5 seconds." },
];

export const AVOIDED_FEELINGS: readonly AvoidanceOption[] = [
  {
    id: "wrong",
    label: "Guessing wrong",
    goldenLoop: "Dodging a wrong guess freezes you — which makes you feel even more stuck.",
  },
  {
    id: "slow",
    label: "Feeling slow or foolish",
    goldenLoop: "Avoiding feeling foolish makes you skip practice — which keeps the tricks unfamiliar.",
  },
  {
    id: "stuck",
    label: "Being stuck with no answer",
    goldenLoop: "Fighting stuckness turns a playful puzzle into a test. Welcoming stuckness dissolves the brace.",
  },
];

/**
 * Generate a 10-second Double Blind + VIEW somatic reset grounded in Joe Hudson's toolkit.
 * Aim 1: enjoy this clue. Aim 2: solve it.
 */
export function buildDoubleBlindReset(feelingId: string, avoidedId: string): HudsonReset {
  const feeling = NOW_FEELINGS.find((f) => f.id === feelingId) ?? NOW_FEELINGS[0]!;
  const avoided = AVOIDED_FEELINGS.find((a) => a.id === avoidedId) ?? AVOIDED_FEELINGS[0]!;

  return {
    headline: `Golden Algorithm spotted: ${feeling.label.toLowerCase()} ↔ avoiding ${avoided.label.toLowerCase()}`,
    inquiry: `${feeling.bodyCue} ${avoided.goldenLoop}`,
    experiment:
      "Playful first pass: type a ridiculous guess on purpose, or tap ‘1. Definition’ with zero guilt — Alan Connor’s rule #1 is that there is no such thing as cheating.",
    viewReminder:
      "VIEW: Vulnerability (let stuckness be here) · Impartiality (don't force an answer) · Empathy (drop the shame) · Wonder (what is the setter up to?).",
  };
}

/** Calm, shame-free feedback after a miss or reveal (zero streak guilt). */
export function noShameMessage(setterName: string, wrongTries: number): string {
  if (wrongTries === 1) {
    return "Not quite — good first pass. Notice if you braced, then peek at the definition or try another angle.";
  }
  if (wrongTries === 2) {
    return `Still slippery. Ask yourself: how much would you resist ${setterName}’s clue if you couldn’t shame yourself? Try Step 1 below.`;
  }
  return `No shame in revealing: seeing ${setterName}’s recipe cleanly is how the pattern sticks.`;
}

/** Gentle 60-second minimum-effective-dose boundary message (never locks the solver out). */
export function paceWhisper(elapsedSec: number): string {
  if (elapsedSec < 25) return "Aim 1: enjoy the surface. Aim 2: crack it.";
  if (elapsedSec < 60) return "No rush — notice if you're bracing, or reveal one step guilt-free.";
  return "1 minute up — keep playing if it’s fun, or reveal & stop while it still feels light.";
}
