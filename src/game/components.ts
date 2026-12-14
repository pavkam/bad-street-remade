import { ACTOR_CLASSES, type ActorClass, ActorRoster } from './actors/registry.js';
import { GameInput } from './input/controls.js';
import { ScorePlayer } from './audio/score-player.js';
import { EntityPool } from './entities/pool.js';
import { EntityAssets } from './entities/assets.js';
import { ActorScheduler } from './actors/scheduler.js';
import { EntityGeometry } from './entities/geometry.js';
import { EntityMotion } from './entities/motion.js';
import { RenderGeometry } from './entities/render-geometry.js';
import { EntityFrames } from './entities/frames.js';
import { StreetCamera } from './world/street-camera.js';
import { StageDirector } from './world/stage.js';
import { BackgroundWorld } from './world/background.js';
import { SceneRenderer } from './rendering/scene/renderer.js';
import { SceneFrames } from './rendering/scene/frame.js';
import { SceneSetup } from './rendering/scene/setup.js';
import { BackgroundBands } from './rendering/scene/bands.js';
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
import { type LevelRegistry, ORIGINAL_LEVELS } from './levels/registry.js';
import { GAME_DEFINITIONS, type GameDefinitions } from '../data/definitions.js';

/** What a game is built from besides its definitions: its streets and its actor classes. */
export interface GameComponentsOptions {
  /** The playable streets; the original ten by default. */
  readonly levels?: LevelRegistry | undefined;
  /** The actor class of every entity kind, indexed by kind; the built-in actors by default. */
  readonly actorClasses?: readonly ActorClass[];
}

/** Components are composed once per game and own independently initialized domain records. */
export class GameComponents {
  readonly definitions: GameDefinitions;
  readonly levels: LevelRegistry;
  readonly actorClasses: readonly ActorClass[];
  readonly spriteRenderer = new SpriteRenderer(this);
  readonly ega = new EgaRenderer(this);
  readonly cga = new CgaRenderer(this);
  readonly speaker = new SpeakerMixer(this);
  readonly keyboard = new GameKeyboard(this);
  readonly score = new PlayerScore(this);
  readonly bands = new BackgroundBands(this);
  readonly scenes = new SceneSetup(this);
  readonly scene = new SceneFrames(this);
  readonly frames = new EntityFrames(this);
  readonly renderGeometry = new RenderGeometry(this);
  readonly motion = new EntityMotion(this);
  readonly geometry = new EntityGeometry(this);
  readonly actors = new ActorRoster(this);
  readonly actionFrames = new ActorScheduler(this);
  readonly entityAssets = new EntityAssets(this);
  readonly entities = new EntityPool(this);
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
    this.levels = options.levels ?? ORIGINAL_LEVELS;
    this.actorClasses = options.actorClasses ?? ACTOR_CLASSES;
  }

  /** Reset the domain values cleared when a new session begins. */
  resetSessionWorkspace(): void {
    this.actors.clear();

    this.entities.resetForNewSession();
    this.input.resetForNewSession();
    this.session.resetForNewSession();
    this.camera.resetForNewSession();
    this.renderer.resetForNewSession();
    this.stage.resetForNewSession();
    this.hud.resetForNewSession();
    this.timing.resetForNewSession();
  }
}
