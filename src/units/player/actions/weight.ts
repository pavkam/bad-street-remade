import { knockback } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import type { PlayerUnit } from '../player.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** A victim too heavy to lift: the strain costs the player health and he collapses. */
export function* collapseUnderWeight(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  player.loseStamina(1);
  player.sound(knockback, SoundPriority.blow, 'the victim is too heavy to lift');
  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.Grounded, { milliseconds: 222 }));
  yield player.presentFrame(step(poses.FallingSeated));
  yield player.refresh();
}
