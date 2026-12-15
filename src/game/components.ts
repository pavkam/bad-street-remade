import { type ActorClasses, ActorRoster } from './actors/registry.js';
import type { ActorContext } from './actors/context.js';
import { PurseBonus } from './actors/granny/purse-bonus.js';
import {
  actorClassesOf,
  type ActorFamily,
  FAMILIES,
  interactionsOf,
  rolesOf,
  spawnsOf,
} from './actors/families.js';
import { spritePoses } from './actors/sheets.js';
import { ASSET_VARIANTS } from './entities/artwork-rules.js';
import type { ActorSpawn } from './entities/entry.js';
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

/** What a game is built from: its streets and its families of actors. */
export interface GameComponentsOptions {
  /** The playable streets; the original ten by default. */
  readonly streets?: StreetRegistry | undefined;
  /** The families of actors, which bring their kinds, spawns and hits; the original's by default. */
  readonly families?: readonly ActorFamily[];
}

/** Components are composed once per game and own independently initialized domain records. */
export class GameComponents {
  readonly streets: StreetRegistry;
  readonly actorClasses: ActorClasses;
  /** The spawn presets of the game's families, by preset number. */
  readonly spawns: Readonly<Record<number, ActorSpawn>>;
  readonly spriteRenderer = new SpriteRenderer(this);
  readonly ega = new EgaRenderer(this);
  readonly cga = new CgaRenderer(this);
  readonly speaker: SpeakerMixer = new SpeakerMixer(this);
  readonly keyboard = new GameKeyboard(this);
  readonly score: PlayerScore = new PlayerScore(this);
  readonly scenes: SceneSetup = new SceneSetup(this);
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
  readonly renderer: SceneRenderer = new SceneRenderer(this);
  readonly session: PlayerSession = new PlayerSession(this);
  readonly purse = new PurseBonus(() => this.session.activePlayerOrdinal);
  readonly audio: ScorePlayer = new ScorePlayer(this);
  readonly input: GameInput = new GameInput(this);
  readonly hud: GameHud = new GameHud(this);
  readonly stage: StageDirector = new StageDirector(this);
  readonly timing = new GameTiming(this);
  readonly highScores: HighScores = new HighScores(this);
  constructor(
    readonly randomInteger: RandomInteger = sampleRandomInteger,
    options: GameComponentsOptions = {},
  ) {
    this.streets = options.streets ?? ORIGINAL_STREETS;
    const families = options.families ?? FAMILIES;
    const roles = rolesOf(families);
    const interactions = interactionsOf(families);

    this.actorClasses = actorClassesOf(families);
    this.spawns = spawnsOf(families);
    this.entities = new EntityPool();
    this.actors = new ActorRoster(this);
    this.frames = new EntityFrames(this.entities, roles);
    this.geometry = new EntityGeometry(
      spritePoses,
      ASSET_VARIANTS,
      interactions,
      this.entities,
      this.actors,
    );
    this.motion = new EntityMotion(this.entities, this.geometry, this.renderer);
    this.entityAssets = new EntityAssets(
      this.entities,
      this.actors,
      ASSET_VARIANTS,
      roles,
      this.spawns,
      this.renderer,
    );
    this.actorContext = {
      interactions,
      variants: ASSET_VARIANTS,
      entities: this.entities,
      actors: this.actors,
      entityAssets: this.entityAssets,
      geometry: this.geometry,
      audio: this.audio,
      score: this.score,
      session: this.session,
      purse: this.purse,
      streets: this.streets,
      input: this.input,
      hud: this.hud,
      renderer: this.renderer,
      randomInteger: this.randomInteger,
    };
  }
}
