import type { UnitRoster } from '../streets/playfield/roster.js';
import type { Slots } from '../streets/playfield/slots.js';
import type { UnitSignal } from '../units/signal.js';
import { Interruption, type Slot } from '../units/state.js';
import type { Unit } from '../units/unit.js';
import { wrapPage } from '../units/world.js';
import { HoldState } from './hold.js';
import type { Hit } from './index.js';
import { reaches } from './reach.js';

/** The striker defines the hit. The victim decides how to react and what the blow costs. */
export class CombatEngine {
  constructor(
    private readonly slots: Slots,
    private readonly units: UnitRoster,
    private readonly onOpponentStruck: (opponent: Slot) => void,
  ) {}

  /** Enemies and projectiles strike only the player. The player hits the first eligible enemy in descending slot order. */
  private findStruck(striker: Slot, hit: Hit): Slot | undefined {
    const { player } = this.slots;

    if (striker !== player) {
      if (player.actionMode >= Interruption.ByNothing) {
        return undefined;
      }

      return reaches(striker.seen, player.seen, hit) ? player : undefined;
    }

    for (const enemy of this.slots.enemies()) {
      if (
        enemy.actionMode >= Interruption.ByNothing ||
        !this.units.of(enemy).reactsToImpact(hit.impact)
      ) {
        continue;
      }

      if (reaches(striker.seen, enemy.seen, hit)) {
        return enemy;
      }
    }

    return undefined;
  }

  /** Resolve the strike immediately, during the attacker's move. */
  strike(striker: Unit, hit: Hit): boolean {
    const struck = this.findStruck(striker.state, hit);

    if (struck === undefined) {
      return false;
    }

    if (struck !== this.slots.player) {
      this.onOpponentStruck(struck);
    }

    const victim = this.units.of(struck);

    victim.whenStruck();
    struck.blow.direction = striker.state.direction;
    struck.blow.anchorShift = hit.contactAhead;
    // A byte, see `Blow.strikerAnchorX`.
    struck.blow.strikerAnchorX = wrapPage(striker.state.x);
    // The victim chooses its reaction before it knows its new partner.
    victim.requestImpact(hit.impact);
    struck.blow.by = hit;
    striker.becomePartnerOf(struck);
    striker.state.holdState = HoldState.Selected;
    striker.state.target = struck;

    return true;
  }

  /** Tell each other unit that listens, in update order. */
  broadcast(sender: Unit, signal: UnitSignal): void {
    for (const other of this.slots.inUse()) {
      const listener = this.units.of(other);

      if (other === sender.state || !listener.hearsSignals) {
        continue;
      }

      listener.requestSignal(signal);
      listener.takePartner(sender.state);
    }

    sender.state.holdState = HoldState.Active;
  }
}
