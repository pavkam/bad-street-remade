import { placeTitlePicture } from './rendering/opening-picture.js';
import { NO_SCORE } from './session/score-value.js';
import { STAGE_HELD_COUNTDOWN, stagePhase } from './session/stage-completion.js';
import { hudInk, hudLayout } from '../data/hud-layout.js';
import { otherInputDevice } from './input/controls.js';
import { screenText } from '../data/screen-text.js';
import { SoundCueId } from '../data/sound-cues.js';
import { type RandomInteger, randomInteger } from './random.js';
import { type GameArtwork, type IndexedBitmap, spriteImagesInPoseOrder } from '../resources.js';
import { BYTE_MASK, requiredAt } from './encoding.js';

import { ControlButton, SoundSequence } from './game-rules.js';
import type { LevelRegistry } from './levels/registry.js';
import { resetSessionWorkspace } from './session-reset.js';
import { GameComponents } from './components.js';
import type { GameKeyboard } from './input/keyboard.js';
import { createVideoBuffers, type VideoBuffers } from './rendering/video-buffers.js';
import type { DisplayProfile, Presentation } from './rendering/video-format.js';
import type { SceneFrameEnvironment } from './rendering/scene/frame.js';
import { EDGE_MASK_CELL, EDGE_MASK_GLYPH, RESPONSE_IDLE } from './rendering/scene/view.js';
import { INITIAL_FURTHEST_VARIANT, type LifecycleOutcome } from './session/players.js';
import { drawScreenText, type InvalidateTiles } from './rendering/tiles.js';
import type { HighScoreServices } from './session/high-scores.js';
import type { GameSpeaker } from './audio/speaker.js';
import { type GameClock, waitNominalSecondsOrKey } from './clock.js';
import type { BackgroundLayoutId } from '../data/backgrounds.js';
import type { SceneColor } from './rendering/scene/colors.js';

const ATTRACT_EXIT_WAITS = 100;
/** Scene updates the "STAGE n" message and the stage-complete banner stay up. */
const STAGE_START_MESSAGE_UPDATES = 90;
const STAGE_COMPLETE_BANNER_UPDATES = 150;
/** Scene updates between menu and stage polls. */
const MENU_POLL_UPDATES = 3;
/** Menu polls (three updates each) without a key before the attract demo starts. */
const MENU_IDLE_ROUNDS_BEFORE_DEMO = 160;

export interface GameEnvironment {
  /** The streets to play; the original ten when absent. */
  readonly levels?: LevelRegistry;
  randomInteger?: RandomInteger;
  graphics?: DisplayProfile;
  clock: GameClock;
  speaker: GameSpeaker;
  /** Show a picture; `null` is the profile before a renderer has chosen one, which shows nothing. */
  present(video: Uint8Array, presentation: Presentation | null): void;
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
  private spriteImages: readonly IndexedBitmap[] | undefined;

  /** The sprite pictures by pose number, resolved from their names the first time they are drawn. */
  get sprites(): readonly IndexedBitmap[] {
    this.spriteImages ??= spriteImagesInPoseOrder(
      this.assets.sprites,
      this.components.definitions.frames,
    );

    return this.spriteImages;
  }

