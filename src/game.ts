import built from 'badstr:artwork';
import { type GameClock, type RandomInteger, randomInteger } from './utils.js';
import {
  type Bitmap,
  type BuiltPictures,
  type PictureEntry,
  pictureOf,
} from './rendering/drawing.js';
import { CanvasPresenter } from './rendering/presenter.js';
import { type GameArtwork, Screen } from './rendering/screen.js';
import { Font, TextLayer } from './rendering/font.js';
import { Panorama, StreetScenery } from './rendering/panorama.js';
import { type ActorFamily, FAMILIES, spritesWithPictures } from './actors/families.js';
import type { Street } from './streets/street.js';
import { GameParameters } from './parameters.js';
import { GameInput, GameKeyboard, LEAVE_KEY, NAMED_KEYS } from './keyboard.js';
import { Cast } from './actors/cast.js';
import { checkDrawable, checkFamilies } from './actors/family-checks.js';
import { ActorRoster, ActorScheduler } from './actors/roster.js';
import type { ActorContext, ActorPlay } from './actors/context.js';
import type { Controls } from './actors/controls.js';
import { PurseBonus } from './actors/granny.js';
import { CueBook } from './audio/cue-book.js';
import { ScorePlayer } from './audio/score-player.js';
import { INITIAL_POSE } from './actors/player/poses.js';
import { Slots } from './actors/slots.js';
import { ActorSpawner } from './actors/spawner.js';
import { Geometry } from './actors/geometry.js';
import { SlotMotion } from './actors/motion.js';
import { Camera, SHAKE_ROWS } from './rendering/camera.js';
import { StageDirector } from './streets/stage.js';
import { HitResponse } from './actors/hit-response.js';
import { StreetRun } from './streets/street-run.js';
import { Hud } from './hud/hud.js';
import { SpriteLayer } from './rendering/sprites.js';
import { DemoGameSession, GameSession, type SessionMode } from './game-session.js';
import { Demo, DemoPlayer } from './lobby/demo.js';
import { HighScoreScreen, HighScoreTable } from './lobby/high-scores.js';
import { firstStreet } from './streets/street-one.js';
import { secondStreet } from './streets/street-two.js';
import { thirdStreet } from './streets/street-three.js';
import { fourthStreet } from './streets/street-four.js';
import { fifthStreet } from './streets/street-five.js';
import { sixthStreet } from './streets/street-six.js';
import { seventhStreet } from './streets/street-seven.js';
import { eighthStreet } from './streets/street-eight.js';
import { ninthStreet } from './streets/street-nine.js';
import { tenthStreet } from './streets/street-ten.js';
import type { ActorServices } from './actors/actor.js';
import { StagePlay } from './streets/stage-play.js';
import { Lobby } from './lobby/lobby.js';
import { type GameSpeaker, IMPACT_NOISE, WebAudioSpeaker } from './audio/speaker.js';

/**
 * The ten streets of the original game, by the street's number in the original's content table.
 * The displayed stage number advances independently, following each street's `nextId`. A game with
 * no streets of its own plays these; one that adds a street spreads them.
 */
export const SHIPPED_STREETS: readonly Street[] = [
  firstStreet,
  secondStreet,
  thirdStreet,
  fourthStreet,
  fifthStreet,
  sixthStreet,
  seventhStreet,
  eighthStreet,
  ninthStreet,
  tenthStreet,
];

/** What a game is built from: its streets and its families of actors, its pictures and its random numbers. */
export interface GameOptions {
  /** The playable streets; the original ten by default. */
  readonly streets?: readonly Street[] | undefined;
  /** The families of actors, which bring their kinds, spawns and hits; the original's by default. */
  readonly families?: readonly ActorFamily[] | undefined;
  /** The game's pictures; a game without them plays but cannot draw. */
  readonly artwork?: GameArtwork | undefined;
  /** The source of random numbers (an integer below its limit); the browser's by default. */
  readonly randomInteger?: RandomInteger | undefined;
}

