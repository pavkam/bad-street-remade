import type { Street } from './street.js';
import { type FlowStep, type Game, LEAVE_KEY } from '../game/index.js';
import { UnitKind } from '../units/kinds.js';
import { knockdown } from '../sounds/index.js';
import { CLOCK_DIGITS, stageText } from '../hud/index.js';
import { ok, validateInteger } from '../utils.js';
import type { ScreenLine } from '../lobby/text-screen.js';

/** The "STAGE n" message stays up this long. */
export const START_MESSAGE_FRAMES = 25;
/** The stage-complete banner stays up this long. */
const COMPLETE_BANNER_FRAMES = 50;

/** The banner of a finished stage. */
export const stageComplete: readonly ScreenLine[] = [{ x: 30, top: 40, text: 'STAGE COMPLETE' }];

/** The time bonus line: the bonus per second and the seconds left (the clock's digits as text). */
export function timeBonus(seconds: number): ScreenLine[] {
  validateInteger(seconds, 'Bonus seconds');
  const clock = String(seconds).padStart(CLOCK_DIGITS, ' ');

  return [{ x: 22.5, top: 48, text: `TIME BONUS 10 × ${clock}` }];
}

/** The banner that opens a stage; its number has two places, a zero in the first is blank. */
export function stageStart(stage: number): ScreenLine[] {
  return [{ x: 37.5, top: 40, text: `STAGE ${stageText(stage)}` }];
}

/**
 * The stage card: the stage number in the player's panel and, in a game that is played, the start
 * message. False in the demo, which shows no message.
 */
export function showStageCard(state: Pick<Game, 'hud' | 'screenText' | 'session'>): boolean {
  const { hud, screenText, session } = state;

  if (session.isDemo) {
    return false;
  }

  ok(session.turn, 'A stage card needs an active player');
  hud.showPlayer(session.turn, { stage: session.active.stageNumber });
  screenText.clear();
  screenText.show(stageStart(session.active.stageNumber));

  return true;
}

/** What happens after a frame: play goes on, the stage restarts, or the game leaves for the menu. */
type LifecycleOutcome = FlowStep | 'restart-stage';

/** Playing the stages: each stage's cards, scene set-up, frame loop and time-bonus screen. */
export class StagePlay {
  constructor(private readonly game: Game) {}

  /** Play stage after stage until the game returns to the menu. */
  async playStages(): Promise<void> {
    let outcome: LifecycleOutcome = 'restart-stage';

    while (outcome === 'restart-stage') {
      if ((await this.enterStage()) === 'to-menu') {
        return;
      }

      outcome = await this.runStageFrames();

      if (outcome === 'to-menu' && !this.game.session.isDemo) {
        this.game.hud.showTime(this.game.session.secondsRemaining);
      }
    }
  }

  /** Show the stage's cards and prepare its scene; 'to-menu' when a key or the demo's end leaves. */
  private async enterStage(): Promise<FlowStep> {
    this.game.boundary('stage.setup');
    const { session } = this.game;

    if (!session.isDemo) {
      ok(session.turn, 'A stage needs an active player');
      this.game.hud.showTurn(session.turn, session.isTwoPlayerGame);
    }

    this.game.beginScreen();

    if ((await this.startDueStreet()) === 'to-menu') {
      return 'to-menu';
    }

    if (
      showStageCard(this.game) &&
      (await this.game.waitFrames(START_MESSAGE_FRAMES)) === 'to-menu'
    ) {
      return 'to-menu';
    }

    if (!session.isDemo) {
      session.startClock(this.game.street.secondsFrom(session.active.checkpoint));
    }

    const street = this.resetStageState();

    if ((await this.setUpStageScene(street)) === 'to-menu') {
      return 'to-menu';
    }

    // Keep the old reading through the scroll, including a return to the menu mid-scroll.
    if (!session.isDemo) {
      this.game.hud.showTime(session.secondsRemaining);
    }

    this.game.audio.stop(knockdown);

    this.game.session.active.hold();
    this.game.boundary('stage.enter');

    return 'continue';
  }

  /**
   * The street this entry plays: a new game's first, the next one after a cleared street (with the
   * time bonus, if the player earns it), or the same one again. 'to-menu' when a key leaves.
   */
  private async startDueStreet(): Promise<FlowStep> {
    const { session } = this.game;
    const { stage, earnsTimeBonus } = session.active;

    if (stage === 'not-started') {
      session.startFirstStreet();
      this.game.lobby.menu.offerStreet(session.active.streetId);
    } else if (stage === 'cleared') {
      if (earnsTimeBonus && (await this.awardRemainingTimeBonus()) === 'to-menu') {
        return 'to-menu';
      }

      this.enterNextStreet();
    }

    return 'continue';
  }

  /** The player goes on from a cleared street to the one its `nextId` names, which the menu offers from now on. */
  private enterNextStreet(): void {
    const { nextId } = this.game.street;

    this.game.session.moveOnTo(nextId);
    this.game.lobby.menu.offerStreet(nextId);
  }

  /** Reset the slots, attack progress and spawn stream; returns the stage's street. */
  private resetStageState(): Street {
    this.game.playfield.clear();
    this.game.stage.startActiveStreet();

    return this.game.street;
  }

