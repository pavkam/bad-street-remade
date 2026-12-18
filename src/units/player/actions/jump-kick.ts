import { jump } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../../combat/index.js';
import { Impact } from '../../impact.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** The flight of the kick; each of its frames can hit. */
const KICK_FLIGHT = [
  step(poses.FlyingKick, { shift: -9 }),
  step(poses.FlyingKick),
  step(poses.FlyingKick),
  step(poses.FlyingKick, { shift: -3 }),
] as const;

/** Leaps and kicks in flight. */
export class JumpKick extends Attack {
  static readonly hit = hit(Impact.Light, { height: 70, near: 30, far: 100 });

  override *perform(): UnitSequence {
    const { kickDrop } = this.player.game.rules.jump;

    this.player.sound(jump, SoundPriority.jump, 'the player jumps into a kick');
    this.player.broadcast(UnitSignal.ThrowRelease);
    yield this.show(poses.JumpRaised, { shift: 24, speed: 3 });
    yield this.show(poses.JumpRaised, { shift: 10 });
    yield this.show(poses.JumpRaised, { shift: 6 });
    yield this.show(poses.JumpRaised, { shift: 4 });

    // He flies lower while the kick can hit. The launch has lifted him far enough off the ground that
    // the drop never takes him past the end of the page.
    this.player.state.y += kickDrop;

    for (const frame of KICK_FLIGHT) {
      yield this.player.presentFrame(frame);
      this.player.strike(JumpKick.hit);
    }

    this.player.state.y -= kickDrop;
    yield this.show(poses.JumpRaised, { shift: 8 });
    yield this.show(poses.JumpRaised, { shift: -6 });
    yield this.show(poses.JumpRaised, { shift: -10 });
    yield this.show(poses.JumpRaised, { shift: -24 });
    yield this.show(poses.WalkUpright, { hold: 2 });
    yield* this.settle();
  }
}
