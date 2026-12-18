/*
 * Where the status panel's parts stand, in percents of the screen: three lines of text across the top, a
 * player's panel at each side, and the clock over the two stamina gauges between them.
 */
import { validateInteger } from '../utils.js';
import type { Area } from '../rendering/index.js';

/** The panel: its three lines and an empty one under them, where the street begins. */
export const PANEL: Area = { left: 0, top: 0, width: 100, height: 16 };

/** A line of the panel is this tall, and so is a piece of a bar. */
export const LINE_HEIGHT = 4;
/** One text character or bar segment, as a percentage of the screen width. */
export const COLUMN_WIDTH = 2.5;

/** The tops of the lines: the turn and the clock, the score and the player's stamina, the lives and the enemy's. */
export const LINES = { turn: 0, score: LINE_HEIGHT, lives: 2 * LINE_HEIGHT } as const;

/** The clock and the gauges begin at one place; the words before them end at another. */
export const GAUGES = { left: 47.5, labelsEnd: 45 } as const;

/** The clock shows this many digits. */
export const CLOCK_DIGITS = 3;

/** The stage number wraps to zero after 99, both here and on the stage card. */
export const STAGE_NUMBER_PLACES = 2;

/** The top of each readout and its horizontal anchor, in screen percentages. */
export interface Place {
  readonly x: number;
  readonly top: number;
}

const PANEL_WIDTH = 27.5;
const OFFSETS = { turn: 7.5, score: 2.5, stage: 20, livesEnd: 17.5 };

function panelAt(left: number): Record<keyof typeof OFFSETS, Place> {
  return {
    turn: { x: left + OFFSETS.turn, top: LINES.turn },
    score: { x: left + OFFSETS.score, top: LINES.score },
    stage: { x: left + OFFSETS.stage, top: LINES.score },
    livesEnd: { x: left + OFFSETS.livesEnd, top: LINES.lives },
  };
}

/** The two player panels sit at opposite edges of the screen. */
export const PANELS = { first: panelAt(0), second: panelAt(100 - PANEL_WIDTH) };

/** A whole number, right aligned, keeping only the last digits when it overflows. */
export function numberText(value: number, places: number): string {
  validateInteger(value, 'Panel number');
  validateInteger(places, 'Digits per line', 1, 100 / COLUMN_WIDTH);

  return String(value % 10 ** places).padStart(places, ' ');
}