/** Components are composed once per game and own independently initialized domain records. */
export class GameComponents {
  readonly streets: readonly Street[];
  readonly families: readonly ActorFamily[];
  readonly randomInteger: RandomInteger;
  readonly keyboard: GameKeyboard;
  readonly motion: SlotMotion;
  readonly geometry: Geometry;
  /** The tables the actor families make, and the values actors of a kind share; see Cast. */
  readonly cast: Cast;
  readonly actors: ActorRoster;
  /** What actors may use of the game; see ActorContext. */
  readonly actorContext: ActorContext;
  readonly actionFrames: ActorScheduler;
  readonly spawner: ActorSpawner;
  readonly slots: Slots;
  readonly camera = new Camera();
  /** The run along the street: entering it, its update each frame, its end. */
  readonly streetRun: StreetRun;
  /** Whether the next frame shakes. */
  readonly response = new HitResponse();
  /** The street the screen shows behind everything else, if any. */
  readonly scenery: StreetScenery;
  /** The text the screen shows. */
  readonly screenText: TextLayer;
  /** The picture and its layers: the panel, the street, the text and the actors' sprites. */
  readonly screen: Screen;
  /** The session the menu chose: a new one replaces it when the mode changes (see `playGame`). */
  private current: GameSession;
  readonly purse: PurseBonus;
  readonly audio: ScorePlayer;
  readonly input: GameInput;
  /** Holds the buttons in the demo; its gestures go on from one demo to the next. */
  readonly demoPlayer: DemoPlayer;
  /** What the actors read of the game being played. */
  private readonly play: ActorPlay;
  /** Where the player's actor reads its buttons: the keyboard, or the demo. */
  private readonly controls: Controls;
  /** What the status panel shows. */
  readonly hud: Hud;
  readonly stage: StageDirector;
  readonly highScores = new HighScoreTable();
  constructor(options: GameOptions = {}) {
    this.streets = options.streets ?? SHIPPED_STREETS;
    this.families = options.families ?? FAMILIES;
    this.randomInteger = options.randomInteger ?? randomInteger;
    const slots = new Slots(INITIAL_POSE);

    this.slots = slots;
    checkFamilies(this.families);
    this.cast = new Cast(this.families);
    const { artwork } = options;
    const glyphs = artwork?.glyphs ?? [];

    this.scenery = new StreetScenery(artwork?.panoramas, this.camera);
    const font = new Font(glyphs);

    this.screenText = new TextLayer(font);
    // The session's own parts: each takes only what it uses, built in dependency order.
    this.audio = new ScorePlayer(new CueBook(this.cast.sounds.cues, this.cast.sounds.instruments));
    this.input = new GameInput();
    this.demoPlayer = new DemoPlayer(this.randomInteger);
    this.keyboard = new GameKeyboard({ input: this.input, audio: this.audio });
    this.current = new DemoGameSession(this.sessionContext());
    this.purse = new PurseBonus(() => this.session.turn);
    const session = (): GameSession => this.session;

    this.play = {
      get street() {
        return session().street;
      },
      award: (points) => this.session.award(points),
    };
    this.controls = {
      // The demo plays itself; a person's buttons are polled from the keyboard.
      get heldByPlayer() {
        return !session().isDemo;
      },
      readButtons: () => (this.session.isDemo ? this.demoPlayer.readButtons() : this.input.poll()),
    };
    this.hud = new Hud(
      this.withSession({ slots, highScores: this.highScores }),
      font,
      artwork?.hud ?? new Map(),
    );
    // From the back to the front: a sprite is drawn over the text and over the panel.
    this.screen = new Screen(this.camera, [
      this.hud,
      this.scenery,
      this.screenText,
      new SpriteLayer(slots, spritesWithPictures(artwork?.sprites ?? new Map(), this.families)),
    ]);
    // The actors and what they draw on, then the context they are made with. An actor reaches the
    // other actors through its context, which holds the roster, so the roster gets the context last:
    // the one cycle that is real.
    this.actors = new ActorRoster({ slots, actorClasses: this.cast.actorClasses });
    this.geometry = new Geometry(slots, this.actors);
    this.spawner = new ActorSpawner(slots, this.actors, this.cast.roles);
    this.actionFrames = new ActorScheduler(
      this.withSession({ actors: this.actors, slots, spawner: this.spawner, play: this.play }),
    );
    this.actorContext = this.withSession({
      roles: this.cast.roles,
      sheets: this.cast.sheets,
      interactions: this.cast.interactions,
      spawns: this.cast.spawns,
      slots,
      shared: this.cast.shared,
      actors: this.actors,
      spawner: this.spawner,
      geometry: this.geometry,
      audio: this.audio,
      purse: this.purse,
      play: this.play,
      controls: this.controls,
      onStruck: (struck) => {
        this.hud.gauges.opponent = struck;
      },
      response: this.response,
      randomInteger: this.randomInteger,
    });
    this.actors.supply(this.actorContext);
    this.motion = new SlotMotion(this.slots, this.geometry, this.response);
    this.stage = new StageDirector(
      this.withSession({
        slots: this.slots,
        streets: this.streets,
        encounters: this.withSession({
          camera: this.camera,
          slots: this.slots,
          spawner: this.spawner,
          spawns: this.cast.spawns,
        }),
      }),
    );
    this.streetRun = new StreetRun(
      this.withSession({
        camera: this.camera,
        motion: this.motion,
        scenery: this.scenery,
        screen: this.screen,
        stage: this.stage,
      }),
    );
  }

