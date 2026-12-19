import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { settle } from './attack.js';
import { knockback } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far the sweep crouches back before it slides forward again. */
const SWEEP_SHIFT = 42;

/** Crouches back, slides forward into a low kick, then recovers. */
export function* sweep(player: PlayerUnit): UnitSequence {
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.SweepGuard, { milliseconds: 111 }));
  player.setInterruption(Interruption.ByNothing);
  player.nudge(-SWEEP_SHIFT);
  yield player.presentFrame(step(poses.GuardBent, { milliseconds: 111 }));
  player.nudge(SWEEP_SHIFT);
  player.setInterruption(Interruption.ByAnything);
  yield player.presentFrame(step(poses.SweepTurn, { milliseconds: 111 }));
  yield player.presentFrame(step(poses.SideKick));

  if (player.strike(sweep.hit)) {
    player.sound(knockback, SoundPriority.blow, 'the side kick lands');
  }

  yield player.presentFrame(step(poses.SideKick, { milliseconds: 167 }));

  do {
    yield player.presentFrame(step(poses.Ready));
  } while (player.commandUnchanged());

  yield* settle(player);
}

sweep.hit = hit(Impact.Upper, { height: 48, near: 46, far: 86, contactAhead: 44 });
