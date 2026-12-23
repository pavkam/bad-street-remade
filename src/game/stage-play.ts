import { type FlowStep, type Game, LEAVE_KEY, type ScreenLine } from './index.js';
import { STEP_MS } from '../timing.js';
import { GameParameters } from '../parameters.js';
import { playerDown } from '../sounds/index.js';
import { CLOCK_DIGITS, STAGE_DIGITS } from '../hud/index.js';
import { formatCounter, validateInteger } from '../utils.js';
import { HUD_HEIGHT } from '../geometry.js';
import { SCREEN_COLORS } from '../rendering/color.js';
import { type Image, image } from '../rendering/index.js';

/** The "STAGE n" message stays up this long. */
export const START_MESSAGE_MS = 1389;
/** The stage-complete banner stays up this long. */
const COMPLETE_BANNER_MS = 2778;

/** The banner of a won game stays up this long. */
const WON_BANNER_MS = 5556;

/** The banner of a won game: the last street of the route is cleared. */
export const gameWon: readonly ScreenLine[] = [
  {
    x: 50,
    top: 77,
    color: SCREEN_COLORS.ink,
    text: 'YOU WON',
    align: 'centre',
    width: 40,
    height: 8,
  },
  { x: 50, top: 87, align: 'centre', color: SCREEN_COLORS.ink, text: 'BAD STREET IS SAFE' },
];

/** The banner of a finished stage. */
export const stageComplete: readonly ScreenLine[] = [
  {
    x: 50,
    top: 77,
    color: SCREEN_COLORS.ink,
    text: 'STAGE COMPLETE',
    align: 'centre',
    width: 70,
    height: 8,
  },
];

/** The time bonus line: the bonus per second and the seconds left (the clock's digits as text). */
export function timeBonus(seconds: number): ScreenLine[] {
  const clock = formatCounter(seconds, CLOCK_DIGITS);

  return [
    {
      x: 50,
      top: 87,
      align: 'centre',
      color: SCREEN_COLORS.ink,
      text: `TIME BONUS 10 × ${clock}`,
    },
  ];
}

/** The banner that opens a stage; its number has two places, a zero in the first is blank. */
export function stageStart(stage: number): ScreenLine[] {
  return [
    {
      x: 50,
      top: 80,
      color: SCREEN_COLORS.ink,
      align: 'centre',
      width: 40,
      height: 8,
      text: `STAGE ${formatCounter(stage, STAGE_DIGITS)}`,
    },
  ];
}

type StageScreen = Pick<Game, 'hud' | 'assets' | 'showCard' | 'session'>;

function stageCard(
  game: StageScreen,
  lines: readonly ScreenLine[],
  width: number,
  backdrop?: Image,
): void {
  game.showCard(lines, (screen) => {
    screen.draw(0, HUD_HEIGHT, backdrop ?? game.assets.splash, {
      width: 100,
      height: 100 - HUD_HEIGHT,
    });
    game.hud.draw(screen);

    // Match the black-on-white street sign above the title.
    const left = (100 - width) / 2;

    screen.fill(SCREEN_COLORS.ink, { left: left - 1, top: 72, width: width + 2, height: 24 });
    screen.fill(SCREEN_COLORS.highlight, { left, top: 73.5, width, height: 21 });
  });
}

/**
 * The stage card: the stage number in the player's panel and, in a game that is played, the start
 * message. False in the demo, which shows no message.
 */
export function showStageCard(state: StageScreen): boolean {
  const { hud, session } = state;

  if (session.isDemo) {
    return false;
  }

  hud.showPlayer({ stage: session.active.stageNumber });
  const startWidth = 50;

  stageCard(state, stageStart(session.active.stageNumber), startWidth);

  return true;
}

/** What happens after a frame: play goes on, the stage restarts, or the game leaves for the menu. */
type LifecycleOutcome = FlowStep | 'restart-stage';

/** Playing the stages: each stage's cards, scene set-up, frame loop and time-bonus screen. */
export class StagePlay {
  constructor(
    private readonly game: Game,
    private readonly nextStreetIndex: (index: number) => number | undefined,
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
      this.game.hud.showPlayerLabel();
    }

    this.game.beginScreen();

    if ((await this.startDueStreet()) === 'to-menu') {
      return 'to-menu';
    }

    // The card already shows what this attempt starts with. The clock begins to run with the fight.
    if (!session.isDemo) {
      session.startClock(this.game.street.secondsFrom(session.active.checkpoint));
      this.game.hud.showTime(session.secondsRemaining);
      this.game.hud.showStamina(GameParameters.player.maxHealth);
    }

    if (showStageCard(this.game) && (await this.game.wait(START_MESSAGE_MS)) === 'to-menu') {
      return 'to-menu';
    }

    if ((await this.setUpStageScene()) === 'to-menu') {
      return 'to-menu';
    }

    this.game.audio.stop(playerDown);

    this.game.session.active.hold();
    this.game.boundary('stage.enter');

