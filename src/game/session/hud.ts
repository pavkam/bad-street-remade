import { ActorSize, isSize } from '../entities/street-room.js';
import { Ink } from '../rendering/palette.js';
import { TileGrid } from '../rendering/video-format.js';
import { cellRun, hudInk, hudLayout, type PanelName, panelNameOf } from '../ui/hud-layout.js';
import { isNoScore, type Score } from './score-value.js';
import { GameParameters } from '../parameters.js';

import type { PlayerSession } from './players.js';
import type { Entity, EntityPool } from '../entities/pool.js';
import type { HighScores } from './high-scores.js';
import type { ScreenTextContext } from '../ui/screen-text.js';
import type { TileContext } from '../rendering/scene/repaint-box.js';
import type { GaugeValue } from '../ui/hud-shown.js';

/** What the HUD needs of the game: the players, the entity pool, the tile layers and the high scores. */
export type GameHudContext = TileContext &
  ScreenTextContext & {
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
  /** Updates to pass before the low-time clock flashes again; it flashes when this is zero. */
  warningCountdown = 0;
  /** Updates to pass before the panel looks for an opponent again; zero looks, and only a find reloads it. */
  opponentCountdown = 0;
  /** The actor the opponent panel follows; undefined while nobody is tracked. */
  opponent: Entity | undefined;
  /**
   * The actor the panel last drew for, to notice when the tracked opponent changes. Kept apart from
   * `opponent` because a hit sets that one between two updates (hit A, B, A draws nothing).
   */
  private previousOpponent: Entity | undefined;
  /**
   * Whether the opponent's label and stamina frame are on screen; a blank panel draws nothing. It is
   * blank exactly while there is no previous opponent: clearing the panel unsets both, and a change of
   * the tracked actor either frames the panel for a live opponent or clears it.
   */
  get opponentPanel(): 'framed' | 'blank' {
    return this.previousOpponent === undefined ? 'blank' : 'framed';
  }

  constructor(private readonly game: GameHudContext) {
    // A new game tracks the first slot, whether or not an actor lives there.
    this.opponent = game.entities.slot(0);
    this.previousOpponent = this.opponent;
  }

  private get shown(): GameHudContext['renderer']['hudShown'] {
    return this.game.renderer.hudShown;
  }

  /**
   * Rule picture-holds-cells (see `RepaintBox`): a value that changes asks for the panel's rows to be
   * repainted; one set to what it was asks for nothing. A gauge's ink written without a change of
   * its frame asks for nothing either, so the opponent's gauge lags until a later request.
   */
  private repaintIf(changed: boolean): void {
    if (changed) {
      this.game.invalidateTiles(hudLayout.panel);
    }
  }

  private showScore(panel: PanelName, score: Score): void {
    const shown = this.shown.panels[panel];
    const before = shown.score;

    shown.score = score;
    this.repaintIf(before !== score);
  }

  /** A turn label goes on or off; on the second panel it covers or is covered by the leader's initials. */
  private showTurnLabel(panel: PanelName, on: boolean): void {
    const shown = this.shown;
    const covered = panel === 'second' && shown.leaderName !== undefined;
    const before = shown.panels[panel].turnLabel;

    shown.panels[panel].turnLabel = on;

    if (panel === 'second') {
      shown.leaderName = undefined;
    }

    this.repaintIf(before !== on || covered);
  }

  drawActivePlayerScore(): void {
    const panel = panelNameOf(this.game.session.activePlayerOrdinal);

    if (panel) {
      this.showScore(panel, this.game.session.active.score);
    }
  }

  drawPlayerTurnLabel(): void {
    if (this.game.session.mode.kind === 'attract') {
      return;
    }

    const player = this.game.session.activePlayerOrdinal;
    const panel = panelNameOf(player);

    this.game.labels.turnPlayer = player;

    if (panel === undefined) {
      this.repaintIf(!this.shown.unassignedTurn);
      this.shown.unassignedTurn = true;
    } else {
      this.showTurnLabel(panel, true);
    }

    if (this.game.session.isTwoPlayerGame) {
      this.showTurnLabel(panel === 'first' ? 'second' : 'first', false);
    }
  }

  updateStageTimerTiles(): void {
    const { shown } = this;
    const before = shown.clockTiles();

    shown.clockSeconds = this.game.session.clock.secondsRemaining;

    if (shown.clockTiles().some((tile, digit) => tile !== before[digit])) {
      this.game.invalidateTiles(hudLayout.timer.dirty);
    }
  }

  markTimerTileCellsDirty(): void {
    this.shown.clockInk = hudInk.blank;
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
    this.shown.clockInk ^= hudInk.text;
    this.game.invalidateTiles(hudLayout.timer.dirty);
  }

  /** The stage-complete screen shows the seconds left by copying the clock's digits to its bonus line. */
  copyClockToTimeBonus(): void {
    const { at } = hudLayout.timeBonusDigits;

    this.game.renderer.backdrop.show(
      [
        {
          column: at % TileGrid.Columns,
          row: Math.floor(at / TileGrid.Columns),
          glyphs: this.shown.clockTiles(),
        },
      ],
      Ink.yellow,
    );
  }

  drawActivePlayerLives(): DrawnLivesBar | undefined {
    const panel = panelNameOf(this.game.session.activePlayerOrdinal);

    return panel && this.showLives(panel, this.game.session.active.lives);
  }

  private showLives(panel: PanelName, lives: number): DrawnLivesBar {
    this.shown.panels[panel].lives = lives;

    this.repaintIf(true);

    return { lives };
  }

  /** An empty gauge: the full row of segments in the filled ink, closed by the end cap. */
  private frameGauge(gauge: GaugeValue, first: number): void {
    if (!gauge.framed) {
      this.game.invalidateTiles(cellRun(first, hudLayout.stamina.segments + 1));
    }

    gauge.framed = true;
    gauge.filled = hudLayout.stamina.segments;
  }

  /** Fill as many segments as there is stamina; a value beyond the gauge leaves it as it was. */
  private fillGauge(gauge: GaugeValue, first: number, stamina: number): void {
    if (stamina > hudLayout.stamina.segments) {
      return;
    }

    // The segments between the old fill and the new one change their ink; a gauge never filled had none.
    const from = Math.min(gauge.filled ?? 0, stamina);
    const to = Math.max(gauge.filled ?? hudLayout.stamina.segments, stamina);

    if (gauge.filled !== stamina) {
      this.game.invalidateTiles(cellRun(first + from, to - from));
    }

    gauge.filled = stamina;
  }

  drawPlayerStamina(): void {
    this.fillGauge(
      this.shown.playerGauge,
      hudLayout.stamina.player,
      this.game.entities.player.health,
    );
  }

  private clearOpponentStaminaPanel(): void {
    const { shown } = this;

    this.repaintIf(shown.opponentLabelShown || shown.opponentGauge.framed);
    shown.opponentLabelShown = false;
    shown.opponentGauge.framed = false;
    this.opponent = undefined;
    this.previousOpponent = undefined;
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

    if (this.opponent !== this.previousOpponent) {
      this.previousOpponent = this.opponent;

      if (this.liveOpponent() === undefined) {
        this.clearOpponentStaminaPanel();

        return;
      }

      this.repaintIf(!this.shown.opponentLabelShown);
      this.shown.opponentLabelShown = true;
      this.frameGauge(this.shown.opponentGauge, hudLayout.stamina.opponent);
    }

    if (this.opponentPanel === 'blank') {
      return;
    }

    const opponent = this.liveOpponent();

    if (opponent === undefined) {
      this.clearOpponentStaminaPanel();

      return;
    }

    this.fillGauge(this.shown.opponentGauge, hudLayout.stamina.opponent, opponent.health);
  }

  drawHighScoreLeader(): void {
    if (this.game.session.isTwoPlayerGame) {
      return;
    }

    const leader = this.game.highScores.leader;
    const { shown } = this;

    this.showScore('second', leader.score);

    if (!isNoScore(leader.score)) {
      this.game.labels.leaderName = leader.name;
    }

    // The leader's initials stand where the second player's turn label does, and cover it.
    this.repaintIf(
      shown.leaderName !== this.game.labels.leaderName || shown.panels.second.turnLabel,
    );
    shown.panels.second.turnLabel = false;
    shown.leaderName = this.game.labels.leaderName;
  }

  /**
   * Draws what the session says of a new game (`PlayerSession.startGame`): both players' lives, the
   * clock, the stamina frame, the high-score leader and the scores. The demo draws none of it.
   */
  drawNewGame(): void {
    const { session } = this.game;
    const { shown } = this;

    if (session.mode.kind === 'attract') {
      return;
    }

    if (session.isTwoPlayerGame) {
      this.showLives('second', session.alternate.lives);
    } else {
      // The blank covers the second panel's lives bar.
      this.repaintIf((shown.panels.second.lives ?? 0) > 0);
      shown.panels.second.lives = undefined;
    }

    this.showLives('first', session.active.lives);
    this.updateStageTimerTiles();
    this.frameGauge(shown.playerGauge, hudLayout.stamina.player);
    this.clearOpponentStaminaPanel();
    this.drawHighScoreLeader();

    if (session.isTwoPlayerGame) {
      this.showScore('second', session.alternate.score);
    }

    this.showScore('first', session.active.score);
  }
}
