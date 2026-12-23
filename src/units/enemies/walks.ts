import type { Fighter } from './fighter.js';
import { step } from '../shared/frames.js';
import { Interruption } from '../state.js';
import type { UnitSequence } from '../unit-script.js';

/** A dead unit lies still for this many rests of four frames. */
const RESTS = 3;

/** A dead unit lies still for its rests, then is removed. */
export function* timedRemoval(unit: Fighter): UnitSequence {
  const rests = unit.countedPasses(RESTS);

  do {
    yield unit.presentFrame(step('grounded', { milliseconds: 222 }));
  } while (rests.another());

  yield unit.remove();
}

/** One stride of the standard walk. Many kinds share it, so it names parts of a sheet, not poses. */
export const STRIDE = [
  step('stance', { milliseconds: 111, ground: true, unitsPerSecond: 67.5 }),
  step('walkSecond', { milliseconds: 111 }),
  step('walkThird', { milliseconds: 111 }),
] as const;

export function* standardWalk(unit: Fighter): UnitSequence {
  yield* unit.presentFrames(STRIDE);
}

export function* fourFrameWalk(unit: Fighter): UnitSequence {
  yield unit.presentFrame(step('stance', { milliseconds: 111, unitsPerSecond: 108 }));
  yield unit.presentFrame(step('walkSecond', { milliseconds: 111 }));
  yield unit.presentFrame(step('walkThird', { milliseconds: 111 }));
  yield unit.presentFrame(step('walkFourth', { milliseconds: 111 }));
}

export function* standardExit(unit: Fighter): UnitSequence {
  yield* walkOffLeft(unit, () => standardWalk(unit));
}

export function* fourFrameExit(unit: Fighter): UnitSequence {
  yield* walkOffLeft(unit, () => fourFrameWalk(unit));
}

/** Walks left, one stride at a time, until clear of the screen, then leaves the scene. */
export function* walkOffLeft(unit: Fighter, stride: () => UnitSequence): UnitSequence {
  for (;;) {
    unit.setInterruption(Interruption.ByAnything);
    unit.face('left');
    unit.stopReaction('interruptible');
    unit.stopReaction('always');

    unit.roamFreely();

    if (unit.isInExitBand()) {
      yield unit.remove();

      return;
    }

    yield* stride();
  }
}
