import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { settle } from './attack.js';
import { punch } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Two short punches, of which the first can hit. */
export function* combinationStrike(player: PlayerUnit): UnitSequence {
  player.sound(punch, SoundPriority.blow, 'the player punches');
  yield player.presentFrame(step(poses.ShortPunch));
  player.strike(combinationStrike.hit);
  yield player.presentFrame(step(poses.ShortPunch, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.Ready, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.AlternatePunch, { milliseconds: 167 }));
  yield player.presentFrame(step(poses.Ready));
  yield* settle(player);
}

combinationStrike.hit = hit(Impact.Stagger, { height: 56, near: 48, far: 88, contactAhead: 44 });
