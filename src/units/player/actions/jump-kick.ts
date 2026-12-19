import type { PlayerUnit } from '../player.js';
import { settle } from './attack.js';
import { jump } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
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
export function* jumpKick(player: PlayerUnit): UnitSequence {
  const { kickDrop } = player.game.rules.jump;

  player.sound(jump, SoundPriority.jump, 'the player jumps into a kick');
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.JumpRaised, { shift: 24, unitsPerSecond: 54 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: 10 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: 6 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: 4 }));

  // He flies lower while the kick can hit. The launch has lifted him far enough off the ground that
  // the drop never takes him past the end of the page.
  player.state.y += kickDrop;

  for (const frame of KICK_FLIGHT) {
    yield player.presentFrame(frame);
    player.strike(jumpKick.hit);
  }

  player.state.y -= kickDrop;
  yield player.presentFrame(step(poses.JumpRaised, { shift: 8 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: -6 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: -10 }));
  yield player.presentFrame(step(poses.JumpRaised, { shift: -24 }));
  yield player.presentFrame(step(poses.WalkUpright, { milliseconds: 111 }));
  yield* settle(player);
}

jumpKick.hit = hit(Impact.Light, { height: 70, near: 30, far: 100 });
