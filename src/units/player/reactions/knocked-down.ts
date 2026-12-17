import { Interruption } from '../../state.js';
import type { UnitSequence } from '../../unit.js';
import { sheet } from '../poses.js';
import { Reaction } from './reaction.js';

const { poses } = sheet;

/** A blow knocks him down without spinning him. */
export class KnockedDown extends Reaction {
  override *perform(): UnitSequence {
    this.player.endHeldStrikeSound();
    this.player.setInterruption(Interruption.ByNothing);
    this.player.alignPartnerAnchor(poses.FallingBack);
    yield* this.fallFromBlow();
  }
}
