import type { Slot } from '../units/state.js';
import type { Slots } from '../streets/playfield/slots.js';
import type { BlowPrice, Combat, Combatant, Payer, Strike } from './index.js';
import type { InteractionDefinition, InteractionId } from './hits.js';
import { Reach } from './reach.js';
import { requiredNamed } from '../utils.js';
import { wrapPage } from '../units/world.js';
import { HoldState } from './hold.js';
import type { ActorSignal } from './signal.js';
import { ActorSize, isSize } from '../units/actor-size.js';

/** What the engine is made with. */
export interface CombatOptions {
  readonly slots: Slots;
  /** The unit that stands in a slot. */
  readonly unitIn: (slot: Slot) => Combatant;
  /** What every hit reaches and does, by name. */
  readonly hits: Readonly<Record<InteractionId, InteractionDefinition>>;
  /** The player struck this one: whoever shows the opponent follows it. */
  readonly onStruck: (struck: Slot) => void;
}

/** Plays the fight: it finds whom a hit reaches, tells the victim, and settles what the blow costs. */
export class CombatEngine implements Combat {
  readonly reach: Reach;

  constructor(private readonly options: CombatOptions) {
    this.reach = new Reach(options.slots, options.unitIn);
  }

  strike(striker: Combatant, { definition, contactAhead }: Strike): boolean {
    const { slots, unitIn, hits, onStruck } = this.options;
    const hit = requiredNamed(hits, definition);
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
    struck.blow.anchorShift = contactAhead ?? undefined;
    // A byte, see `Blow.strikerAnchorX`.
    struck.blow.strikerAnchorX = wrapPage(striker.state.x);
    // The victim chooses its reaction before it knows its new partner.
    victim.requestImpact(hit.action);
    struck.blow.by = hit;
    striker.becomePartnerOf(struck);
    striker.state.holdState = HoldState.Selected;
    striker.state.target = struck;

    return true;
  }

  broadcast(sender: Combatant, signal: ActorSignal): void {
    const { slots, unitIn } = this.options;

    for (const other of slots.inUse()) {
      if (other === sender.state || isSize(other.standing, ActorSize.Prop)) {
        continue;
      }

      const listener = unitIn(other);

      listener.requestSignal(signal);
      listener.takePartner(sender.state);
    }

    sender.state.holdState = HoldState.Active;
  }

  pay(victim: Payer, { stamina, score }: BlowPrice): void {
    victim.loseStamina(stamina);
    victim.award(score);
  }
}
