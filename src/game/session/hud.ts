import { ActorSize, isSize } from '../entities/street-room.js';
import { hudLayout, type PanelName, panelNameOf } from '../ui/hud-layout.js';
import { isNoScore, type Score } from './score-value.js';
import { GameParameters } from '../parameters.js';

import type { PlayerSession } from './players.js';
import type { Entity, EntityPool } from '../entities/pool.js';
import type { HighScores } from './high-scores.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';

/** What the HUD needs of the game: the players, the entity pool, the tile layers and the high scores. */
type GameHudContext = {
  readonly renderer: Pick<SceneRenderer, 'hudShown' | 'backdrop'>;
} & {
  readonly session: Pick<
    PlayerSession,
    | 'mode'
    | 'active'
    | 'alternate'
    | 'players'
    | 'activePlayerOrdinal'
    | 'isTwoPlayerGame'
    | 'clock'
  >;
  readonly entities: Pick<EntityPool, 'slot' | 'player' | 'enemies'>;
  readonly highScores: Pick<HighScores, 'leader'>;
};

/** What the lives bar reports after a redraw; the time bonus counts its rounds by it (see PlayerScore). */
export interface DrawnLivesBar {
  lives: number;
}

/**
 * Sets the values the status panel shows (`HudShown`); the panel's picture is painted from them. The
 * HUD decides what to show and when: scores, lives, timer, stamina gauges and the high-score leader.
 */
export class GameHud {
  /** The leader's initials the panel shows; "TOP" until a score is on the table. */
  private leaderName = 'TOP';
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

  private get shown(): GameHudContext['renderer']['hudShown'] {
    return this.game.renderer.hudShown;
  }

  private showScore(panel: PanelName, score: Score): void {
    this.shown.panels[panel].score = score;
  }

  /** A turn label goes on or off; on the second panel it takes the leader's initials' place. */
  private showTurnLabel(panel: PanelName, on: boolean): void {
    this.shown.panels[panel].turnLabel = on;

    if (panel === 'second') {
      this.shown.leaderName = undefined;
    }
  }

  showActivePlayerScore(): void {
    const panel = panelNameOf(this.game.session.activePlayerOrdinal);

    if (panel) {
      this.showScore(panel, this.game.session.active.score);
    }
  }

  showPlayerTurnLabel(): void {
    if (this.game.session.mode.kind === 'attract') {
      return;
    }

    const panel = panelNameOf(this.game.session.activePlayerOrdinal);

    // A game has set the first player's turn before any stage shows a label.
    if (panel === undefined) {
      return;
    }

    this.showTurnLabel(panel, true);

    if (this.game.session.isTwoPlayerGame) {
      this.showTurnLabel(panel === 'first' ? 'second' : 'first', false);
    }
  }

  showClock(): void {
    this.shown.clockSeconds = this.game.session.clock.secondsRemaining;
  }

  /** The clock's digits are lit again, and the warning flashes at once. */
  resetClockFlash(): void {
    this.shown.clockDark = false;
    this.warningCountdown = 0;
  }

  blinkLowTimeWarning(): void {
    if (
      this.game.session.mode.kind === 'attract' ||
      this.game.session.clock.secondsRemaining >= GameParameters.hud.lowTimeSeconds
    ) {
      return;
    }

    if (this.warningCountdown > 0) {
      this.warningCountdown--;

      return;
    }

    this.warningCountdown = GameParameters.hud.lowTimeFlashUpdates - 1;
    this.shown.clockDark = !this.shown.clockDark;
  }

  showActivePlayerLives(): DrawnLivesBar | undefined {
    const panel = panelNameOf(this.game.session.activePlayerOrdinal);

    return panel && this.showLives(panel, this.game.session.active.lives);
  }

  private showLives(panel: PanelName, lives: number): DrawnLivesBar {
    this.shown.panels[panel].lives = lives;

    return { lives };
  }

  /** The player's gauge shows the stamina, up to a full gauge; a gauge that is not shown stays so. */
  showPlayerStamina(): void {
    if (this.shown.playerGauge !== undefined) {
      this.shown.playerGauge = Math.min(
        this.game.entities.player.health,
        hudLayout.stamina.segments,
      );
    }
  }

  private clearOpponentStaminaPanel(): void {
    this.shown.opponentGauge = undefined;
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
      this.opponentCountdown = GameParameters.hud.opponentSearchDelayUpdates;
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
    this.shown.opponentGauge = Math.min(opponent.health, hudLayout.stamina.segments);
  }

  showHighScoreLeader(): void {
    if (this.game.session.isTwoPlayerGame) {
      return;
    }

    const leader = this.game.highScores.leader;

    this.showScore('second', leader.score);

    if (!isNoScore(leader.score)) {
      this.leaderName = leader.name;
    }

    // The leader's initials stand where the second player's turn label does, and cover it.
    this.shown.panels.second.turnLabel = false;
    this.shown.leaderName = this.leaderName;
  }

  /**
   * Shows what the session says of a new game (`PlayerSession.startGame`): both players' lives, the
   * clock, the stamina frame, the high-score leader and the scores. The demo shows none of it.
   */
  showNewGame(): void {
    const { session } = this.game;
    const { shown } = this;

    if (session.mode.kind === 'attract') {
      return;
    }

    // A single-player game has no second panel's lives bar.
    shown.panels.second.lives = session.isTwoPlayerGame ? session.alternate.lives : undefined;
    this.showLives('first', session.active.lives);
    this.showClock();
    shown.playerGauge = hudLayout.stamina.segments;
    this.clearOpponentStaminaPanel();
    this.showHighScoreLeader();

    if (session.isTwoPlayerGame) {
      this.showScore('second', session.alternate.score);
    }

    this.showScore('first', session.active.score);
  }
}
