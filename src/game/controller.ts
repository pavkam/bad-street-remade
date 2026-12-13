import { TILE_TEXT } from '../data/tile-text.js';
import { type RandomInteger, randomInteger } from './random.js';
import type { GameArtwork, IndexedBitmap } from '../resources.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from './encoding.js';

import { SoundSequence } from './game-rules.js';
import { GameComponents } from './components.js';
import type { GameKeyboard } from './input/keyboard.js';
import {
  createVideoBuffers,
  type GraphicsProfile,
  type VideoBuffers,
} from './rendering/video-buffers.js';
import type { BackgroundBands } from './rendering/scene/bands.js';
import type { SceneFrameEnvironment } from './rendering/scene/frame.js';
import type { LifecycleOutcome } from './session/players.js';
import { drawEncodedTileText, type InvalidateTiles } from './rendering/tiles.js';
import type { HighScoreServices } from './session/high-scores.js';
import type { GameSpeaker } from './audio/speaker.js';
import { type GameClock, waitNominalSecondsOrKey } from './clock.js';
import { getLevelDefinition } from './levels/registry.js';
import type { BackgroundLayoutId } from '../data/backgrounds.js';
import type { SceneColor } from './rendering/scene/colors.js';

export interface GameEnvironment {
  randomInteger?: RandomInteger;
  graphics?: GraphicsProfile;
  clock: GameClock;
  speaker: GameSpeaker;
  present(video: Uint8Array, mode: number): void;
  yieldInput(): Promise<void>;
  waitMilliseconds(milliseconds: number): Promise<void>;
  onBoundary?(name: string, game: BadstrGame): void;
}
export class GameExit extends Error {
  constructor(readonly exitCode: number) {
    super('Original game exited');
  }
}
export class BadstrGame {
  readonly components: GameComponents;
  get sprites(): readonly IndexedBitmap[] {
    return this.assets.sprites;
  }

  readonly buffers: VideoBuffers;
  readonly keyboard: GameKeyboard;
  readonly bands: BackgroundBands;
  readonly actions;
  readonly frameEnvironment: SceneFrameEnvironment;
  readonly highScores: HighScoreServices;
  private soundTicks = 0;
  private soundTimerActive = false;
  private stopped = false;
  constructor(
    readonly assets: GameArtwork,
    readonly environment: GameEnvironment,
  ) {
    this.buffers = createVideoBuffers(environment.graphics ?? 'cga');
    this.components = new GameComponents(undefined, environment.randomInteger ?? randomInteger);
    this.keyboard = this.components.keyboard;
    this.bands = this.components.bands;
    this.actions = this.components.actionFrames.createEntityActionServices({
      controls: this.keyboard,
      redrawLives: () => this.components.hud.drawActivePlayerLives(this.invalidateTiles),
    });
    this.frameEnvironment = {
      clock: environment.clock,
      present: () => environment.present(this.buffers.video, this.components.renderer.videoMode),
      playNoise: async () => {
        const duration = this.components.speaker.playNoiseBurst(environment.speaker);

        await environment.waitMilliseconds(duration);
      },
    };
    this.highScores = {
      invalidate: this.invalidateTiles,
      renderFrame: () => this.renderFrame(),
      waitWithSceneUpdates: (delay) => this.waitWithSceneUpdates(delay),
      checkAttractExit: () => this.handleAttractDemoExit(),
      pollKey: () => this.pollKey(),
      readNameKey: () => {
        this.boundary('high-score.key');

        return this.pollKey();
      },
      readFire: () => this.readFire(),
      yieldInput: () => environment.yieldInput(),
    };
  }

  // Dirty rectangles are accumulated here; rendering happens at the next scene frame.
  readonly invalidateTiles: InvalidateTiles = (rectangle) => {
    this.components.renderer.setCurrentRectangle(rectangle);
    this.components.scene.includeCurrentRectangleInBounds(this.components.renderer.pendingBounds);
  };

  boundary(name: string): void {
    this.environment.onBoundary?.(name, this);
  }