  /** The session the menu chose. */
  get session(): GameSession {
    return this.current;
  }

  /** What a session needs of the game. */
  private sessionContext(): { streets: readonly Street[]; audio: ScorePlayer } {
    return { streets: this.streets, audio: this.audio };
  }

  /**
   * The context an object is built with, plus the session: read from the game each time, because the
   * game replaces its session when the mode changes.
   */
  private withSession<Context extends object>(
    context: Context,
  ): Context & { readonly session: GameSession } {
    return Object.defineProperty(context, 'session', {
      get: () => this.current,
      enumerable: true,
    }) as Context & { readonly session: GameSession };
  }

  /** The title menu offers a game of so many players: the session becomes that one, with the same players and turn. */
  playGame(count: 1 | 2): void {
    this.useMode({ kind: 'players', count });
  }

  /** The game plays `mode`: its session takes over the players, the turn, the clock and the menu's progress. */
  useMode(mode: SessionMode): void {
    if (JSON.stringify(this.current.mode) === JSON.stringify(mode)) {
      return;
    }

    this.current = GameSession.of(mode, this.sessionContext(), this.current);
  }

  /** A game or the demo begins: the players, the grannies' purses, then the panels that show them. */
  startGame(mode: SessionMode): void {
    this.useMode(mode);
    this.current.startGame();
    this.purse.reset();
    this.hud.showNewGame();
  }

  /**
   * Begins an empty screen: no actors, no street, no text, and the camera at rest at the street's start
   * with its scroll released. The status panel keeps what it shows.
   */
  beginScreen(): void {
    for (const slot of this.slots.allSlots()) {
      this.slots.free(slot);
    }

    this.camera.atRest();
    this.stage.encounter.resumeScrolling();
    this.scenery.leave();
    this.screenText.clear();
  }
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
 * The game's loop. `BadstrGame` runs the title, the menu, the stages and the demo on a `GameEnvironment`
 * (clock, speaker, picture, waits) that the host provides: `BrowserGame` in src/game.ts in the page, a
 * scripted one in tests. The menu and the demo (./lobby/) and the stage (./streets/stage-play.ts) play one part each; the state
 * they share is in `GameComponents`. Each of them takes `BadstrGame` as a `Pick` of the members it uses (its
 * `...Context` type), so what it needs of the game is listed at the top of its file; the list is a
 * statement of need, not a second interface to implement.
 */
export interface GameEnvironment extends Omit<GameOptions, 'artwork'> {
  clock: GameClock;
  speaker: GameSpeaker;
  /** Show a picture. */
  present(picture: Bitmap): void;
  yieldInput(): Promise<void>;
  waitMilliseconds(milliseconds: number): Promise<void>;
  /** Called at each point of the game's loop named by `GameBoundary`; tests watch and steer the run through it. */
  onBoundary?(boundary: GameBoundary, game: BadstrGame): void;
}
/** What a step of the game's loop decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';
/** Thrown to leave the game: the host stopped it. */
export class GameExit extends Error {
  constructor() {
    super('The game was exited');
  }
}
export class BadstrGame {
  readonly components: GameComponents;
  readonly keyboard: GameKeyboard;
  /** What each actor is given with its update: leaving its room, redrawing the lives (see ActorServices). */
  readonly actorServices: ActorServices;
  readonly lobby = new Lobby(this);
  private readonly stagePlay = new StagePlay(this);
  readonly demo = new Demo(this);
  readonly highScoreScreen = new HighScoreScreen(this);
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  /** The tick the next frame is due on. */
  private nextFrameTick = 1;
  constructor(
    readonly assets: GameArtwork,
    readonly environment: GameEnvironment,
  ) {
    this.components = new GameComponents({ ...environment, artwork: assets });
    checkDrawable(this.components.families);
    this.keyboard = this.components.keyboard;
    this.actorServices = this.components.actionFrames.createServices({
      redrawLives: () => this.components.hud.showActivePlayerLives(),
    });
  }

