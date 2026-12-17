import { knockback } from '../../../sounds/knockback.js';
import type { ActorSequence } from '../../actor.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import type { PlayerActor } from '../player.js';

const { poses } = sheet;

/** A victim too heavy to lift: the strain costs the player health and he collapses. */
export function* collapseUnderWeight(player: PlayerActor): ActorSequence {
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  player.loseStamina(1);
  player.sound(knockback);
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.Grounded, { hold: 4 }));
  yield player.presentFrame(step(poses.FallingSeated));
  yield player.refresh();
}