  /** Each logical timer tick advances two sequence steps and one speaker mix. */
  serviceSoundTimer(): void {
    const tick = this.environment.clock.readTick();

    if (!this.soundTimerActive || this.stopped) {
      this.soundTicks = tick;

      return;
    }

    while (this.soundTicks < tick) {
      this.soundTicks++;

      if (this.components.audio.soundEnabled === 0) {
        continue;
      }

      if (
        this.components.audio.soundSequence === SoundSequence.Music &&
        this.components.audio.musicEnabled === 0
      ) {
        this.environment.speaker.silence();
      } else {
        this.components.audio.advanceSoundSequencer();
        this.components.audio.advanceSoundSequencer();
        this.components.speaker.mixVirtualVoicesToSpeaker(this.environment.speaker);
      }
    }
  }

  pollKey(): number {
    this.serviceSoundTimer();
    const result = this.components.keyboard.pollKeysAndHotkeys(this.keyboard, {
      silence: () => this.environment.speaker.silence(),
    });

    if (this.stopped || result.exited) {
      throw new GameExit(result.exited ? result.exitCode : 0);
    }

    this.components.input.cachedKey = result.key & 255;

    return result.key;
  }

  readFire(): boolean {
    return this.components.input.readFireHistory(this.keyboard).pressed;
  }

  stop(): void {
    this.stopped = true;
    this.environment.speaker.silence();
  }

  async renderFrame(): Promise<void> {
    if (this.stopped) {
      throw new GameExit(0);
    }

    this.serviceSoundTimer();
    this.boundary('frame.before');
    await this.components.scene.renderEntitySceneAndPaceFrame(
      this.sprites,
      this.buffers,
      this.bands,
      this.frameEnvironment,
    );
    this.serviceSoundTimer();
    this.environment.present(this.buffers.video, this.components.renderer.videoMode);
    this.boundary('frame.after');
  }

  async waitWithSceneUpdates(delay: number): Promise<boolean> {
    this.components.timing.waitCountdown = delay & 255;
    do {
      if (this.pollKey() === 49) {
        return true;
      }

      await this.renderFrame();
    } while (this.components.timing.waitCountdown !== 0);

    return false;
  }

  /** Present bundled opening artwork in the original order before entering the menu loop. */
  async run(): Promise<void> {
    const state = this.components;

    state.renderer.hardwareProfile = 254;
    state.input.activeLowControls = 31;
    this.buffers.video.set(this.assets.splash);
    this.environment.present(this.buffers.video, 6);
    await waitNominalSecondsOrKey(this.environment.clock, 3, () => this.pollKey());
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;

    if (this.buffers.kind === 'ega') {
      state.ega.initializeEgaVideoWorkBuffers(this.buffers);
    } else {
      state.cga.initializeCgaVideoWorkBuffers();
    }

    state.scenes.initializeTitleArtwork(this.assets.introTiles);
    state.scenes.prepareTitleTilePlanes();
    state.renderer.renderAndFlushEnabledRectangle(this.buffers);
    this.environment.present(this.buffers.video, state.renderer.videoMode);
    await waitNominalSecondsOrKey(this.environment.clock, 3, () => this.pollKey());
    state.renderer.tileImages = this.assets.tiles;
    state.audio.soundSequence = SoundSequence.Music;
    await this.runSessionLoop();
  }

