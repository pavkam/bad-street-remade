import { ACTOR_CLASSES, type ActorClasses, ActorRoster } from './actors/registry.js';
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
import { GAME_DEFINITIONS, type GameDefinitions } from '../data/definitions.js';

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
  readonly speaker: SpeakerMixer = new SpeakerMixer(this);
  readonly keyboard = new GameKeyboard(this);
  readonly score: PlayerScore = new PlayerScore(this);
  readonly scenes: SceneSetup = new SceneSetup(this);
  readonly scene = new SceneFrames(this);
  readonly frames = new EntityFrames(this);
  readonly renderPreparation = new RenderPreparation(this);
  readonly motion = new EntityMotion(this);
  readonly geometry = new EntityGeometry(this);
  readonly actors = new ActorRoster(this);
  readonly actionFrames = new ActorScheduler(this);
  readonly entityAssets = new EntityAssets(this);
  readonly entities: EntityPool = new EntityPool(this);
  readonly camera = new StreetCamera();
  readonly background = new BackgroundWorld(this);
  readonly renderer: SceneRenderer = new SceneRenderer(this);
  readonly session: PlayerSession = new PlayerSession(this);
  readonly audio: ScorePlayer = new ScorePlayer(this);
  readonly input: GameInput = new GameInput(this);
  readonly hud: GameHud = new GameHud(this);
  readonly stage: StageDirector = new StageDirector(this);
  readonly timing = new GameTiming(this);
  readonly highScores: HighScores = new HighScores(this);
  constructor(
    definitions: GameDefinitions = GAME_DEFINITIONS,
    readonly randomInteger: RandomInteger = sampleRandomInteger,
    options: GameComponentsOptions = {},
  ) {
    this.definitions = definitions;
    this.streets = options.streets ?? ORIGINAL_STREETS;
    this.actorClasses = options.actorClasses ?? ACTOR_CLASSES;
  }
}
