import { knockback } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far the sweep crouches back before it slides forward again. */
const SWEEP_SHIFT = 42;

/** Crouches back, slides forward into a low kick, then recovers. */
export class Sweep extends Attack {
  static readonly hit = hit(Impact.Upper, { height: 48, near: 46, far: 86, contactAhead: 44 });

  override *perform(): UnitSequence {
    this.player.broadcast(UnitSignal.ThrowRelease);
    yield this.show(poses.SweepGuard, { milliseconds: 111 });
    this.player.setInterruption(Interruption.ByNothing);
    this.player.nudge(-SWEEP_SHIFT);
    yield this.show(poses.GuardBent, { milliseconds: 111 });
    this.player.nudge(SWEEP_SHIFT);
    this.player.setInterruption(Interruption.ByAnything);
    yield this.show(poses.SweepTurn, { milliseconds: 111 });
    yield this.show(poses.SideKick);

    if (this.player.strike(Sweep.hit)) {
      this.player.sound(knockback, SoundPriority.blow, 'the side kick lands');
    }

    yield this.show(poses.SideKick, { milliseconds: 167 });

    do {
      yield this.show(poses.Ready);
    } while (this.player.commandUnchanged());

    yield* this.settle();
  }
}