    return 'continue';
  }

  /**
   * The street this entry plays: a new game's first, the next one after a cleared street (with the
   * time bonus), or the same one again. 'to-menu' when a key leaves, and when the cleared street was
   * the route's last: the game is won.
   */
  private async startDueStreet(): Promise<FlowStep> {
    const { session } = this.game;
    const { stage } = session.active;

    if (stage === 'not-started') {
      session.startFirstStreet();
      this.game.lobby.offerStreet(session.active.streetIndex);
    } else if (stage === 'cleared') {
      if ((await this.awardRemainingTimeBonus()) === 'to-menu') {
        return 'to-menu';
      }

      if (!this.enterNextStreet()) {
        return this.celebrateWin();
      }
    }

    return 'continue';
  }

  /**
   * Resolve the route only on completion. Reject an invalid destination before changing progress.
   * False when the route ends here: progress stays on the last street.
   */
  private enterNextStreet(): boolean {
    const { session, streets, lobby } = this.game;
    const next = this.nextStreetIndex(session.active.streetIndex);

    if (next === undefined) {
      return false;
    }

    validateInteger(next, 'nextStreetIndex', 0, streets.length - 1);
    const left = streets[session.active.streetIndex];

    session.moveOnTo(next);

    if (left?.keepsRestartPointsToItself || streets[next]?.keepsRestartPointsToItself) {
      session.active.checkpoint = 0;
    }

    lobby.offerStreet(next);

    return true;
  }

  /**
   * The game is won: the banner, then the high scores take the score as they do for a lost game.
   * Leaving the banner by the leave key drops the game without an entry, as it does anywhere else.
   */
  private async celebrateWin(): Promise<FlowStep> {
    const { session } = this.game;

    this.game.boundary('game.won');

    if (session.isDemo) {
      await this.game.lobby.finishDemo();

      return 'to-menu';
    }

    const wonWidth = 80;

    stageCard(this.game, gameWon, wonWidth, this.game.assets.won);

    if ((await this.game.wait(WON_BANNER_MS)) === 'to-menu' || this.game.isStopped()) {
      return 'to-menu';
    }

    await this.game.highScores.show(session.active.score);

    return 'to-menu';
  }

  private async leaveRequested(): Promise<boolean> {
    const key = this.game.pollKey();

    if (this.game.session.isDemo) {
      return key !== undefined;
    }

    return (
      key === LEAVE_KEY ||
      ((key === 'Escape' || this.game.pauseDue()) && (await this.game.pause()) === 'to-menu')
    );
  }

  /** Let the playfield bring the checkpoint into view while the game handles input and exits. */
  private async setUpStageScene(): Promise<FlowStep> {
    this.game.beginScreen();
    this.game.loadStreet().open();

    // The street replaces the stage card, or the menu when the demo starts.
    const { width, height, pixels } = this.game.screen;
    const outgoing = image({ width, height, pixels: pixels.slice() });

    do {
      if (await this.leaveRequested()) {
        return 'to-menu';
      }

      await this.game.playfield.step(outgoing);

      if (this.game.isStopped() || (await this.game.lobby.checkDemoExit()) === 'to-menu') {
        return 'to-menu';
      }
    } while (this.game.playfield.entering);

    return 'continue';
  }

  private async runStageFrames(): Promise<LifecycleOutcome> {
    while (!this.game.isStopped()) {
      const { session, hud, playfield } = this.game;

      if (!session.isDemo) {
        hud.showPlayer({ score: session.active.score });
      }

      const outcome = await playfield.playTurn(async () => {
        if ((await this.game.lobby.checkDemoExit()) === 'to-menu') {
          return 'to-menu';
        }

        const result = await this.outcomeAfterCheck();

        if (result === 'continue') {
          this.updateStatusPanels();
        }

        return result;
      });

      if (outcome !== 'continue') {
        return outcome;
      }
    }

    return 'to-menu';
  }

  /**
   * What the stage does after the demo's exit check: a key leaves for the demo, a dead player costs a
   * life (and ends the demo, or the game on the last one), and a cleared street starts again on the
   * next. The session answers and changes the player; this owns what the screens and the units do.
   */
  async outcomeAfterCheck(): Promise<LifecycleOutcome> {
    const { session } = this.game;

    if (await this.leaveRequested()) {
      return 'to-menu';
    }

    if (!this.game.playfield.playerPresent) {
      if (session.isDemo) {
        await this.game.lobby.finishDemo();

        return 'to-menu';
      }

      const exhausted = !this.game.godMode && session.takeLife();

      this.game.hud.showPlayer({ lives: session.active.lives });

      if (exhausted) {
        this.game.hud.showTime(session.secondsRemaining);
        await this.game.highScores.show(session.active.score);

        return 'to-menu';
      }

      // A life lost during the clear delay still wins the street.
      session.active.leaveStage();
      this.resetStageScreen();

      return 'restart-stage';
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
      if (this.game.playfield.cleared) {
        active.startClearing();
      }

      return false;
    }

    if (!active.advanceClearing(STEP_MS)) {
      return false;
    }

    active.checkpoint = 0;

    return true;
  }

  /** A stage is over: its flying pieces stop, the street's edge holds, the clock shows lit. */
  private resetStageScreen(): void {
    this.game.playfield.stop();
    this.game.hud.showTime(this.game.session.secondsRemaining);
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const { session, playfield, hud } = this.game;

    if (session.isDemo) {
      return;
    }

    const { health, opponent } = playfield.stamina(session.updateClock());

    hud.showTime(session.secondsRemaining, 'running');
    hud.showStamina(health, opponent);
  }

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    const { session, hud } = this.game;

    const completionWidth = 80;

    stageCard(
      this.game,
      session.secondsRemaining === 0
        ? stageComplete
        : [...stageComplete, ...timeBonus(session.secondsRemaining)],
      completionWidth,
    );

    // The bar is drawn when the lives change. In play it already shows them; a test that sets the
    // lives by hand shows the old bar through the count.
    if (session.awardTimeBonus(session.secondsRemaining)) {
      if (!session.isDemo) {
        hud.showPlayer({ lives: session.active.lives });
      }
    }

    if (!session.isDemo) {
      hud.showPlayer({ score: session.active.score });
    }

    if ((await this.game.wait(COMPLETE_BANNER_MS)) === 'to-menu') {
      return 'to-menu';
    }

    this.game.beginScreen();

    return 'continue';
  }
}
