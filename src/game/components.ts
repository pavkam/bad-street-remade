import { Cast } from './actors/cast.js';
import { type ActorClasses, ActorRoster } from './actors/registry.js';
import type { ActorContext } from './actors/context.js';
import { PurseBonus } from './actors/granny/purse-bonus.js';
import { type ActorFamily, FAMILIES } from './actors/families.js';
import type { ActorSpawn } from './actors/entry.js';
import { GameInput, GameKeyboard } from './input.js';
import { CueBook } from './audio/cue-book.js';
import { ScorePlayer } from './audio/score-player.js';
import { INITIAL_POSE } from './actors/sheets.js';
import { EntityPool } from './entities/pool.js';
import { ActorSpawner } from './actors/spawner.js';
import { ActorScheduler } from './actors/scheduler.js';
import { EntityGeometry } from './entities/geometry.js';
import { EntityMotion } from './entities/motion.js';
import { StreetCamera } from './streets/street-camera.js';
import { StageDirector } from './streets/stage.js';
import { HitResponse } from './entities/hit-response.js';
import { StreetRun } from './streets/street-run.js';
import { Renderer, TextLayer } from './rendering/renderer.js';
import { StatusPanel } from './rendering/status-panel.js';
import { SpriteLayer } from './rendering/sprites.js';
import { StreetScenery } from './rendering/panorama.js';
import { HudShown } from './ui/hud-shown.js';
import { GameHud } from './ui/hud.js';
import { PlayerSession, type SessionMode } from './players.js';
import { PlayerScore } from './score.js';
import { DemoPlayer } from './lobby/demo.js';
import { HighScores } from './lobby/high-scores.js';
import { GameTiming } from './clock.js';
import { type GameArtwork, spritesWithPictures } from '../resources.js';
import type { Street } from './streets/street.js';
import { ORIGINAL_STREETS } from '../scenarios/original-streets.js';

/** A source of random numbers: an integer from 0 up to, not including, `exclusiveMaximum`. */
export type RandomInteger = (exclusiveMaximum: number) => number;

/** The browser's random numbers: what a game draws from unless it is given a source. */
export function randomInteger(exclusiveMaximum: number): number {
  if (!Number.isSafeInteger(exclusiveMaximum) || exclusiveMaximum <= 0) {
    throw new RangeError('Random bounds must be positive safe integers');
  }

  // eslint-disable-next-line no-restricted-properties -- the one place the game's numbers come from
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
  private readonly actorClasses: ActorClasses;
  /** The spawn presets of the game's families, by preset name. */
  readonly spawns: Readonly<Record<string, ActorSpawn>>;
  readonly keyboard: GameKeyboard;
  readonly score: PlayerScore;
  readonly motion: EntityMotion;
  readonly geometry: EntityGeometry;
  /** The tables the actor families make, and the values actors of a kind share; see Cast. */
  readonly cast: Cast;
  readonly actors: ActorRoster;
  /** What actors may use of the game; see ActorContext. */
  readonly actorContext: ActorContext;
  readonly actionFrames: ActorScheduler;
  readonly spawner: ActorSpawner;
  readonly entities: EntityPool;
  readonly camera = new StreetCamera();
  /** The run along the street: entering it, its update each frame, its end. */
  readonly streetRun: StreetRun;
  /** Whether the next frame shakes. */
  readonly response = new HitResponse();
  /** What the status panel shows. */
  readonly hudShown = new HudShown();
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
  readonly hud: GameHud;
  readonly stage: StageDirector;
  readonly timing = new GameTiming();
  readonly highScores: HighScores;
  constructor(options: GameOptions = {}) {
    this.streets = options.streets ?? ORIGINAL_STREETS;
    this.families = options.families ?? FAMILIES;
    this.randomInteger = options.randomInteger ?? randomInteger;
    const entities = new EntityPool(INITIAL_POSE);

    this.entities = entities;
    this.cast = new Cast(this.families);
    this.spawns = this.cast.spawns;
    this.actorClasses = this.cast.actorClasses;
    const { artwork } = options;
    const glyphs = artwork?.glyphs ?? [];

    this.scenery = new StreetScenery(artwork?.panoramas, this.camera);
    this.screenText = new TextLayer(glyphs);
    // From the back to the front: a sprite is drawn over the text and over the panel.
    this.renderer = new Renderer([
      new StatusPanel(this.hudShown, { glyphs, hud: artwork?.hud ?? new Map() }),
      this.scenery,
      this.screenText,
      new SpriteLayer(entities, spritesWithPictures(artwork?.sprites ?? new Map(), this.families)),
    ]);
    // The session's own parts: each takes only what it uses, built in dependency order.
    this.audio = new ScorePlayer(new CueBook(this.cast.sounds.cues, this.cast.sounds.instruments));
    this.input = new GameInput();
    this.demoPlayer = new DemoPlayer(this.randomInteger);
    this.keyboard = new GameKeyboard({ input: this.input, audio: this.audio });
    this.session = new PlayerSession({ streets: this.streets });
    this.purse = new PurseBonus(() => this.session.activePlayerOrdinal);
    this.score = new PlayerScore({ session: this.session, audio: this.audio });
    this.highScores = new HighScores({
      session: this.session,
      input: this.input,
      screenText: this.screenText,
    });
    this.hud = new GameHud({
      session: this.session,
      entities,
      hudShown: this.hudShown,
      screenText: this.screenText,
      highScores: this.highScores,
    });
    // The actors and what they draw on, then the context they are made with. An actor reaches the
    // other actors through its context, which holds the roster, so the roster gets the context last:
    // the one cycle that is real.
    this.actors = new ActorRoster({ entities, actorClasses: this.actorClasses });
    this.geometry = new EntityGeometry(entities, this.actors);
    this.spawner = new ActorSpawner(entities, this.actors, this.cast.roles, this.spawns);
    this.actionFrames = new ActorScheduler({
      actors: this.actors,
      entities,
      spawner: this.spawner,
      session: this.session,
    });
    this.actorContext = {
      roles: this.cast.roles,
      sheets: this.cast.sheets,
      interactions: this.cast.interactions,
      entities,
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
    this.motion = new EntityMotion(this.entities, this.geometry, this.response);
    this.stage = new StageDirector({
      entities: this.entities,
      streets: this.streets,
      session: this.session,
      encounters: {
        camera: this.camera,
        entities: this.entities,
        spawner: this.spawner,
        session: this.session,
        spawns: this.spawns,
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
    for (const entity of this.entities.allSlots()) {
      this.entities.free(entity);
    }

    this.camera.atRest();
    this.stage.encounter.resumeScrolling();
    this.scenery.leave();
    this.screenText.clear();
  }
}
