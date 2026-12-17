/*
 * Where the status panel's parts stand, in percents of the screen: three lines of text across the top, a
 * player's panel at each side, and the clock over the two stamina gauges between them.
 */
import type { Area } from '../rendering/index.js';

/** The panel: its three lines and an empty one under them, where the street begins. */
export const PANEL: Area = { left: 0, top: 0, width: 100, height: 16 };

/** A line of the panel is this tall, and so is a piece of a bar. */
export const LINE_HEIGHT = 4;
/** A piece of a bar is this wide. */
export const PIECE_WIDTH = 2.5;

/** The tops of the lines: the turn and the clock, the score and the player's stamina, the lives and the enemy's. */
export const LINES = { turn: 0, score: 4, lives: 8 } as const;

/** The clock and the gauges begin at one place; the words before them end at another. */
export const GAUGES = { left: 47.5, labelsEnd: 45 } as const;

/** The clock shows this many digits. */
export const CLOCK_DIGITS = 3;
