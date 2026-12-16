import { type Street, streetById } from '../streets/street.js';
import { GameBoundary } from '../boundary.js';
import type { BadstrGame } from '../controller.js';
import type { GameComponents } from '../components.js';
import type { FlowStep } from '../session/players.js';
import { EntityKind } from '../entities/kinds.js';
import { STAGE_HELD } from '../session/stage-completion.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { GameParameters } from '../parameters.js';
import { stageComplete, stageStart, timeBonus } from '../ui/screen-text.js';
import { Ink } from '../rendering/palette.js';
import { LEAVE_KEY } from '../input/controls.js';

/**
 * The stage card: the stage number in the player's panel and, in a game that is played, the start
 * message over the stage's background. False in the demo, which shows no message.
 */
export function showStageCard(state: Pick<GameComponents, 'renderer' | 'session'>): boolean {
  const { renderer, session } = state;

  if (session.mode.kind === 'attract') {
    return false;
  }

  renderer.hudShown.stageNumber = {
    player: session.activePlayerOrdinal,
    number: session.active.stageNumber,
  };

  renderer.showText(stageStart(session.active.stageNumber), Ink.yellow);

  return true;
}

/**
 * What happens after a frame: play goes on, the stage restarts, the game leaves for the menu, or the
 * demo's player is gone and the demo's table is shown before the menu.
 */
type LifecycleOutcome = FlowStep | 'restart-stage' | 'demo-over';