  async runSessionLoop(): Promise<void> {
    const state = this.components;

    state.renderer.adapterParameterA = state.renderer.adapterParameterA & 253 & 255;
    state.renderer.adapterParameterB = state.renderer.adapterParameterB & 253 & 255;
    state.renderer.renderParameter = 0;
    state.renderer.rendererFlags = 0;
    state.renderer.rendererDirtyRegions = 0;
    state.scenes.prepareStageBackdrop(this.invalidateTiles);
    state.resetSessionWorkspace();
    state.renderer.sceneCallbackFlag = (state.renderer.sceneCallbackFlag + 1) & 255;
    state.session.furthestVariant = 3;
    state.session.playerCount = 1;
    state.bands.resetSceneRendererState();
    this.bands.resetSceneContinuation();
    state.scenes.initializeSceneResourceAndHudTemplate(this.invalidateTiles);
    state.session.initializeEntityHeightLanes();
    state.renderer.rendererPhaseAndFlags = 16;
    state.renderer.rendererFlags = 27;
    state.hud.initializePlayerSessionState(this.invalidateTiles);

    for (;;) {
      state.renderer.rendererResponseCount = 255;
      state.renderer.sceneCallbackFlag = (state.renderer.sceneCallbackFlag + 1) & 255;
      state.hud.markTimerTileCellsDirty();
      state.audio.soundSequence = SoundSequence.Music;
      await this.runTitleMenuOrEnterDemo();
      state.hud.initializePlayerSessionState(this.invalidateTiles);
      let outcome: LifecycleOutcome = 'restart-stage';

      while (outcome === 'restart-stage') {
        this.boundary('stage.setup');
        state.hud.drawPlayerTurnLabel(this.invalidateTiles);
        state.scenes.prepareStageBackdrop(this.invalidateTiles);

        if (!(state.session.active.completionCountdown & BYTE_HIGH_BIT)) {
          if (state.session.active.progress !== 0 && (await this.awardRemainingTimeBonus())) {
            break;
          }

          state.session.advanceStageState();
        }

        if (
          state.scenes.prepareStageStartMessage(this.invalidateTiles) &&
          (await this.waitWithSceneUpdates(90))
        ) {
          break;
        }

        if (state.session.mode.kind !== 'attract') {
          state.session.initializeStageTimerDigits(
            () => state.hud.markTimerTileCellsDirty(),
            () => state.hud.updateStageTimerTiles(this.invalidateTiles),
          );
        }

        state.entityAssets.resetEntityPool();
        state.scenes.resetStageAttackProgress();
        state.session.initializeStageSpawnStream();
        const definition = getLevelDefinition(state.session.active.variant);

        state.renderer.foregroundColorA = definition.colors.primary;
        state.renderer.foregroundColorB = definition.colors.secondary;

        if (
          await this.initializeAndPrefillStageScene(
            definition.backgroundLayout,
            definition.colors.backdrop,
          )
        ) {
          break;
        }

        if (state.audio.soundSequence === 23) {
          state.audio.soundSequence = SoundSequence.Music;
        }

        state.session.active.completionCountdown = 250;
        this.boundary('stage.enter');
        outcome = await this.runStageFrames();
      }
    }
  }

  async runTitleMenuOrEnterDemo(): Promise<void> {
    this.boundary('menu.enter');
    const state = this.components;

    if (state.session.mode.kind === 'attract') {
      state.session.playerCount = state.session.savedPlayerCountBeforeDemo & 255;
    }

    state.session.alternate.variant = 0;
    state.session.active.progress = 0;
    state.session.alternate.progress = 0;
    state.session.stageEntryDepth = 0;
    state.session.active.completionCountdown = 250;
    state.session.alternate.completionCountdown = 250;
    state.session.active.stageTens = 48;
    state.session.alternate.stageTens = 48;
    state.session.active.stageOnes = 48;
    state.session.alternate.stageOnes = 48;
    const level = state.session.menuStageCharacter;

    state.session.active.variant = (level - 49) & 255;
    state.session.alternate.variant = (level - 49) & 255;
    state.session.active.stageOnes = (level - 1) & 255;
    state.session.alternate.stageOnes = (level - 1) & 255;
    state.scenes.prepareStageBackdrop(this.invalidateTiles);
    state.hud.drawHighScoreLeader(this.invalidateTiles);

    for (let cell = 39; cell >= 0; cell--) {
      this.components.renderer.overlayTiles[200 + cell] = 1;
      this.components.renderer.overlayTiles[240 + cell] = 1;
    }

    for (;;) {
      state.session.attractCountdown = 0;
      state.session.menuPlayerMarker = (state.session.playerCount | 48) & 255;
      state.session.menuDeviceMarker = (state.session.playerCount & 1 ? 47 : 83) & 255;
      drawEncodedTileText(state, TILE_TEXT.menu, 208, this.invalidateTiles);
      drawEncodedTileText(
        state,
        state.input.inputDeviceChoice === 0
          ? TILE_TEXT.keyboardControls
          : TILE_TEXT.joystickControls,
        573,
        this.invalidateTiles,
      );

      while (this.pollKey() !== 0) {
        // Drain buffered keys before accepting the next menu choice.
      }

      this.boundary('menu.ready');

      for (;;) {
        state.timing.waitCountdown = 3;
        const fire = this.readFire();
        const key = fire ? 0 : this.pollKey();

        if (fire || key === 52) {
          state.session.stageEntryDepth = (state.session.stageEntryDepth + 1) & 255;

          return;
        }

        if (key === 49) {
          let selected = state.session.menuStageCharacter - 48;

          if (selected === state.session.furthestVariant) {
            selected = 0;
          }

          state.session.active.variant = selected & 255;
          state.session.alternate.variant = selected & 255;
          state.session.active.stageOnes = (selected + 48) & 255;
          state.session.alternate.stageOnes = (selected + 48) & 255;
          state.session.menuStageCharacter = (selected + 49) & 255;
          break;
        }

        if (key === 50) {
          state.session.playerCount = (state.session.playerCount ^ 3) & 255;

          if (state.input.inputDeviceChoice > 1) {
            state.input.inputDeviceChoice = 1;
          }

          break;
        }

        if (key === 51) {
          state.input.inputDeviceChoice = (state.input.inputDeviceChoice ^ 1) & 255;
          break;
        }

        do {
          await this.renderFrame();
        } while (state.timing.waitCountdown !== 0);

        state.session.attractCountdown = (state.session.attractCountdown + 1) & 255;

        if (state.session.attractCountdown === 160) {
          state.session.savedPlayerCountBeforeDemo = state.session.playerCount & 255;
          state.session.playerCount = 0;
          state.session.active.variant = 0;

          return;
        }
      }
    }
  }

