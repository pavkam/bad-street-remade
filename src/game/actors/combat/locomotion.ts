import type { ActorSequence } from '../actor.js';
import type { CombatantActor } from '../combatant.js';
import { step } from '../shared/frames.js';
import { Interruption } from '../../playfield/slots.js';

/** A dead actor lies still for this many rests of four frames. */
const RESTS = 3;

/** A dead actor lies still for its rests, then is removed. */
export function* timedRemoval(actor: CombatantActor): ActorSequence {
  const rests = actor.countedPasses(RESTS);

  do {
    yield actor.presentFrame(step('grounded', { hold: 4 }));
  } while (rests.another());

  yield actor.remove();
}

/** One stride of the standard walk. Many kinds share it, so it names parts of a sheet, not poses. */
export const STRIDE = [
  step('stance', { hold: 2, ground: true, speed: 3.75 }),
  step('walkSecond', { hold: 2 }),
  step('walkThird', { hold: 2 }),
] as const;

export function* standardWalk(actor: CombatantActor): ActorSequence {
  yield* actor.presentFrames(STRIDE);
}

export function* fourFrameWalk(actor: CombatantActor): ActorSequence {
  yield actor.presentFrame(step('stance', { hold: 2, speed: 6 }));
  yield actor.presentFrame(step('walkSecond', { hold: 2 }));
  yield actor.presentFrame(step('walkThird', { hold: 2 }));
  yield actor.presentFrame(step('walkFourth', { hold: 2 }));
}

export function* standardExit(actor: CombatantActor): ActorSequence {
  yield* walkOffLeft(actor, () => standardWalk(actor));
}

export function* fourFrameExit(actor: CombatantActor): ActorSequence {
  yield* walkOffLeft(actor, () => fourFrameWalk(actor));
}

/** Walks left, one stride at a time, until clear of the screen, then leaves the scene. */
function* walkOffLeft(actor: CombatantActor, stride: () => ActorSequence): ActorSequence {
  for (;;) {
    actor.setInterruption(Interruption.ByAnything);
    actor.face('left');
    actor.stopReaction('interruptible');
    actor.stopReaction('always');

    actor.roamFreely();

    if (actor.isInExitBand()) {
      yield actor.remove();

      return;
    }

    yield* stride();
  }
}
