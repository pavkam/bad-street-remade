import { occupantOf, targetOccupantOf } from '../spike.js';
import type { Slot } from '../units/state.js';
import type { Combat, Combatant, Hit, Standings } from './index.js';
import { Reach } from './reach.js';
import { wrapPage } from '../units/world.js';
import { HoldState } from './hold.js';
import type { UnitSignal } from '../units/signal.js';

/** What the engine is made with. */
export interface CombatOptions {
  readonly slots: Standings;
  /** The unit that stands in a slot. */
  readonly unitIn: (slot: Slot) => Combatant;
  /** The player struck this one: whoever shows the opponent follows it. */
  readonly onStruck: (struck: Slot) => void;
}

/**
 * Plays the fight: it finds whom a hit reaches and tells the victim what struck it. What a hit
 * does is the striker's to say, and what it comes to the victim's; the engine only hands it on.
 */
export class CombatEngine implements Combat {
  readonly reach: Reach;

  constructor(private readonly options: CombatOptions) {
    this.reach = new Reach(options.slots, options.unitIn);
  }

  strike(striker: Combatant, hit: Hit): boolean {
    const { slots, unitIn, onStruck } = this.options;
    const struck = this.reach.findStruck(striker.state, hit);

    if (struck === undefined) {
      return false;
    }

    if (struck !== slots.player) {
      onStruck(struck);
    }

    const victim = unitIn(struck);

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
    targetOccupantOf.set(striker.state, occupantOf.get(struck));

    return true;
  }

  broadcast(sender: Combatant, signal: UnitSignal): void {
    const { slots, unitIn } = this.options;

    for (const other of slots.inUse()) {
      const listener = unitIn(other);

      if (other === sender.state || !listener.hearsSignals) {
        continue;
      }

      listener.requestSignal(signal);
      listener.takePartner(sender.state);
    }

    sender.state.holdState = HoldState.Active;
  }
}
