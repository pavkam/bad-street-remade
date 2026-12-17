import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import { Reaction } from './reaction.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** He is spun round three times by a blow, slower and slower, then falls. */
export class SpinningHit extends Reaction {
  override *perform(): UnitSequence {
    this.player.endHeldStrikeSound();
    this.player.setInterruption(Interruption.ByNothing);
    this.player.face('backward');
    this.player.alignPartnerAnchor(poses.Ready);
    yield this.show(poses.Ready, { ground: true });
    yield this.show(poses.StrikeRaised);
    yield* this.spinRound({ front: 1, back: 1 });
    yield* this.spinRound({ front: 1, back: 2 });
    yield* this.spinRound({ front: 2, back: 3 });
    yield* this.fallFromBlow();
  }

  /** One turn of the spin, each side shown for so many frames. */
  private *spinRound(hold: { readonly front: number; readonly back: number }): UnitSequence {
    this.player.face('forward');
    yield this.show(poses.Ready, { hold: hold.front });
    this.player.face('backward');
    yield this.show(poses.Ready, { hold: hold.back });
    yield this.show(poses.StrikeRaised, { hold: hold.back });
  }
}
