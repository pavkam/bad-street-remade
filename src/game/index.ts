import type { Button } from '../units/player.js';
// Shared types and keys for the game loop, sessions and input.
import type { AudioSink } from '../audio/index.js';
import type { synthesizer } from '../audio/synthesizer.js';
import type { Font, Image, Renderer, Surface } from '../rendering/index.js';
import type { HighScores, Lobby } from '../lobby/index.js';
import type { Street } from '../streets/engine/index.js';
import type { UnitFamily } from '../units/families.js';
import type { RandomInteger, sharedValues } from '../utils.js';
import type { Playfield } from '../playfield/index.js';
import type { Cast } from '../playfield/cast.js';
import type { Hud } from '../hud/index.js';
import type { StagePlay } from './stage-play.js';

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
  /** Scale lettering in screen percentages. A regular cell spans 2.5% by 4%. */
  readonly width?: number;
  readonly height?: number;
}

export type { Button } from '../units/player.js';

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
  /** Brick wall illustration for the opening and stage changes. */
  splash: Image;
  /** Launch art behind the opening credits. */
  title: Image;
  /** The brawler and his boombox beside the title menu. */
  menu: Image;
  /** A soda break beside the pause menu. */
  pause: Image;
  /** Backdrop for the standings and initials entry. */
  scores: Image;
  /** Every pose's picture, by the pose's image name (`player/walk-long-stride`). */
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
  /** Choose a zero-based successor on completion. Custom lists normally advance in order and loop. */
  readonly nextStreetIndex?: ((index: number) => number) | undefined;
  /** Shared families available alongside each street’s own units. Defaults to the shipped cast. */
  readonly families?: readonly UnitFamily[] | undefined;
  /** The game's pictures; a game without them plays but cannot draw. */
  readonly artwork?: GameArtwork | undefined;
  /** Draw a line of screen text when the game presents pictures. */
  readonly font?: Font | undefined;
  /** The source of random numbers (an integer below its limit); the browser's by default. */
  readonly randomInteger?: RandomInteger | undefined;
}

/** Monotonic time measured from the start of the run. */
export interface TimingProvider {
  /** Elapsed milliseconds, including fractional milliseconds. */
  readMilliseconds(): number;
  /** Refresh while waiting if supported. Resolve with the actual time at or after the deadline. */
  waitUntil(deadline: number, refresh?: (milliseconds: number) => void): Promise<number>;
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

/** Each player has a panel on their side of the screen. */
export type PlayerName = 'first' | 'second';

/** Leaving during the clear delay still counts as clearing the street. */
export type Stage = 'not-started' | 'held' | 'clearing' | 'finished' | 'cleared';

/** One player's score, lives and progress across turns. */
export interface Player {
  /** Per-player progress kept by unit families, including between streets. */
  readonly unitProgress: ReturnType<typeof sharedValues>;
  lives: number;
  score: number;
  /** Zero-based position in this game's street list. */
  streetIndex: number;
  /** The stage counter wraps independently of the street sequence. */
  stageNumber: number;
  stage: Stage;
  /** Milliseconds of play remaining before the stage can finish. */
  clearMillisecondsLeft: number;
  /** Returning to this player after a handover forfeits the time bonus. */
  earnsTimeBonus: boolean;
  /** Zero at the opening, then one more per checkpoint. */
  checkpoint: number;
  /** Keep playing the current street. */
  hold(): void;
  startClearing(): void;
  /** Advance the delay and report completion on the next turn after it expires. */
  advanceClearing(milliseconds: number): boolean;
  leaveStage(): void;
  /** The six-digit score wraps after 999,999. */
  addPoints(points: number): void;
}

/** The numbers a session is played by. */
export interface SessionRules {
  /** A game gives each player this many lives. */
  readonly startingLives: number;
  /** The most lives a player can hold; none is earned beyond it. */
  readonly maxLives: number;
  /** Points that land the score inside one of these bands (its first and last points) earn a life. */
  readonly extraLifeBands: readonly { readonly first: number; readonly last: number }[];
  /** What a life earned by the ones of the time bonus adds to its tens (see `Session.awardTimeBonus`). */
  readonly extraLifePoints: number;
}

/** Choose one or two players, or supply a button reader for a demo. */
export type SessionOptions = {
  readonly rules: SessionRules;
  /** Opening list index. Human players start at the displayed stage number one higher. */
  readonly streetIndex: number;
  /** A player earned a life. */
  readonly onExtraLife: () => void;
} & ({ readonly players: 1 | 2 } | { readonly demo: () => ReadonlySet<Button> });

/** One playthrough owns both player records and the stage clock. The game supplies input and audio. */
export interface Session {
  readonly players: readonly [Player, Player];
  /** The demo has no turn and uses the first player record. */
  readonly turn: PlayerName | undefined;
  /** The player currently on screen. */
  readonly active: Player;
  /** The other player. */
  readonly alternate: Player;
  /** The stage clock: whole seconds left for the stage being played. */
  readonly secondsRemaining: number;
  /** The demo supplies its own controls and runs for a limited time. */
  readonly isDemo: boolean;
  /** Whether two players play in turn. */
  readonly isTwoPlayerGame: boolean;
  /** Whether the player whose turn it is has no life left (read after `passTurn`). */
  readonly gameOver: boolean;