  /** Tells the environment's observer (tests and tools; the game never reads it) where the loop is. */
  boundary(boundary: GameBoundary): void {
    this.environment.onBoundary?.(boundary, this);
  }

  /** Each logical timer tick advances two sequence steps and one speaker mix. */
  serviceSoundTimer(): void {
    const tick = this.environment.clock.readTick();

    if (!this.soundTimerActive || this.stopped) {
      this.soundTicks = tick;

      return;
    }

    while (this.soundTicks < tick) {
      this.soundTicks++;

      this.components.audio.tick(this.environment.speaker);
    }
  }

  pollKey(): string | undefined {
    this.serviceSoundTimer();
    const key = this.keyboard.pollKeys(this.environment.speaker);

    if (this.stopped) {
      throw new GameExit();
    }

    return key;
  }

  readFire(): boolean {
    return this.components.input.poll().attack;
  }

  stop(): void {
    this.stopped = true;
    this.environment.speaker.silence();
  }

  async renderFrame(): Promise<void> {
    if (this.stopped) {
      throw new GameExit();
    }

    this.serviceSoundTimer();
    this.boundary('frame.before');
    const { streetRun, screen, response } = this.components;

    streetRun.update();

    // A requested shake shows the frame shaken once, with its noise burst (or, with the sound off, one
    // tick), then still.
    if (response.takeShake()) {
      this.components.camera.shakeRows = SHAKE_ROWS;
      screen.draw();
      this.environment.present(screen.picture);

      if (this.components.audio.soundEnabled) {
        const { milliseconds } = IMPACT_NOISE;

        this.environment.speaker.playNoise(milliseconds);
        await this.environment.waitMilliseconds(milliseconds);
      } else {
        await this.waitTick();
      }

      this.components.camera.shakeRows = 0;
    }

    screen.draw();

    await this.waitUntilFrameIsDue();
    this.components.session.clock.passFrame();
    this.serviceSoundTimer();
    this.environment.present(screen.picture);
    this.boundary('frame.after');
  }

  /** Waits for the clock's next tick. */
  async waitTick(): Promise<void> {
    const { clock } = this.environment;

    await clock.waitForNextTick(clock.readTick());
  }

  /**
   * Every rule of the game counts frames, so this sets its speed: one frame a tick. A frame that is late
   * is not waited for, so the game catches up; far behind (a paused tab), it goes on from where it is.
   */
  private async waitUntilFrameIsDue(): Promise<void> {
    const tick = this.environment.clock.readTick();

    if (tick < this.nextFrameTick) {
      await this.waitTick();
    } else if (tick - this.nextFrameTick >= GameParameters.clock.maxFramesBehind) {
      this.nextFrameTick = tick;
    }

    this.nextFrameTick++;
  }

  /** Draws this many frames, polling before each for the key that leaves; 'to-menu' when it was pressed. */
  async waitFrames(frames: number): Promise<FlowStep> {
    for (let left = frames; left > 0; left--) {
      if (this.pollKey() === LEAVE_KEY) {
        return 'to-menu';
      }

      await this.renderFrame();
    }

    return 'continue';
  }