/** What a stage needs of the game: its drawing, waits and the stage components. */
type StagePlayContext = Pick<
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
    | 'beginScreen'
    | 'actors'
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
    this.state.hud.showPlayerTurnLabel();
    this.state.beginScreen(Ink.blue);

    if ((await this.startDueStreet()) === 'to-menu') {
      return 'to-menu';
    }

    if (
      showStageCard(this.state) &&
      (await this.game.waitWithSceneUpdates(GameParameters.stage.startMessageUpdates)) === 'to-menu'
    ) {
      return 'to-menu';
    }

    // Until the street has scrolled in, the panel shows the clock as it was, not the new street's
    // full time. A key that leaves during the scroll leaves it so, for the menu.
    if (!this.state.session.isDemo) {
      this.state.renderer.hudShown.holdReading();
    }

    const street = this.resetStageState();

    if ((await this.setUpStageScene(street)) === 'to-menu') {
      return 'to-menu';
    }

    this.state.renderer.hudShown.releaseReading();

    if (this.state.audio.playing === SoundCueId.Knockdown) {
      this.state.audio.playMusic();
    }

    this.state.session.active.completion = STAGE_HELD;
    this.game.boundary(GameBoundary.StageEnter);

    return 'continue';
  }

  /**
   * The street this entry plays: a new game's first, the next one after a cleared street (with the
   * time bonus, if the player earns it), or the same one again. 'to-menu' when a key leaves.
   */
  private async startDueStreet(): Promise<FlowStep> {
    const { session } = this.state;
    const { completion, earnsTimeBonus } = session.active;

    if (completion.kind === 'not-started') {
      session.startFirstStreet();
    } else if (completion.kind === 'cleared') {
      if (earnsTimeBonus && (await this.awardRemainingTimeBonus()) === 'to-menu') {
        return 'to-menu';
      }

      session.advanceStageState();
    }

    return 'continue';
  }

  /** Reset the timer, entity pool, attack progress and spawn stream; returns the stage's street. */
  private resetStageState(): Street {
    if (!this.state.session.isDemo) {
      this.state.session.startStageClock();
      this.state.hud.resetClockFlash();
      this.state.hud.showClock();
    }

    this.state.entityAssets.resetEntityPool();
    this.state.stage.startActiveStreet();

    return streetById(this.state.streets, this.state.session.active.streetId);
  }

  /** Build the stage's first screen and scroll to where play starts; 'to-menu' when a key or the demo's end leaves. */
  private async setUpStageScene(street: Street): Promise<FlowStep> {
    this.state.beginScreen(Ink.darkGrey);
    const entryColumn = this.state.background.enterStreet(street);

    this.state.stage.advanceEncounters();
    this.advanceActors();
    const firstPlayableColumn = this.state.camera.beginPrefill(entryColumn);

    do {
      this.state.background.holdAtStreetEnd();

      if (
        (await this.game.waitWithSceneUpdates(0)) === 'to-menu' ||
        (await this.game.attract.checkExit()) === 'to-menu'
      ) {
        return 'to-menu';
      }
    } while (this.state.camera.worldColumn < firstPlayableColumn);

    this.state.camera.stepUnits = 0;

    return 'continue';
  }

  private async runStageFrames(): Promise<LifecycleOutcome> {
    for (;;) {
      this.followPlayer();

      if ((await this.game.attract.checkExit()) === 'to-menu') {
        return 'to-menu';
      }

      const outcome = await this.outcomeAfterCheck();

      if (outcome === 'demo-over') {
        await this.game.attract.finish();

        return 'to-menu';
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

    if (this.game.pollKey() === LEAVE_KEY) {
      return 'to-menu';
    }

    if (this.state.entities.player.role !== EntityKind.Player) {
      if (session.isDemo) {
        return 'demo-over';
      }

      const exhausted = session.takeLife();
      let afterTable: FlowStep = 'continue';

      this.state.hud.showActivePlayerLives();

      if (exhausted) {
        this.state.hud.resetClockFlash();
        ({ step: afterTable } = await this.state.highScores.runHighScoreScreen(
          this.game.highScores,
          session.active.score,
        ));
      }

      const loser = session.active;

      session.switchPlayerState();

      if (session.gameOver) {
        return 'to-menu';
      }

      // It is the player who lost the life that leaves the street, also when the turn has passed:
      // one who had already won it goes on to the next street when their turn comes back.
      session.leaveStage(loser);
      this.resetStageScreen();

      return afterTable === 'to-menu' ? 'to-menu' : 'restart-stage';
    }

    const cleared = session.stageCleared(
      () => this.state.stage.heldAtEnd && this.state.entities.countActiveNonplayerEntities() === 0,
    );

    if (!cleared) {
      return 'continue';
    }

    session.leaveStage();
    this.resetStageScreen();

    return 'restart-stage';
  }

  /** A stage is over: its flying pieces stop, the street's edge holds, the clock shows lit. */
  private resetStageScreen(): void {
    for (const entity of this.state.entities.allSlots()) {
      entity.motion.updatesLeft = 0;
    }

    this.state.renderer.response.clear();
    this.state.renderer.response.holdStreetEdge();
    this.state.hud.resetClockFlash();
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    if (!this.state.session.isDemo) {
      this.state.hud.showActivePlayerScore();
    }

    this.state.background.holdAtStreetEnd();
    const { player } = this.state.entities;

    this.state.camera.followPlayer(player.x);
    this.state.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    if (this.state.session.updateStageClock()) {
      this.state.hud.showClock();
    }

    this.state.hud.blinkLowTimeWarning();

    if (!this.state.session.isDemo) {
      this.state.hud.showPlayerStamina();
      this.state.hud.updateOpponentStaminaPanel();
    }
  }

  /**
   * The actions run and the poses they chose are shown. The actors have moved with that: until a
   * picture has them, a step an action asked for is still theirs to take.
   */
  private advanceActors(): void {
    this.state.actionFrames.advanceEntityActionFrames(this.game.actions);
    this.state.frames.showSelectedPoses();
    this.state.entities.actorsMovedSincePicture = true;
  }

  /** After a frame is shown: the actors advance and choose their next actions. */
  private prepareNextFrame(): void {
    this.advanceActors();
    this.state.actors.prepareActions();
  }

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    this.state.renderer.showText(stageComplete, Ink.yellow);

    if (this.state.session.clock.secondsRemaining !== 0) {
      this.state.renderer.showText(timeBonus(this.state.renderer.hudShown.clockText()), Ink.yellow);
    }

    // The bar is drawn when the lives change, as in the original. In play it already shows them; the
    // recordings that set the lives by hand show the old bar through the count.
    if (this.state.score.awardTimeBonus(this.state.session.clock.secondsRemaining)) {
      this.state.hud.showActivePlayerLives();
    }

    this.state.hud.showActivePlayerScore();

    if (
      (await this.game.waitWithSceneUpdates(GameParameters.stage.completeBannerUpdates)) ===
      'to-menu'
    ) {
      return 'to-menu';
    }

    this.state.beginScreen(Ink.blue);

    return 'continue';
  }
}
