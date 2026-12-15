import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { step } from '../shared/frames.js';

// Both scalpers play these moves, each on its own sheet: a step names the part, not a pose.
/** Scalper moves as named, timed poses. Decisions stay in the actor's methods. */
export const moves = {
  patrol: {
    pause: step('stance', { hold: 4, stop: true }),
    lookAround: step('stance', { hold: 4 }),
    extraWalks: 1,
  },
  playerEncounter: {
    extraRuns: 1,
    openCoat: step('openCoat', { hold: 2, stop: true }),
    /** Shown when the bomb attempt failed and no heart is offered either. */
    emptyHanded: step('openCoat', { hold: 4, stop: true }),
    /** Shown after a drop has been offered. */
    offered: step('openCoat', { hold: 4, stop: true }),
    /** A roll at least this skips the bomb attempt; the bomb and the heart are never both offered. */
    skipBombThreshold: 150,
    bomb: {
      preset: SpawnPreset.Bomb,
      behavior: SpawnBehavior.Bomb,
      xOffset: 34,
      yOffset: 1,
      inheritFacing: true,
    },
    heart: {
      preset: SpawnPreset.FlyingHeart,
      behavior: SpawnBehavior.Collectable,
      xOffset: 34,
      yOffset: 11,
      inheritFacing: true,
    },
  },
  walk: {
    stride: [
      step('stance', { hold: 2, speed: 3.0 }),
      step('walkSecond', { hold: 2 }),
      step('walkThird', { hold: 2 }),
    ],
  },
  run: {
    stride: [step('stance', { speed: 6.0 }), step('walkSecond'), step('walkThird')],
  },
} as const;
