// What the game asks of its host and tells it, and what it is built from. The game itself is `Game` (game.ts).
import type { SoundOutput } from '../audio/index.js';
import type { Keyboard } from '../keyboard/index.js';
import type { GameArtwork } from '../rendering/artwork.js';
import type { Bitmap } from '../rendering/drawing.js';
import type { Street } from '../streets/street.js';
import type { UnitFamily } from '../units/families.js';
import type { RandomInteger } from '../utils.js';
import type { Game } from './game.js';

/** What a game is built from: its streets and its families of units, its pictures and its random numbers. */
export interface GameOptions {
  /** The playable streets; the original ten by default. */
  readonly streets?: readonly Street[] | undefined;
  /** The families of units, which bring their kinds, spawns and hits; the original's by default. */
  readonly families?: readonly UnitFamily[] | undefined;
  /** The game's pictures; a game without them plays but cannot draw. */
  readonly artwork?: GameArtwork | undefined;
  /** The source of random numbers (an integer below its limit); the browser's by default. */
  readonly randomInteger?: RandomInteger | undefined;
}

/** The host's clock, which never goes back: a given number of ticks a second, one a frame. */
export interface GameClock {
  readTick(): number;
  /** Waits until the clock shows another tick than `previous`. */
  waitForNextTick(previous: number): Promise<number>;
}

/**
 * The points of the game's loop that tests and tools can observe through `onBoundary`: to press keys,
 * stop at a frame or take a picture there. The game never reads one, and without an observer it
 * behaves the same.
 */
export type GameBoundary =
  | 'frame.before'
  | 'frame.after'
  | 'menu.enter'
  | 'menu.ready'
  | 'stage.setup'
  | 'stage.enter'
  | 'stage.frame.after'
  | 'high-score.key';

/**
 * What the host gives a game to run on: its clock, its speaker, its keyboard, where the picture is shown
 * and how it waits. The page's is `BrowserGame` (src/page/browser-game.ts); a test's is scripted
 * (src/testing/test-host.ts).
 */
export interface GameEnvironment extends Omit<GameOptions, 'artwork'> {
  clock: GameClock;
  speaker: SoundOutput;
  keyboard: Keyboard;
  /** Show a picture. */
  present(picture: Bitmap): void;
  yieldInput(): Promise<void>;
  waitMilliseconds(milliseconds: number): Promise<void>;
  /** Called at each point of the game's loop named by `GameBoundary`; tests watch and steer the run through it. */
  onBoundary?(boundary: GameBoundary, game: Game): void;
}

/** What a step of the game's loop decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';
