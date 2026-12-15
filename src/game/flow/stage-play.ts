import type { BackgroundLayoutId } from '../world/street-cues.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/setup.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import type { LifecycleOutcome } from '../session/players.js';
import type { SceneColor } from '../rendering/scene/colors.js';
import { requiredAt } from '../encoding.js';
import { STAGE_HELD_COUNTDOWN, stagePhase } from '../session/stage-completion.js';
import { SoundCueId, SoundSequence } from '../audio/sound-cues.js';
import { drawScreenText } from '../rendering/tiles.js';
import { EDGE_MASK_CELL, EDGE_MASK_GLYPH } from '../rendering/scene/view.js';
import { hudLayout } from '../ui/hud-layout.js';
import { GameParameters } from '../parameters.js';
import { screenText } from '../ui/screen-text.js';

/** Scene updates between stage polls. */
const STAGE_STEP_UPDATES = 3;

/** What a stage needs of the game: its drawing, waits and the stage components. */
export type StagePlayContext = Pick<
  BadstrGame,
  | 'actions'
  | 'boundary'
  | 'invalidateTiles'
  | 'waitWithSceneUpdates'
  | 'handleAttractDemoExit'
  | 'renderFrame'
  | 'pollKey'
  | 'highScores'
  | 'finishAttractDemo'
> & {
  readonly components: Pick<
    GameComponents,
    | 'session'
    | 'hud'
    | 'scenes'
    | 'renderer'
    | 'entities'
    | 'camera'
    | 'frames'
    | 'stage'
    | 'background'
    | 'audio'
    | 'actionFrames'
    | 'timing'
    | 'streets'
    | 'score'
    | 'highScores'
    | 'entityAssets'
    | 'actors'
  >;
};

/** Playing the stages: each stage's cards, scene set-up, frame loop and time-bonus screen. */
export class StagePlay {
  constructor(private readonly game: StagePlayContext) {}

  /** Play stage after stage until the game returns to the menu. */
  async playStages(): Promise<void> {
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
    const state = this.game.components;

    this.game.boundary('stage.setup');
    state.hud.drawPlayerTurnLabel(this.game.invalidateTiles);
    state.scenes.prepareStageBackdrop(this.game.invalidateTiles);

    if (await this.leaveClearedStage()) {
      return false;
    }

    if (
      state.scenes.prepareStageStartMessage(this.game.invalidateTiles) &&
      (await this.game.waitWithSceneUpdates(GameParameters.stage.startMessageUpdates))
    ) {
      return false;
    }

    const definition = this.resetStageState();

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
    this.game.boundary('stage.enter');

    return true;
  }

  /** After a cleared stage, show its time bonus and advance the stage state; true when a key leaves. */
  private async leaveClearedStage(): Promise<boolean> {
    const state = this.game.components;

    if (stagePhase(state.session.active.completionCountdown) !== 'clearing') {
      return false;
    }

    if (
      state.session.active.passedStageDigit !== undefined &&
      (await this.awardRemainingTimeBonus())
    ) {
      return true;
    }

    state.session.advanceStageState();

    return false;
  }

  /** Reset the timer, entity pool, attack progress and spawn stream; returns the stage's definition. */
  private resetStageState(): ReturnType<StreetRegistry['definition']> {
    const state = this.game.components;

    if (state.session.mode.kind !== 'attract') {
      state.session.initializeStageTimerDigits(
        () => state.hud.markTimerTileCellsDirty(),
        () => state.hud.updateStageTimerTiles(this.game.invalidateTiles),
      );
    }

    state.entityAssets.resetEntityPool();
    state.scenes.resetStageAttackProgress();
    state.session.initializeStageSpawnStream();
    const definition = state.streets.definition(state.session.active.streetId);

    state.renderer.foregroundColorA = definition.colors.primary;
    state.renderer.foregroundColorB = definition.colors.secondary;

    return definition;
  }

