import { ActorSignal } from '../../../combat/signal.js';
import { InteractionId } from '../../../combat/hits.js';
import { SpawnBehavior } from '../../action.js';
import { ActorKind } from '../../kinds.js';
import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';

const { poses } = sheet;

/** Reaches out and grabs: a miss whiffs, a catch holds and may draw the dog's compliment. */
export class ForwardThrow extends Attack {
  override *perform(): ActorSequence {
    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.show(poses.ThrowReach);

    if (!this.player.strike({ definition: InteractionId.Knockback, contactAhead: 44 })) {
      yield this.show(poses.ThrowExtend, { hold: 3 });
      yield this.show(poses.ThrowReach, { hold: 3 });
      yield this.player.refresh();

      return;
    }

    if (this.targetIs('answersHoldWithBubble')) {
      this.player.launch({
        kind: ActorKind.SpeechBubble,
        behavior: SpawnBehavior.NiceDogBubble,
        xOffset: 24,
        yOffset: -1,
        inheritFacing: false,
      });
    }

    yield this.show(poses.ThrowExtend, { hold: 3 });

    do {
      yield this.show(poses.ThrowReach, { hold: 3 });
    } while (this.player.commandUnchanged());

    this.letGo();
    yield this.player.refresh();
  }
}
