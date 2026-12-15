import type { StreetScenery } from '../streets/scenery.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/setup.js';
import type { StreetRegistry } from '../streets/registry.js';
import { GameBoundary } from '../boundary.js';
import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import type { FlowStep, LifecycleOutcome } from '../session/players.js';
import type { SceneColor } from '../rendering/raster/sprite-colours.js';
import { requiredAt } from '../encoding.js';
import { STAGE_HELD } from '../session/stage-completion.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { drawScreenText } from '../rendering/tiles.js';
import { EDGE_MASK } from '../rendering/scene/edge-mask.js';
import { GameParameters } from '../parameters.js';
import { screenText } from '../ui/screen-text.js';

/** What a stage needs of the game: its drawing, waits and the stage components. */
export type StagePlayContext = Pick<
  BadstrGame,
  | 'actions'
  | 'boundary'
  | 'invalidateTiles'
  | 'waitWithSceneUpdates'
  | 'renderFrame'
  | 'pollKey'
  | 'highScores'
  | 'attract'
> & {
  readonly components: Pick<
    GameComponents,
    | 'session'
    | 'hud'
    | 'labels'
    | 'scenes'
    | 'renderer'
    | 'entities'
    | 'camera'
    | 'frames'
    | 'stage'
    | 'background'
    | 'audio'
    | 'actionFrames'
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
      if ((await this.enterStage()) === 'to-menu') {
        return;
      }

      outcome = await this.runStageFrames();
    }
  }

  /** Show the stage's cards and prepare its scene; 'to-menu' when a key or the demo's end leaves. */
  private async enterStage(): Promise<FlowStep> {
    const state = this.game.components;

    this.game.boundary(GameBoundary.StageSetup);
    state.hud.drawPlayerTurnLabel(this.game.invalidateTiles);
    state.scenes.prepareStageBackdrop(this.game.invalidateTiles);

    if ((await this.leaveClearedStage()) === 'to-menu') {
      return 'to-menu';
    }

    if (
      state.scenes.prepareStageStartMessage(this.game.invalidateTiles) &&
      (await this.game.waitWithSceneUpdates(GameParameters.stage.startMessageUpdates))
    ) {
      return 'to-menu';
    }

    const definition = this.resetStageState();

    if (
      (await this.setUpStageScene(definition.scenery, definition.colors.backdrop)) === 'to-menu'
    ) {
      return 'to-menu';
    }

    if (state.audio.playing === SoundCueId.Knockdown) {
      state.audio.playMusic();
    }

    state.session.active.completion = STAGE_HELD;
    this.game.boundary(GameBoundary.StageEnter);

    return 'continue';
  }

  /** After a cleared stage, show its time bonus and advance the stage state; 'to-menu' when a key leaves. */
  private async leaveClearedStage(): Promise<FlowStep> {
    const state = this.game.components;

    if (state.session.active.completion.kind !== 'clearing') {
      return 'continue';
    }

    if (
      state.session.active.hasPassedStage &&
      (await this.awardRemainingTimeBonus()) === 'to-menu'
    ) {
      return 'to-menu';
    }

    state.session.advanceStageState();

    return 'continue';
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
    state.stage.startActiveStreet();
    const definition = state.streets.definition(state.session.active.streetId);

    state.renderer.foregroundColorA = definition.colors.primary;
    state.renderer.foregroundColorB = definition.colors.secondary;

    return definition;
  }

  /** Build the stage's first screen and scroll to where play starts; 'to-menu' when a key or the demo's end leaves. */
  private async setUpStageScene(scenery: StreetScenery, color: SceneColor): Promise<FlowStep> {
    const state = this.game.components;

    state.stage.encounter.scrollGate = 'background-held';
    state.camera.stepUnits = 0;
    state.scenes.loadSceneResourceAndResetViewport(
      SCENE_BACKGROUND_COLOR,
      this.game.invalidateTiles,
    );
    const entryColumn = state.background.enterStreet(scenery);

    // The band compositor takes ownership of these eight live edge-mask rows.
    state.renderer.primaryTiles.fill(EDGE_MASK.glyph, EDGE_MASK.firstCell);
    state.renderer.backgroundColor = color;
    state.stage.advanceEncounters();
    state.actionFrames.advanceEntityActionFrames(this.game.actions);
    state.frames.updateEntitySpriteFrames();
    state.frames.settlePendingFramePhases();
    state.entities.framesPending++;
    const firstPlayableColumn = state.camera.beginPrefill(entryColumn);

    do {
      state.background.holdAtStreetEnd();

      if (
        (await this.game.waitWithSceneUpdates(0)) ||
        (await this.game.attract.checkExit()) === 'to-menu'
      ) {
        return 'to-menu';
      }
    } while (state.camera.worldColumn < firstPlayableColumn);

    state.camera.stepUnits = 0;

    return 'continue';
  }

  private async runStageFrames(): Promise<LifecycleOutcome> {
    const state = this.game.components;

    for (;;) {
      this.followPlayer();

      if ((await this.game.attract.checkExit()) === 'to-menu') {
        return 'attract';
      }

      const outcome = await state.session.stageOutcome({
        pollKey: () => this.game.pollKey(),
        redrawLives: () => state.hud.drawActivePlayerLives(this.game.invalidateTiles),
        markTimerTilesDirty: () => state.hud.markTimerTileCellsDirty(),
        streetHeldAtEnd: () => state.stage.heldAtEnd,
        enterHighScore: () => state.highScores.runHighScoreScreen(this.game.highScores),
      });

      if (outcome === 'end-demo') {
        await this.game.attract.finish();

        return 'attract';
      }

      if (outcome !== 'continue') {
        return outcome;
      }

      this.updateStatusPanels();

      do {
        await this.game.renderFrame();
        this.game.boundary(GameBoundary.StageFrameAfter);
      } while (state.entities.framesPending !== 0);

      this.prepareNextFrame();
    }
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    const state = this.game.components;

    if (state.session.mode.kind !== 'attract') {
      state.hud.drawActivePlayerScore(this.game.invalidateTiles);
    }

    state.background.holdAtStreetEnd();
    const player = requiredAt(state.entities.items, state.entities.playerEntitySlot);

    state.camera.followPlayer(player.x);
    state.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const state = this.game.components;

    state.session.tickStageClock(() => state.hud.updateStageTimerTiles(this.game.invalidateTiles));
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

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    const state = this.game.components;

    drawScreenText(state, screenText.stageComplete, this.game.invalidateTiles);

    if (state.session.stageSecondsRemaining !== 0) {
      state.hud.view.copyClockToTimeBonus(this.game.invalidateTiles);
      drawScreenText(state, screenText.timeBonus, this.game.invalidateTiles);
    }

    state.score.awardTimeBonus(state.session.stageSecondsRemaining, () =>
      state.hud.drawActivePlayerLives(this.game.invalidateTiles),
    );
    state.hud.drawActivePlayerScore(this.game.invalidateTiles);

    if (await this.game.waitWithSceneUpdates(GameParameters.stage.completeBannerUpdates)) {
      return 'to-menu';
    }

    state.scenes.loadSceneResourceAndResetViewport(
      SCENE_BACKGROUND_COLOR,
      this.game.invalidateTiles,
    );

    return 'continue';
  }
}
