import type { Button } from '../units/player.js';
// Shared types and keys for the game loop, sessions and input.
import type { AudioSink } from '../audio/index.js';
import type { synthesizer } from '../audio/synthesizer.js';
import type { Font, Image, Renderer, Surface } from '../rendering/index.js';
import type { HighScores, KeyStore, Lobby, ScoreStore } from '../lobby/index.js';
import type { Street } from '../streets/engine/index.js';
import type { UnitFamily } from '../units/families.js';
import type { RandomInteger, sharedValues } from '../utils.js';
import type { Playfield } from '../playfield/index.js';
import type { Cast } from '../playfield/cast.js';
import type { Hud } from '../hud/index.js';
import type { DemoPlayer } from './demo-player.js';
import type { StagePlay } from './stage-play.js';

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

/**
 * The physical keys (`KeyboardEvent.code`) that press each button. No key presses two. Enter attacks
 * whatever the player chose, so that every screen has a way on.
 */
export type PlayKeys = Readonly<Record<Button, readonly string[]>>;

/** A press in the queue: what the key types, its place on the keyboard and the button it is in a fight. */
export interface KeyPress {
  readonly key: string;
  readonly code: string;
  readonly button?: Button | undefined;
}

/**
 * What the keys are for. While initials are being typed, a letter is a letter and presses no button.
 * While the player picks a new key, every key is queued, also one the game never takes, and none
 * presses a button.
 */
export type KeyboardPurpose = 'play' | 'type' | 'pick';

/** Physical keys feed held buttons and an independent queue of typed presses. */
export interface Keyboard {
  /** The keys of the buttons. Changing them lets go of everything held. */
  keys: PlayKeys;
  purpose: KeyboardPurpose;
  /** Number of presses left in the queue. */
  readonly pendingCount: number;
  /** Accept a physical key and its character. False leaves the key to the page. */
  press(code: string, key?: string): boolean;
  /** Whether the game takes this key at all. */
  takes(code: string, key: string): boolean;
  /** Whether this key is one of the buttons. */
  plays(code: string): boolean;
  /** Whether this key is a direction to be held with Control, which attacks. Then it is no shortcut. */
  playsWithControl(code: string): boolean;
  /** Release a key and report whether its press was accepted. */
  release(code: string): boolean;
  /** Clear held buttons on focus loss while retaining queued presses. */
  releaseAll(): void;
  /** Return a snapshot unaffected by subsequent input. */
  heldButtons(): ReadonlySet<Button>;
  /**
   * The buttons of a press the player has yet to answer, although some of them are up again.
   * Undefined when the held buttons say it all.
   */
  unansweredTap(): ReadonlySet<Button> | undefined;
  /** How many times the attack button went down, so that pressing it again is a new order. */
  readonly attackPresses: number;
  /** The player acts on the buttons as they are now, so no tap waits any more. */
  answerTap(): void;
  /** Count a turn against a waiting tap, and forget it once it has waited too long. */
  endTurn(): void;
  /** Consume the oldest press, even if its key has been released. */
  nextKey(): string | undefined;
  /** The same, with the button of the key. */
  nextPress(): KeyPress | undefined;
}

/** Pictures for the opening, status panel, streets and units. */
export interface GameArtwork {
  /** Brick wall illustration for the opening and stage changes. */
  splash: Image;
  /** The celebration behind the banner of a won game. A game given none shows the splash. */
  won?: Image;
  /** The game's sign, behind the credits of the original's authors. */
  title: Image;
  /** The brawler and his boombox beside the title menu. */
  menu: Image;
  /** A soda break beside the pause menu. */
  pause: Image;
  /** The brawler's open mouth, where the Controls page sets the keys as teeth. */
  keys: Image;
  /** Backdrop for the standings and initials entry. */
  scores: Image;
  /** Every pose's picture, by the pose's image name (`player/walk-long-stride`). */
  sprites: ReadonlyMap<string, Image>;
  /** The small-talk bubbles by name (`assets/graphics/bubbles`). */
  bubbles?: ReadonlyMap<string, Image>;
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
  /** The playable streets; the shipped ones by default. */
  readonly streets?: readonly Street[] | undefined;
  /**
   * The order of the streets, as indexes of `streets`: the title menu offers them in it, a game
   * started on a street shows its place here as the stage number, and clearing a street leads to
   * the next. List order by default; the shipped streets use their route.
   */
  readonly streetOrder?: readonly number[] | undefined;
  /**
   * Choose a zero-based successor on completion, or nothing when the street cleared was the last
   * one: the game is then won. By default `streetOrder` decides, and begins again after its last
   * street; only the shipped route ends there.
   */
  readonly nextStreetIndex?: ((index: number) => number | undefined) | undefined;
  /** Shared families available alongside each street’s own units. Defaults to the shipped cast. */
  readonly families?: readonly UnitFamily[] | undefined;
  /** The game's pictures; a game without them plays but cannot draw. */
  readonly artwork?: GameArtwork | undefined;
  /** Draw a line of screen text when the game presents pictures. */
  readonly font?: Font | undefined;
  /** The source of random numbers (an integer below its limit); the browser's by default. */
  readonly randomInteger?: RandomInteger | undefined;
  /**
   * A second source for the cosmetic small talk, never drawn on by the rules. Without it (or without
   * the bubble artwork) nobody speaks up.
   */
  readonly chatterInteger?: RandomInteger | undefined;
  /** Keeps the player's high scores between games. Without it they last as long as the game. */
  readonly scoreStore?: ScoreStore | undefined;
  /** Keeps the keys the player chose. Without it they last as long as the game. */
  readonly keyStore?: KeyStore | undefined;
}

