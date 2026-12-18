import { gaugeOccupantOf, occupantOf } from '../spike.js';
import { Playfield } from '../streets/playfield/playfield.js';
import { CombatEngine } from '../combat/engine.js';
import type { FlowStep, GameBoundary, GameEnvironment, GameOptions } from './index.js';
import { GameExit } from './game-exit.js';
import { FramePacer } from './frame-pacer.js';
import { KeyReader } from './key-reader.js';
import { LEAVE_KEY } from './keys.js';
import { SessionMaker } from './session-maker.js';
import { SoundTimer } from './sound-timer.js';
import { type RandomInteger, randomInteger } from '../utils.js';
import { Compositor } from '../rendering/compositor.js';
import type { GameArtwork } from '../artwork/index.js';
import { GameFont } from '../artwork/game-font.js';
import { PICTURE_SIZE } from '../artwork/picture-size.js';
import { TextScreen } from '../lobby/text-screen.js';
import { StreetScenery } from '../streets/street-scenery.js';
import { FAMILIES, spritesWithPictures, type UnitFamily } from '../units/families.js';
import { StageDirector } from '../streets/stage-director.js';
import { type Street, streetById } from '../streets/street.js';
import { GameParameters } from '../parameters.js';
import type { Keyboard } from '../keyboard/index.js';
import { NO_KEYS } from '../keyboard/no-keys.js';
import { Cast } from '../units/cast.js';
import { checkDrawable, checkFamilies } from '../units/family-checks.js';
import type { UnitRoster } from '../streets/playfield/roster.js';
import type { UnitContext, UnitPlay } from '../units/index.js';
import { ButtonOrders } from '../streets/player-orders.js';
import type { PlayerOrders } from '../units/player/index.js';
import { PurseBonus } from '../units/enemies/granny.js';
import type { SoundSystem } from '../audio/index.js';
import { NO_OUTPUT } from '../audio/no-output.js';
import { Synthesizer } from '../audio/synthesizer.js';
import { INITIAL_POSE } from '../units/player/poses.js';
import type { Slots } from '../streets/playfield/slots.js';
import { impact, streetTheme } from '../sounds/index.js';
import { Camera } from '../streets/camera.js';
import { StreetShake } from '../streets/shake.js';
import { Hud } from '../hud/hud.js';
import { UnitLayer } from '../streets/playfield/unit-layer.js';
import type { Session } from '../session/index.js';
import { DemoPlayer } from '../session/demo-player.js';
import { Demo } from '../lobby/demo.js';
import { HighScoreScreen } from '../lobby/high-score-screen.js';
import { HighScoreTable } from '../lobby/high-score-table.js';
import { SHIPPED_STREETS } from '../streets/shipped-streets.js';
import { StagePlay } from '../streets/stage-play.js';
import { Lobby } from '../lobby/lobby.js';

/**
 * The game: its parts (the session, the units and their slots, the street, the screen with its HUD
 * and text, the sound, the keyboard) and the loop that runs the title, the menu, the stages and the
 * demo on the host's environment (clock, speaker, picture, waits). A game built without an
 * environment holds its parts and can be driven a frame at a time by a test, but cannot run the loop.
 */
export class Game {
  readonly streets: readonly Street[];
  readonly families: readonly UnitFamily[];
  readonly randomInteger: RandomInteger;
  /** The host's keyboard; the game looks at it when it polls. */
  readonly keyboard: Keyboard;
  /** The street while it is played: who stands where, who may enter, and how everyone moves. */
  readonly playfield: Playfield;
  /** How the units fight each other. */
  readonly combat: CombatEngine;
  /** The tables the unit families make, and the values units of a kind share; see Cast. */
  readonly cast: Cast;
  /** The units in the street, by place. */
  readonly units: UnitRoster;
  /** What units may use of the game; see UnitContext. */
  readonly unitContext: UnitContext;
  /** The five places of the playfield. */
  readonly slots: Slots;
  readonly camera = new Camera();
  /** Whether the next frame shakes. */
  readonly response = new StreetShake();
  /** The street the screen shows behind everything else, if any. */
  readonly scenery: StreetScenery;
  /** The text the screen shows. */
  readonly screenText: TextScreen;
  /** The picture and its layers: the panel, the street, the text and the units' sprites. */
  readonly screen: Compositor;
  /** The playthrough that is on, or the last one while the menu is up (see `startSession`). */
  private current: Session;
  readonly purse: PurseBonus;
  readonly audio: SoundSystem;
  /** Holds the buttons in the demo; its gestures go on from one demo to the next. */
  readonly demoPlayer: DemoPlayer;
  /** What the units read of the game being played. */
  private readonly play: UnitPlay;
  /** What the player is asked to do, by the buttons of the keyboard or of the demo. */
  private readonly orders: PlayerOrders;
  /** What the status panel shows. */
  readonly hud: Hud;
  readonly stage: StageDirector;
  readonly highScores = new HighScoreTable();
  readonly lobby: Lobby;
  private readonly stagePlay: StagePlay;
  readonly demo: Demo;
  readonly highScoreScreen: HighScoreScreen;
  /** The game's pictures; a game built without them plays but cannot draw. */
  private readonly artwork: GameArtwork | undefined;
  private readonly soundTimer: SoundTimer;
  private readonly pacer = new FramePacer(() => this.host.clock);
  private readonly keys: KeyReader;
  private readonly sessions: SessionMaker;
  private stopped = false;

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
    checkFamilies(this.families);
    this.cast = new Cast(this.families);
    this.playfield = new Playfield({
      startingPose: INITIAL_POSE,
      kinds: this.cast,
      street: () => this.street,
      shake: this.response,
      redrawLives: () => {
        this.hud.showActivePlayerLives();
      },
    });
    const { slots, units, spawner, geometry } = this.playfield;

