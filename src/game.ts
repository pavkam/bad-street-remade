import { type GameClock, type RandomInteger, randomInteger } from './utils.js';
import type { Bitmap } from './rendering/drawing.js';
import { Screen } from './rendering/screen.js';
import type { GameArtwork } from './rendering/artwork.js';
import { Font, TextLayer } from './rendering/font.js';
import { StreetScenery } from './rendering/panorama.js';
import { type ActorFamily, FAMILIES, spritesWithPictures } from './actors/families.js';
import { StageDirector, type Street, streetById } from './streets/street.js';
import { GameParameters, LEAVE_KEY } from './parameters.js';
import type { Button, Keyboard } from './keyboard/index.js';
import { Cast } from './actors/cast.js';
import { checkDrawable, checkFamilies } from './actors/family-checks.js';
import { ActorRoster, ActorScheduler } from './actors/roster.js';
import type { ActorContext, ActorPlay, Controls } from './actors/context.js';
import { PurseBonus } from './actors/granny.js';
import type { SoundOutput, SoundSystem } from './audio/index.js';
import { Synthesizer } from './audio/synthesizer.js';
import { extraLife } from './sounds/extra-life.js';
import type { GameSound } from './sounds/game-sound.js';
import { impact } from './sounds/impact.js';
import { streetTheme } from './sounds/street-theme.js';
import { INITIAL_POSE } from './actors/player/poses.js';
import { Slots } from './actors/slots.js';
import { ActorSpawner } from './actors/spawner.js';
import { Geometry } from './actors/geometry.js';
import { SlotMotion } from './actors/motion.js';
import { Camera, SHAKE_ROWS } from './rendering/camera.js';
import { HitResponse } from './actors/hit-response.js';
import { Hud } from './hud/hud.js';
import { SpriteLayer } from './rendering/sprites.js';
import type { Session, SessionOptions } from './session/index.js';
import { DemoPlayer } from './session/demo-player.js';
import { DemoSession } from './session/demo-session.js';
import { OnePlayerSession } from './session/one-player-session.js';
import { TwoPlayerSession } from './session/two-player-session.js';
import { Demo } from './lobby/demo.js';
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

/** Where the sound of a game without a host goes. */
const NO_OUTPUT: SoundOutput = {
  playTone: () => undefined,
  playNoise: () => undefined,
  silence: () => undefined,
};

/** The street a game starts on unless the menu says otherwise, and the one the demo plays. */
const FIRST_STREET = 1;

/** Switches the sound off and on. */
const SOUND_KEY = 'F1';
/** Switches the music off and on. */
const MUSIC_KEY = 'F2';

/** The keyboard of a game without a host: nobody presses a key. */
const NO_KEYS: Keyboard = {
  heldButtons: () => new Set<Button>(),
  nextKey: () => undefined,
};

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

/**
 * The game: its parts (the session, the actors and their slots, the street, the screen with its HUD
 * and text, the sound, the keyboard) and the loop that runs the title, the menu, the stages and the
 * demo on the host's environment (clock, speaker, picture, waits). A game built without an
 * environment holds its parts and can be driven a frame at a time by a test, but cannot run the loop.
 */
export class Game {
  readonly streets: readonly Street[];
  readonly families: readonly ActorFamily[];
  readonly randomInteger: RandomInteger;
  /** The host's keyboard; the game looks at it when it polls. */
  readonly keyboard: Keyboard;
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
  /** Whether the next frame shakes. */
  readonly response = new HitResponse();
  /** The street the screen shows behind everything else, if any. */
  readonly scenery: StreetScenery;
  /** The text the screen shows. */
  readonly screenText: TextLayer;
  /** The picture and its layers: the panel, the street, the text and the actors' sprites. */
  readonly screen: Screen;
  /** The playthrough that is on, or the last one while the menu is up (see `startSession`). */
  private current: Session;
  readonly purse: PurseBonus;
  readonly audio: SoundSystem<GameSound>;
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
  /** What each actor is given with its update: leaving its room, redrawing the lives (see ActorServices). */
  readonly actorServices: ActorServices;
  readonly lobby: Lobby;
  private readonly stagePlay: StagePlay;
  readonly demo: Demo;
  readonly highScoreScreen: HighScoreScreen;
  /** The game's pictures; a game built without them plays but cannot draw. */
  private readonly artwork: GameArtwork | undefined;
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  /** The tick the next frame is due on. */
  private nextFrameTick = 1;