/** Monotonic time measured from the start of the run. */
export interface TimingProvider {
  /** Elapsed milliseconds, including fractional milliseconds. */
  readMilliseconds(): number;
  /**
   * Refresh while waiting if supported. Resolve with the actual time at or after the deadline. A page
   * gets a chance to paint and to take a key even when the deadline has passed.
   */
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
  | 'game.won'
  | 'high-score.key';

/** What a step of the game's loop decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';

/** Leaving during the clear delay still counts as clearing the street. */
export type Stage = 'not-started' | 'held' | 'clearing' | 'finished' | 'cleared';

/** The player's score, lives and progress through the streets. */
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
  /** A game gives the player this many lives. */
  readonly startingLives: number;
  /** The most lives a player can hold; none is earned beyond it. */
  readonly maxLives: number;
  /** Points that land the score inside one of these bands (its first and last points) earn a life. */
  readonly extraLifeBands: readonly { readonly first: number; readonly last: number }[];
  /** What a life earned by the ones of the time bonus adds to its tens (see `Session.awardTimeBonus`). */
  readonly extraLifePoints: number;
}

/** A person plays the session unless a demo player is given. */
export interface SessionOptions {
  readonly rules: SessionRules;
  /** Opening list index. */
  readonly streetIndex: number;
  /** The stage number the player starts at; one more than the list index when omitted. */
  readonly stageNumber?: number | undefined;
  /** The player earned a life. */
  readonly onExtraLife: () => void;
  readonly demo?: DemoPlayer;
}

/** One playthrough owns the player's record and the stage clock. The game supplies input and audio. */
export interface Session {
  /** The player. The demo's record has no lives. */
  readonly active: Player;
  /** The stage clock: whole seconds left for the stage being played. */
  readonly secondsRemaining: number;
  /** The demo supplies its own controls and runs for a limited time. */
  readonly isDemo: boolean;

  /** A stage starts with this many seconds on the clock. */
  startClock(seconds: number): void;
  /** Advance by elapsed game time, including turns without a new picture. */
  advanceClock(milliseconds: number): void;
  /** Consume a due stage second and report if time had already run out. */
  updateClock(): boolean;
  /** The player's first stage of the session: they play the street they start on. */
  startFirstStreet(): void;
  /** The player goes on from a cleared street to the opening of this one. */
  moveOnTo(streetIndex: number): void;
  /** The player died: one life less; whether none is left. */
  takeLife(): boolean;
  /** Adds points to the player, and a life if they earn one; whether they did. */
  award(points: number): boolean;
  /** Pays the player for the seconds left on the clock; whether a life came of it. */
  awardTimeBonus(seconds: number): boolean;
  /** Who holds the buttons of a demo; undefined when a person plays. */
  readonly demo: DemoPlayer | undefined;
  /** Advance the active demo by elapsed game time and report expiry. */
  advanceDemo(milliseconds: number): boolean;
}

/** One game owns its components and runs successive sessions with the same clock. */
export interface Game {
  readonly clock: TimingProvider;
  readonly assets: GameArtwork;
  /** Playable streets. A definition can appear more than once. */
  readonly streets: readonly Street[];
  /** The order the menu offers the streets in, as indexes of `streets`. */
  readonly streetOrder: readonly number[];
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
    | 'street'
    | 'units'
  >;
  readonly cast: Cast;
  /** Replace the current playfield with a fresh run of the active street. */
  loadStreet(): Game['playfield'];
  readonly screen: Surface;
  readonly hud: Hud;
  readonly stagePlay: StagePlay;
  readonly highScores: HighScores;
  readonly lobby: Lobby;
  /**
   * For testing: a life lost costs nothing, so the stage starts again from its restart point as often
   * as it takes, and the menu offers every street. Everything else plays by the ordinary rules.
   */
  readonly godMode: boolean;
  /** Switch god mode, now or during a stage. A stage number (from 1, the last at most) becomes the menu's choice. */
  setGodMode(on: boolean, stage?: number): void;
  /** Whether a person's game is under way: not the menu, and not the demo. */
  readonly inPlay: boolean;
  /** The current playthrough and the street its player is on. */
  readonly session: Session;
  readonly street: Street;

  /** Prepare a session at a zero-based street index, defaulting to the first street. */
  newGame(streetIndex?: number): Session;
  /** Prepare a demo of the next street on the route, so that each one shows another. */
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
  /** Take all pending presses and return the most recent, or Escape if it is among them. */
  pollKey(): string | undefined;
  /** Whether the attack button is held. */
  readFire(): boolean;
  /** Hold the running scene and its clock until the player resumes or leaves. */
  pause(): Promise<FlowStep>;
  /** The player is gone from the controls: pause at the next turn of a stage. Elsewhere it does nothing. */
  pauseSoon(): void;
  /** Whether a pause was asked for since the last look. */
  pauseDue(): boolean;
  /** Whether this game has been permanently stopped. */
  isStopped(): boolean;
  /** Silence audio and leave the loop when the current wait ends. */
  stop(): void;
  /** Compose the street without advancing the simulation or presenting it. */
  drawFrame(target?: Surface, outgoing?: Image, progress?: number): Surface;
  /** Queue a card for the next tick. The optional painter runs before the text and owns the whole background. */
  showCard(lines: readonly ScreenLine[], paint?: (screen: Surface) => void): void;
  /** Wait one frame without advancing the street. Only a changed card or window size needs drawing. */
  waitFrame(): Promise<void>;
  /** Present an illustration with optional lettering once. Hold until the timeout or a key without stepping the stage. */
  showImage(image: Image, milliseconds: number, lines?: readonly ScreenLine[]): Promise<void>;
  /** Wait through a stage message, or poll scores for one update. Any key dismisses demo scores. */
  wait(milliseconds?: number): Promise<FlowStep>;
  /** Run the opening, menu and stages until stopped. */
  run(): Promise<void>;
}