  async initializeAndPrefillStageScene(
    layout: BackgroundLayoutId,
    color: SceneColor,
  ): Promise<boolean> {
    const state = this.components;

    state.background.stageLayoutSelector = layout;
    state.stage.encounter.scrollGate = 'background-held';
    state.background.cameraScrollStep = 0;
    state.session.stageEntryDepth = 0;
    state.background.active = 1;
    state.scenes.loadSceneResourceAndResetViewport(6, this.invalidateTiles);
    state.background.resetBackgroundColumnSlots();
    state.background.initializeBackgroundColumnStream();

    for (let cell = 160; cell < 1024; cell++) {
      state.renderer.overlayTiles[cell] = 6;
      state.renderer.primaryTiles[cell] = 255;
    }

    state.renderer.backgroundColor = color;
    state.stage.advanceEncounters();
    state.actionFrames.advanceEntityActionFrames(this.actions);
    state.frames.updateEntitySpriteFrames();
    state.frames.primeZeroEntityFramePhases();
    state.entities.framesPending = (state.entities.framesPending + 1) & 255;
    state.background.worldColumn =
      (state.background.worldColumn & 65280) | (state.background.firstWorldColumn & 255);
    const finish = (state.background.firstWorldColumn + 40) & BYTE_MASK;

    state.background.setupEndColumn = finish & 255;
    state.background.cameraScrollStep = 8;
    do {
      state.background.interpretBackgroundColumnStream();

      if ((await this.waitWithSceneUpdates(0)) || (await this.handleAttractDemoExit())) {
        return true;
      }
    } while ((state.background.worldColumn & 255) < finish);

    state.background.cameraScrollStep = 0;
    state.session.stageEntryDepth = (state.session.stageEntryDepth - 1) & 255;

    return false;
  }

  async runStageFrames(): Promise<LifecycleOutcome> {
    const state = this.components;

    for (;;) {
      state.timing.waitCountdown = 3;

      if (state.session.mode.kind !== 'attract') {
        state.hud.drawActivePlayerScore(this.invalidateTiles);
      }

      state.background.interpretBackgroundColumnStream();
      state.background.updateScrollRequestFromPlayerX();
      state.stage.advanceEncounters();

      if (await this.handleAttractDemoExit()) {
        return 'attract';
      }

      const highScore = { returnToMenu: false };
      const outcome = await state.session.handlePlayerDeathOrStageCompletion({
        pollKey: () => this.pollKey(),
        redrawLives: () => state.hud.drawActivePlayerLives(this.invalidateTiles),
        markTimerTilesDirty: () => state.hud.markTimerTileCellsDirty(),
        enterHighScore: async () => {
          highScore.returnToMenu = (
            await state.highScores.insertHighScoreAndRequestName(this.highScores)
          ).returnToMenu;
        },
      });

      if (highScore.returnToMenu) {
        return 'attract';
      }

      if (outcome === 'end-demo') {
        await this.finishAttractDemo();

        return 'attract';
      }

      if (outcome !== 'continue') {
        return outcome;
      }

      state.session.tickStageTimeOrDrainStamina(() =>
        state.hud.updateStageTimerTiles(this.invalidateTiles),
      );
      state.hud.blinkLowTimeWarning(this.invalidateTiles);

      if (state.session.mode.kind !== 'attract') {
        state.hud.drawPlayerStamina(this.invalidateTiles);
        state.hud.updateOpponentStaminaPanel(this.invalidateTiles);
      }

      do {
        await this.renderFrame();
        this.boundary('stage.frame.after');
      } while (state.entities.framesPending !== 0);

      state.actionFrames.advanceEntityActionFrames(this.actions);
      state.frames.updateEntitySpriteFrames();
      state.frames.primeZeroEntityFramePhases();
      state.entities.framesPending = (state.entities.framesPending + 1) & 255;
      state.actors.prepareActions();
    }
  }

