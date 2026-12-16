// The vertical phase of a thrown piece is a local of the piece now. The pins recorded the last
// phase chosen as a shared value (it keeps what the last piece chose, see
// docs/removed-actor-routines.md); this notes it as it is chosen, per game, for the adapters.
import { EffectActor } from '../../../dist/game/actors/effect.js';

const last = new WeakMap();
const choose = EffectActor.prototype.chooseRandomHeightPhase;

EffectActor.prototype.chooseRandomHeightPhase = function noted() {
  const phase = choose.call(this);

  last.set(this.game.sharedByKind, phase);

  return phase;
};

/** The phase the last thrown piece chose in this game's shared record (0 before any). */
export function lastHeightPhase(sharedByKind) {
  return last.get(sharedByKind) ?? 0;
}
