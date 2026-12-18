import type { Street } from '../streets/engine/index.js';
import { type FlowStep, type Game, LEAVE_KEY, type ScreenLine } from './index.js';
import { UnitKind } from '../units/kinds.js';
import { knockdown } from '../sounds/index.js';
import { CLOCK_DIGITS, STAGE_DIGITS } from '../hud/index.js';
import { formatCounter, ok, validateInteger } from '../utils.js';
import { image } from '../rendering/index.js';

/** The "STAGE n" message stays up this long. */
export const START_MESSAGE_MS = 1389;
/** The stage-complete banner stays up this long. */
const COMPLETE_BANNER_MS = 2778;

/** The banner of a finished stage. */
export const stageComplete: readonly ScreenLine[] = [{ x: 30, top: 40, text: 'STAGE COMPLETE' }];

/** The time bonus line: the bonus per second and the seconds left (the clock's digits as text). */
export function timeBonus(seconds: number): ScreenLine[] {
  const clock = formatCounter(seconds, CLOCK_DIGITS);

  return [{ x: 22.5, top: 48, text: `TIME BONUS 10 × ${clock}` }];
}

/** The banner that opens a stage; its number has two places, a zero in the first is blank. */
export function stageStart(stage: number): ScreenLine[] {
  return [{ x: 37.5, top: 40, text: `STAGE ${formatCounter(stage, STAGE_DIGITS)}` }];
}

/**
 * The stage card: the stage number in the player's panel and, in a game that is played, the start
 * message. False in the demo, which shows no message.
 */
export function showStageCard(state: Pick<Game, 'hud' | 'showCard' | 'session'>): boolean {
  const { hud, session } = state;

  if (session.isDemo) {
    return false;
  }

  ok(session.turn, 'A stage card needs an active player');
  hud.showPlayer(session.turn, { stage: session.active.stageNumber });
  state.showCard(stageStart(session.active.stageNumber));

  return true;
}

/** What happens after a frame: play goes on, the stage restarts, or the game leaves for the menu. */
type LifecycleOutcome = FlowStep | 'restart-stage';

/** Playing the stages: each stage's cards, scene set-up, frame loop and time-bonus screen. */
export class StagePlay {
  constructor(
    private readonly game: Game,
    private readonly nextStreetIndex: (index: number) => number,
  ) {}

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

    if (showStageCard(this.game) && (await this.game.wait(START_MESSAGE_MS)) === 'to-menu') {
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
      this.game.lobby.offerStreet(session.active.streetIndex);
    } else if (stage === 'cleared') {
      if (earnsTimeBonus && (await this.awardRemainingTimeBonus()) === 'to-menu') {
        return 'to-menu';
      }

      this.enterNextStreet();
    }

    return 'continue';
  }

  /** Resolve the route only on completion. Reject an invalid destination before changing progress. */
  private enterNextStreet(): void {
    const { session, streets, lobby } = this.game;
    const next = this.nextStreetIndex(session.active.streetIndex);

    validateInteger(next, 'nextStreetIndex', 0, streets.length - 1);
    session.moveOnTo(next);
    lobby.offerStreet(next);
  }

  /** Empty the street, reset the attack progress and the spawn stream; returns the stage's street. */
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

    // The street replaces the stage card, or the menu when the demo starts.
    const { width, height, pixels } = this.game.screen;
    const outgoing = image({ width, height, pixels: pixels.slice() });

    do {
      this.game.stage.holdAtStreetEnd();

      if (this.game.pollKey() === LEAVE_KEY) {
        return 'to-menu';
      }

      await this.game.stepStreet(outgoing);

      if (this.game.isStopped() || (await this.game.lobby.checkDemoExit()) === 'to-menu') {
        return 'to-menu';
      }
    } while (this.game.camera.worldColumn < firstPlayableColumn);

    this.game.camera.stepUnits = 0;

    return 'continue';
  }

  private async runStageFrames(): Promise<LifecycleOutcome> {
    while (!this.game.isStopped()) {
      this.followPlayer();

      if ((await this.game.lobby.checkDemoExit()) === 'to-menu') {
        return 'to-menu';
      }

      const outcome = await this.outcomeAfterCheck();

      if (outcome !== 'continue') {
        return outcome;
      }

      this.updateStatusPanels();

      // One picture: preparing it clears the flag the actions set, so it is never shown twice.
      await this.game.stepStreet();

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

    if (this.game.units.player.role !== UnitKind.Player) {
      if (session.isDemo) {
        await this.game.lobby.finishDemo();

        return 'to-menu';
      }

      const exhausted = session.takeLife();
      let afterTable: FlowStep = 'continue';

      this.game.hud.showPlayer(session.turn, { lives: session.active.lives });

      if (exhausted) {
        this.game.hud.showTime(session.secondsRemaining);
        afterTable = await this.game.highScores.show(session.active.score);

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
      if (this.game.stage.heldAtEnd && this.game.units.countEnemies() === 0) {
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
    const { player } = this.game.units;

    this.game.camera.followPlayer(player.x);
    this.game.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const { session, units, hud } = this.game;

    if (session.isDemo) {
      return;
    }

    this.runClock();
    hud.showTime(session.secondsRemaining, 'running');
    const opponent = units.updateOpponent();

    hud.showStamina(units.player.health, opponent && units.unitOf(opponent));
  }

  /** One frame of the clock. Once the time has run out, each further second costs the player health, until none is left. */
  private runClock(): void {
    const { session, units } = this.game;

    if (session.updateClock() && units.player.health > 0) {
      units.player.health--;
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

    this.game.showCard(
      session.secondsRemaining === 0
        ? stageComplete
        : [...stageComplete, ...timeBonus(session.secondsRemaining)],
    );

    // The bar is drawn when the lives change. In play it already shows them; a test that sets the
    // lives by hand shows the old bar through the count.
    if (session.awardTimeBonus(session.secondsRemaining)) {
      hud.showPlayer(session.turn, { lives: session.active.lives });
    }

    hud.showPlayer(session.turn, { score: session.active.score });

    if ((await this.game.wait(COMPLETE_BANNER_MS)) === 'to-menu') {
      return 'to-menu';
    }

    this.game.beginScreen();

    return 'continue';
  }
}