  async handleAttractDemoExit(): Promise<boolean> {
    const state = this.components;

    if (state.session.mode.kind !== 'attract') {
      return false;
    }

    if (this.pollKey() !== 0) {
      return true;
    }

    state.session.attractCountdown = (state.session.attractCountdown - 1) & 255;

    if (state.session.attractCountdown === 0) {
      return this.finishAttractDemo();
    }

    return this.readFire();
  }

  async finishAttractDemo(): Promise<boolean> {
    const state = this.components;

    state.session.active.score[0] = 0;
    state.session.active.score[1] = 0;
    state.session.active.score[2] = 0;

    if ((await state.highScores.insertHighScoreAndRequestName(this.highScores)).returnToMenu) {
      return true;
    }

    state.renderer.workspace.temporaryValues[0] = 100;
    do {
      if ((await this.waitWithSceneUpdates(3)) || this.readFire()) {
        return true;
      }

      state.renderer.workspace.temporaryValues[0] =
        (requiredAt(state.renderer.workspace.temporaryValues, 0) - 1) & 255;
    } while (requiredAt(state.renderer.workspace.temporaryValues, 0) !== 0);

    return true;
  }

  async awardRemainingTimeBonus(): Promise<boolean> {
    const state = this.components;

    drawEncodedTileText(state, TILE_TEXT.stageComplete, 412, this.invalidateTiles);

    if (
      (requiredAt(state.session.timeDigits, 0) |
        requiredAt(state.session.timeDigits, 1) |
        requiredAt(state.session.timeDigits, 2)) !==
      0
    ) {
      for (let digit = 2; digit >= 0; digit--) {
        this.components.renderer.primaryTiles[505 + digit] =
          requiredAt(this.components.renderer.primaryTiles, 19 + digit) & 255;
      }

      this.invalidateTiles({ left: 100, right: 112, top: 96, bottom: 104 });
      drawEncodedTileText(state, TILE_TEXT.timeBonus, 489, this.invalidateTiles);
    }

    this.components.renderer.workspace.sourceOrOverlay =
      (this.components.renderer.workspace.sourceOrOverlay & 65280) | 10;
    do {
      state.score.addPackedBcdScore(
        { low: requiredAt(state.session.timeDigits, 2), middle: 0 },
        () => state.hud.drawActivePlayerLives(this.invalidateTiles),
      );
      state.score.addPackedBcdScore(
        { low: (requiredAt(state.session.timeDigits, 1) * 16) & BYTE_MASK, middle: 0 },
        () => state.hud.drawActivePlayerLives(this.invalidateTiles),
      );
      state.score.addPackedBcdScore(
        { low: 0, middle: requiredAt(state.session.timeDigits, 0) },
        () => state.hud.drawActivePlayerLives(this.invalidateTiles),
      );
      this.components.renderer.workspace.sourceOrOverlay =
        (this.components.renderer.workspace.sourceOrOverlay & 65280) |
        (((this.components.renderer.workspace.sourceOrOverlay & 255) - 1) & 255);
    } while ((this.components.renderer.workspace.sourceOrOverlay & 255) !== 0);

    state.hud.drawActivePlayerScore(this.invalidateTiles);

    if (await this.waitWithSceneUpdates(150)) {
      return true;
    }

    state.scenes.loadSceneResourceAndResetViewport(6, this.invalidateTiles);

    return false;
  }
}
