import { heldStrike, heldStrikeFinale } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { InteractionId } from '../../../combat/hits.js';
import { Interruption } from '../../state.js';
import type { UnitSequence } from '../../unit.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { LUNGE_SHIFT, RECOIL_SHIFT } from './shifts.js';
import { collapseUnderWeight } from './weight.js';

const { poses } = sheet;

/** How far he steps under the target to lift it, forward to throw it, and back afterwards. */
const LIFT_SHIFT = 10;
const THROW_SHIFT = 20;
const AFTER_THROW_SHIFT = -14;

/** Grabs the target, lifts it overhead and throws it; under one too heavy to lift he collapses. */
export class HeldLinkedStrike extends Attack {
  override *perform(): UnitSequence {
    this.player.setInterruption(Interruption.ByNothing);
    this.player.nudge(LUNGE_SHIFT);
    yield this.show(poses.StrikeExtended, { stop: true });

    if (this.player.strike({ definition: InteractionId.Transform, contactAhead: 50 })) {
      yield this.show(poses.StrikeExtended, { hold: 2 });
      this.player.nudge(-RECOIL_SHIFT);
      yield this.show(poses.StrikeRecoil, { hold: 2 });
      this.player.sound(heldStrike, SoundPriority.heldStrike, 'the player takes hold');
      this.player.nudge(LIFT_SHIFT);
      this.player.setInterruption(Interruption.ByAnything);

      if (this.targetIs('tooHeavyToLift')) {
        yield* collapseUnderWeight(this.player);

        return;
      }

      yield* this.holdAndThrow();
    }

    yield* this.settle();
  }

  /** The target is heaved up and held for as long as the order stands, then thrown. */
  private *holdAndThrow(): UnitSequence {
    yield this.show(poses.GrabOverhead, { hold: 3 });
    yield this.show(poses.LiftOverhead, { hold: 3 });

    for (;;) {
      this.player.sound(heldStrike, SoundPriority.heldStrike, 'the player holds someone up');
      yield this.show(poses.GrabOverhead, { hold: 2 });

      if (!this.stillAsked()) {
        break;
      }

      yield this.show(poses.LiftOverhead, { hold: 2 });

      if (!this.stillAsked()) {
        break;
      }
    }

    this.player.sound(heldStrikeFinale, SoundPriority.finish, 'the player throws whom he held');
    this.letGo();
    this.player.nudge(THROW_SHIFT);
    yield this.show(poses.StrikeExtended, { hold: 2 });
    this.player.nudge(AFTER_THROW_SHIFT);
  }
}