  /** From here on the music and the cues follow the clock. */
  startSoundTimer(): void {
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;
  }

  /** The opening, then for as long as the page wants it: the lobby, and what was chosen there. */
  async run(): Promise<void> {
    await this.lobby.open();

    for (;;) {
      this.components.startGame(await this.lobby.choose());
      await this.stagePlay.playStages();
    }
  }
}

/** The pictures of the build's artwork module: the shipped game (tools/build/shipped-artwork.mjs). */
export interface BuiltArtwork extends BuiltPictures {
  readonly glyphs: readonly PictureEntry[];
  readonly sprites: Readonly<Record<string, PictureEntry>>;
  readonly hud: Readonly<Record<string, PictureEntry>>;
  readonly panoramas: Readonly<Record<string, PictureEntry>>;
  readonly splash: PictureEntry;
  readonly title: PictureEntry;
}

/** The game's own pictures, as the build decoded them. */
function artworkOf(module: BuiltArtwork): GameArtwork {
  return {
    glyphs: module.glyphs.map((entry) => pictureOf(module, entry)),
    splash: pictureOf(module, module.splash),
    title: pictureOf(module, module.title),
    sprites: new Map(
      Object.entries(module.sprites).map(([name, entry]) => [name, pictureOf(module, entry)]),
    ),
    hud: new Map(
      Object.entries(module.hud).map(([name, entry]) => [name, pictureOf(module, entry)]),
    ),
    panoramas: new Map(
      Object.entries(module.panoramas).map(([name, entry]) => {
        const { width, height, pixels } = pictureOf(module, entry);

        return [name, new Panorama(width, height, pixels)];
      }),
    ),
  };
}

export const BUNDLED_ARTWORK: GameArtwork = artworkOf(built);

const TICK_MILLISECONDS = 1000 / GameParameters.clock.framesPerSecond;
const HELP_TEXT = 'Arrow keys to move · Enter to attack · F1 sound · F2 music';

type BrowserPhase = 'loading' | 'ready' | 'running' | 'disposed';

interface BrowserGameElements {
  canvas: HTMLCanvasElement;
  start: HTMLButtonElement;
  status: HTMLElement;
}

/** Owns the page, input, canvas, timers and audio for one browser game. */
export class BrowserGame implements GameEnvironment, GameClock {
  readonly clock = this;
  readonly speaker = new WebAudioSpeaker();
  /** The streets and families to play; a page of its own sets them in a subclass, the original's when absent. */
  readonly streets?: readonly Street[];
  readonly families?: readonly ActorFamily[] | undefined;
  private readonly listeners = new AbortController();
  private readonly heldKeys = new Set<string>();
  private readonly canvas: CanvasPresenter;
  private phase: BrowserPhase = 'loading';
  private artwork: GameArtwork | undefined;
  private game: BadstrGame | undefined;
  private startedAt = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  constructor(readonly elements: BrowserGameElements) {
    this.canvas = new CanvasPresenter(elements.canvas, this.listeners.signal);
    const options = { signal: this.listeners.signal };

    elements.start.addEventListener('click', this.onStart, options);
    elements.canvas.addEventListener('keydown', this.keyDown, options);
    elements.canvas.addEventListener('keyup', this.keyUp, options);
    window.addEventListener('blur', this.releaseKeys, options);
    window.addEventListener('pagehide', this.onPageHide, options);
  }

  static fromDocument<Game extends BrowserGame = BrowserGame>(
    this: new (elements: BrowserGameElements) => Game,
  ): Game {
    return new this({
      canvas: requiredElement('#game', HTMLCanvasElement),
      start: requiredElement('#start', HTMLButtonElement),
      status: requiredElement('#status', HTMLElement),
    });
  }

  initialize(artwork: GameArtwork = BUNDLED_ARTWORK): void {
    if (this.phase !== 'loading') {
      return;
    }

    this.artwork = artwork;
    this.phase = 'ready';
    this.elements.start.disabled = false;
    this.showMessage(HELP_TEXT);
  }