  async initializeAndPrefillStageScene(
    layout: BackgroundLayoutId,
    color: SceneColor,
  ): Promise<boolean> {
    const state = this.game.components;

    state.stage.encounter.scrollGate = 'background-held';
    state.camera.stepPixels = 0;
    state.scenes.loadSceneResourceAndResetViewport(
      SCENE_BACKGROUND_COLOR,
      this.game.invalidateTiles,
    );
    const entryColumn = state.background.enterStreet(layout);

    // The band compositor takes ownership of these eight live edge-mask rows.
    state.renderer.primaryTiles.fill(EDGE_MASK_GLYPH, EDGE_MASK_CELL);
    state.renderer.backgroundColor = color;
    state.stage.advanceEncounters();
    state.actionFrames.advanceEntityActionFrames(this.game.actions);
    state.frames.updateEntitySpriteFrames();
    state.frames.settlePendingFramePhases();
    state.entities.framesPending++;
    const firstPlayableColumn = state.camera.beginPrefill(entryColumn);

    do {
      state.background.updateStreetCues();

      if ((await this.game.waitWithSceneUpdates(0)) || (await this.game.handleAttractDemoExit())) {
        return true;
      }
    } while (state.camera.worldColumn < firstPlayableColumn);

    state.camera.stepPixels = 0;

    return false;
  }

  async runStageFrames(): Promise<LifecycleOutcome> {
    const state = this.game.components;

    for (;;) {
      this.followPlayer();

      if (await this.game.handleAttractDemoExit()) {
        return 'attract';
      }

      const highScore = { returnToMenu: false };
      const outcome = await state.session.handlePlayerDeathOrStageCompletion({
        pollKey: () => this.game.pollKey(),
        redrawLives: () => state.hud.drawActivePlayerLives(this.game.invalidateTiles),
        markTimerTilesDirty: () => state.hud.markTimerTileCellsDirty(),
        enterHighScore: async () => {
          highScore.returnToMenu = (
            await state.highScores.insertHighScoreAndRequestName(this.game.highScores)
          ).returnToMenu;
        },
      });

      if (highScore.returnToMenu) {
        return 'attract';
      }

      if (outcome === 'end-demo') {
        await this.game.finishAttractDemo();

        return 'attract';
      }

      if (outcome !== 'continue') {
        return outcome;
      }

      this.updateStatusPanels();

      do {
        await this.game.renderFrame();
        this.game.boundary('stage.frame.after');
      } while (state.entities.framesPending !== 0);

      this.prepareNextFrame();
    }
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    const state = this.game.components;

    state.timing.waitCountdown = STAGE_STEP_UPDATES;

    if (state.session.mode.kind !== 'attract') {
      state.hud.drawActivePlayerScore(this.game.invalidateTiles);
    }

    state.background.updateStreetCues();
    const player = requiredAt(state.entities.items, state.entities.playerEntitySlot);

    state.camera.followPlayer(player.x);
    state.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const state = this.game.components;

    state.session.tickStageTimeOrDrainStamina(() =>
      state.hud.updateStageTimerTiles(this.game.invalidateTiles),
    );
    state.hud.blinkLowTimeWarning(this.game.invalidateTiles);

    if (state.session.mode.kind !== 'attract') {
      state.hud.drawPlayerStamina(this.game.invalidateTiles);
      state.hud.updateOpponentStaminaPanel(this.game.invalidateTiles);
    }
  }

  /** After a frame is shown: advance the actions and sprite frames and choose the next actions. */
  private prepareNextFrame(): void {
    const state = this.game.components;

    state.actionFrames.advanceEntityActionFrames(this.game.actions);
    state.frames.updateEntitySpriteFrames();
    state.frames.settlePendingFramePhases();
    state.entities.framesPending++;
    state.actors.prepareActions();
  }

  async awardRemainingTimeBonus(): Promise<boolean> {
    const state = this.game.components;

    drawScreenText(state, screenText.stageComplete, this.game.invalidateTiles);

    if (state.session.stageSecondsRemaining !== 0) {
      const { primaryTiles } = state.renderer;

      for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
        primaryTiles[hudLayout.timeBonusDigits.at + digit] = requiredAt(
          primaryTiles,
          hudLayout.timer.at + digit,
        );
      }

      this.game.invalidateTiles(hudLayout.timeBonusDigits.dirty);
      drawScreenText(state, screenText.timeBonus, this.game.invalidateTiles);
    }

    state.score.awardTimeBonus(state.session.stageSecondsRemaining, () =>
      state.hud.drawActivePlayerLives(this.game.invalidateTiles),
    );
    state.hud.drawActivePlayerScore(this.game.invalidateTiles);

    if (await this.game.waitWithSceneUpdates(GameParameters.stage.completeBannerUpdates)) {
      return true;
    }

    state.scenes.loadSceneResourceAndResetViewport(
      SCENE_BACKGROUND_COLOR,
      this.game.invalidateTiles,
    );

    return false;
  }
}
