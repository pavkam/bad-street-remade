// Game options, timing and shared keys. Game runs the loop in game.ts.
import type { AudioSink } from '../audio/index.js';
import type { synthesizer } from '../audio/synthesizer.js';
import type { Font, Image, Renderer, Surface } from '../rendering/index.js';
import type { HighScores, Lobby } from '../lobby/index.js';
import type { Street } from '../streets/street.js';
import type { UnitFamily } from '../units/families.js';
import type { RandomInteger } from '../utils.js';
import type { Button, Session } from '../session/index.js';
import type { Playfield } from '../streets/playfield/playfield.js';
import type { StreetScenery } from '../streets/street-scenery.js';
import type { StageDirector } from '../streets/stage-director.js';
import type { Cast } from '../units/cast.js';
import type { StreetUnits } from '../streets/playfield/street-units.js';
import type { Camera } from '../streets/camera.js';
import type { StreetShake } from '../streets/shake.js';
import type { PurseBonus } from '../units/enemies/granny.js';
import type { Hud } from '../hud/index.js';
import type { DemoPlayer } from '../session/demo-player.js';
import type { StagePlay } from '../streets/stage-play.js';

/** Leave a stage, skip a wait or finish entering a high score. */
export const LEAVE_KEY = '1';
/** Toggle all sound. */
export const SOUND_KEY = 'F1';
/** Toggle music. */
export const MUSIC_KEY = 'F2';

/** A line positioned in percentages of the screen. */
export interface ScreenLine {
  readonly x: number;
  readonly top: number;
  readonly text: string;
  readonly align?: 'centre' | 'right';
  readonly color?: number;
}

/** Height of a text row as a percentage of the screen. */
export const TEXT_HEIGHT = 4;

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
  splash: Image;
  title: Image;
  /** Every pose's picture, by the pose's image name (`player/walk-wide`). */
  sprites: ReadonlyMap<string, Image>;
  /** Optional replacements for HUD artwork, keyed by filename without its extension. */
  hud?: ReadonlyMap<string, Image>;
  /** Optional replacements for the streets' panoramas, keyed by picture name. */
  panoramas?: ReadonlyMap<string, Image>;
}

/** Content and services for one game. Component tests can omit services they never use. */
export interface GameOptions {
  /** Drives frame pacing, sound ticks and short waits. Required to run the loop. */
  readonly clock?: TimingProvider;
  /** Receives the finished frame. Required to show pictures. */
  readonly renderer?: Renderer;
  /** Receives the mix. The caller owns activation and shutdown. Omit for silent playback. */
  readonly speaker?: AudioSink;
  /** Observe the loop to drive a replay or stop at a particular frame. */
  readonly onBoundary?: (boundary: GameBoundary, game: Game) => void;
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

/** Monotonic time in whole game ticks, with millisecond waits for audio and input. */
export interface TimingProvider {
  /** Current whole tick, including time spent waiting for input. */
  readTick(): number;
  /** Resolve with the first tick observed after `previous`. */
  waitForNextTick(previous: number): Promise<number>;
  /** Wait for a noise burst, or pass zero to let pending input events run. */
  waitMilliseconds(milliseconds: number): Promise<void>;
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

/** What a step of the game's loop decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';

/** One game owns its components and runs successive sessions with the same clock. */
export interface Game {
  readonly clock: TimingProvider;
  readonly assets: GameArtwork;
  readonly streets: readonly Street[];
  readonly randomInteger: RandomInteger;
  readonly keyboard: Keyboard;
  readonly audio: Pick<ReturnType<typeof synthesizer>, 'playMusic' | 'play' | 'stop'>;
  readonly playfield: Playfield;
  readonly cast: Cast;
  /** Everyone in the street (the playfield's). */
  readonly units: StreetUnits;
  readonly camera: Camera;
  readonly response: StreetShake;
  readonly scenery: StreetScenery;
  readonly screen: Surface;
  readonly hud: Hud;
  readonly stage: StageDirector;
  readonly stagePlay: StagePlay;
  readonly purse: PurseBonus;
  readonly highScores: HighScores;
  readonly lobby: Lobby;
  readonly demoPlayer: DemoPlayer;
  /** The current playthrough and the street of its active player. */
  readonly session: Session;
  readonly street: Street;

  /** Prepare a one- or two-player session on the chosen street. */
  newGame(players: 1 | 2, streetId?: number): Session;
  /** Prepare a demo with the same gesture sequence as the preceding demo. */
  newDemo(): Session;
  /** Make a session current and reset the purse and status panel. */
  startSession(session: Session): void;
  /** Clear the street and reset the camera while keeping the status panel. */
  beginScreen(): void;
  /** Notify the observer of a point in the game loop. */
  boundary(boundary: GameBoundary): void;
  /** Start sound at the current clock tick. */
  startSoundTimer(): void;
  /** Play every elapsed sound tick once. */
  serviceSoundTimer(): void;
  /** Apply all pending hotkeys in order and return the most recent press. */
  pollKey(): string | undefined;
  /** Whether the attack button is held. */
  readFire(): boolean;
  /** Whether this game has been permanently stopped. */
  isStopped(): boolean;
  /** Silence audio and leave the loop when the current wait ends. */
  stop(): void;
  /** Compose the street without advancing the simulation or presenting it. */
  drawFrame(target?: Surface, outgoing?: Image): Surface;
  /** Advance the moving street by one frame, optionally scrolling the previous picture away. */
  stepStreet(outgoing?: Image): Promise<void>;
  /** Replace the menu, score table or stage message on the next tick. */
  showCard(lines: readonly ScreenLine[]): void;
  /** Wait one frame without advancing the street. Only changed cards need drawing. */
  waitFrame(): Promise<void>;
  /** Present once, then hold for up to this many seconds or until a key. No stage updates. */
  showImage(image: Image, seconds: number): Promise<void>;
  /** Wait up to this many frames, returning early on a leave key or stop. */
  waitFrames(frames: number): Promise<FlowStep>;
  /** Run the opening, menu and stages until stopped. */
  run(): Promise<void>;
}
