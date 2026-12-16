import { PAGE_WIDTH, worldCoordinate } from './projection.js';

/*
 * Where things are along x. The world is a ring of 512 units that wraps (`WORLD_WIDTH`, two pages of
 * 256), and the street is drawn on its first page; the rest of the ring is off-screen. Every x the
 * rules compare an actor with is a landmark of this one picture, measured in world units:
 *
 *    0      24                    292   336 346        364      390       432 434   460      512
 *    |       |<===== the street =====>|    |   |          |        |         |   |       |        |
 *            (1)                     (2)  (3) (4)        (5)      (6)       (7) (8)     (9)
 *
 *  (1) left edge          (2) player's right edge   (3) opponent's right edge
 *  (4) re-entry from the right (346)   (5) player's wrap limit (364)   (6) split (390), the midpoint of 4 and 8
 *  (7) opponent's wrapped left edge (432)   (8) re-entry from the left (434)   (9) player's start (460)
 *
 * The off-screen stretch runs from the opponent's right edge (336) round to its wrapped left edge
 * (432). An opponent in it has left the street by the right side below the split (390) or by the left
 * side from it on, and re-enters from the other side. The entry points of the encounters lie one step
 * either side of the split. Landmarks that are measured values stand as numbers; those that follow
 * from others are computed, so the relations cannot drift apart (tests/playfield.test.mjs pins every
 * value and relation).
 */

/** The street's left edge: nothing stands to the left of it (an opponent's near edge, the player's x). */
export const STREET_LEFT_EDGE = 24;
/** The farthest right the player may stand. */
export const PLAYER_RIGHT_EDGE = 292;
/** An opponent's far edge from this x on is past the street's right edge. */
export const OPPONENT_RIGHT_EDGE = 336;
/** A player x above this has wrapped below zero (well left of the street), and is put back at the left edge. */
export const PLAYER_WRAPPED_LEFT_FROM = 364;
/** An opponent's near edge from this x on has wrapped below zero: it is past the street's left edge. */
export const OPPONENT_WRAPPED_LEFT_FROM = 432;

/** An actor that has crossed the off-screen stretch to its left side is put here, past the street's right edge, facing left, to re-enter from the right. */
export const REENTRY_FROM_RIGHT_X = 346;
/** An actor that has crossed it to its right side is put here, past the street's left edge (wrapped), facing right, to re-enter from the left. */
export const REENTRY_FROM_LEFT_X = 434;
/**
 * The ring is cut here when two places are compared (which is left of which), and the off-screen
 * stretch is split here: from this x on is its left side, below it its right side. It is the
 * midpoint of the two re-entry points.
 */
export const OFFSCREEN_SPLIT_X = (REENTRY_FROM_RIGHT_X + REENTRY_FROM_LEFT_X) / 2;
/** How far either side of the split an encounter's entry points lie. */
const ENTRY_DISTANCE_FROM_SPLIT = 10;

/** Where an opponent enters from the right: just before the split, walking in facing left. */
export const ENTER_FROM_RIGHT_X = OFFSCREEN_SPLIT_X - ENTRY_DISTANCE_FROM_SPLIT;
/** Where an opponent enters from the left: just past the split, walking in facing right. */
export const ENTER_FROM_LEFT_X = OFFSCREEN_SPLIT_X + ENTRY_DISTANCE_FROM_SPLIT;
/**
 * Where interaction extents are cut when they are compared: positions are measured from this x, so
 * an extent that crosses it has its low bound above its high bound and never matches. It lies in the
 * stretch where opponents enter, between the entry from the right and the entry from the left, so
 * an opponent that has just entered can neither hit nor be hit until it has cleared it (the
 * original behaves so; a margin added in its one-byte arithmetic put the cut here, and the
 * recordings pin it).
 */
export const HIT_SEAM_X = 384;
/** The player's record starts here, past its wrap limit, so its first motion step places it at the left edge. */
export const PLAYER_START_X = 460;

/** An actor whose projected x lies strictly between these two is in its exit band. */
export const EXIT_BAND_START_X = 338;
export const EXIT_BAND_END_X = 442;

/** An actor entering on the first page has cleared its side once it is left of this x. */
export const FIRST_PAGE_ENTRY_LIMIT_X = STREET_LEFT_EDGE;
/** On the second page it has cleared its side once it is more than this many units past the page start. */
export const SECOND_PAGE_ENTRY_LIMIT_UNITS = 37;

/** The scalper's carrier counts as in the center from this projected x up to (not including) the end. */
export const CENTER_BAND_START_X = 80;
export const CENTER_BAND_END_X = 242;
/** The player is left of the center when its projected x is below this. */
export const CENTER_SIDE_X = 158;
/** Where the scalper's carrier re-enters on the right. */
export const CARRIER_RIGHT_ENTRY_X = 479;

/*
 * Where the camera follows the player. Each speed starts at one x and stops a little below it, so
 * the camera does not flicker between two speeds at the edge.
 */
/** The camera starts to follow at walking speed when the player reaches this x. */
export const WALK_FOLLOW_STARTS_AT_X = 190;
/** ...and stops when the player falls back below this one. */
export const WALK_FOLLOW_STOPS_BELOW_X = 188;
/** It follows at running speed from this x. */
export const RUN_FOLLOW_STARTS_AT_X = 205;
/** ...and drops back to walking below this one. */
export const RUN_FOLLOW_STOPS_BELOW_X = 203;
/** The second page of the world starts here; a player on it is always followed at running speed. */
export const SECOND_PAGE_STARTS_AT_X = PAGE_WIDTH;

/**
 * Whether place `a` is left of place `b`. On a ring there is no global left and right, so both are
 * measured from the point where the ring is cut open, the split between the two off-screen sides
 * (`OFFSCREEN_SPLIT_X`), and compared there; an actor leaving by one side is then never seen to jump
 * to the other. Equal places are not left of each other.
 */
export function isLeftOf(a: number, b: number): boolean {
  return worldCoordinate(a - OFFSCREEN_SPLIT_X) < worldCoordinate(b - OFFSCREEN_SPLIT_X);
}

/*
 * Where things are along y: the rows of the picture an actor stands on. A row is measured down from
 * the top of the 256-row page.
 */

/** How far above the row of the first owner cell a prop's anchor lies. */
export const PROP_ANCHOR_ABOVE_OWNER = 42;
/** The street line: the row an actor standing on the street has its feet on. */
export const STREET_LINE_ROW = 227;

/** The floor row: where an actor whose artwork hangs above nothing (the player) stands and starts. */
export const FLOOR_ROW = 236;

/** The rows a flying piece falls in one step, from the quickest fall to the slowest. */
const FLYING_PIECE_DROP = { quickest: 18, quick: 14, slow: 10, slowest: 6 } as const;

/** The same, as the list each step takes one of at random. */
export const FLYING_PIECE_DROPS: readonly number[] = Object.values(FLYING_PIECE_DROP);

/** The row an actor stands on: the street line less what its picture hangs above it, or the floor row. */
export function standingRow(hangsAbove: number | undefined): number {
  return hangsAbove === undefined ? FLOOR_ROW : STREET_LINE_ROW - hangsAbove;
}