  /** Build the stage's first screen and scroll to where play starts; 'to-menu' when a key or the demo's end leaves. */
  private async setUpStageScene(street: Street): Promise<FlowStep> {
    this.game.beginScreen();
    const entryColumn = this.game.stage.enterStreet(street);

    this.game.stage.advanceEncounters();
    this.game.playfield.act();
    const firstPlayableColumn = this.game.camera.beginPrefill(entryColumn);

    // What the screen said before (the stage card, the menu the demo began from) goes out as the street comes in.
    this.game.screenText.leaveWith(this.game.camera);

    do {
      this.game.stage.holdAtStreetEnd();

      if (
        (await this.game.waitFrames(1)) === 'to-menu' ||
        (await this.game.demo.checkExit()) === 'to-menu'
      ) {
        return 'to-menu';
      }
    } while (this.game.camera.worldColumn < firstPlayableColumn);

    this.game.camera.stepUnits = 0;
    this.game.screenText.clear();

    return 'continue';
  }

  private async runStageFrames(): Promise<LifecycleOutcome> {
    while (!this.game.isStopped()) {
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

      if (this.game.isStopped()) {
        return 'to-menu';
      }

      this.game.boundary('stage.frame.after');
      this.prepareNextFrame();
    }

    return 'to-menu';
  }

  /**
   * What the stage does after the demo's exit check: a key leaves for the demo, a dead player costs a
   * life (and ends the demo, or the game on the last one), and a cleared street starts again on the
   * next. The session answers and changes the players; this owns what the screens and the units do.
   */
  async outcomeAfterCheck(): Promise<LifecycleOutcome> {
    const { session } = this.game;

    if (this.game.pollKey() === LEAVE_KEY) {
      return 'to-menu';
    }

    if (this.game.slots.player.role !== UnitKind.Player) {
      if (session.isDemo) {
        await this.game.demo.finish();

        return 'to-menu';
      }

      const exhausted = session.takeLife();
      let afterTable: FlowStep = 'continue';

      this.game.hud.showPlayer(session.turn, { lives: session.active.lives });

      if (exhausted) {
        this.game.hud.showTime(session.secondsRemaining);
        afterTable = await this.game.highScoreScreen.run(session.active.score);

        if (this.game.isStopped()) {
          return 'to-menu';
        }
      }

      const loser = session.active;

      session.passTurn();

      if (session.gameOver) {
        return 'to-menu';
      }

      // It is the player who lost the life that leaves the street, also when the turn has passed:
      // one who had already won it goes on to the next street when their turn comes back.
      loser.leaveStage();
      this.resetStageScreen();

      return afterTable === 'to-menu' ? 'to-menu' : 'restart-stage';
    }

    if (!this.streetFinished()) {
      return 'continue';
    }

    session.active.leaveStage();
    this.resetStageScreen();

    return 'restart-stage';
  }

  /**
   * One check of the street's end: once the street is empty at its end the clear delay starts, then it
   * counts down. True when it has run down: the checkpoint starts again at the opening of the next street.
   */
  private streetFinished(): boolean {
    const { active } = this.game.session;

    if (active.stage !== 'clearing') {
      if (this.game.stage.heldAtEnd && this.game.slots.countEnemies() === 0) {
        active.startClearing();
      }

      return false;
    }

    if (!active.stepClearing()) {
      return false;
    }

    active.checkpoint = 0;

    return true;
  }

  /** A stage is over: its flying pieces stop, the street's edge holds, the clock shows lit. */
  private resetStageScreen(): void {
    this.game.playfield.stopGliding();
    this.game.response.clear();
    this.game.response.holdStreetEdge();
    this.game.hud.showTime(this.game.session.secondsRemaining);
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    const { session, hud } = this.game;

    if (!session.isDemo) {
      hud.showPlayer(session.turn, { score: session.active.score });
    }

    this.game.stage.holdAtStreetEnd();
    const { player } = this.game.slots;

    this.game.camera.followPlayer(player.x);
    this.game.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const { session, slots, hud } = this.game;

    if (session.isDemo) {
      return;
    }

    this.runClock();
    hud.showTime(session.secondsRemaining, 'running');
    const opponent = slots.updateOpponent();

    hud.showStamina(slots.player.health, opponent && this.game.units.of(opponent));
  }

  /** One frame of the clock. Once the time has run out, each further second costs the player health, until none is left. */
  private runClock(): void {
    const { session, slots } = this.game;

    if (session.updateClock() && slots.player.health > 0) {
      slots.player.health--;
    }
  }

  /** After a frame is shown: the units advance and choose their next actions. */
  private prepareNextFrame(): void {
    this.game.playfield.act();
    this.game.playfield.chooseActions();
  }

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    const { session, hud } = this.game;

    this.game.screenText.show(stageComplete);

    if (session.secondsRemaining !== 0) {
      this.game.screenText.show(timeBonus(session.secondsRemaining));
    }

    // The bar is drawn when the lives change. In play it already shows them; a test that sets the
    // lives by hand shows the old bar through the count.
    if (session.awardTimeBonus(session.secondsRemaining)) {
      hud.showPlayer(session.turn, { lives: session.active.lives });
    }

    hud.showPlayer(session.turn, { score: session.active.score });

    if ((await this.game.waitFrames(COMPLETE_BANNER_FRAMES)) === 'to-menu') {
      return 'to-menu';
    }

    this.game.beginScreen();
    this.game.screenText.clear();

    return 'continue';
  }
}
