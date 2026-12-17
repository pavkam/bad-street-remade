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
    yield unit.presentFrame(step('grounded', { hold: 4 }));
  } while (rests.another());

  yield unit.remove();
}

/** One stride of the standard walk. Many kinds share it, so it names parts of a sheet, not poses. */
export const STRIDE = [
  step('stance', { hold: 2, ground: true, speed: 3.75 }),
  step('walkSecond', { hold: 2 }),
  step('walkThird', { hold: 2 }),
] as const;

export function* standardWalk(unit: Fighter): UnitSequence {
  yield* unit.presentFrames(STRIDE);
}

export function* fourFrameWalk(unit: Fighter): UnitSequence {
  yield unit.presentFrame(step('stance', { hold: 2, speed: 6 }));
  yield unit.presentFrame(step('walkSecond', { hold: 2 }));
  yield unit.presentFrame(step('walkThird', { hold: 2 }));
  yield unit.presentFrame(step('walkFourth', { hold: 2 }));
}

export function* standardExit(unit: Fighter): UnitSequence {
  yield* walkOffLeft(unit, () => standardWalk(unit));
}

export function* fourFrameExit(unit: Fighter): UnitSequence {
  yield* walkOffLeft(unit, () => fourFrameWalk(unit));
}

/** Walks left, one stride at a time, until clear of the screen, then leaves the scene. */
function* walkOffLeft(unit: Fighter, stride: () => UnitSequence): UnitSequence {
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
