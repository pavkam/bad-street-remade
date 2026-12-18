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
    yield* this.spinRound({ front: 56, back: 56 });
    yield* this.spinRound({ front: 56, back: 111 });
    yield* this.spinRound({ front: 111, back: 167 });
    yield* this.fallFromBlow();
  }

  /** One turn of the spin, each side shown for the given milliseconds. */
  private *spinRound(duration: { readonly front: number; readonly back: number }): UnitSequence {
    this.player.face('forward');
    yield this.show(poses.Ready, { milliseconds: duration.front });
    this.player.face('backward');
    yield this.show(poses.Ready, { milliseconds: duration.back });
    yield this.show(poses.StrikeRaised, { milliseconds: duration.back });
  }
}