  private readonly onStart = (): void => {
    void this.start().catch((error: unknown) => {
      console.error(error);
      this.showMessage('The game could not start');
    });
  };

  async start(): Promise<void> {
    if (this.phase !== 'ready' || !this.artwork) {
      return;
    }

    this.phase = 'running';
    this.elements.start.disabled = true;

    try {
      await this.speaker.activate();

      if (this.listeners.signal.aborted) {
        return;
      }

      this.startedAt = performance.now();
      const game = new BadstrGame(this.artwork, this);

      this.game = game;
      this.timer = setInterval(() => game.serviceSoundTimer(), TICK_MILLISECONDS);
      this.elements.canvas.focus();
      this.elements.start.hidden = true;
      this.showMessage(HELP_TEXT);
      await game.run();
    } catch (error) {
      if (!this.listeners.signal.aborted) {
        if (error instanceof GameExit) {
          this.showMessage('Game ended');
        } else {
          console.error(error);
          this.showMessage('The game stopped unexpectedly');
        }
      }
    } finally {
      await this.stopSession();

      if (!this.listeners.signal.aborted) {
        this.phase = 'ready';
        this.elements.start.hidden = false;
        this.elements.start.disabled = false;
        this.elements.start.textContent = 'Restart';
      }
    }
  }

  private showMessage(message: string): void {
    this.elements.status.textContent = message;
  }

  readTick(): number {
    return Math.floor((performance.now() - this.startedAt) / TICK_MILLISECONDS);
  }

  async waitForNextTick(previous: number): Promise<number> {
    while (this.readTick() === previous) {
      const due = this.startedAt + (this.readTick() + 1) * TICK_MILLISECONDS;

      await this.waitMilliseconds(Math.max(1, due - performance.now()));
    }

    return this.readTick();
  }

  waitMilliseconds(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(resolve, Math.max(0, milliseconds));
    });
  }

  yieldInput(): Promise<void> {
    return this.waitMilliseconds(0);
  }

  present(picture: Bitmap): void {
    this.canvas.present(picture);
  }

  private readonly keyDown = (event: KeyboardEvent): void => {
    if (!this.game) {
      return;
    }

    const { code, key, ctrlKey, metaKey } = event;

    if (ctrlKey && code === 'KeyX') {
      event.preventDefault();
      this.game.stop();

      return;
    }

    // With Ctrl or Cmd a key is the browser's: reload, copy, a new tab.
    if (ctrlKey || metaKey || !isGameKey(code, key)) {
      return;
    }

    event.preventDefault();
    this.heldKeys.add(code);
    this.game.keyboard.press(code, typedCharacter(key));
  };

  private readonly keyUp = (event: KeyboardEvent): void => {
    const { code } = event;

    if (!this.game || !this.heldKeys.delete(code)) {
      return;
    }

    event.preventDefault();
    this.game.keyboard.release(code);
  };

  private readonly releaseKeys = (): void => {
    for (const key of this.heldKeys) {
      this.game?.keyboard.release(key);
    }

    this.heldKeys.clear();
  };

  private async stopSession(): Promise<void> {
    this.releaseKeys();
    this.game?.stop();
    this.game = undefined;

    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }

    await this.speaker.close();
  }

  private readonly onPageHide = (): void => {
    void this.dispose().catch((error: unknown) => console.error(error));
  };

  async dispose(): Promise<void> {
    this.phase = 'disposed';
    this.listeners.abort();
    await this.stopSession();
  }
}

/** Whether the game takes a key: one of its named keys, or one that types a character (not on the number pad). */
function isGameKey(code: string, key: string): boolean {
  return NAMED_KEYS.has(code) || (key.length === 1 && !code.startsWith('Numpad'));
}

/** The character a key types into the game, if any: text, Enter and Backspace. */
function typedCharacter(key: string): string | undefined {
  if (key.length === 1) {
    return key;
  }

  return { Enter: '\r', Backspace: '\b' }[key];
}

function requiredElement<T extends Element>(selector: string, elementType: new () => T): T {
  const element = document.querySelector(selector);

  if (!(element instanceof elementType)) {
    throw new Error(`Missing game element: ${selector}`);
  }

  return element;
}
