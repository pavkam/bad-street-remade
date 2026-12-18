import { Playfield } from '../streets/playfield/playfield.js';
import {
  type FlowStep,
  type GameArtwork,
  type GameBoundary,
  type GameEnvironment,
  type GameOptions,
  LEAVE_KEY,
  MUSIC_KEY,
  SOUND_KEY,
} from './index.js';
import { Keyboard } from './keyboard.js';
import { ok, type RandomInteger, randomInteger } from '../utils.js';
import { Compositor } from '../rendering/compositor.js';
import { PICTURE_SIZE } from '../rendering/index.js';
import { TextScreen } from '../lobby/text-screen.js';
import { StreetScenery } from '../streets/street-scenery.js';
import { FAMILIES, spritesWithPictures } from '../units/families.js';
import { StageDirector } from '../streets/stage-director.js';
import { type Street, streetById } from '../streets/street.js';
import { GameParameters } from '../parameters.js';
import { Cast } from '../units/cast.js';
import { checkDrawable, checkFamilies } from '../units/family-checks.js';
import type { UnitRoster } from '../streets/playfield/roster.js';
import type { UnitContext, UnitPlay } from '../units/index.js';
import { ButtonOrders } from '../streets/player-orders.js';
import { SoundPriority } from '../units/sound-priority.js';
import { PurseBonus } from '../units/enemies/granny.js';
import { NO_OUTPUT, type SoundSystem } from '../audio/index.js';
import { synthesizer } from '../audio/synthesizer.js';
import { INITIAL_POSE } from '../units/player/poses.js';
import type { Slots } from '../streets/playfield/slots.js';
import { extraLife, impact, streetTheme } from '../sounds/index.js';
import { Camera } from '../streets/camera.js';
import { StreetShake } from '../streets/shake.js';
import { Hud } from '../hud/hud.js';
import { UnitLayer } from '../streets/playfield/unit-layer.js';
import type { Session, SessionOptions } from '../session/index.js';
import { DemoSession } from '../session/demo-session.js';
import { OnePlayerSession } from '../session/one-player-session.js';
import { TwoPlayerSession } from '../session/two-player-session.js';
import { DemoPlayer } from '../session/demo-player.js';
import { Demo } from '../lobby/demo.js';
import { HighScoreScreen } from '../lobby/high-score-screen.js';
import { HighScoreTable } from '../lobby/high-score-table.js';
import { SHIPPED_STREETS } from '../streets/shipped-streets.js';
import { StagePlay } from '../streets/stage-play.js';
import { Lobby } from '../lobby/lobby.js';

/** The demo and new players start here unless the menu selects another street. */
const FIRST_STREET = 1;

/**
 * The game: its parts (the session, the units and their slots, the street, the screen with its HUD
 * and text, the sound, the keyboard) and the loop that runs the title, the menu, the stages and the
 * demo on the host's environment (clock, speaker, picture, waits). A game built without an
 * environment lets a test exercise individual components without running the loop.
 */
export class Game {
  readonly streets: readonly Street[];
  readonly randomInteger: RandomInteger;
  readonly keyboard = new Keyboard();
  /** The street while it is played: who stands where, who may enter, and how everyone moves. */
  readonly playfield: Playfield;
  /** The tables the unit families make, and the values units of a kind share; see Cast. */
  readonly cast: Cast;
  /** The units in the street, by place. */
  readonly units: UnitRoster;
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
  /** Last tick played, or undefined before the title music starts and after stop(). */
  private soundTick: number | undefined;
  /** Tick when the next frame is due. */
  private nextFrameTick = 1;
  private stopRequested = false;

  /** Explicit options take precedence over the defaults supplied by the host. */
  constructor(
    options: GameOptions = {},
    /** The host the loop runs on: the page, or a test's scripted one. */
    readonly environment?: GameEnvironment,
  ) {
    const { artwork, font = noFont } = options;
    const families = options.families ?? environment?.families ?? FAMILIES;

    this.streets = options.streets ?? environment?.streets ?? SHIPPED_STREETS;
    this.randomInteger = options.randomInteger ?? environment?.randomInteger ?? randomInteger;
    this.artwork = artwork;
    checkFamilies(families);
    this.cast = new Cast(families);
    this.playfield = new Playfield({
      startingPose: INITIAL_POSE,
      kinds: this.cast,
      street: () => this.street,
      shake: this.response,
      redrawLives: () => {
        this.hud.showActivePlayerLives();
      },
    });

    this.slots = this.playfield.slots;
    this.units = this.playfield.units;

    this.scenery = new StreetScenery(artwork?.panoramas, this.camera);
    this.screenText = new TextScreen(font);
    this.audio = synthesizer(environment?.speaker ?? NO_OUTPUT);
    this.audio.enqueue(streetTheme);
    this.demoPlayer = new DemoPlayer(this.randomInteger);
    this.current = this.newDemo();
    this.purse = new PurseBonus(() => this.session.turn);

    this.hud = new Hud(this, {
      font,
      pictures: artwork?.hud ?? new Map(),
    });
    // From the back to the front: a sprite is drawn over the text and over the panel.
    this.screen = new Compositor(PICTURE_SIZE, [
      this.hud,
      this.scenery,
      this.screenText,
      new UnitLayer(
        this.slots,
        spritesWithPictures(artwork?.sprites ?? new Map(), families),
        this.camera,
      ),
    ]);
    // The roster must exist before its units can use it to find one another.
    this.units.supply(unitContext(this));
    const currentSession = (): Session => this.session;

    this.stage = new StageDirector({
      playfield: this.playfield,
      streets: this.streets,
      spawns: this.cast.spawns,
      camera: this.camera,
      scenery: this.scenery,
      get session() {
        return currentSession();
      },
    });

    if (artwork) {
      checkDrawable(families);
    }

    this.lobby = new Lobby(this);
    this.stagePlay = new StagePlay(this);
    this.demo = new Demo(this);
    this.highScoreScreen = new HighScoreScreen(this);
  }

