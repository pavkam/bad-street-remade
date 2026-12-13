import { ActorRoster } from './actors/registry.js';
import { ActionMode, Facing } from './game-rules.js';
import { requiredAt } from './encoding.js';
import { GameInput } from './input/controls.js';
import { GameAudio } from './audio/tracks.js';
import { EntityPool } from './entities/pool.js';
import { EntityAssets } from './entities/assets.js';
import { AssetActions } from './entities/asset-actions.js';
import { ActorScheduler } from './actors/scheduler.js';
import { EntityGeometry } from './entities/geometry.js';
import { EntityMotion } from './entities/motion.js';
import { RenderGeometry } from './entities/render-geometry.js';
import { EntityFrames } from './entities/frames.js';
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
import { initializeComponentDefaults } from '../data/defaults.js';
import { GAME_DEFINITIONS, type GameDefinitions } from '../data/definitions.js';

/** Components are composed once per game and own independently initialized domain records. */
export class GameComponents {
  readonly definitions: GameDefinitions;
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
  readonly assetActions = new AssetActions(this);
  readonly entityAssets = new EntityAssets(this);
  readonly entities = new EntityPool(this);
  readonly background = new BackgroundWorld(this);
  readonly renderer = new SceneRenderer(this);
  readonly session = new PlayerSession(this);
  readonly audio = new GameAudio(this);
  readonly input = new GameInput(this);
  readonly hud = new GameHud(this);
  readonly stage = new StageDirector(this);
  readonly timing = new GameTiming(this);
  readonly highScores = new HighScores(this);
  constructor(
    definitions: GameDefinitions = GAME_DEFINITIONS,
    readonly randomInteger: RandomInteger = sampleRandomInteger,
  ) {
    this.definitions = definitions;
    initializeComponentDefaults(this);
  }

  /** Reset the domain values cleared when a new session begins. */
  resetSessionWorkspace(): void {
    this.actors.clear();

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).role = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).health = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).direction = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).horizontalDelta = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).actionMode = ActionMode.Interruptible;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).x = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).y = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).facing = Facing.Right;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).initialYOrYCopy = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).assetVariant = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).animationFrame = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).xFraction = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).projectedX = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).geometryFrame = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).motionPhase = 0;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).movingLeft = false;
    }

    for (let index = 0; index < 5; index++) {
      requiredAt(this.entities.items, index).motionRate = 0;
    }

    this.entities.currentEntitySlot = 0;
    this.entities.playerEntitySlot = 0;
    this.entities.jumpMomentum = 0;
    this.input.inputDeviceChoice = 0;
    this.input.cachedKey = undefined;
    this.input.demoInputCountdown = 0;
    this.input.demoInputMask = 0;
    requiredAt(this.input.players, 0).fireHistory = 0;
    requiredAt(this.input.players, 1).fireHistory = 0;
    requiredAt(this.input.players, 0).controls = 0;
    requiredAt(this.input.players, 1).controls = 0;
    this.session.playerCount = 0;
    this.session.activePlayerOrdinal = 0;
    this.session.savedPlayerCountBeforeDemo = 0;
    this.session.active.variant = 0;
    this.session.active.progress = 0;
    this.session.active.completionCountdown = 0;
    this.session.active.lives = 0;
    this.session.alternate.lives = 0;
    this.session.alternate.progress = 0;

    for (let index = 0; index < 3; index++) {
      this.session.active.score[index] = 0;
    }

    for (let index = 0; index < 3; index++) {
      this.session.alternate.score[index] = 0;
    }

    for (let index = 0; index < 6; index++) {
      this.hud.scoreDigits[index] = 0;
    }

    for (let index = 0; index < 3; index++) {
      this.session.timeDigits[index] = 0;
    }

    this.background.cameraScrollStep = 0;
    this.background.cameraTilePhase = 0;
    this.background.worldColumn = 0;
    this.background.backgroundStream = 0;
    this.background.stageLayoutSelector = 0;

    for (let index = 0; index < 7; index++) {
      requiredAt(this.background.columns, index).sourceCursor = 0;
    }

    this.renderer.rendererResponseCount = 0;
    this.renderer.rendererResponsePhase = 0;
    this.renderer.rendererCombinedPhase = 0;
    this.renderer.sceneCallbackFlag = 0;
    this.stage.reset();
    this.session.stageTimerTickCountdown = 0;

    for (let index = 0; index < 4; index++) {
      this.renderer.workspace.temporaryValues[index] = 0;
    }

    this.renderer.workspace.tileIndex = 0;
    this.renderer.workspace.sourceOrOverlay = 0;
    this.renderer.workspace.tileCursor = 0;
    this.renderer.workspace.cursorCopy = 0;
    this.stage.encounter.scrollGate = 'scrolling';
    this.stage.encounter.finished = false;
    this.session.active.difficulty = 0;
    this.session.alternate.difficulty = 0;
    this.session.active.bonusCounter = 0;
    this.session.alternate.bonusCounter = 0;
    this.session.active.rewardCounter = 0;
    this.session.alternate.rewardCounter = 0;
    this.session.alternate.completionCountdown = 0;
    this.session.alternate.variant = 0;
    this.session.alternate.stageTens = 0;
    this.session.alternate.stageOnes = 0;
    this.session.furthestVariant = 0;
    this.session.stageEntryDepth = 0;
    this.session.attractCountdown = 0;
    this.hud.opponentSlot = 0;
    this.hud.previousOpponentSlot = 0;
    this.hud.opponentPanelStatus = 0;
    this.background.scrollThreshold = 0;
    this.background.accumulatedScroll = 0;
    this.background.scrollPaused = 0;
    this.background.pendingScroll = 0;
    this.background.savedThreshold = 0;
    this.background.scrollBoundary = 0;
    this.background.titleTileCount = 0;
    this.renderer.sceneMode = 0;
    this.renderer.sceneParameter = 0;
    this.renderer.backgroundColor = 0;
    this.renderer.foregroundColorA = 0;
    this.renderer.foregroundColorB = 0;
    this.renderer.configurationCountdown = 0;
    this.entities.framesPending = 0;
    this.entities.requestedAssetVariant = 0;
    this.entities.interactionNear = 0;
    this.entities.interactionFar = 0;
    this.renderer.workspace.descriptorPointer = 0;
    this.renderer.workspace.motionCalculation = 0;
    this.timing.waitCountdown = 0;
    this.renderer.defaultForegroundColor = 0;
    this.entities.boundaryMeasurement = 0;
  }
}
