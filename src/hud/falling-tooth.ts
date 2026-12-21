import { simulationSteps } from '../timing.js';

// A quick little arc, over as soon as the tooth has cleared the panel.
const FALL_MS = 556;
const FALL_DURATION = simulationSteps(FALL_MS);

// Native HUD pixels per update. It hops out of the gum, then gravity has its say.
const LAUNCH_SPEED = 3;
const GRAVITY = 1.4;
const TURNS = 4;
const UPDATES_PER_TURN = 2;
// Speeds repeat every third gap.
const VARIETY = 3;

/** A tooth in the air. Its whole flight follows from the gap it left and its age. */
export interface FallingTooth {
  readonly slot: number;
  age: number;
}

/** Where the tooth is, in native pixels from its gap, and how far it has spun. */
export function toothFlight({ slot, age }: FallingTooth): {
  x: number;
  y: number;
  turn: number;
} {
  // Neighbours part company: opposite ways, at different speeds and heights.
  const side = slot % 2 === 0 ? -1 : 1;
  const drift = 1 + (slot % VARIETY) / 2;
  const hop = LAUNCH_SPEED + ((slot + 1) % VARIETY) / 2;
  const time = age + 1;
  const quarterTurns = Math.floor(time / UPDATES_PER_TURN) % TURNS;

  return {
    x: Math.round(side * drift * time),
    y: Math.round((GRAVITY * time * time) / 2 - hop * time),
    turn: side > 0 ? quarterTurns : (TURNS - quarterTurns) % TURNS,
  };
}

/** Age every tooth by one update and forget the ones that have landed out of sight. */
export function fallingOn(teeth: readonly FallingTooth[]): FallingTooth[] {
  for (const tooth of teeth) {
    tooth.age++;
  }

  return teeth.filter(({ age }) => age < FALL_DURATION);
}
