import type { PlayerName, PlayerSession } from '../players.js';
import { ActorSize, isSize } from '../entities/actor-size.js';
import { numberText } from './font.js';
import { hudLayout } from './hud-layout.js';
import type { Score } from '../score.js';
import { GameParameters } from '../parameters.js';
import type { Entity, EntityPool } from '../entities/pool.js';
import type { HighScoreTable } from '../lobby/high-scores.js';

/** What the HUD needs of the game: the players, the entity pool and the high scores. */
interface GameHudContext {
  readonly session: Pick<
    PlayerSession,
    'isDemo' | 'active' | 'alternate' | 'turn' | 'isTwoPlayerGame' | 'clock'
  >;
  readonly entities: Pick<EntityPool, 'slot' | 'player' | 'enemies'>;
  readonly highScores: Pick<HighScoreTable, 'leader'>;
}

/** What one player's panel shows: its turn label, its score and its lives bar (undefined while not drawn). */
interface PanelShown {
  turnLabel: boolean;
  score: Score | undefined;
  lives: number | undefined;
}

const blankPanel = (): PanelShown => ({ turnLabel: false, score: undefined, lives: undefined });

/**
 * What the status panel shows, and when that changes: scores, lives, the clock, the stamina gauges and
 * the high-score leader. The panel is drawn from these values (`StatusPanel`), not from the players: a
 * score appears when it is shown, not when it is counted.
 */
export class GameHud {
  /** The seconds on the clock's digits; undefined while the digits are blank (before the first write). */
  clockSeconds: number | undefined = undefined;
  /** Whether the clock's digits are dark, drawn in the background colour (the low-time warning alternates it). */
  clockDark = false;

  /**
   * Rule clock-waits-for-street. A stage starts the clock at its full time while the street scrolls
   * in, and the picture keeps showing what the clock showed until the street has scrolled in: at the
   * first start 0, after a cleared stage the seconds that were left, after a lost life or at a
   * checkpoint start the seconds on the clock when the life was lost; the new time appears when the
   * entry ends. The reading held for that time; undefined when the picture follows the clock.
   */
  private entryReading: { seconds: number | undefined; dark: boolean } | undefined = undefined;

  /**
   * The stage number and whose panel carries it; the other player's panel is blank. Undefined while none
   * is shown (the panel was just built, or the demo plays, which draws none).
   */
  stageNumber: { player: PlayerName | undefined; number: number } | undefined = undefined;

  /** Whether the panel's fixed words (TIME, PLAYER) are on it: from the panel's first build. */
  labelsBuilt = false;
  /** The stamina the player's gauge shows (segments filled); undefined while no gauge is shown. */
  playerGauge: number | undefined = undefined;
  /** The stamina the opponent's gauge shows, and with it the label before it; undefined while neither is shown. */
  opponentGauge: number | undefined = undefined;

  /** What each player's panel shows (a score appears when it is drawn, not when it is counted). */
  panels: Record<PlayerName, PanelShown> = { first: blankPanel(), second: blankPanel() };
  /** The leader's initials as the panel shows them; undefined while the leader's line is not drawn. */
  leaderName: string | undefined = undefined;
  /** The initials the leader's line gets; "TOP" until a score is on the table. */
  private leaderInitials = 'TOP';
  /** Updates to pass before the low-time clock flashes again; it flashes when this is zero. */
  warningCountdown = 0;
  /**
   * Updates to pass before the panel looks for an opponent again; zero looks, and only a find reloads it.
   * It keeps its count while an actor is followed, so a search after losing one still waits it out.
   */
  opponentCountdown = 0;
  /** The actor the opponent panel follows; undefined while nobody is tracked. */
  opponent: Entity | undefined;
  constructor(private readonly game: GameHudContext) {
    // A new game tracks the first slot, whether or not an actor lives there.
    this.opponent = game.entities.slot(0);
  }

  /** The status panel is rebuilt: its words are on it, the clock is blank and lit. */
  reset(): void {
    this.labelsBuilt = true;
    this.playerGauge = undefined;
    this.opponentGauge = undefined;
    this.panels = { first: blankPanel(), second: blankPanel() };
    this.leaderName = undefined;
    this.clockSeconds = undefined;
    this.clockDark = false;
    this.entryReading = undefined;
    this.stageNumber = undefined;
  }

  /** A stage entry begins: the picture keeps the clock's reading as it stands now until the street is in. */
  holdClock(): void {
    this.entryReading = { seconds: this.clockSeconds, dark: this.clockDark };
  }

  /** The street has scrolled in: the picture follows the clock again. */
  releaseClock(): void {
    this.entryReading = undefined;
  }

  /** The clock as the picture shows it: its reading, held while the street scrolls in. */
  clockReading(): { seconds: number | undefined; dark: boolean } {
    return this.entryReading ?? { seconds: this.clockSeconds, dark: this.clockDark };
  }

  /** The clock's digits as the picture shows them now: blank before the first write. */
  clockText(): string {
    const { seconds } = this.clockReading();

    return seconds === undefined
      ? ' '.repeat(hudLayout.timer.digits)
      : numberText(seconds, hudLayout.timer.digits);
  }

