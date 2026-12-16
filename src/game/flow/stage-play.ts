import type { StreetScenery } from '../streets/scenery.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/setup.js';
import type { StreetRegistry } from '../streets/registry.js';
import { GameBoundary } from '../boundary.js';
import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import type { FlowStep } from '../session/players.js';
import { EntityKind } from '../entities/kinds.js';
import type { SceneColor } from '../rendering/raster/sprite-colours.js';
import { STAGE_HELD } from '../session/stage-completion.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { drawScreenText } from '../rendering/tiles.js';
import { EDGE_MASK } from '../rendering/scene/edge-mask.js';
import { GameParameters } from '../parameters.js';
import { screenText } from '../ui/screen-text.js';

/** What happens after a frame: play goes on, the stage restarts, or the game leaves for the demo or the menu. */
export type LifecycleOutcome = 'continue' | 'restart-stage' | 'attract' | 'end-demo';

/** The '1' key leaves a stage for the attract demo (the menu's one-player key, still down). */
const LEAVE_STAGE_KEY = '1';

/** What a stage needs of the game: its drawing, waits and the stage components. */
export type StagePlayContext = Pick<
  BadstrGame,
  | 'actions'
  | 'boundary'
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
    | 'invalidateTiles'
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
    state.hud.drawPlayerTurnLabel();
    state.scenes.prepareStageBackdrop();

    if ((await this.leaveClearedStage()) === 'to-menu') {
      return 'to-menu';
    }

    if (
      state.scenes.prepareStageStartMessage() &&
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
      state.session.startStageClock();
      state.hud.markTimerTileCellsDirty();
      state.hud.updateStageTimerTiles();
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
    state.scenes.loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR);
    const entryColumn = state.background.enterStreet(scenery);

    // The band compositor takes ownership of these eight live edge-mask rows.
    state.renderer.primaryTiles.fill(EDGE_MASK.glyph, EDGE_MASK.firstCell);
    state.renderer.backgroundColor = color;
    state.stage.advanceEncounters();
    state.actionFrames.advanceEntityActionFrames(this.game.actions);
    state.frames.showSelectedPoses();
    state.entities.actorsMovedSincePicture = true;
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
    for (;;) {
      this.followPlayer();

      if ((await this.game.attract.checkExit()) === 'to-menu') {
        return 'attract';
      }

      const outcome = await this.outcomeAfterCheck();

      if (outcome === 'end-demo') {
        await this.game.attract.finish();

        return 'attract';
      }

      if (outcome !== 'continue') {
        return outcome;
      }

      this.updateStatusPanels();

      // One picture: preparing it clears the flag the actions set, so it is never shown twice.
      await this.game.renderFrame();
      this.game.boundary(GameBoundary.StageFrameAfter);

      this.prepareNextFrame();
    }
  }

  /**
   * What the stage does after the demo's exit check: a key leaves for the demo, a dead player costs a
   * life (and ends the demo, or the game on the last one), and a cleared street starts again on the
   * next. The session answers and changes the players; this owns what the screens and the entities do.
   */
  async outcomeAfterCheck(): Promise<LifecycleOutcome> {
    const state = this.game.components;
    const { session } = state;

    if (this.game.pollKey() === LEAVE_STAGE_KEY) {
      return 'attract';
    }

    if (state.entities.player.role !== EntityKind.Player) {
      if (session.mode.kind === 'attract') {
        return 'end-demo';
      }

      const exhausted = session.takeLife();
      let returnToMenu = false;

      state.hud.drawActivePlayerLives();

      if (exhausted) {
        state.hud.markTimerTileCellsDirty();
        ({ returnToMenu } = await state.highScores.runHighScoreScreen(this.game.highScores));
      }

      session.switchPlayerState();

      if (session.gameOver) {
        return 'attract';
      }

      this.leaveStage();

      return returnToMenu ? 'attract' : 'restart-stage';
    }

    const cleared = session.stageCleared(
      () => state.stage.heldAtEnd && state.entities.countActiveNonplayerEntities() === 0,
    );

    if (!cleared) {
      return 'continue';
    }

    this.leaveStage();

    return 'restart-stage';
  }

  /** A stage is over: its flying pieces stop, the street's edge holds, the clock panel is redrawn. */
  private leaveStage(): void {
    const state = this.game.components;

    for (const { entity } of state.entities.allSlots()) {
      entity.motion.updatesLeft = 0;
    }

    state.renderer.response.clear();
    state.renderer.response.holdStreetEdge();
    state.session.leaveStage();
    state.hud.markTimerTileCellsDirty();
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    const state = this.game.components;

    if (state.session.mode.kind !== 'attract') {
      state.hud.drawActivePlayerScore();
    }

    state.background.holdAtStreetEnd();
    const { player } = state.entities;

    state.camera.followPlayer(player.x);
    state.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const state = this.game.components;

    if (state.session.updateStageClock()) {
      state.hud.updateStageTimerTiles();
    }

    state.hud.blinkLowTimeWarning();

    if (state.session.mode.kind !== 'attract') {
      state.hud.drawPlayerStamina();
      state.hud.updateOpponentStaminaPanel();
    }
  }

  /** After a frame is shown: advance the actions and sprite frames and choose the next actions. */
  private prepareNextFrame(): void {
    const state = this.game.components;

    state.actionFrames.advanceEntityActionFrames(this.game.actions);
    state.frames.showSelectedPoses();
    state.entities.actorsMovedSincePicture = true;
    state.actors.prepareActions();
  }

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    const state = this.game.components;

    drawScreenText(state, screenText.stageComplete);

    if (state.session.clock.secondsRemaining !== 0) {
      state.hud.view.copyClockToTimeBonus();
      drawScreenText(state, screenText.timeBonus);
    }

    state.score.awardTimeBonus(state.session.clock.secondsRemaining, () =>
      state.hud.drawActivePlayerLives(),
    );
    state.hud.drawActivePlayerScore();

    if (await this.game.waitWithSceneUpdates(GameParameters.stage.completeBannerUpdates)) {
      return 'to-menu';
    }

    state.scenes.loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR);

    return 'continue';
  }
}
