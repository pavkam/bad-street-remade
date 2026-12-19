import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { fallFromBlow, lieDead } from './reaction.js';
import { knockdown } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

export { heavyKnockdown } from './heavy-knockdown.js';

export { slidingKnockdown } from './sliding-knockdown.js';
export { spinningHit } from './spinning-hit.js';

const { poses } = sheet;

/** He falls and stays down. */
export function* death(player: PlayerUnit): UnitSequence {
  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  yield player.presentFrame(step(poses.FallingBack, { milliseconds: 111, ground: true }));
  yield player.presentFrame(step(poses.FallingSeated, { milliseconds: 111 }));
  player.sound(knockdown, SoundPriority.finish, 'the player goes down');
  yield* lieDead(player);
}

/** A blow knocks him down without spinning him. */
export function* knockedDown(player: PlayerUnit): UnitSequence {
  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  player.alignPartnerAnchor(poses.FallingBack);
  yield* fallFromBlow(player);
}
