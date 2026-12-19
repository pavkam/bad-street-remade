import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { simulationSteps } from '../../../timing.js';
import { spinningHit } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;
const DEATH_POSE_MS = 111;

/** Keep refreshing the grounded pose at its own cadence until the hold ends. */
export function* stayDown(
  player: PlayerUnit,
  duration: number,
  milliseconds: number,
): UnitSequence {
  const cycles = player.countedPasses(
    Math.ceil(simulationSteps(duration) / simulationSteps(milliseconds)),
  );

  do {
    yield player.presentFrame(step(poses.Grounded, { milliseconds }));
  } while (cycles.another());
}

/** He lies on the ground for a while, then the life is over. */
export function* lieDead(player: PlayerUnit): UnitSequence {
  yield* stayDown(player, player.game.rules.player.deathHoldMilliseconds, DEATH_POSE_MS);
  yield player.remove();
}

/** He falls back, is hurt by whatever struck, and stands ready until the order changes. */
export function* fallFromBlow(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.FallingBack, { ground: true }));
  player.sound(spinningHit, SoundPriority.heavyHit, 'a blow spins the player round');
  player.loseStamina(damageOfBlow(player));
  yield player.presentFrame(step(poses.FallingBack, { milliseconds: 111 }));

  do {
    yield player.presentFrame(step(poses.Ready));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/** What the blow that struck him costs, in health. */
function damageOfBlow(player: PlayerUnit): number {
  const struckBy = player.state.blow.by;

  // Unit.receiveHit records the blow before the pending reaction runs.
  if (struckBy === undefined) {
    throw new RangeError('The player has not been struck by a hit');
  }

  return struckBy.damage;
}
