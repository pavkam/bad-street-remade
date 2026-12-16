import type { Street } from './street.js';
import { GameBoundary } from '../boundary.js';
import type { BadstrGame, FlowStep } from '../controller.js';
import type { GameComponents } from '../components.js';
import { EntityKind } from '../actors/kinds.js';
import { STAGE_HELD, startClearing, stepClearing } from '../players.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { GameParameters } from '../parameters.js';
import { stageComplete, stageStart, timeBonus } from '../ui/screen-text.js';
import { LEAVE_KEY } from '../input/controls.js';

/**
 * The stage card: the stage number in the player's panel and, in a game that is played, the start
 * message. False in the demo, which shows no message.
 */
export function showStageCard(
  state: Pick<GameComponents, 'hudShown' | 'screenText' | 'session'>,
): boolean {
  const { hudShown, screenText, session } = state;

  if (session.mode.kind === 'attract') {
    return false;
  }

  hudShown.stageNumber = {
    player: session.activePlayerOrdinal,
    number: session.active.stageNumber,
  };

  screenText.show(stageStart(session.active.stageNumber), GameParameters.colours.text);

  return true;
}

/** What happens after a frame: play goes on, the stage restarts, or the game leaves for the menu. */
type LifecycleOutcome = FlowStep | 'restart-stage';

/** What a stage needs of the game: its drawing, waits and the stage components. */
type StagePlayContext = Pick<
  BadstrGame,
  | 'actorServices'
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
    | 'hudShown'
    | 'screenText'
    | 'entities'
    | 'camera'
    | 'stage'
    | 'streetRun'
    | 'response'
    | 'audio'
    | 'actionFrames'
    | 'streets'
    | 'score'
    | 'highScores'
    | 'spawner'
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
    this.state.beginScreen();

    if ((await this.startDueStreet()) === 'to-menu') {
      return 'to-menu';
    }

    if (
      showStageCard(this.state) &&
      (await this.game.waitWithSceneUpdates(GameParameters.stage.startMessageUpdates)) === 'to-menu'
    ) {
      return 'to-menu';
    }

    if (!this.state.session.isDemo) {
      // Until the street has scrolled in, the panel shows the clock as it was, not the new street's
      // full time. A key that leaves during the scroll leaves it so, for the menu.
      this.state.hudShown.holdReading();
      const { session } = this.state;

      session.clock.start(session.street, session.active.checkpoint);
      this.state.hud.resetClockFlash();
      this.state.hud.showClock();
    }

    const street = this.resetStageState();

    if ((await this.setUpStageScene(street)) === 'to-menu') {
      return 'to-menu';
    }

    this.state.hudShown.releaseReading();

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

  /** Reset the entity pool, attack progress and spawn stream; returns the stage's street. */
  private resetStageState(): Street {
    this.state.spawner.resetEntityPool();
    this.state.stage.startActiveStreet();

    return this.state.session.street;
  }

  /** Build the stage's first screen and scroll to where play starts; 'to-menu' when a key or the demo's end leaves. */
  private async setUpStageScene(street: Street): Promise<FlowStep> {
    this.state.beginScreen();
    const entryColumn = this.state.streetRun.enterStreet(street);

    this.state.stage.advanceEncounters();
    this.advanceActors();
    const firstPlayableColumn = this.state.camera.beginPrefill(entryColumn);

    do {
      this.state.streetRun.holdAtStreetEnd();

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
        await this.game.attract.finish();

        return 'to-menu';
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

    if (!this.streetFinished()) {
      return 'continue';
    }

    session.leaveStage();
    this.resetStageScreen();

    return 'restart-stage';
  }

  /**
   * One check of the street's end: once the street is empty at its end the clear delay starts, then it
   * counts down. True when it has run down: the checkpoint starts again at the opening of the next street.
   */
  private streetFinished(): boolean {
    const { active } = this.state.session;

    if (active.completion.kind !== 'clearing') {
      if (this.state.stage.heldAtEnd && this.state.entities.countActiveNonplayerEntities() === 0) {
        active.completion = startClearing();
      }

      return false;
    }

    active.completion = stepClearing(active.completion.remaining);

    if (active.completion.kind !== 'finished') {
      return false;
    }

    active.checkpoint = 0;

    return true;
  }

  /** A stage is over: its flying pieces stop, the street's edge holds, the clock shows lit. */
  private resetStageScreen(): void {
    for (const entity of this.state.entities.allSlots()) {
      entity.motion.updatesLeft = 0;
    }

    this.state.response.clear();
    this.state.response.holdStreetEdge();
    this.state.hud.resetClockFlash();
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    if (!this.state.session.isDemo) {
      this.state.hud.showActivePlayerScore();
    }

    this.state.streetRun.holdAtStreetEnd();
    const { player } = this.state.entities;

    this.state.camera.followPlayer(player.x);
    this.state.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const { session, hud, entities } = this.state;

    // The demo has no clock and no stamina bars.
    if (!session.isDemo) {
      session.clock.update(entities.player);
      hud.showClock();
    }

    hud.blinkLowTimeWarning();

    if (!session.isDemo) {
      hud.showPlayerStamina();
      hud.updateOpponentStaminaPanel();
    }
  }

  /**
   * The actions run and the poses they chose are shown. The actors have moved with that: until a
   * picture has them, a step an action asked for is still theirs to take.
   */
  private advanceActors(): void {
    this.state.actionFrames.advanceEntityActionFrames(this.game.actorServices);
    this.state.entities.showSelectedPoses();
    this.state.entities.actorsMovedSincePicture = true;
  }

  /** After a frame is shown: the actors advance and choose their next actions. */
  private prepareNextFrame(): void {
    this.advanceActors();
    this.state.actors.prepareActions();
  }

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    this.state.screenText.show(stageComplete, GameParameters.colours.text);

    if (this.state.session.clock.secondsRemaining !== 0) {
      this.state.screenText.show(
        timeBonus(this.state.hudShown.clockText()),
        GameParameters.colours.text,
      );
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

    this.state.beginScreen();

    return 'continue';
  }
}
