import { ActorSignal } from '../../../combat/signal.js';
import { Jump, jumpArcs } from './jump.js';

/** A standing jump keeps whatever speed the player has. */
const STANDING_JUMPS = jumpArcs({ tucked: 'preserve', raised: 'preserve' });

/** He jumps where he stands, which the others notice. */
export class StandingJump extends Jump {
  protected override readonly arcs = STANDING_JUMPS;

  protected override takeOff(): void {
    super.takeOff();
    this.player.broadcast(ActorSignal.Jump);
  }
}
