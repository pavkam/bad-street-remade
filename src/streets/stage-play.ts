import type { Street } from './street.js';
import type { BadstrGame, FlowStep } from '../game/controller.js';
import type { GameComponents } from '../game/components.js';
import { ActorKind } from '../actors/kinds.js';
import { STAGE_HELD, startClearing, stepClearing } from '../game/players.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { GameParameters } from '../game/parameters.js';
import { line, numberText, type ScreenLine } from '../rendering/font.js';
import { STAGE_NUMBER_CELLS } from '../hud/hud.js';
import { LEAVE_KEY } from '../input/input.js';

/** Where the stage banners start, in glyph cells (authored by column, not centred). */
const STAGE_BANNER = {
  complete: { column: 12, row: 10 },
  timeBonus: { column: 9, row: 12 },
  start: { column: 15, row: 10 },
} as const;

/** Exceptions: the stage banners were authored by column, not centred. */
export const stageComplete = [
  line(STAGE_BANNER.complete.column, STAGE_BANNER.complete.row, 'STAGE COMPLETE'),
];

/** The time bonus line: the bonus per second and the seconds left (the clock's digits as text). */
export function timeBonus(clock: string): ScreenLine[] {
  return [
    line(STAGE_BANNER.timeBonus.column, STAGE_BANNER.timeBonus.row, `TIME BONUS 10 × ${clock}`),
  ];
}

/** The banner that opens a stage; its number is two cells, a zero tens digit blank. */
export function stageStart(stage: number): ScreenLine[] {
  return [
    line(
      STAGE_BANNER.start.column,
      STAGE_BANNER.start.row,
      `STAGE ${numberText(stage, STAGE_NUMBER_CELLS)}`,
    ),
  ];
}

/**
 * The stage card: the stage number in the player's panel and, in a game that is played, the start
 * message. False in the demo, which shows no message.
 */
export function showStageCard(
  state: Pick<GameComponents, 'hud' | 'screenText' | 'session'>,
): boolean {
  const { hud, screenText, session } = state;

  if (session.isDemo) {
    return false;
  }

  hud.showStageNumber();
  screenText.show(stageStart(session.active.stageNumber), GameParameters.colours.text);

  return true;
}

/** What happens after a frame: play goes on, the stage restarts, or the game leaves for the menu. */
type LifecycleOutcome = FlowStep | 'restart-stage';

/** Playing the stages: each stage's cards, scene set-up, frame loop and time-bonus screen. */
export class StagePlay {
  constructor(private readonly game: BadstrGame) {}

  /** The game's parts the stage uses. */
  private get state(): GameComponents {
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
    this.game.boundary('stage.setup');
    this.state.hud.showPlayerTurnLabel();
    this.state.beginScreen();

    if ((await this.startDueStreet()) === 'to-menu') {
      return 'to-menu';
    }

    if (
      showStageCard(this.state) &&
      (await this.game.waitFrames(GameParameters.stage.startMessageFrames)) === 'to-menu'
    ) {
      return 'to-menu';
    }

    if (!this.state.session.isDemo) {
      // Until the street has scrolled in, the panel shows the clock as it was, not the new street's
      // full time. A key that leaves during the scroll leaves it so, for the menu.
      this.state.hud.holdClock();
      const { session } = this.state;

      session.clock.start(session.street, session.active.checkpoint);
      this.state.hud.resetClockFlash();
      this.state.hud.showClock();
    }

    const street = this.resetStageState();

    if ((await this.setUpStageScene(street)) === 'to-menu') {
      return 'to-menu';
    }

    this.state.hud.releaseClock();

    if (this.state.audio.playing === SoundCueId.Knockdown) {
      this.state.audio.playMusic();
    }

    this.state.session.active.completion = STAGE_HELD;
    this.game.boundary('stage.enter');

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

  /** Reset the slots, attack progress and spawn stream; returns the stage's street. */
  private resetStageState(): Street {
    this.state.spawner.clearSlots();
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
        (await this.game.waitFrames(1)) === 'to-menu' ||
        (await this.game.demo.checkExit()) === 'to-menu'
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

      if ((await this.game.demo.checkExit()) === 'to-menu') {
        return 'to-menu';
      }

      const outcome = await this.outcomeAfterCheck();

      if (outcome !== 'continue') {
        return outcome;
      }

      this.updateStatusPanels();

      // One picture: preparing it clears the flag the actions set, so it is never shown twice.
      await this.game.renderFrame();
      this.game.boundary('stage.frame.after');

      this.prepareNextFrame();
    }
  }

  /**
   * What the stage does after the demo's exit check: a key leaves for the demo, a dead player costs a
   * life (and ends the demo, or the game on the last one), and a cleared street starts again on the
   * next. The session answers and changes the players; this owns what the screens and the actors do.
   */
  async outcomeAfterCheck(): Promise<LifecycleOutcome> {
    const { session } = this.state;

    if (this.game.pollKey() === LEAVE_KEY) {
      return 'to-menu';
    }

    if (this.state.slots.player.role !== ActorKind.Player) {
      if (session.isDemo) {
        await this.game.demo.finish();

        return 'to-menu';
      }

      const exhausted = session.takeLife();
      let afterTable: FlowStep = 'continue';

      this.state.hud.showActivePlayerLives();

      if (exhausted) {
        this.state.hud.resetClockFlash();
        afterTable = await this.game.highScoreScreen.run(session.active.score);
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
      if (this.state.stage.heldAtEnd && this.state.slots.countEnemies() === 0) {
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
    for (const slot of this.state.slots.allSlots()) {
      slot.motion.framesLeft = 0;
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
    const { player } = this.state.slots;

    this.state.camera.followPlayer(player.x);
    this.state.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const { session, hud, slots } = this.state;

    // The demo has no clock and no stamina bars.
    if (!session.isDemo) {
      session.clock.update(slots.player);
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
    this.state.actionFrames.advanceAnimations(this.game.actorServices);
    this.state.slots.showSelectedPoses();
    this.state.slots.actorsMovedSincePicture = true;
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
        timeBonus(this.state.hud.clockText()),
        GameParameters.colours.text,
      );
    }

    // The bar is drawn when the lives change, as in the original. In play it already shows them; the
    // recordings that set the lives by hand show the old bar through the count.
    if (this.state.score.awardTimeBonus(this.state.session.clock.secondsRemaining)) {
      this.state.hud.showActivePlayerLives();
    }

    this.state.hud.showActivePlayerScore();

    if ((await this.game.waitFrames(GameParameters.stage.completeBannerFrames)) === 'to-menu') {
      return 'to-menu';
    }

    this.state.beginScreen();

    return 'continue';
  }
}
