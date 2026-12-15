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
import type { SpeakerMixer } from './audio/speaker.js';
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
  readonly spriteRenderer: SpriteRenderer;
  readonly ega: EgaRenderer;
  readonly cga: CgaRenderer;
  readonly speaker: SpeakerMixer;
  readonly keyboard: GameKeyboard;
  readonly score: PlayerScore;
  readonly scenes: SceneSetup;
  readonly scene: SceneFrames;
  readonly frames: EntityFrames;
  readonly renderPreparation: RenderPreparation;
  readonly motion: EntityMotion;
  readonly geometry: EntityGeometry;
  readonly actors: ActorRoster;
  /** What actors may use of the game; see ActorContext. */
  readonly actorContext: ActorContext;
  readonly actionFrames: ActorScheduler;
  readonly entityAssets: EntityAssets;
  readonly entities: EntityPool;
  readonly camera = new StreetCamera();
  readonly background: BackgroundWorld;
  readonly renderer: SceneRenderer;
  readonly session: PlayerSession;
  readonly purse = new PurseBonus(() => this.session.activePlayerOrdinal);
  readonly audio: ScorePlayer;
  readonly input: GameInput;
  readonly hud: GameHud;
  readonly stage: StageDirector;
  readonly timing = new GameTiming();
  readonly highScores: HighScores;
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
    const actorContext = (): ActorContext => this.actorContext;

    this.actors = new ActorRoster({
      entities: this.entities,
      actorClasses: this.actorClasses,
      get actorContext(): ActorContext {
        return actorContext();
      },
    });
    this.frames = new EntityFrames(this.entities, roles);
    this.geometry = new EntityGeometry(
      spritePoses,
      ASSET_VARIANTS,
      interactions,
      this.entities,
      this.actors,
    );
    // The scene renderer draws through the profile renderers and the sprite painter, which hold it
    // in turn, so those two arrive as getters once they exist.
    const ega = (): EgaRenderer => this.ega;
    const cga = (): CgaRenderer => this.cga;
    const spriteRenderer = (): SpriteRenderer => this.spriteRenderer;

    this.renderer = new SceneRenderer({
      camera: this.camera,
      entities: this.entities,
      geometry: this.geometry,
      get ega(): EgaRenderer {
        return ega();
      },
      get cga(): CgaRenderer {
        return cga();
      },
      get spriteRenderer(): SpriteRenderer {
        return spriteRenderer();
      },
    });
    this.ega = new EgaRenderer(this.renderer);
    this.cga = new CgaRenderer(this.renderer);
    this.spriteRenderer = new SpriteRenderer({ renderer: this.renderer });
    this.motion = new EntityMotion(this.entities, this.geometry, this.renderer);
    this.renderPreparation = new RenderPreparation({
      entities: this.entities,
      motion: this.motion,
      renderer: this.renderer,
    });
    this.entityAssets = new EntityAssets(
      this.entities,
      this.actors,
      ASSET_VARIANTS,
      roles,
      this.spawns,
      this.renderer,
    );
    // The session's own parts: each takes only what it uses, built in dependency order. The tables
    // and the HUD read each other's labels, so each is handed the other through a getter that
    // resolves once both exist.
    const hud = (): GameHud => this.hud;
    const stage = (): StageDirector => this.stage;

    this.audio = new ScorePlayer();
    this.speaker = this.audio.speaker;
    this.input = new GameInput({ randomInteger: this.randomInteger });
    this.keyboard = new GameKeyboard({ input: this.input, audio: this.audio });
    this.session = new PlayerSession({
      purse: this.purse,
      entities: this.entities,
      streets: this.streets,
      // The stage director needs the session too (for the encounters it starts); built later.
      get stage(): StageDirector {
        return stage();
      },
      renderer: this.renderer,
    });
    this.scenes = new SceneSetup({
      camera: this.camera,
      entities: this.entities,
      renderer: this.renderer,
      session: this.session,
      get hud(): GameHud {
        return hud();
      },
      get stage(): StageDirector {
        return stage();
      },
    });
    this.score = new PlayerScore({ session: this.session, audio: this.audio });
    this.highScores = new HighScores({
      session: this.session,
      input: this.input,
      scenes: this.scenes,
      renderer: this.renderer,
      get hud(): GameHud {
        return hud();
      },
    });
    this.hud = new GameHud({
      purse: this.purse,
      session: this.session,
      entities: this.entities,
      renderer: this.renderer,
      highScores: this.highScores,
      get hud(): GameHud {
        return hud();
      },
    });
    this.actionFrames = new ActorScheduler({
      actors: this.actors,
      entities: this.entities,
      entityAssets: this.entityAssets,
      session: this.session,
      streets: this.streets,
    });
    this.stage = new StageDirector({
      entities: this.entities,
      streets: this.streets,
      encounters: {
        camera: this.camera,
        entities: this.entities,
        entityAssets: this.entityAssets,
        session: this.session,
        spawns: this.spawns,
      },
    });
    this.background = new BackgroundWorld({
      camera: this.camera,
      motion: this.motion,
      randomInteger: this.randomInteger,
      renderer: this.renderer,
      session: this.session,
      stage: this.stage,
      streets: this.streets,
    });
    this.scene = new SceneFrames({
      audio: this.audio,
      background: this.background,
      camera: this.camera,
      entities: this.entities,
      geometry: this.geometry,
      renderer: this.renderer,
      renderPreparation: this.renderPreparation,
      session: this.session,
      timing: this.timing,
    });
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