  readonly buffers: VideoBuffers;
  readonly keyboard: GameKeyboard;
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
    this.components = new GameComponents(undefined, environment.randomInteger ?? randomInteger, {
      levels: environment.levels,
    });
    this.keyboard = this.components.keyboard;
    this.actions = this.components.actionFrames.createEntityActionServices({
      controls: this.keyboard,
      redrawLives: () => this.components.hud.drawActivePlayerLives(this.invalidateTiles),
    });
    this.frameEnvironment = {
      clock: environment.clock,
      present: () => environment.present(this.buffers.video, this.components.renderer.profile),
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

      this.components.audio.tick(this.environment.speaker);
    }
  }

  pollKey(): string | undefined {
    this.serviceSoundTimer();
    const result = this.keyboard.pollKeysAndHotkeys(this.environment.speaker);

    if (this.stopped || result.exited) {
      throw new GameExit(result.exited ? result.exitCode : 0);
    }

    this.components.input.cachedKey = result.key;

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
      this.frameEnvironment,
    );
    this.serviceSoundTimer();
    this.environment.present(this.buffers.video, this.components.renderer.profile);
    this.boundary('frame.after');
  }

  async waitWithSceneUpdates(delay: number): Promise<boolean> {
    this.components.timing.waitCountdown = delay;
    do {
      if (this.pollKey() === '1') {
        return true;
      }

      await this.renderFrame();
    } while (this.components.timing.waitCountdown !== 0);

    return false;
  }

  /** Present bundled opening artwork in the original order before entering the menu loop. */
  async run(): Promise<void> {
    const state = this.components;

    state.input.activeLowControls = ControlButton.All;
    this.environment.present(this.assets.splash, 'splash');
    await waitNominalSecondsOrKey(this.environment.clock, 3, () => this.pollKey());
    this.soundTicks = this.environment.clock.readTick();
    this.soundTimerActive = true;

    if (this.buffers.kind === 'ega') {
      state.ega.initializeEgaVideoWorkBuffers(this.buffers);
    } else {
      state.cga.initializeCgaVideoWorkBuffers();
    }

    placeTitlePicture(this.assets.title[this.buffers.kind], this.buffers);
    state.audio.soundSequence = SoundSequence.Music;
    this.environment.present(this.buffers.video, state.renderer.profile);
    await waitNominalSecondsOrKey(this.environment.clock, 3, () => this.pollKey());
    state.renderer.glyphs = this.assets.glyphs;
    state.audio.soundSequence = SoundSequence.Music;
    await this.runSessionLoop();
  }

  async runSessionLoop(): Promise<void> {
    const state = this.components;

    this.prepareSessionScreen();

    for (;;) {
      state.renderer.rendererResponseCount = RESPONSE_IDLE;
      state.renderer.holdBoundaryResponse();
      state.hud.markTimerTileCellsDirty();
      state.audio.soundSequence = SoundSequence.Music;
      await this.runTitleMenuOrEnterDemo();
      state.hud.initializePlayerSessionState(this.invalidateTiles);
      await this.playStages();
    }
  }

  private prepareSessionScreen(): void {
    const state = this.components;

    state.renderer.renderingEnabled = false;
    state.scenes.prepareStageBackdrop(this.invalidateTiles);
    resetSessionWorkspace(state);
    state.renderer.holdBoundaryResponse();
    state.session.furthestVariant = INITIAL_FURTHEST_VARIANT;
    state.session.playerCount = 1;
    state.scenes.resetSceneRendererState();
    state.scenes.initializeSceneResourceAndHudTemplate(this.invalidateTiles);
    state.session.initializeEntityHeightLanes();
    state.renderer.renderingEnabled = true;
    state.hud.initializePlayerSessionState(this.invalidateTiles);
  }

  /** Play stage after stage until the game returns to the menu. */
  private async playStages(): Promise<void> {
    let outcome: LifecycleOutcome = 'restart-stage';

    while (outcome === 'restart-stage') {
      if (!(await this.enterStage())) {
        return;
      }

      outcome = await this.runStageFrames();
    }
  }

  /** Show the stage's cards and prepare its scene; false when a key or the demo's end leaves for the menu. */
  private async enterStage(): Promise<boolean> {
    const state = this.components;

    this.boundary('stage.setup');
    state.hud.drawPlayerTurnLabel(this.invalidateTiles);
    state.scenes.prepareStageBackdrop(this.invalidateTiles);

    if (stagePhase(state.session.active.completionCountdown) === 'clearing') {
      if (
        state.session.active.passedStageDigit !== undefined &&
        (await this.awardRemainingTimeBonus())
      ) {
        return false;
      }

      state.session.advanceStageState();
    }

    if (
      state.scenes.prepareStageStartMessage(this.invalidateTiles) &&
      (await this.waitWithSceneUpdates(STAGE_START_MESSAGE_UPDATES))
    ) {
      return false;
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
    const definition = state.levels.definition(state.session.active.variant);

    state.renderer.foregroundColorA = definition.colors.primary;
    state.renderer.foregroundColorB = definition.colors.secondary;

    if (
      await this.initializeAndPrefillStageScene(
        definition.backgroundLayout,
        definition.colors.backdrop,
      )
    ) {
      return false;
    }

    if (state.audio.soundSequence === SoundCueId.Knockdown) {
      state.audio.soundSequence = SoundSequence.Music;
    }

    state.session.active.completionCountdown = STAGE_HELD_COUNTDOWN;
    this.boundary('stage.enter');

    return true;
  }

  async runTitleMenuOrEnterDemo(): Promise<void> {
    this.boundary('menu.enter');
    const state = this.components;

    if (state.session.mode.kind === 'attract') {
      state.session.playerCount = state.session.savedPlayerCountBeforeDemo;
    }

    state.session.alternate.variant = 0;
    state.session.active.passedStageDigit = undefined;
    state.session.alternate.passedStageDigit = undefined;
    state.session.active.completionCountdown = STAGE_HELD_COUNTDOWN;
    state.session.alternate.completionCountdown = STAGE_HELD_COUNTDOWN;
    state.session.selectStartingStage(state.session.menuStage);
    state.scenes.prepareStageBackdrop(this.invalidateTiles);
    state.hud.drawHighScoreLeader(this.invalidateTiles);

    state.renderer.overlayTiles.fill(
      hudInk.blank,
      hudLayout.menuBlankInkRows.from,
      hudLayout.menuBlankInkRows.to,
    );

    for (;;) {
      this.drawMenu();

      while (this.pollKey() !== undefined) {
        // Drain buffered keys before accepting the next menu choice.
      }

      this.boundary('menu.ready');

      if ((await this.waitForMenuChoice()) !== 'changed') {
        return;
      }
    }
  }

  private drawMenu(): void {
    const state = this.components;

    state.session.attractCountdown = 0;
    state.session.menuPlayers = state.session.playerCount;
    drawScreenText(state, screenText.menu, this.invalidateTiles);
    drawScreenText(
      state,
      state.input.inputDevice === 'keyboard'
        ? screenText.keyboardControls
        : screenText.joystickControls,
      this.invalidateTiles,
    );
  }

  /**
   * Poll the menu until a choice is made: 'changed' after a setting was picked (the menu redraws),
   * 'start' to play, or 'demo' after the idle time has passed.
   */
  private async waitForMenuChoice(): Promise<'changed' | 'start' | 'demo'> {
    const state = this.components;

    for (;;) {
      state.timing.waitCountdown = MENU_POLL_UPDATES;
      const fire = this.readFire();
      const key = fire ? undefined : this.pollKey();

      if (fire || key === '4') {
        return 'start';
      }

      if (key === '1') {
        let selected = state.session.menuStage + 1;

        if (selected === state.session.furthestVariant) {
          selected = 0;
        }

        state.session.selectStartingStage(selected);
        state.session.menuStage = selected;

        return 'changed';
      }

      if (key === '2') {
        state.session.playerCount = state.session.playerCount === 1 ? 2 : 1;

        return 'changed';
      }

      if (key === '3') {
        state.input.inputDevice = otherInputDevice(state.input.inputDevice);

        return 'changed';
      }

      do {
        await this.renderFrame();
      } while (state.timing.waitCountdown !== 0);

      state.session.attractCountdown++;

      if (state.session.attractCountdown === MENU_IDLE_ROUNDS_BEFORE_DEMO) {
        state.session.savedPlayerCountBeforeDemo = state.session.playerCount;
        state.session.playerCount = 0;
        state.session.active.variant = 0;

        return 'demo';
      }
    }
  }

  async initializeAndPrefillStageScene(
    layout: BackgroundLayoutId,
    color: SceneColor,
  ): Promise<boolean> {
    const state = this.components;

    state.stage.encounter.scrollGate = 'background-held';
    state.camera.stepPixels = 0;
    state.scenes.loadSceneResourceAndResetViewport(6, this.invalidateTiles);
    const entryColumn = state.background.enterStreet(layout);

    // The band compositor takes ownership of these eight live edge-mask rows.
    state.renderer.primaryTiles.fill(EDGE_MASK_GLYPH, EDGE_MASK_CELL);
    state.renderer.backgroundColor = color;
    state.stage.advanceEncounters();
    state.actionFrames.advanceEntityActionFrames(this.actions);
    state.frames.updateEntitySpriteFrames();
    state.frames.primeZeroEntityFramePhases();
    state.entities.framesPending++;
    const firstPlayableColumn = state.camera.beginPrefill(entryColumn);

    do {
      state.background.updateStreetCues();

      if ((await this.waitWithSceneUpdates(0)) || (await this.handleAttractDemoExit())) {
        return true;
      }
    } while (state.camera.worldColumn < firstPlayableColumn);

    state.camera.stepPixels = 0;

    return false;
  }

  async runStageFrames(): Promise<LifecycleOutcome> {
    const state = this.components;

    for (;;) {
      state.timing.waitCountdown = MENU_POLL_UPDATES;

      if (state.session.mode.kind !== 'attract') {
        state.hud.drawActivePlayerScore(this.invalidateTiles);
      }

      state.background.updateStreetCues();
      const player = requiredAt(state.entities.items, state.entities.playerEntitySlot);

      state.camera.followPlayer(player.x);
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
      state.entities.framesPending++;
      state.actors.prepareActions();
    }
  }

  async handleAttractDemoExit(): Promise<boolean> {
    const state = this.components;

    if (state.session.mode.kind !== 'attract') {
      return false;
    }

    if (this.pollKey() !== undefined) {
      return true;
    }

    // The original counts this down in a byte: a demo that outlasts its countdown wraps to 255.
    state.session.attractCountdown = (state.session.attractCountdown - 1) & BYTE_MASK;

    if (state.session.attractCountdown === 0) {
      return this.finishAttractDemo();
    }

    return this.readFire();
  }

  async finishAttractDemo(): Promise<boolean> {
    const state = this.components;

    state.session.active.score = NO_SCORE;

    if ((await state.highScores.insertHighScoreAndRequestName(this.highScores)).returnToMenu) {
      return true;
    }

    for (let remaining = ATTRACT_EXIT_WAITS; remaining > 0; remaining--) {
      if ((await this.waitWithSceneUpdates(3)) || this.readFire()) {
        return true;
      }
    }

    return true;
  }

  async awardRemainingTimeBonus(): Promise<boolean> {
    const state = this.components;

    drawScreenText(state, screenText.stageComplete, this.invalidateTiles);

    if (state.session.stageSecondsRemaining !== 0) {
      const { primaryTiles } = state.renderer;

      for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
        primaryTiles[hudLayout.timeBonusDigits.at + digit] = requiredAt(
          primaryTiles,
          hudLayout.timer.at + digit,
        );
      }

      this.invalidateTiles(hudLayout.timeBonusDigits.dirty);
      drawScreenText(state, screenText.timeBonus, this.invalidateTiles);
    }

    state.score.awardTimeBonus(state.session.stageSecondsRemaining, () =>
      state.hud.drawActivePlayerLives(this.invalidateTiles),
    );
    state.hud.drawActivePlayerScore(this.invalidateTiles);

    if (await this.waitWithSceneUpdates(STAGE_COMPLETE_BANNER_UPDATES)) {
      return true;
    }

    state.scenes.loadSceneResourceAndResetViewport(6, this.invalidateTiles);

    return false;
  }
}
