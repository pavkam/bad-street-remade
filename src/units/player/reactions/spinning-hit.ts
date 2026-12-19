import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { fallFromBlow } from './reaction.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** He is spun round three times by a blow, slower and slower, then falls. */
export function* spinningHit(player: PlayerUnit): UnitSequence {
  player.endHeldStrikeSound();
  player.setInterruption(Interruption.ByNothing);
  player.face('backward');
  player.alignPartnerAnchor(poses.Ready);
  yield player.presentFrame(step(poses.Ready, { ground: true }));
  yield player.presentFrame(step(poses.StrikeRaised));
  yield* spinRound(player, { front: 56, back: 56 });
  yield* spinRound(player, { front: 56, back: 111 });
  yield* spinRound(player, { front: 111, back: 167 });
  yield* fallFromBlow(player);
}

/** One turn of the spin, each side shown for the given milliseconds. */
function* spinRound(
  player: PlayerUnit,
  duration: { readonly front: number; readonly back: number },
): UnitSequence {
  player.face('forward');
  yield player.presentFrame(step(poses.Ready, { milliseconds: duration.front }));
  player.face('backward');
  yield player.presentFrame(step(poses.Ready, { milliseconds: duration.back }));
  yield player.presentFrame(step(poses.StrikeRaised, { milliseconds: duration.back }));
}
