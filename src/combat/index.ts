import type { Hit } from '../units/hit.js';
import type { UnitSignal } from '../units/signal.js';
import type { Unit } from '../units/unit.js';

/** Deliver the hit to the first eligible target in reach, in the order supplied. */
export function strike(attacker: Unit, hit: Hit, units: Iterable<Unit>): Unit | undefined {
  for (const target of units) {
    if (target === attacker || !attacker.canStrike(target) || !target.acceptsHit(hit)) {
      continue;
    }

    if (attacker.reaches(target, hit)) {
      target.receiveHit(attacker, hit);

      return target;
    }
  }

  return undefined;
}

/** Give each other unit a chance to respond to the signal. */
export function broadcast(sender: Unit, signal: UnitSignal, units: Iterable<Unit>): void {
  for (const listener of units) {
    if (listener !== sender && listener.hearsSignals) {
      listener.receiveSignal(sender, signal);
    }
  }
}
