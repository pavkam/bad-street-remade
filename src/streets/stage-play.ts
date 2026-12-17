import type { Street } from './street.js';
import { SCREEN_COLOURS } from '../rendering/drawing.js';
import type { FlowStep, Game } from '../game.js';
import { ActorKind } from '../actors/kinds.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { line, numberText, type ScreenLine } from '../rendering/font.js';
import { STAGE_NUMBER_CELLS } from '../hud/player-panel.js';
import { LEAVE_KEY } from '../keyboard.js';

/** The "STAGE n" message stays up this long. */
export const START_MESSAGE_FRAMES = 25;
/** The stage-complete banner stays up this long. */
const COMPLETE_BANNER_FRAMES = 50;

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
export function showStageCard(state: Pick<Game, 'hud' | 'screenText' | 'session'>): boolean {
  const { hud, screenText, session } = state;

  if (session.isDemo) {
    return false;
  }

  hud.showStageNumber();
  screenText.show(stageStart(session.active.stageNumber), SCREEN_COLOURS.text);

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
    }
  }

  /** Show the stage's cards and prepare its scene; 'to-menu' when a key or the demo's end leaves. */
  private async enterStage(): Promise<FlowStep> {
    this.game.boundary('stage.setup');
    this.game.hud.showPlayerTurnLabel();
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

    if (!this.game.session.isDemo) {
      // Until the street has scrolled in, the panel shows the clock as it was, not the new street's
      // full time. A key that leaves during the scroll leaves it so, for the menu.
      this.game.hud.clock.hold();
      const { session, street } = this.game;

      session.startClock(street.secondsFrom(session.active.checkpoint));
      this.game.hud.clock.resetFlash();
      this.game.hud.clock.show();
    }

    const street = this.resetStageState();

    if ((await this.setUpStageScene(street)) === 'to-menu') {
      return 'to-menu';
    }

    this.game.hud.clock.release();

    if (this.game.audio.playing === SoundCueId.Knockdown) {
      this.game.audio.playMusic();
    }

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
    this.game.spawner.clearSlots();
    this.game.stage.startActiveStreet();

    return this.game.street;
  }

  /** Build the stage's first screen and scroll to where play starts; 'to-menu' when a key or the demo's end leaves. */
  private async setUpStageScene(street: Street): Promise<FlowStep> {
    this.game.beginScreen();
    const entryColumn = this.game.stage.enterStreet(street);

    this.game.stage.advanceEncounters();
    this.advanceActors();
    const firstPlayableColumn = this.game.camera.beginPrefill(entryColumn);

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
    const { session } = this.game;

    if (this.game.pollKey() === LEAVE_KEY) {
      return 'to-menu';
    }

    if (this.game.slots.player.role !== ActorKind.Player) {
      if (session.isDemo) {
        await this.game.demo.finish();

        return 'to-menu';
      }

      const exhausted = session.takeLife();
      let afterTable: FlowStep = 'continue';

      this.game.hud.showActivePlayerLives();

      if (exhausted) {
        this.game.hud.clock.resetFlash();
        afterTable = await this.game.highScoreScreen.run(session.active.score);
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
    for (const slot of this.game.slots.allSlots()) {
      slot.motion.framesLeft = 0;
    }

    this.game.response.clear();
    this.game.response.holdStreetEdge();
    this.game.hud.clock.resetFlash();
  }

  /** Start of a frame: the score, the street cues, the camera and the encounter follow the player. */
  private followPlayer(): void {
    if (!this.game.session.isDemo) {
      this.game.hud.showActivePlayerScore();
    }

    this.game.stage.holdAtStreetEnd();
    const { player } = this.game.slots;

    this.game.camera.followPlayer(player.x);
    this.game.stage.advanceEncounters();
  }

  /** The timer, the low-time blink and the stamina panels. */
  private updateStatusPanels(): void {
    const { session, hud } = this.game;

    // The demo has no clock and no stamina bars.
    if (!session.isDemo) {
      this.runClock();
      hud.clock.show();
    }

    hud.clock.blinkLowTimeWarning();

    if (!session.isDemo) {
      hud.gauges.showPlayer();
      hud.gauges.updateOpponent();
    }
  }

  /** One frame of the clock. Once the time has run out, each further second costs the player health, until none is left. */
  private runClock(): void {
    const { session, slots } = this.game;

    if (session.updateClock() && slots.player.health > 0) {
      slots.player.health--;
    }
  }

  /**
   * The actions run and the poses they chose are shown. The actors have moved with that: until a
   * picture has them, a step an action asked for is still theirs to take.
   */
  private advanceActors(): void {
    this.game.actionFrames.advanceAnimations(this.game.actorServices);
    this.game.slots.showSelectedPoses();
    this.game.slots.actorsMovedSincePicture = true;
  }

  /** After a frame is shown: the actors advance and choose their next actions. */
  private prepareNextFrame(): void {
    this.advanceActors();
    this.game.actors.prepareActions();
  }

  /** Show the stage-complete banner and the time bonus; 'to-menu' when a key skips the wait. */
  private async awardRemainingTimeBonus(): Promise<FlowStep> {
    this.game.screenText.show(stageComplete, SCREEN_COLOURS.text);

    if (this.game.session.secondsRemaining !== 0) {
      this.game.screenText.show(timeBonus(this.game.hud.clock.text()), SCREEN_COLOURS.text);
    }

    // The bar is drawn when the lives change, as in the original. In play it already shows them; the
    // recordings that set the lives by hand show the old bar through the count.
    if (this.game.session.awardTimeBonus(this.game.session.secondsRemaining)) {
      this.game.hud.showActivePlayerLives();
    }

    this.game.hud.showActivePlayerScore();

    if ((await this.game.waitFrames(COMPLETE_BANNER_FRAMES)) === 'to-menu') {
      return 'to-menu';
    }

    this.game.beginScreen();

    return 'continue';
  }
}
