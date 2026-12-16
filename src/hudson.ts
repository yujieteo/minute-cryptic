// Joe Hudson anti-procrastination loop grounded in /essays/joe-hudson-toolkit/
// (Golden Algorithm, Double Blind, Enjoy First, VIEW). Coaching practice, not clinical therapy.

export interface FeelingOption {
  id: string;
  label: string;
  cue: string;
}

export interface AvoidanceOption {
  id: string;
  label: string;
  loop: string;
}

export interface HudsonReset {
  cue: string;
  loop: string;
  action: string;
}

export const HUDSON_TOOLKIT_URL = "/essays/joe-hudson-toolkit/#problems-these-feelings-cause";

export const NOW_FEELINGS: readonly FeelingOption[] = [
  { id: "blank", label: "Blank", cue: "Locate the fog in your body without clearing it." },
  { id: "tight", label: "Tight", cue: "Drop your shoulders. Bracing or embracing?" },
  { id: "should", label: "Should", cue: "Notice the tightness around ‘I should know this’." },
  { id: "rushing", label: "Rushing", cue: "Rushing hides an unfelt feeling. One slow breath." },
  { id: "restless", label: "Restless", cue: "That urge to switch tabs is the loop. Stay 5 seconds." },
];

export const AVOIDED_FEELINGS: readonly AvoidanceOption[] = [
  { id: "wrong", label: "Being wrong", loop: "Dodging a wrong guess freezes you." },
  { id: "slow", label: "Feeling slow", loop: "Avoiding feeling slow makes you skip practice." },
  { id: "stuck", label: "Being stuck", loop: "Fighting stuckness turns play into a test." },
];

export function buildDoubleBlindReset(feelingId: string, avoidedId: string): HudsonReset {
  const f = NOW_FEELINGS.find((x) => x.id === feelingId) ?? NOW_FEELINGS[0]!;
  const a = AVOIDED_FEELINGS.find((x) => x.id === avoidedId) ?? AVOIDED_FEELINGS[0]!;
  return {
    cue: f.cue,
    loop: `Golden Algorithm: ${a.loop}`,
    action: "Guess wildly, or tap Def — no cheating.",
  };
}

export function noShameMessage(setterName: string, wrongTries: number): string {
  if (wrongTries === 1) return "Not quite — good first pass.";
  if (wrongTries === 2) return `Still slippery. Drop the shame, or peek at Def.`;
  return `No shame — see ${setterName}’s recipe clearly.`;
}

export function paceWhisper(elapsedSec: number): string {
  if (elapsedSec < 60) return "";
  return "1 min up — keep playing or stop light.";
}