  private showScore(panel: PlayerName, score: Score): void {
    this.panels[panel].score = score;
  }

  /** A turn label goes on or off; on the second panel it takes the leader's initials' place. */
  private showTurnLabel(panel: PlayerName, on: boolean): void {
    this.panels[panel].turnLabel = on;

    if (panel === 'second') {
      this.leaderName = undefined;
    }
  }

  showActivePlayerScore(): void {
    const panel = this.game.session.turn;

    if (panel) {
      this.showScore(panel, this.game.session.active.score);
    }
  }

  showPlayerTurnLabel(): void {
    if (this.game.session.isDemo) {
      return;
    }

    const panel = this.game.session.turn;

    // A game has set the first player's turn before any stage shows a label.
    if (panel === undefined) {
      return;
    }

    this.showTurnLabel(panel, true);

    if (this.game.session.isTwoPlayerGame) {
      this.showTurnLabel(panel === 'first' ? 'second' : 'first', false);
    }
  }

  /** The stage card's number, in the panel of the player whose turn it is. */
  showStageNumber(): void {
    const { turn, active } = this.game.session;

    this.stageNumber = { player: turn, number: active.stageNumber };
  }

  showClock(): void {
    this.clockSeconds = this.game.session.clock.secondsRemaining;
  }

  /** The clock's digits are lit again, and the warning flashes at once. */
  resetClockFlash(): void {
    this.clockDark = false;
    this.warningCountdown = 0;
  }

  blinkLowTimeWarning(): void {
    if (
      this.game.session.isDemo ||
      this.game.session.clock.secondsRemaining >= GameParameters.hud.lowTimeSeconds
    ) {
      return;
    }

    if (this.warningCountdown > 0) {
      this.warningCountdown--;

      return;
    }

    this.warningCountdown = GameParameters.hud.lowTimeFlashFrames - 1;
    this.clockDark = !this.clockDark;
  }

  showActivePlayerLives(): void {
    const panel = this.game.session.turn;

    if (panel) {
      this.showLives(panel, this.game.session.active.lives);
    }
  }

  private showLives(panel: PlayerName, lives: number): void {
    this.panels[panel].lives = lives;
  }

  /** The player's gauge shows the stamina, up to a full gauge; a gauge that is not shown stays so. */
  showPlayerStamina(): void {
    if (this.playerGauge !== undefined) {
      this.playerGauge = Math.min(this.game.entities.player.health, hudLayout.stamina.segments);
    }
  }

  private clearOpponentStaminaPanel(): void {
    this.opponentGauge = undefined;
    this.opponent = undefined;
  }

  /** The tracked opponent, or undefined when nobody is tracked or the actor is gone. */
  private liveOpponent(): Entity | undefined {
    return this.opponent?.role === undefined ? undefined : this.opponent;
  }

  /** Every few updates, pick the highest-numbered live fighter (not a prop or band) as the opponent. */
  private searchForOpponent(): void {
    const countdown = this.opponentCountdown;

    if (countdown !== 0) {
      this.opponentCountdown = countdown - 1;

      return;
    }

    for (const entity of this.game.entities.enemies()) {
      if (isSize(entity.standing, ActorSize.Prop, ActorSize.Wide, ActorSize.Bubble)) {
        continue;
      }

      this.opponent = entity;
      this.opponentCountdown = GameParameters.hud.opponentSearchDelayFrames;
      break;
    }
  }

  updateOpponentStaminaPanel(): void {
    if (this.opponent === undefined) {
      this.searchForOpponent();
    }

    const opponent = this.liveOpponent();

    if (opponent === undefined) {
      this.clearOpponentStaminaPanel();

      return;
    }

    // The gauge appears, with its label, when an actor is followed.
    this.opponentGauge = Math.min(opponent.health, hudLayout.stamina.segments);
  }

  showHighScoreLeader(): void {
    if (this.game.session.isTwoPlayerGame) {
      return;
    }

    const leader = this.game.highScores.leader;

    this.showScore('second', leader.score);

    if (leader.score !== 0) {
      this.leaderInitials = leader.name;
    }

    // The leader's initials stand where the second player's turn label does, and cover it.
    this.panels.second.turnLabel = false;
    this.leaderName = this.leaderInitials;
  }

  /**
   * Shows what the session says of a new game (`PlayerSession.startGame`): both players' lives, the
   * clock, the stamina frame, the high-score leader and the scores. The demo shows none of it.
   */
  showNewGame(): void {
    const { session } = this.game;

    if (session.isDemo) {
      return;
    }

    // A single-player game has no second panel's lives bar.
    this.panels.second.lives = session.isTwoPlayerGame ? session.alternate.lives : undefined;
    this.showLives('first', session.active.lives);
    this.showClock();
    this.playerGauge = hudLayout.stamina.segments;
    this.clearOpponentStaminaPanel();
    this.showHighScoreLeader();

    if (session.isTwoPlayerGame) {
      this.showScore('second', session.alternate.score);
    }

    this.showScore('first', session.active.score);
  }
}
