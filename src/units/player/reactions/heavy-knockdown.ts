import { knockdown } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { Interruption } from '../../state.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { Reaction } from './reaction.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** The fall of a heavy blow: the height gained (negative is a drop) in each update of the arc. */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the original's heights, one per frame */
const BACK_RISE = [16, 8, 5] as const;
const SEATED_ARC = [3, 1, 0, -1, -3, -5, -8, -16] as const;
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** A heavy blow throws the player along an arc; the fall is fatal without stamina. */
export class HeavyKnockdown extends Reaction {
  override *perform(): UnitSequence {
    this.player.setInterruption(Interruption.ByNothing);
    this.player.face('attacker-direction');
    this.player.loseStamina(this.player.game.rules.player.knockdownStamina);
    yield this.show(poses.FallingBack, { ground: true, speed: 4.5 });
    yield* this.player.presentFrames(BACK_RISE.map((shift) => step(poses.FallingBack, { shift })));
    yield* this.player.presentFrames(
      SEATED_ARC.map((shift, index) =>
        step(poses.FallingSeated, {
          shift,
          ...(index === SEATED_ARC.length - 1 ? { stop: true } : {}),
        }),
      ),
    );

    if (this.player.isStaminaDepleted()) {
      this.player.sound(knockdown, SoundPriority.finish, 'the player goes down');
      yield* this.lieDead();

      return;
    }

    const rests = this.player.countedPasses(this.player.game.rules.player.lieDownRounds);

    do {
      yield this.show(poses.Grounded, { hold: 4 });
    } while (rests.another());

    yield this.player.refresh();
  }
}