  /** A stage starts with this many seconds on the clock. */
  startClock(seconds: number): void;
  /** Advance by elapsed game time, including turns without a new picture. */
  advanceClock(milliseconds: number): void;
  /** Consume a due stage second and report if time had already run out. */
  updateClock(): boolean;
  /** The active player's first stage of the session: they play the street they start on. */
  startFirstStreet(): void;
  /** The active player goes on from a cleared street to this one. */
  moveOnTo(streetIndex: number): void;
  /** The active player died: one life less; whether none is left. */
  takeLife(): boolean;
  /** The turn goes to the other player if there is one with a life left; whether it did. */
  passTurn(): boolean;
  /** Adds points to the active player, and a life if they earn one; whether they did. */
  award(points: number): boolean;
  /** Pays the active player for the seconds left on the clock; whether a life came of it. */
  awardTimeBonus(seconds: number): boolean;
  /** The buttons a session that plays itself holds at this poll; undefined when a person plays. */
  readButtons(): ReadonlySet<Button> | undefined;
  /** Advance the active demo by elapsed game time and report expiry. */
  advanceDemo(milliseconds: number): boolean;
}

/** One game owns its components and runs successive sessions with the same clock. */
export interface Game {
  readonly clock: TimingProvider;
  readonly assets: GameArtwork;
  /** Playable streets in menu order. A definition can appear more than once. */
  readonly streets: readonly Street[];
  readonly randomInteger: RandomInteger;
  readonly keyboard: Keyboard;
  readonly audio: Pick<
    ReturnType<typeof synthesizer>,
    'playMusic' | 'play' | 'stop' | 'toggleMusic' | 'toggleSound' | 'musicEnabled' | 'soundEnabled'
  >;
  /** Only the playfield advances the script, places units and resolves combat. */
  readonly playfield: Pick<
    Playfield,
    | 'open'
    | 'entering'
    | 'step'
    | 'playTurn'
    | 'draw'
    | 'stop'
    | 'playerPresent'
    | 'cleared'
    | 'stamina'
  >;
  readonly cast: Cast;
  /** Replace the current playfield with a fresh run of the active street. */
  loadStreet(): Game['playfield'];
  readonly screen: Surface;
  readonly hud: Hud;
  readonly stagePlay: StagePlay;
  readonly highScores: HighScores;
  readonly lobby: Lobby;
  /** The current playthrough and the street of its active player. */
  readonly session: Session;
  readonly street: Street;

  /** Prepare a one- or two-player session at a zero-based index, defaulting to the first street. */
  newGame(players: 1 | 2, streetIndex?: number): Session;
  /** Prepare a demo with the same gesture sequence as the preceding demo. */
  newDemo(): Session;
  /** Make a session current and refresh the status panel. */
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
  /** Hold the running scene and its clock until the player resumes or leaves. */
  pause(): Promise<FlowStep>;
  /** Whether this game has been permanently stopped. */
  isStopped(): boolean;
  /** Silence audio and leave the loop when the current wait ends. */
  stop(): void;
  /** Compose the street without advancing the simulation or presenting it. */
  drawFrame(target?: Surface, outgoing?: Image, progress?: number): Surface;
  /** Queue a card for the next tick. The optional painter runs before the text and owns the whole background. */
  showCard(lines: readonly ScreenLine[], paint?: (screen: Surface) => void): void;
  /** Wait one frame without advancing the street. Only changed cards need drawing. */
  waitFrame(): Promise<void>;
  /** Present an illustration with optional lettering once. Hold until the timeout or a key without stepping the stage. */
  showImage(image: Image, milliseconds: number, lines?: readonly ScreenLine[]): Promise<void>;
  /** Wait for the given milliseconds (one update if omitted), returning early on a leave key or stop. */
  wait(milliseconds?: number): Promise<FlowStep>;
  /** Run the opening, menu and stages until stopped. */
  run(): Promise<void>;
}
