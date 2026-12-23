import { UnitSize } from '../unit-size.js';
import type { Impact } from '../impact.js';
import type { Image } from '../../rendering/index.js';

/** What a blow takes from an enemy, in stamina, and what it scores. */
export interface BlowPrice {
  readonly stamina: number;
  readonly score: number;
}

/**
 * Contact anchors in world units for shared fighter reactions: the upright one is for the
 * player's standing strikes, the low one for his crouch. Fighters keep those distances even if the player changes artwork.
 */
export const Contact = {
  upright: { anchor: 52 },
  low: { anchor: 48 },
} as const;

/** The name of the reaction of one with dirt in the eyes. The cloud round the head is drawn by it. */
export const DUSTED = 'impact:Dust';

/** An enemy's face on the status panel: at rest, in the idle gag and seeing stars. */
export interface Portrait {
  /** A panting dog keeps at it. Everyone else holds the gag only now and then. */
  readonly panting?: boolean;
  readonly rest: Image;
  readonly idle: Image;
  readonly dazed: Image;
}

/**
 * What an enemy mutters, by what has just happened. It picks one of the words, and each is the name of
 * a bubble (`assets/graphics/bubbles`).
 */
export interface EnemyLines {
  /** It has walked into the picture. */
  readonly arrive?: readonly string[];
  /** Nothing has happened for a while. */
  readonly banter?: readonly string[];
  readonly jumpedOver?: readonly string[];
  /** It has hit the player, itself or with what it threw. */
  readonly gloat?: readonly string[];
  readonly hurt?: readonly string[];
  readonly defeated?: readonly string[];
}

/**
 * What an enemy is like, apart from its pictures and its moves. An enemy states only what differs from
 * `DEFAULT_ATTRIBUTES`; an entrance may state its own health and time.
 */
export interface Attributes {
  /**
   * How much of the street it needs. A picture wider than its size holds is refused when the game is
   * built (`checkFamilies`).
   */
  readonly size: UnitSize;
  readonly health: number;
  /** Milliseconds before the street sends it away. Omit to keep it on the street. */
  readonly timeoutMilliseconds: number | undefined;
  /** The player cannot lift it: he strains against it and collapses, and it shakes off a transformation. */
  readonly tooHeavyToLift: boolean;
  /** The blows that do not move it: they land, and it goes on as if they had not. */
  readonly unanswered: readonly Impact[];
  /** It stands too tall for the player to get at its head: a move that needs the head (`Hit.atHead`) falls short. */
  readonly headOutOfReach: boolean;
  /** Somebody who should be left alone: the demo's player goes around it and never strikes it. */
  readonly bystander: boolean;
  /** The player frets when it comes into the picture. */
  readonly alarming: boolean;
}

/** An ordinary figure, one of two that fit in the street, that stays until it is beaten and answers every blow. */
export const DEFAULT_ATTRIBUTES: Attributes = {
  size: UnitSize.Ordinary,
  health: 3,
  timeoutMilliseconds: undefined,
  tooHeavyToLift: false,
  unanswered: [],
  headOutOfReach: false,
  bystander: false,
  alarming: false,
};
