// The game's host, options and shared keys. Game runs the loop in game.ts.
import type { AudioSink } from '../audio/index.js';
import type { Font, Picture } from '../rendering/index.js';
import type { Street } from '../streets/street.js';
import type { UnitFamily } from '../units/families.js';
import type { RandomInteger } from '../utils.js';
import type { Game } from './game.js';
import type { Button } from '../session/index.js';

/** Leave a stage, skip a wait or finish entering a high score. */
export const LEAVE_KEY = '1';
/** Toggle all sound. */
export const SOUND_KEY = 'F1';
/** Toggle music. */
export const MUSIC_KEY = 'F2';

/** Physical keys feed held buttons and an independent queue of typed presses. */
export interface Keyboard {
  /** Number of presses left in the queue. */
  readonly pendingCount: number;
  /** Accept a physical key and its character. False leaves the key to the page. */
  press(code: string, key?: string): boolean;
  /** Release a key and report whether its press was accepted. */
  release(code: string): boolean;
  /** Clear held buttons on focus loss while retaining queued presses. */
  releaseAll(): void;
  /** Return a snapshot unaffected by subsequent input. */
  heldButtons(): ReadonlySet<Button>;
  /** Consume the oldest press, even if its key has been released. */
  nextKey(): string | undefined;
}

/** Pictures for the opening, status panel, streets and units. */
export interface GameArtwork {
  splash: Picture;
  title: Picture;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Picture>;
  /** The status panel's bar pieces, by name (`HudPictureName`). */
  hud: ReadonlyMap<string, Picture>;
  /** Optional replacements for the streets' panoramas, keyed by picture name. */
  panoramas?: ReadonlyMap<string, Picture>;
}

/** What a game is built from: its streets and its families of units, its pictures and its random numbers. */
export interface GameOptions {
  /** The playable streets; the shipped ten by default. */
  readonly streets?: readonly Street[] | undefined;
  /** The families of units, which bring their kinds and spawns; the shipped ones by default. */
  readonly families?: readonly UnitFamily[] | undefined;
  /** The game's pictures; a game without them plays but cannot draw. */
  readonly artwork?: GameArtwork | undefined;
  /** Draw a line of screen text when the game presents pictures. */
  readonly font?: Font | undefined;
  /** The source of random numbers (an integer below its limit); the browser's by default. */
  readonly randomInteger?: RandomInteger | undefined;
}

/** The host's clock, which never goes back: a given number of ticks a second, one a frame. */
export interface GameClock {
  /** Current whole tick, including time spent waiting for input. */
  readTick(): number;
  /** Resolve with the first tick observed after `previous`. */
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
 * What the host gives a game to run on: its clock, its speaker, where the picture is shown and
 * how it waits. The page's is `BrowserGame` (src/page/browser-game.ts); a test's is scripted
 * (src/testing/test-host.ts).
 */
export interface GameEnvironment extends Omit<GameOptions, 'artwork' | 'font'> {
  clock: GameClock;
  speaker: AudioSink;
  /** Show a picture. */
  present(picture: Picture): void;
  /** Give the host a chance to deliver input while the game waits for a key release. */
  yieldInput(): Promise<void>;
  /** Hold the screen shake for the duration of its noise burst. */
  waitMilliseconds(milliseconds: number): Promise<void>;
  /** Called at each point of the game's loop named by `GameBoundary`; tests watch and steer the run through it. */
  onBoundary?(boundary: GameBoundary, game: Game): void;
}

/** What a step of the game's loop decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';