  /** The game's pictures: the splash and the title among them. */
  get assets(): GameArtwork {
    ok(this.artwork, 'This game was built without its pictures');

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

  /** Create a playthrough. The menu chooses it before startSession makes it active. */
  newGame(players: 1 | 2, streetId = FIRST_STREET): Session {
    const options = this.sessionOptions(streetId);

    return players === 1 ? new OnePlayerSession(options) : new TwoPlayerSession(options);
  }

  /** Each demo gets a fresh session but keeps the same player's gestures. */
  newDemo(): Session {
    return new DemoSession(this.sessionOptions(FIRST_STREET), this.demoPlayer);
  }

  private sessionOptions(streetId: number): SessionOptions {
    return {
      rules: GameParameters.session,
      streetId,
      onExtraLife: () => {
        // A second life earned while its cue plays must not restart it.
        if (this.audio.playing !== extraLife) {
          this.audio.playMusic();
          this.audio.play(extraLife, SoundPriority.award, 'the player earns a life');
        }
      },
    };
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
    ok(this.environment, 'This game was built without a host to run on');

    return this.environment;
  }

  /** Tells the environment's observer (tests and tools; the game never reads it) where the loop is. */
  boundary(boundary: GameBoundary): void {
    this.environment?.onBoundary?.(boundary, this);
  }

  /** Start at the current tick so the opening splash adds no sound steps. */
  startSoundTimer(): void {
    this.soundTick = this.host.clock.readTick();
  }

  /** Play each elapsed tick once, whether the page timer, a key poll or a frame gets here first. */
  serviceSoundTimer(): void {
    const tick = this.host.clock.readTick();

    while (this.soundTick !== undefined && this.soundTick < tick) {
      this.soundTick++;
      this.audio.tick();
    }
  }

  /** The last key pressed since the previous poll, if any. */
  pollKey(): string | undefined {
    if (this.isStopped()) {
      return undefined;
    }

    this.serviceSoundTimer();
    let last: string | undefined;

    // Apply every hotkey in order, even when a later press supplies the result of this poll.
    for (let key = this.keyboard.nextKey(); key !== undefined; key = this.keyboard.nextKey()) {
      if (key === SOUND_KEY) {
        this.audio.toggleSound();
      } else if (key === MUSIC_KEY) {
        this.audio.toggleMusic();
      }

      last = key;
    }

    return last;
  }

  /** Whether the attack button is held. */
  readFire(): boolean {
    return this.keyboard.heldButtons().has('attack');
  }

  /** A stopped game never resumes. Restart creates a new Game. */
  isStopped(): boolean {
    return this.stopRequested;
  }

  /** Silence the game immediately. The active loop returns when its current wait ends. */
  stop(): void {
    if (this.isStopped()) {
      return;
    }

    this.stopRequested = true;
    this.soundTick = undefined;
    this.audio.silence();
  }

  /** Update the street, draw any shake, then present the still frame when it is due. */
  async renderFrame(): Promise<void> {
    if (this.isStopped()) {
      return;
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

      if (this.isStopped()) {
        return;
      }
    }

    screen.compose();

    await this.waitUntilFrameIsDue();

    if (this.isStopped()) {
      return;
    }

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

  /** Catch up late frames, but discard the backlog after a long pause. */
  private async waitUntilFrameIsDue(): Promise<void> {
    const tick = this.host.clock.readTick();

    if (tick < this.nextFrameTick) {
      await this.waitTick();
    } else if (tick - this.nextFrameTick >= GameParameters.clock.maxFramesBehind) {
      this.nextFrameTick = tick;
    }

    this.nextFrameTick++;
  }

  /** Return control to the outer loop on the leave key or a host stop. */
  async waitFrames(frames: number): Promise<FlowStep> {
    for (let left = frames; left > 0; left--) {
      if (this.pollKey() === LEAVE_KEY) {
        return 'to-menu';
      }

      await this.renderFrame();

      if (this.isStopped()) {
        return 'to-menu';
      }
    }

    return 'continue';
  }

  /** Run the opening, menu and stages until the host calls stop(). */
  async run(): Promise<void> {
    if (this.isStopped()) {
      return;
    }

    await this.lobby.open();

    while (!this.isStopped()) {
      const session = await this.lobby.choose();

      if (!session || this.isStopped()) {
        return;
      }

      this.startSession(session);
      await this.stagePlay.playStages();
    }
  }
}

/** Units read the current street and controls through these hooks across session changes. */
function unitContext(game: Game): UnitContext {
  const { slots, units, spawner, geometry } = game.playfield;

  const play: UnitPlay = {
    get street() {
      return game.street;
    },
    award: (points) => game.session.award(points),
    onHit: (attacker, target) => {
      if (attacker === slots.player) {
        game.hud.gauges.opponent = target;
      }
    },
  };
  const orders = new ButtonOrders(
    {
      // The demo plays itself; a person's buttons are polled from the keyboard.
      get heldByPlayer() {
        return !game.session.isDemo;
      },
      readButtons: () => game.session.readButtons() ?? game.keyboard.heldButtons(),
    },
    () => game.street,
  );

  return {
    roles: game.cast.roles,
    sheets: game.cast.sheets,
    spawns: game.cast.spawns,
    slots,
    shared: game.cast.shared,
    units,
    spawner,
    geometry,
    rules: GameParameters,
    audio: game.audio,
    purse: game.purse,
    play,
    orders,
    response: game.response,
    randomInteger: game.randomInteger,
  };
}

function noFont(): never {
  throw new Error('Drawing text requires a font');
}
