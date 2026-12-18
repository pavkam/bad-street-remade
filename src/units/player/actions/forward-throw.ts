import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { SpawnBehavior } from '../../action.js';
import { UnitKind } from '../../kinds.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Reaches out and grabs: a miss whiffs, a catch holds and may draw the dog's compliment. */
export class ForwardThrow extends Attack {
  static readonly hit = hit(Impact.Knockback, { height: 26, near: 30, far: 80, contactAhead: 44 });

  override *perform(): UnitSequence {
    this.player.broadcast(UnitSignal.ThrowRelease);
    yield this.show(poses.ThrowReach);

    if (!this.player.strike(ForwardThrow.hit)) {
      yield this.show(poses.ThrowExtend, { milliseconds: 167 });
      yield this.show(poses.ThrowReach, { milliseconds: 167 });
      yield this.player.refresh();

      return;
    }

    if (this.targetIs('answersHoldWithBubble')) {
      this.player.launch({
        kind: UnitKind.SpeechBubble,
        behavior: SpawnBehavior.NiceDogBubble,
        xOffset: 24,
        yOffset: -1,
        inheritFacing: false,
      });
    }

    yield this.show(poses.ThrowExtend, { milliseconds: 167 });

    do {
      yield this.show(poses.ThrowReach, { milliseconds: 167 });
    } while (this.player.commandUnchanged());

    this.letGo();
    yield this.player.refresh();
  }
}
