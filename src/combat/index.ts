import type { UnitDirection } from '../units/facing.js';
import type { Slot } from '../units/state.js';
import type { Impact } from '../units/impact.js';
import type { UnitSignal } from '../units/signal.js';

/**
 * What the units and the game know of a fight. The engine (engine.ts) plays it: it finds whom a hit
 * reaches and hands on what the hit does, and it names no effect of its own. What a hit does is stated
 * by the action or the unit that strikes, and how it is answered, and at what price, by the one it strikes.
 */

/**
 * One hit of a move (made with `hit`, hit.ts). Measured from the attacker in world units, the unit of
 * the target's hurt box once its sheet is read.
 */
export interface Hit {
  /** What the struck unit is asked to react to. */
  readonly impact: Impact;
  /**
   * The horizontal reach, along the way the attacker faces, from the anchor of its current drawing.
   * Positive is ahead; a negative `near` starts behind the anchor.
   */
  readonly near: number;
  readonly far: number;
  /**
   * The vertical reach from `top` down to `bottom`, as heights above the attacker's ground, as a hurt
   * box's `floor` and `ceiling` are: it strikes any target whose hurt box it overlaps. The two are the
   * same for a strike at one height.
   */
  readonly top: number;
  readonly bottom: number;
  /** The health the blow costs the player. */
  readonly damage: number;
  /**
   * How far ahead of the striker the victim is held while the hit lasts: where the fist or the foot
   * meets it (world units, along the way the striker faces). None: the victim is not moved to it.
   */
  readonly contactAhead: number | undefined;
}

/** The blow that last struck a unit and where its attacker stood. A record starts with no hit. */
export interface Blow {
  /** The hit that struck the unit; undefined until one has. */
  by: Hit | undefined;
  /**
   * How far from the attacker's anchor the struck unit lines its own up (world units); undefined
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
  /** The heading of the attacker that struck the unit (or, for the player, the side the opponent is on). */
  direction: UnitDirection;
}

/** What the engine asks of a unit that fights. */
export interface Combatant {
  readonly state: Slot;
  /** Whether a blow of this kind lands on the unit: whether it has a reaction to it. */
  reactsToImpact(impact: Impact): boolean;
  /** A blow landed: the unit reacts to it in its next update. */
  requestImpact(impact: Impact): void;
  /** Whether it hears what others broadcast. */
  readonly hearsSignals: boolean;
  requestSignal(signal: UnitSignal): void;
  /** The unit is struck, before it reacts. */
  whenStruck(): void;
  takePartner(other: Slot): void;
  /** The unit in `other` was struck by this one: this one is its partner. */
  becomePartnerOf(other: Slot): void;
}

/** Who stands in the street, from the highest place down, and the player among them. */
export interface Standings {
  readonly player: Slot;
  inUse(): Iterable<Slot>;
}

/** How the units of a street fight each other. */
export interface Combat {
  /**
   * The striker's hit looks for a victim; whether it found one. An enemy, and what it throws, strikes
   * the player alone; the player strikes the first enemy within reach that the blow can move.
   */
  strike(striker: Combatant, hit: Hit): boolean;
  /** Tells every other unit in the street that listens something. */
  broadcast(sender: Combatant, signal: UnitSignal): void;
}