  constructor(
    options: GameOptions = {},
    /** The host the loop runs on: the page, or a test's scripted one. */
    readonly environment?: GameEnvironment,
  ) {
    this.streets = options.streets ?? environment?.streets ?? SHIPPED_STREETS;
    this.families = options.families ?? environment?.families ?? FAMILIES;
    this.randomInteger = options.randomInteger ?? environment?.randomInteger ?? randomInteger;
    this.artwork = options.artwork;
    this.keyboard = environment?.keyboard ?? NO_KEYS;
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
    this.audio = new Synthesizer<GameSound>(environment?.speaker ?? NO_OUTPUT);
    this.audio.enqueue(streetTheme);
    this.demoPlayer = new DemoPlayer(this.randomInteger);
    this.current = this.newDemo();
    this.purse = new PurseBonus(() => this.session.turn);
    const currentStreet = (): Street => this.street;
    const session = (): Session => this.session;

    this.play = {
      get street() {
        return currentStreet();
      },
      award: (points) => this.session.award(points),
    };
    this.controls = {
      // The demo plays itself; a person's buttons are polled from the keyboard.
      get heldByPlayer() {
        return !session().isDemo;
      },
      readButtons: () => this.session.readButtons() ?? this.keyboard.heldButtons(),
    };
    this.hud = new Hud(
      this.withSession({ slots, highScores: this.highScores }),
      font,
      artwork?.hud ?? new Map(),
    );
    // From the back to the front: a sprite is drawn over the text and over the panel.
    this.screen = new Screen(this.camera, [
      ...this.hud.layers,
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
        camera: this.camera,
        motion: this.motion,
        scenery: this.scenery,
        screen: this.screen,
      }),
    );

    if (artwork) {
      checkDrawable(this.families);
    }

