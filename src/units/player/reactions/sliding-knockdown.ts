import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { lieDead } from './reaction.js';
import { knockdown } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** He slides to a stop on the ground; with no stamina left the fall is fatal. */
export function* slidingKnockdown(player: PlayerUnit): UnitSequence {
  player.setInterruption(Interruption.ByNothing);
  player.face('attacker');
  yield player.presentFrame(step(poses.Grounded, { ground: true, unitsPerSecond: 216 }));
  yield player.presentFrame(step(poses.Grounded, { unitsPerSecond: 162 }));
  yield player.presentFrame(step(poses.Grounded, { unitsPerSecond: 108 }));
  yield player.presentFrame(step(poses.Grounded, { unitsPerSecond: 54 }));
  yield player.presentFrame(step(poses.Grounded, { stop: true }));
  player.loseStamina(player.game.rules.player.knockdownStamina);

  if (player.isStaminaDepleted()) {
    player.sound(knockdown, SoundPriority.finish, 'the player goes down');
    yield* lieDead(player);

    return;
  }

  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.FallingSeated, { milliseconds: 111 }));
  yield player.refresh();
}
