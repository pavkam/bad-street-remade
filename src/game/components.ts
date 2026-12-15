import { type ActorClasses, ActorRoster } from './actors/registry.js';
import type { ActorContext } from './actors/context.js';
import { ACTOR_CLASSES, GAME_DEFINITIONS, type GameDefinitions } from './actors/families.js';
import { GameInput } from './input/controls.js';
import { ScorePlayer } from './audio/score-player.js';
import { EntityPool } from './entities/pool.js';
import { EntityAssets } from './entities/assets.js';
import { ActorScheduler } from './actors/scheduler.js';
import { EntityGeometry } from './entities/geometry.js';
import { EntityMotion } from './entities/motion.js';
import { RenderPreparation } from './rendering/scene/render-preparation.js';
import { EntityFrames } from './entities/frames.js';
import { StreetCamera } from './world/street-camera.js';
import { StageDirector } from './world/stage.js';
import { BackgroundWorld } from './world/background.js';
import { SceneRenderer } from './rendering/scene/renderer.js';
import { SceneFrames } from './rendering/scene/frame.js';
import { SceneSetup } from './rendering/scene/setup.js';
import { GameHud } from './session/hud.js';
import { PlayerSession } from './session/players.js';
import { PlayerScore } from './session/score.js';
import { HighScores } from './session/high-scores.js';
import { type RandomInteger, randomInteger as sampleRandomInteger } from './random.js';
import { GameKeyboard } from './input/keyboard.js';
import { GameTiming } from './clock.js';
import { SpeakerMixer } from './audio/speaker.js';
import { CgaRenderer } from './rendering/raster/cga.js';
import { EgaRenderer } from './rendering/raster/ega.js';
import { SpriteRenderer } from './rendering/sprites/renderer.js';
import type { StreetRegistry } from './streets/registry.js';
import { ORIGINAL_STREETS } from '../scenarios/original-streets.js';

/** What a game is built from besides its definitions: its streets and its actor classes. */
export interface GameComponentsOptions {
  /** The playable streets; the original ten by default. */
  readonly streets?: StreetRegistry | undefined;
  /** The actor class of every entity kind, indexed by kind; the built-in actors by default. */
  readonly actorClasses?: ActorClasses;
}

/** Components are composed once per game and own independently initialized domain records. */
export class GameComponents {
  readonly definitions: GameDefinitions;
  readonly streets: StreetRegistry;
  readonly actorClasses: ActorClasses;
  readonly spriteRenderer = new SpriteRenderer(this);
  readonly ega = new EgaRenderer(this);
  readonly cga = new CgaRenderer(this);
  readonly speaker = new SpeakerMixer(this);
  readonly keyboard = new GameKeyboard(this);
  readonly score = new PlayerScore(this);
  readonly scenes = new SceneSetup(this);
  readonly scene = new SceneFrames(this);
  readonly frames: EntityFrames;
  readonly renderPreparation = new RenderPreparation(this);
  readonly motion: EntityMotion;
  readonly geometry: EntityGeometry;
  readonly actors: ActorRoster;
  /** What actors may use of the game; see ActorContext. */
  readonly actorContext: ActorContext;
  readonly actionFrames = new ActorScheduler(this);
  readonly entityAssets: EntityAssets;
  readonly entities: EntityPool;
  readonly camera = new StreetCamera();
  readonly background = new BackgroundWorld(this);
  readonly renderer = new SceneRenderer(this);
  readonly session = new PlayerSession(this);
  readonly audio = new ScorePlayer(this);
  readonly input = new GameInput(this);
  readonly hud = new GameHud(this);
  readonly stage = new StageDirector(this);
  readonly timing = new GameTiming(this);
  readonly highScores = new HighScores(this);
  constructor(
    definitions: GameDefinitions = GAME_DEFINITIONS,
    readonly randomInteger: RandomInteger = sampleRandomInteger,
    options: GameComponentsOptions = {},
  ) {
    this.definitions = definitions;
    this.streets = options.streets ?? ORIGINAL_STREETS;
    this.actorClasses = options.actorClasses ?? ACTOR_CLASSES;
    this.entities = new EntityPool();
    this.actors = new ActorRoster(this);
    this.frames = new EntityFrames(this.entities, definitions.roles);
    this.geometry = new EntityGeometry(definitions, this.entities, this.actors);
    this.motion = new EntityMotion(this.entities, this.geometry, this.renderer);
    this.entityAssets = new EntityAssets(this.entities, this.actors, definitions, this.renderer);
    this.actorContext = {
      definitions,
      entities: this.entities,
      actors: this.actors,
      entityAssets: this.entityAssets,
      geometry: this.geometry,
      audio: this.audio,
      score: this.score,
      session: this.session,
      streets: this.streets,
      input: this.input,
      hud: this.hud,
      renderer: this.renderer,
      randomInteger: this.randomInteger,
    };
  }
}
