import type { InteractionDefinition, InteractionId } from './hits.js';
import type { ActorDirection } from '../units/facing.js';
import type { Slot } from '../units/state.js';
import type { Impact } from './impact.js';
import type { ActorSignal } from './signal.js';

/** What the units and the game know of a fight. The engine (engine.ts) plays it. */

/** The blow that last struck an actor and where its attacker stood. A record starts with no hit. */
export interface Blow {
  /** The hit that struck the actor; undefined until one has. */
  by: InteractionDefinition | undefined;
  /**
   * How far from the attacker's anchor the struck actor lines its own up (world units); undefined
   * when the hit asks for no alignment. A new record shifts by 0.
   */
  anchorShift: number | undefined;
  /**
   * The attacker's place on its page when it struck, kept level with the street as it scrolls. Like
   * the pending step (`horizontalDelta`) it is one byte, as in the original: a blow struck from the
   * second page lines its victim up by the place on the page, and an anchor correction past 127
   * world units in either direction becomes a step the other way (a short walk, not a long one).
   */
  strikerAnchorX: number;
  /** The heading of the attacker that struck the actor (or, for the player, the side the opponent is on). */
  direction: ActorDirection;
}

/** What a blow takes from its victim, in stamina, and what it scores. */
export interface BlowPrice {
  readonly stamina: number;
  readonly score: number;
}

/** The blows the fighters answer alike, each with its price. */
export type FighterBlows = Readonly<
  Record<
    | 'low'
    | 'upper'
    | 'airborne'
    | 'linked'
    | 'forward'
    | 'stopped'
    | 'small'
    | 'heldStrike'
    | 'heldStrikeEnd'
    | 'slam'
    | 'combination'
    | 'cloudRound',
    BlowPrice
  >
>;

/** One strike of a move: the hit it looks for a victim with, and where it makes contact. */
export interface Strike {
  readonly definition: InteractionId;
  /**
   * How far ahead of the striker the victim is held while the hit lasts: where the fist or the foot
   * meets it (world units, along the way the striker faces). None: the victim is not moved to it.
   */
  readonly contactAhead?: number | null;
}

/** What the engine asks of a unit that fights. */
export interface Combatant {
  readonly state: Slot;
  /** Whether a blow of this kind lands on the unit: whether it has a reaction to it. */
  reactsToImpact(impact: Impact): boolean;
  /** A blow landed: the unit reacts to it in its next update. */
  requestImpact(impact: Impact): void;
  requestSignal(signal: ActorSignal): void;
  /** The unit is struck, before it reacts. */
  whenStruck(): void;
  takePartner(other: Slot): void;
  /** The unit in `other` was struck by this one: this one is its partner. */
  becomePartnerOf(other: Slot): void;
}

/** Who pays for a blow: the one it struck, whose stamina it takes and for whom the player scores. */
export interface Payer {
  loseStamina(damage: number): void;
  award(points: number): void;
}

/** How the units of a street fight each other. */
export interface Combat {
  /**
   * The striker's hit looks for a victim; whether it found one. An enemy, and what it throws, strikes
   * the player alone; the player strikes the first enemy within reach that the blow can move.
   */
  strike(striker: Combatant, strike: Strike): boolean;
  /** Tells every other unit in the street something; props do not listen. */
  broadcast(sender: Combatant, signal: ActorSignal): void;
  /** The victim pays for a blow with its stamina, and the player scores it. */
  pay(victim: Payer, price: BlowPrice): void;
}
