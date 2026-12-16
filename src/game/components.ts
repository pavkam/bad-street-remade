import { Cast } from './actors/cast.js';
import { type ActorClasses, ActorRoster } from './actors/registry.js';
import type { ActorContext } from './actors/context.js';
import type { PurseBonus } from './actors/granny/purse-bonus.js';
import { type ActorFamily, FAMILIES } from './actors/families.js';
import type { ActorSpawn } from './entities/entry.js';
import { GameInput } from './input/controls.js';
import { CueBook } from './audio/cue-book.js';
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
import { Match } from './session/match.js';
import type { InvalidateTiles } from './rendering/tiles.js';
import type { GameHud } from './session/hud.js';
import type { ScreenLabels } from './ui/screen-labels.js';
import type { PlayerSession } from './session/players.js';
import type { PlayerScore } from './session/score.js';
import type { HighScores } from './session/high-scores.js';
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
  readonly families?: readonly ActorFamily[] | undefined;
}

/** Components are composed once per game and own independently initialized domain records. */
export class GameComponents {
  readonly streets: StreetRegistry;
  readonly actorClasses: ActorClasses;
  /** The spawn presets of the game's families, by preset name. */
  readonly spawns: Readonly<Record<string, ActorSpawn>>;
  readonly spriteRenderer: SpriteRenderer;
  readonly ega: EgaRenderer;
  readonly cga: CgaRenderer;
  readonly speaker: SpeakerMixer;
  readonly keyboard: GameKeyboard;
  readonly score: PlayerScore;
  readonly scenes: SceneSetup;
  readonly scene: SceneFrames;
  /**
   * Marks the tiles of a rectangle for redraw: rectangles accumulate here and the next scene frame
   * draws them. The HUD and the high-score table draw through it.
   */
  readonly invalidateTiles: InvalidateTiles = (rectangle) => {
    this.renderer.setCurrentRectangle(rectangle);
    this.scene.includeCurrentRectangleInBounds(this.renderer.pendingBounds);
  };

  readonly frames: EntityFrames;
  readonly renderPreparation: RenderPreparation;
  readonly motion: EntityMotion;
  readonly geometry: EntityGeometry;
  /** The tables the actor families make, and the values actors of a kind share; see Cast. */
  readonly cast: Cast;
  readonly actors: ActorRoster;
  /** What actors may use of the game; see ActorContext. */
  readonly actorContext: ActorContext;
  readonly actionFrames: ActorScheduler;
  readonly entityAssets: EntityAssets;
  readonly entities: EntityPool;
  readonly camera = new StreetCamera();
  readonly labels: ScreenLabels;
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
  constructor(
    readonly randomInteger: RandomInteger = sampleRandomInteger,
    options: GameComponentsOptions = {},
  ) {
    this.streets = options.streets ?? ORIGINAL_STREETS;
    const entities = new EntityPool();

    // The scene renderer draws through the profile renderers and the sprite painter, which hold it
    // in turn, so those two arrive as getters once they exist.
    const ega = (): EgaRenderer => this.ega;
    const cga = (): CgaRenderer => this.cga;
    const spriteRenderer = (): SpriteRenderer => this.spriteRenderer;

    this.renderer = new SceneRenderer({
      camera: this.camera,
      entities,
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
    this.entities = entities;
    this.cast = new Cast(options.families ?? FAMILIES);
    this.spawns = this.cast.spawns;
    this.actorClasses = this.cast.actorClasses;
    // The session's own parts: each takes only what it uses, built in dependency order.
    this.audio = new ScorePlayer(new CueBook(this.cast.sounds.cues, this.cast.sounds.instruments));
    this.speaker = this.audio.speaker;
    this.input = new GameInput({ randomInteger: this.randomInteger });
    this.keyboard = new GameKeyboard({ input: this.input, audio: this.audio });
    this.match = new Match({
      entities: this.entities,
      streets: this.streets,
      renderer: this.renderer,
      audio: this.audio,
      input: this.input,
      invalidateTiles: this.invalidateTiles,
    });
    this.session = this.match.players;
    this.labels = this.match.labels;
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
    this.entityAssets = new EntityAssets(
      entities,
      this.actors,
      this.cast.roles,
      this.spawns,
      this.renderer,
    );
    this.actionFrames = new ActorScheduler({
      actors: this.actors,
      entities,
      sharedByKind: this.cast.sharedByKind,
      entityAssets: this.entityAssets,
      session: this.session,
      streets: this.streets,
    });
    this.actorContext = {
      roles: this.cast.roles,
      sheets: this.cast.sheets,
      interactions: this.cast.interactions,
      names: this.cast.names,
      entities,
      sharedByKind: this.cast.sharedByKind,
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
    this.actors.supply(this.actorContext);
    this.motion = new EntityMotion(this.entities, this.geometry, this.renderer);
    this.renderPreparation = new RenderPreparation({
      entities: this.entities,
      motion: this.motion,
      renderer: this.renderer,
    });
    this.stage = new StageDirector({
      entities: this.entities,
      streets: this.streets,
      session: this.session,
      encounters: {
        camera: this.camera,
        entities: this.entities,
        entityAssets: this.entityAssets,
        session: this.session,
        spawns: this.spawns,
      },
    });
    this.scenes = new SceneSetup({
      camera: this.camera,
      entities: this.entities,
      sharedByKind: this.cast.sharedByKind,
      labels: this.labels,
      renderer: this.renderer,
      session: this.session,
      stage: this.stage,
      invalidateTiles: this.invalidateTiles,
    });
    this.background = new BackgroundWorld({
      camera: this.camera,
      motion: this.motion,
      renderer: this.renderer,
      session: this.session,
      stage: this.stage,
      streets: this.streets,
    });
    this.scene = new SceneFrames({
      background: this.background,
      camera: this.camera,
      entities: this.entities,
      renderer: this.renderer,
      renderPreparation: this.renderPreparation,
    });
  }
}
