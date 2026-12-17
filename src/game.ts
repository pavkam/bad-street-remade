import built from 'badstr:artwork';
import {
  type Bitmap,
  type BuiltPictures,
  type PictureEntry,
  pictureOf,
} from './rendering/drawing.js';
import { type GameArtwork, Renderer, TextLayer } from './rendering/renderer.js';
import { Panorama, StreetScenery } from './rendering/panorama.js';
import { type ActorFamily, FAMILIES, spritesWithPictures } from './actors/families.js';
import type { Street } from './streets/street.js';
import { BadstrGame, type GameClock, type GameEnvironment, GameExit } from './controller.js';
import { GameParameters } from './parameters.js';
import { WebAudioSpeaker } from './audio/web-audio-speaker.js';
import { CanvasPresenter } from './canvas-presenter.js';
import { GameInput, GameKeyboard, NAMED_KEYS } from './keyboard.js';
import { Cast } from './actors/cast.js';
import { checkFamilies } from './actors/family-checks.js';
import { ActorRoster, ActorScheduler } from './actors/roster.js';
import type { ActorContext } from './actors/context.js';
import { PurseBonus } from './actors/granny.js';
import { CueBook } from './audio/cue-book.js';
import { ScorePlayer } from './audio/score-player.js';
import { INITIAL_POSE } from './actors/player/poses.js';
import { Slots } from './actors/slots.js';
import { ActorSpawner } from './actors/spawner.js';
import { Geometry } from './actors/geometry.js';
import { SlotMotion } from './actors/motion.js';
import { StreetCamera } from './streets/street-camera.js';
import { StageDirector } from './streets/stage.js';
import { HitResponse } from './actors/hit-response.js';
import { StreetRun } from './streets/street-run.js';
import { GameHud, StatusPanel } from './hud/hud.js';
import { SpriteLayer } from './rendering/sprites.js';
import { PlayerSession, type SessionMode } from './players.js';
import { PlayerScore } from './score.js';
import { DemoPlayer } from './lobby/demo.js';
import { HighScoreTable } from './lobby/high-scores.js';
import { ORIGINAL_STREETS } from './streets/original-streets.js';

/** A source of random numbers: an integer from 0 up to, not including, `exclusiveMaximum`. */
export type RandomInteger = (exclusiveMaximum: number) => number;

/** The browser's random numbers: what a game draws from unless it is given a source. */
export function randomInteger(exclusiveMaximum: number): number {
  if (!Number.isSafeInteger(exclusiveMaximum) || exclusiveMaximum <= 0) {
    throw new RangeError('Random bounds must be positive safe integers');
  }

  return Math.floor(Math.random() * exclusiveMaximum);
}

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
  readonly score: PlayerScore;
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
  readonly camera = new StreetCamera();
  /** The run along the street: entering it, its update each frame, its end. */
  readonly streetRun: StreetRun;
  /** Whether the next frame shakes. */
  readonly response = new HitResponse();
  /** The street the screen shows behind everything else, if any. */
  readonly scenery: StreetScenery;
  /** The text the screen shows. */
  readonly screenText: TextLayer;
  /** Draws the picture: the layers above and the actors' sprites. */
  readonly renderer: Renderer;
  readonly session: PlayerSession;
  readonly purse: PurseBonus;
  readonly audio: ScorePlayer;
  readonly input: GameInput;
  /** Holds the buttons in the demo; its gestures go on from one demo to the next. */
  readonly demoPlayer: DemoPlayer;
  /** What the status panel shows. */
  readonly hud: GameHud;
  readonly stage: StageDirector;
  readonly highScores = new HighScoreTable();
  constructor(options: GameOptions = {}) {
    this.streets = options.streets ?? ORIGINAL_STREETS;
    this.families = options.families ?? FAMILIES;
    this.randomInteger = options.randomInteger ?? randomInteger;
    const slots = new Slots(INITIAL_POSE);

    this.slots = slots;
    checkFamilies(this.families);
    this.cast = new Cast(this.families);
    const { artwork } = options;
    const glyphs = artwork?.glyphs ?? [];

    this.scenery = new StreetScenery(artwork?.panoramas, this.camera);
    this.screenText = new TextLayer(glyphs);
    // The session's own parts: each takes only what it uses, built in dependency order.
    this.audio = new ScorePlayer(new CueBook(this.cast.sounds.cues, this.cast.sounds.instruments));
    this.input = new GameInput();
    this.demoPlayer = new DemoPlayer(this.randomInteger);
    this.keyboard = new GameKeyboard({ input: this.input, audio: this.audio });
    this.session = new PlayerSession({ streets: this.streets });
    this.purse = new PurseBonus(() => this.session.turn);
    this.score = new PlayerScore({ session: this.session, audio: this.audio });
    this.hud = new GameHud({
      session: this.session,
      slots,
      highScores: this.highScores,
    });
    // From the back to the front: a sprite is drawn over the text and over the panel.
    this.renderer = new Renderer([
      new StatusPanel(this.hud, { glyphs, hud: artwork?.hud ?? new Map() }),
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
    this.actionFrames = new ActorScheduler({
      actors: this.actors,
      slots,
      spawner: this.spawner,
      session: this.session,
    });
    this.actorContext = {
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
      score: this.score,
      session: this.session,
      purse: this.purse,
      input: this.input,
      demoPlayer: this.demoPlayer,
      hud: this.hud,
      response: this.response,
      randomInteger: this.randomInteger,
    };
    this.actors.supply(this.actorContext);
    this.motion = new SlotMotion(this.slots, this.geometry, this.response);
    this.stage = new StageDirector({
      slots: this.slots,
      streets: this.streets,
      session: this.session,
      encounters: {
        camera: this.camera,
        slots: this.slots,
        spawner: this.spawner,
        session: this.session,
        spawns: this.cast.spawns,
      },
    });
    this.streetRun = new StreetRun({
      camera: this.camera,
      motion: this.motion,
      scenery: this.scenery,
      session: this.session,
      stage: this.stage,
    });
  }

  /** A game or the demo begins: the players, the grannies' purses, then the panels that show them. */
  startGame(mode: SessionMode): void {
    this.session.startGame(mode);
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
