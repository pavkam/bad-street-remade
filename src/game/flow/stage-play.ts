import type { StreetScenery } from '../streets/scenery.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/setup.js';
import type { StreetRegistry } from '../streets/registry.js';
import { GameBoundary } from '../boundary.js';
import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import type { FlowStep } from '../session/players.js';
import { EntityKind } from '../entities/kinds.js';
import type { SceneColor } from '../rendering/palette.js';
import { STAGE_HELD } from '../session/stage-completion.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { EDGE_MASK } from '../rendering/scene/edge-mask.js';
import { GameParameters } from '../parameters.js';
import { screenText } from '../ui/screen-text.js';
import { shownText } from '../ui/shown-text.js';
import { Ink } from '../rendering/palette.js';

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

  /** The game's parts the stage uses. */
  private get state(): StagePlayContext['components'] {
    return this.game.components;
  }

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
    this.game.boundary(GameBoundary.StageSetup);
    this.state.hud.drawPlayerTurnLabel();
    this.state.scenes.prepareStageBackdrop();

    if ((await this.leaveClearedStage()) === 'to-menu') {
      return 'to-menu';
    }

    if (
      this.state.scenes.prepareStageStartMessage() &&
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

    if (this.state.audio.playing === SoundCueId.Knockdown) {
      this.state.audio.playMusic();
    }

    this.state.session.active.completion = STAGE_HELD;
    this.game.boundary(GameBoundary.StageEnter);

    return 'continue';
  }

  /** After a cleared stage, show its time bonus and advance the stage state; 'to-menu' when a key leaves. */
  private async leaveClearedStage(): Promise<FlowStep> {
    if (this.state.session.active.completion.kind !== 'clearing') {
      return 'continue';
    }

    if (this.state.session.hasPassedStage && (await this.awardRemainingTimeBonus()) === 'to-menu') {
      return 'to-menu';
    }

    this.state.session.advanceStageState();

    return 'continue';
  }

  /** Reset the timer, entity pool, attack progress and spawn stream; returns the stage's definition. */
  private resetStageState(): ReturnType<StreetRegistry['definition']> {
    if (!this.state.session.isDemo) {
      this.state.renderer.hudShown.holdReading();
      this.state.session.startStageClock();
      this.state.hud.markTimerTileCellsDirty();
      this.state.hud.updateStageTimerTiles();
    }

    this.state.entityAssets.resetEntityPool();
    this.state.scenes.resetStageAttackProgress();
    this.state.stage.startActiveStreet();
    const definition = this.state.streets.definition(this.state.session.active.streetId);

    this.state.renderer.foregroundColorA = definition.colors.primary;
    this.state.renderer.foregroundColorB = definition.colors.secondary;

    return definition;
  }

  /** Build the stage's first screen and scroll to where play starts; 'to-menu' when a key or the demo's end leaves. */
  private async setUpStageScene(scenery: StreetScenery, color: SceneColor): Promise<FlowStep> {
    this.state.stage.encounter.scrollGate = 'background-held';
    this.state.camera.stepUnits = 0;
    this.state.scenes.loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR);
    const entryColumn = this.state.background.enterStreet(scenery);

    // The band compositor takes ownership of these eight live edge-mask rows.
    this.state.renderer.primaryTiles.fill(EDGE_MASK.glyph, EDGE_MASK.firstCell);
    this.state.renderer.backgroundColor = color;
    this.state.stage.advanceEncounters();
    this.state.actionFrames.advanceEntityActionFrames(this.game.actions);
    this.state.frames.showSelectedPoses();
    this.state.entities.actorsMovedSincePicture = true;
    const firstPlayableColumn = this.state.camera.beginPrefill(entryColumn);

    do {
      this.state.background.holdAtStreetEnd();

      if (
        (await this.game.waitWithSceneUpdates(0)) ||
        (await this.game.attract.checkExit()) === 'to-menu'
      ) {
        return 'to-menu';
      }
    } while (this.state.camera.worldColumn < firstPlayableColumn);

    this.state.renderer.hudShown.releaseReading();
    this.state.camera.stepUnits = 0;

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
    const { session } = this.state;

    if (this.game.pollKey() === LEAVE_STAGE_KEY) {
      return 'attract';
    }

    if (this.state.entities.player.role !== EntityKind.Player) {
      if (session.isDemo) {
        return 'end-demo';
      }

      const exhausted = session.takeLife();
      let returnToMenu = false;

      this.state.hud.drawActivePlayerLives();

      if (exhausted) {
        this.state.hud.markTimerTileCellsDirty();
        ({ returnToMenu } = await this.state.highScores.runHighScoreScreen(this.game.highScores));
      }

      session.switchPlayerState();

      if (session.gameOver) {
        return 'attract';
      }

      this.leaveStage();

      return returnToMenu ? 'attract' : 'restart-stage';
    }

    const cleared = session.stageCleared(
      () => this.state.stage.heldAtEnd && this.state.entities.countActiveNonplayerEntities() === 0,
    );

    if (!cleared) {
      return 'continue';
    }

    this.leaveStage();

    return 'restart-stage';
  }

  /** A stage is over: its flying pieces stop, the street's edge holds, the clock panel is redrawn. */
  private leaveStage(): void {
    for (const entity of this.state.entities.allSlots()) {
      entity.motion.updatesLeft = 0;
    }

    this.state.renderer.response.clear();
    this.state.renderer.response.holdStreetEdge();
    this.state.session.leaveStage();
    this.state.hud.markTimerTileCellsDirty();
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    if (!this.state.session.isDemo) {
      this.state.hud.drawActivePlayerScore();
    }

    this.state.background.holdAtStreetEnd();
    const { player } = this.state.entities;

    this.state.camera.followPlayer(player.x);
    this.state.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    if (this.state.session.updateStageClock()) {
      this.state.hud.updateStageTimerTiles();
    }

    this.state.hud.blinkLowTimeWarning();

    if (!this.state.session.isDemo) {
      this.state.hud.drawPlayerStamina();
      this.state.hud.updateOpponentStaminaPanel();
    }
  }

  /** After a frame is shown: advance the actions and sprite frames and choose the next actions. */
  private prepareNextFrame(): void {
    this.state.actionFrames.advanceEntityActionFrames(this.game.actions);
    this.state.frames.showSelectedPoses();
    this.state.entities.actorsMovedSincePicture = true;
    this.state.actors.prepareActions();
  }

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    this.state.renderer.shown.push(...shownText(this.state, screenText.stageComplete, Ink.yellow));

    if (this.state.session.clock.secondsRemaining !== 0) {
      this.state.hud.view.copyClockToTimeBonus();
      this.state.renderer.shown.push(...shownText(this.state, screenText.timeBonus, Ink.yellow));
    }

    this.state.score.awardTimeBonus(this.state.session.clock.secondsRemaining, () =>
      this.state.hud.drawActivePlayerLives(),
    );
    this.state.hud.drawActivePlayerScore();

    if (await this.game.waitWithSceneUpdates(GameParameters.stage.completeBannerUpdates)) {
      return 'to-menu';
    }

    this.state.scenes.loadSceneResourceAndResetViewport(SCENE_BACKGROUND_COLOR);

    return 'continue';
  }
}
