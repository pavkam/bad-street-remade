// The vertical phase of a thrown piece is a local of the piece now. The pins recorded the last
// phase chosen as a shared value (it keeps what the last piece chose, see
// docs/evidence/removed-actor-routines.md); this notes it as it is chosen, per game, for the adapters.
import { Projectile } from '../../../dist/units/projectiles/projectile.js';

const last = new WeakMap();
const choose = Projectile.prototype.chooseRandomHeightPhase;

Projectile.prototype.chooseRandomHeightPhase = function noted() {
  const phase = choose.call(this);

  last.set(this.game.shared, phase);

  return phase;
};

/** The phase the last thrown piece chose in this game's shared record (0 before any). */
export function lastHeightPhase(shared) {
  return last.get(shared) ?? 0;
}