    this.slots = slots;
    this.units = units;
    const { artwork } = options;
    const glyphs = artwork?.glyphs ?? [];

    this.scenery = new StreetScenery(artwork?.panoramas, this.camera);
    const font = new GameFont(glyphs);

    this.screenText = new TextScreen(font);
    // The session's own parts: each takes only what it uses, built in dependency order.
    this.audio = new Synthesizer(environment?.speaker ?? NO_OUTPUT);
    this.audio.enqueue(streetTheme);
    this.soundTimer = new SoundTimer(this.audio, () => this.host.clock);
    this.keys = new KeyReader(() => this.keyboard, this.audio);
    this.demoPlayer = new DemoPlayer(this.randomInteger);
    this.sessions = new SessionMaker(this.audio, this.demoPlayer);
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
    this.orders = new ButtonOrders(
      {
        // The demo plays itself; a person's buttons are polled from the keyboard.
        get heldByPlayer() {
          return !session().isDemo;
        },
        readButtons: () => this.session.readButtons() ?? this.keyboard.heldButtons(),
      },
      currentStreet,
    );
    this.hud = new Hud(this.withSession({ slots, highScores: this.highScores }), {
      font,
      pictures: artwork?.hud ?? new Map(),
    });
    // From the back to the front: a sprite is drawn over the text and over the panel.
    this.screen = new Compositor(PICTURE_SIZE, [
      this.hud,
      this.scenery,
      this.screenText,
      new UnitLayer(
        slots,
        spritesWithPictures(artwork?.sprites ?? new Map(), this.families),
        this.camera,
      ),
    ]);
    this.combat = new CombatEngine({
      slots,
      unitIn: (slot) => units.of(slot),
      onStruck: (struck) => {
        this.hud.gauges.opponent = struck;
        gaugeOccupantOf.set(this.hud.gauges, occupantOf.get(struck));
      },
    });
    // A unit reaches the other units through its context, which holds the roster, so the roster gets
    // the context last: the one cycle that is real.
    this.unitContext = this.withSession({
      roles: this.cast.roles,
      sheets: this.cast.sheets,
      spawns: this.cast.spawns,
      slots,
      shared: this.cast.shared,
      units,
      spawner,
      geometry,
      combat: this.combat,
      rules: GameParameters,
      audio: this.audio,
      purse: this.purse,
      play: this.play,
      orders: this.orders,
      response: this.response,
      randomInteger: this.randomInteger,
    });
    units.supply(this.unitContext);
    this.stage = new StageDirector(
      this.withSession({
        playfield: this.playfield,
        streets: this.streets,
        encounters: this.withSession({
          camera: this.camera,
          playfield: this.playfield,
          spawns: this.cast.spawns,
        }),
        camera: this.camera,
        scenery: this.scenery,
      }),
    );

    if (artwork) {
      checkDrawable(this.families);
    }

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

  /** A new game of so many players, who start on this street (the first, unless the menu says otherwise). */
  newGame(players: 1 | 2, streetId?: number): Session {
    return this.sessions.newGame(players, streetId);
  }

  /** A new demo. */
  newDemo(): Session {
    return this.sessions.newDemo();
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
   * Begins an empty screen: no units, no street, and the camera at rest at the street's start
   * with its scroll released. The status panel keeps what it shows.
   */
  beginScreen(): void {
    this.playfield.empty();
    this.camera.atRest();
    this.stage.encounter.resumeScrolling();
    this.scenery.leave();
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
    this.soundTimer.service();
  }

  /** The last key pressed since the previous poll, if any. */
  pollKey(): string | undefined {
    this.serviceSoundTimer();
    const key = this.keys.takeLast();

    if (this.stopped) {
      throw new GameExit();
    }

    return key;
  }

  /** Whether the attack button is held. */
  readFire(): boolean {
    return this.keys.attackHeld();
  }

  /** Ends the game: it is silent at once, and its loop leaves at its next poll or frame. */
  stop(): void {
    this.stopped = true;
    this.soundTimer.stop();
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
      this.camera.shaken = true;
      this.host.present(screen.compose());

      if (this.audio.soundEnabled) {
        this.audio.playNoise(impact);
        await this.host.waitMilliseconds(impact.milliseconds);
      } else {
        await this.waitTick();
      }

      this.camera.shaken = false;
    }

    screen.compose();

    await this.pacer.waitUntilFrameIsDue();
    this.session.passClockFrame();
    this.serviceSoundTimer();
    this.host.present(screen.picture);
    this.boundary('frame.after');
  }

  /** Waits for the clock's next tick. */
  async waitTick(): Promise<void> {
    await this.pacer.waitTick();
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
    this.soundTimer.start();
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
