import { UnitSize } from '../unit-size.js';
import { STREET_ROW } from '../../streets/landmarks.js';
import { Interruption } from '../state.js';
import { SpawnBehavior, type Starts } from '../action.js';
import { Unit } from '../unit.js';
import { unit } from '../declaration.js';
import { ENTER_AT_OWNER } from '../../streets/entry.js';
import { UnitKind } from '../kinds.js';
import { UNTOUCHABLE } from '../shared/bodies.js';
import { step, type UnitFrame } from '../shared/frames.js';
import { poseSheet } from '../shared/pose-sheet.js';
import type { UnitSequence } from '../unit-script.js';

const sheet = poseSheet(
  'speech-bubble',
  {
    Exclamation: { anchor: 48, hurt: UNTOUCHABLE },
    NiceDog: { anchor: 48, hurt: UNTOUCHABLE },
    Brute: { anchor: 48, hurt: UNTOUCHABLE },
    // The original reached this picture by the motorcyclist's pose number (verified by the pins).
    RiderCrouched: {
      anchor: 96,
      hurt: { near: 70, far: 80, floor: 40, ceiling: 110 },
      picture: 'motorcyclist/ride-crouched',
    },
  },
  { recoveryHidden: 'RiderCrouched', recoveryRide: 'Exclamation', recoveryCrouched: 'NiceDog' },
);

const { poses } = sheet;

/** A bubble stays for this many steps of its drift. */
const DRIFT_STEPS = 9;
/** How far above the street row a bubble appears. */
const START_HEIGHT = 84;
/** How far right of the player the exclamation appears, in world units. */
const OFFSET_UNITS = 24;

/**
 * What a unit says: the bubble appears over the street, rises a little and is gone. Nothing lowers
 * its health (docs/evidence/removed-actor-routines.md), so it has no death of its own.
 */
class SpeechBubble extends Unit {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.showBruteBubble(),
    [SpawnBehavior.NiceDogBubble]: () => this.showNiceDogBubble(),
    [SpawnBehavior.ExclamationBubble]: {
      play: () => this.showExclamationBubble(),
      policy: { allowsLinkedFollowup: false },
    },
  };

  protected *showNiceDogBubble(): UnitSequence {
    yield* this.drift(step(poses.NiceDog, { hold: 2, shift: 1 }));
  }

  protected *showBruteBubble(): UnitSequence {
    yield* this.drift(step(poses.Brute, { shift: 2, stop: true }));
  }

  private *drift(rise: UnitFrame): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    this.placeAtBubbleHeight();

    for (let frame = 0; frame < DRIFT_STEPS; frame++) {
      yield this.presentFrame(rise);
    }

    yield this.remove();
  }

  protected *showExclamationBubble(): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    this.placeAtBubbleHeight();
    this.placeBesidePlayer();
    yield this.presentFrame(step(poses.Exclamation, { hold: 4, shift: 2, stop: true }));
    yield this.remove();
  }

  private placeAtBubbleHeight(): void {
    this.state.y = STREET_ROW - START_HEIGHT;
  }

  private placeBesidePlayer(): void {
    this.state.x = this.game.slots.player.x + OFFSET_UNITS;
  }
}

/** The bubble the granny and the bulldog speak with. */
export const speechBubble = unit({
  name: UnitKind.SpeechBubble,
  attributes: { size: UnitSize.Bubble, timeoutFrames: 48 },
  poses: sheet,
  enters: { start: { entry: ENTER_AT_OWNER } },
  unit: () => SpeechBubble,
});
