import { Cast } from './actors/cast.js';
import { type ActorClasses, ActorRoster } from './actors/registry.js';
import type { ActorContext } from './actors/context.js';
import type { PurseBonus } from './actors/granny/purse-bonus.js';
import { type ActorFamily, FAMILIES } from './actors/families.js';
import type { ActorSpawn } from './entities/entry.js';
import { GameInput } from './input/controls.js';
import { CueBook } from './audio/cue-book.js';
import { ScorePlayer } from './audio/score-player.js';
import { INITIAL_POSE } from './actors/sheets.js';
import { EntityPool } from './entities/pool.js';
import { ActorSpawner } from './actors/spawner.js';
import { ActorScheduler } from './actors/scheduler.js';
import { EntityGeometry } from './entities/geometry.js';
import { EntityMotion } from './entities/motion.js';
import { EntityFrames } from './entities/frames.js';
import { StreetCamera } from './world/street-camera.js';
import { StageDirector } from './world/stage.js';
import { BackgroundWorld } from './rendering/scene/background.js';
import { SceneRenderer } from './rendering/scene/renderer.js';
import { SceneFrames } from './rendering/scene/frame.js';
import { Match } from './session/match.js';
import type { GameHud } from './session/hud.js';
import type { PlayerSession } from './session/players.js';
import type { PlayerScore } from './session/score.js';
import type { HighScores } from './session/high-scores.js';
import { type RandomInteger, randomInteger as sampleRandomInteger } from './random.js';
import { GameKeyboard } from './input/keyboard.js';
import { GameTiming } from './clock.js';
import { SpriteRenderer } from './rendering/sprites/renderer.js';
import type { Panoramas } from './rendering/scene/panorama.js';
import type { Street } from './streets/street.js';
import { ORIGINAL_STREETS } from '../scenarios/original-streets.js';

/** What a game is built from: its streets and its families of actors, its pictures and its random numbers. */
export interface GameOptions {
  /** The playable streets; the original ten by default. */
  readonly streets?: readonly Street[] | undefined;
  /** The families of actors, which bring their kinds, spawns and hits; the original's by default. */
  readonly families?: readonly ActorFamily[] | undefined;
  /** The street pictures (`GameArtwork.panoramas`); a game without them plays but shows no street. */
  readonly panoramas?: Panoramas | undefined;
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
  readonly spriteRenderer: SpriteRenderer;
  readonly keyboard: GameKeyboard;
  readonly score: PlayerScore;
  readonly scene: SceneFrames;
  readonly frames: EntityFrames;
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
  readonly background: BackgroundWorld;
  readonly renderer: SceneRenderer;
  /** The players, score, purse, high scores and HUD; see Match. */
  readonly match: Match;
  readonly session: PlayerSession;
  readonly purse: PurseBonus;
  readonly audio: ScorePlayer;
  readonly input: GameInput;
  readonly hud: GameHud;
  readonly stage: StageDirector;
  readonly timing = new GameTiming();
  readonly highScores: HighScores;
  constructor(options: GameOptions = {}) {
    this.streets = options.streets ?? ORIGINAL_STREETS;
    this.families = options.families ?? FAMILIES;
    this.randomInteger = options.randomInteger ?? sampleRandomInteger;
    const entities = new EntityPool(INITIAL_POSE);

    // The scene renderer draws through the sprite painter, which holds it in turn, so the painter
    // arrives as a getter once it exists.
    const spriteRenderer = (): SpriteRenderer => this.spriteRenderer;

    this.renderer = new SceneRenderer({
      camera: this.camera,
      entities,
      get spriteRenderer(): SpriteRenderer {
        return spriteRenderer();
      },
    });
    this.spriteRenderer = new SpriteRenderer();
    this.entities = entities;
    this.cast = new Cast(this.families);
    this.spawns = this.cast.spawns;
    this.actorClasses = this.cast.actorClasses;
    // The session's own parts: each takes only what it uses, built in dependency order.
    this.audio = new ScorePlayer(new CueBook(this.cast.sounds.cues, this.cast.sounds.instruments));
    this.input = new GameInput({ randomInteger: this.randomInteger });
    this.keyboard = new GameKeyboard({ input: this.input, audio: this.audio });
    this.match = new Match({
      entities: this.entities,
      streets: this.streets,
      renderer: this.renderer,
      audio: this.audio,
      input: this.input,
    });
    this.session = this.match.players;
    this.purse = this.match.purse;
    this.score = this.match.score;
    this.highScores = this.match.highScores;
    this.hud = this.match.hud;
    // The actors and what they draw on, then the context they are made with. An actor reaches the
    // other actors through its context, which holds the roster, so the roster gets the context last:
    // the one cycle that is real.
    this.actors = new ActorRoster({ entities, actorClasses: this.actorClasses });
    this.frames = new EntityFrames(entities);
    this.geometry = new EntityGeometry(entities, this.actors);
    this.spawner = new ActorSpawner(
      entities,
      this.actors,
      this.cast.roles,
      this.spawns,
      this.renderer,
    );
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
      hud: this.hud,
      renderer: this.renderer,
      randomInteger: this.randomInteger,
    };
    this.actors.supply(this.actorContext);
    this.motion = new EntityMotion(this.entities, this.geometry, this.renderer);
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
    this.background = new BackgroundWorld({
      panoramas: options.panoramas,
      camera: this.camera,
      motion: this.motion,
      renderer: this.renderer,
      session: this.session,
      stage: this.stage,
    });
    this.scene = new SceneFrames({
      background: this.background,
      camera: this.camera,
      renderer: this.renderer,
      entities: this.entities,
      room: this.spawner.room,
      motion: this.motion,
    });
  }

  /**
   * Begins a screen on `ground`: no actors, the camera at rest at the street's start and its scroll
   * released, then the renderer's own part (no street, no text). The status panel keeps what it shows.
   */
  beginScreen(ground: number): void {
    for (const entity of this.entities.allSlots()) {
      this.entities.free(entity);
    }

    this.camera.atRest();
    this.stage.encounter.resumeScrolling();
    this.renderer.beginScreen(ground);
  }
}
