import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { letGo, LUNGE_SHIFT, settle } from './attack.js';
import { liftStrike as liftStrikeSound } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Holds the target and drives the knee into it for as long as the order stands. */
export function* liftStrike(player: PlayerUnit): UnitSequence {
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended));

  if (!player.strike(liftStrike.hit)) {
    player.nudge(-LUNGE_SHIFT);
    yield* settle(player);

    return;
  }

  do {
    player.sound(liftStrikeSound, SoundPriority.lift, 'the player lifts someone');
    yield player.presentFrame(step(poses.StrikeExtended, { milliseconds: 111 }));
    yield player.presentFrame(step(poses.KneeDrive, { milliseconds: 111 }));
  } while (player.commandUnchanged());

  letGo(player);
  player.nudge(-LUNGE_SHIFT);
  yield player.presentFrame(step(poses.Ready));
  yield player.refresh();
}

liftStrike.hit = hit(Impact.Combination, {
  height: 62,
  near: 50,
  far: 90,
  contactAhead: 31,
});