    this.actorServices = this.actionFrames.createServices({
      redrawLives: () => this.hud.showActivePlayerLives(),
    });
    this.lobby = new Lobby(this);
    this.stagePlay = new StagePlay(this);
    this.demo = new Demo(this);
    this.highScoreScreen = new HighScoreScreen(this);
  }

  /** The game's pictures: the splash and the title among them. */
  get assets(): GameArtwork {
    if (!this.artwork) {
      throw new Error('This game was built without its pictures');
    }

    return this.artwork;
  }

  /** The playthrough that is on, or the last one while the menu is up. */
  get session(): Session {
    return this.current;
  }

  /** The street being played. */
  get street(): Street {
    return streetById(this.streets, this.session.active.streetId);
  }

  /** A new game of so many players, who start on this street. */
  newGame(players: 1 | 2, streetId = FIRST_STREET): Session {
    const options = this.sessionOptions(streetId);

    return players === 1 ? new OnePlayerSession(options) : new TwoPlayerSession(options);
  }

  /** A new demo. */
  newDemo(): Session {
    return new DemoSession(this.sessionOptions(FIRST_STREET), this.demoPlayer);
  }

  private sessionOptions(streetId: number): SessionOptions {
    return {
      rules: GameParameters.session,
      streetId,
      onExtraLife: () => {
        // It plays over any sound but itself: a second life while it plays does not start it again.
        if (this.audio.playing !== extraLife) {
          this.audio.playEffect(extraLife);
        }
      },
    };
  }

  /**
   * The context an object is built with, plus the session: read from the game each time, because every
   * playthrough has a session of its own.
   */
  private withSession<Context extends object>(
    context: Context,
  ): Context & { readonly session: Session } {
    return Object.defineProperty(context, 'session', {
      get: () => this.current,
      enumerable: true,
    }) as Context & { readonly session: Session };
  }

  /** A game or the demo begins: its session, the grannies' purses, then the panels that show them. */
  startSession(session: Session): void {
    this.current = session;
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

  /** The host the loop runs on; a game built without one cannot run it. */
  get host(): GameEnvironment {
    if (!this.environment) {
      throw new Error('This game was built without a host to run on');
    }

    return this.environment;
  }

  /** Tells the environment's observer (tests and tools; the game never reads it) where the loop is. */
  boundary(boundary: GameBoundary): void {
    this.environment?.onBoundary?.(boundary, this);
  }

  /** Plays the sound up to the clock's tick. */
  serviceSoundTimer(): void {
    const tick = this.host.clock.readTick();

    if (!this.soundTimerActive || this.stopped) {
      this.soundTicks = tick;

      return;
    }

    while (this.soundTicks < tick) {
      this.soundTicks++;
      this.audio.tick();
    }
  }

  /** The last key pressed since the previous poll, if any. The sound and music keys work even when another key followed. */
  pollKey(): string | undefined {
    this.serviceSoundTimer();
    let last: string | undefined;

    for (let key = this.keyboard.nextKey(); key !== undefined; key = this.keyboard.nextKey()) {
      this.switchSound(key);
      last = key;
    }

    if (this.stopped) {
      throw new GameExit();
    }

    return last;
  }

  /** The sound key and the music key switch theirs off and on. */
  private switchSound(key: string): void {
    if (key === SOUND_KEY) {
      this.audio.toggleSound();
    } else if (key === MUSIC_KEY) {
      this.audio.toggleMusic();
    }
  }

  /** Whether the attack button is held. */
  readFire(): boolean {
    return this.keyboard.heldButtons().has('attack');
  }

  stop(): void {
    this.stopped = true;
    this.audio.silence();
  }

  async renderFrame(): Promise<void> {
    if (this.stopped) {
      throw new GameExit();
    }

    this.serviceSoundTimer();
    this.boundary('frame.before');
    const { stage, screen, response } = this;

    stage.update();

    // A requested shake shows the frame shaken once, with its noise burst (or, with the sound off, one
    // tick), then still.
    if (response.takeShake()) {
      this.camera.shakeRows = SHAKE_ROWS;
      screen.draw();
      this.host.present(screen.picture);

      if (this.audio.soundEnabled) {
        this.audio.playNoise(impact);
        await this.host.waitMilliseconds(impact.milliseconds);
      } else {
        await this.waitTick();
      }

      this.camera.shakeRows = 0;
    }

    screen.draw();

    await this.waitUntilFrameIsDue();
    this.session.passClockFrame();
    this.serviceSoundTimer();
    this.host.present(screen.picture);
    this.boundary('frame.after');
  }

  /** Waits for the clock's next tick. */
  async waitTick(): Promise<void> {
    const { clock } = this.host;

    await clock.waitForNextTick(clock.readTick());
  }

  /**
   * Every rule of the game counts frames, so this sets its speed: one frame a tick. A frame that is late
   * is not waited for, so the game catches up; far behind (a paused tab), it goes on from where it is.
   */
  private async waitUntilFrameIsDue(): Promise<void> {
    const tick = this.host.clock.readTick();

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
    this.soundTicks = this.host.clock.readTick();
    this.soundTimerActive = true;
  }

  /** The opening, then for as long as the page wants it: the lobby, and what was chosen there. */
  async run(): Promise<void> {
    await this.lobby.open();

    for (;;) {
      this.startSession(await this.lobby.choose());
      await this.stagePlay.playStages();
    }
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
 * What the host gives a game to run on: its clock, its speaker, its keyboard, where the picture is shown
 * and how it waits. The page's is `BrowserGame` (src/page.ts); a test's is scripted (src/testing.ts). The
 * lobby, the demo and the stage each take the game as a `Pick` of the members they use.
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
/** Thrown to leave the game: the host stopped it. */
export class GameExit extends Error {
  constructor() {
    super('The game was exited');
  }
}
