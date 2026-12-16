import { ActorSize, isSize } from '../entities/street-room.js';
import { hudLayout, playerPanel } from '../ui/hud-layout.js';
import { type DrawnLivesBar, HudView } from '../ui/hud-view.js';
import { screenText, type ScreenTextContext } from '../ui/screen-text.js';
import { isNoScore } from './score-value.js';
import { GameParameters } from '../parameters.js';

import type { PlayerSession } from './players.js';
import type { Entity, EntityPool } from '../entities/pool.js';
import type { HighScores } from './high-scores.js';
import type { TileContext } from '../rendering/scene/repaint-box.js';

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

/** Draws and updates the HUD: scores, lives, timer, stamina bars and the high-score leader. */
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

  /** Draws the readouts; the HUD decides what to show and when. */
  readonly view: HudView;

  constructor(private readonly game: GameHudContext) {
    this.view = new HudView(game);
    // A new game tracks the first slot, whether or not an actor lives there.
    this.opponent = game.entities.slot(0);
    this.previousOpponent = this.opponent;
  }

  drawActivePlayerScore(): void {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);

    if (panel) {
      this.view.showScore(panel.score, this.game.session.active.score);
    }
  }

  drawPlayerTurnLabel(): void {
    if (this.game.session.mode.kind === 'attract') {
      return;
    }

    const player = this.game.session.activePlayerOrdinal;
    const panel = playerPanel(player);

    this.game.labels.turnPlayer = player;
    const { hudShown } = this.game.renderer;

    this.view.changeText(
      screenText.playerTurn,
      panel?.turn ?? hudLayout.unassignedIndicator,
      () => {
        if (panel === undefined) {
          hudShown.unassignedTurn = true;
        } else {
          hudShown.turnLabels[panel === hudLayout.playerOne ? 0 : 1] = true;
        }

        // The second panel's turn cells are the leader's initials' cells: what is drawn there last shows.
        if (panel === hudLayout.playerTwo) {
          hudShown.leaderName = undefined;
        }
      },
    );

    if (this.game.session.isTwoPlayerGame) {
      const other = panel === hudLayout.playerOne ? hudLayout.playerTwo : hudLayout.playerOne;

      this.view.changeText(screenText.blankPlayerTurn, other.turn, () => {
        hudShown.turnLabels[other === hudLayout.playerOne ? 0 : 1] = false;

        if (other === hudLayout.playerTwo) {
          hudShown.leaderName = undefined;
        }
      });
    }
  }

  updateStageTimerTiles(): void {
    this.view.showClock(this.game.session.clock.secondsRemaining);
  }

  markTimerTileCellsDirty(): void {
    this.view.resetClockInk();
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
    this.view.flashClock();
  }

  drawActivePlayerLives(): DrawnLivesBar | undefined {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);

    if (!panel) {
      return undefined;
    }

    return this.view.showLives(panel.livesRight, this.game.session.active.lives);
  }

  /** The lives of a player on the panel of that player (a game's start draws both). */
  private drawLivesOn(panel: typeof hudLayout.playerOne, lives: number): void {
    this.view.showLives(panel.livesRight, lives);
  }

  drawPlayerStamina(): void {
    this.view.showStamina(hudLayout.stamina.player, this.game.entities.player.health);
  }

  private clearOpponentStaminaPanel(): void {
    this.view.changeText(screenText.blankPanel, hudLayout.opponentLabel, () => {
      this.game.renderer.hudShown.opponentLabelShown = false;
      this.game.renderer.hudShown.opponentGauge.framed = false;
    });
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

      this.view.changeText(screenText.opponentLabel, 0, () => {
        this.game.renderer.hudShown.opponentLabelShown = true;
      });
      this.view.showStaminaFrame(hudLayout.stamina.opponent);
    }

    if (this.opponentPanel === 'blank') {
      return;
    }

    const opponent = this.liveOpponent();

    if (opponent === undefined) {
      this.clearOpponentStaminaPanel();

      return;
    }

    this.view.showStamina(hudLayout.stamina.opponent, opponent.health);
  }

  drawHighScoreLeader(): void {
    if (this.game.session.isTwoPlayerGame) {
      return;
    }

    const leader = this.game.highScores.leader;

    this.view.showScore(hudLayout.playerTwo.score, leader.score);

    if (!isNoScore(leader.score)) {
      this.game.labels.leaderName = leader.name;
    }

    this.view.changeText(screenText.leader, 0, () => {
      // The leader's initials stand where the second player's turn label does, and cover it.
      this.game.renderer.hudShown.turnLabels[1] = false;
      this.game.renderer.hudShown.leaderName = this.game.labels.leaderName;
    });
  }

  /**
   * Draws what the session says of a new game (`PlayerSession.startGame`): both players' lives, the
   * clock, the stamina frame, the high-score leader and the scores. The demo draws none of it.
   */
  drawNewGame(): void {
    const { session } = this.game;

    if (session.mode.kind === 'attract') {
      return;
    }

    if (session.isTwoPlayerGame) {
      this.drawLivesOn(hudLayout.playerTwo, session.alternate.lives);
    } else {
      this.view.changeText(screenText.blankPanel, hudLayout.singlePlayerBlank, () => {
        // The blank covers the second panel's lives bar.
        this.game.renderer.hudShown.lives[1] = undefined;
      });
    }

    this.drawLivesOn(hudLayout.playerOne, session.active.lives);
    this.updateStageTimerTiles();
    this.view.showStaminaFrame(hudLayout.stamina.player);
    this.clearOpponentStaminaPanel();
    this.drawHighScoreLeader();

    if (session.isTwoPlayerGame) {
      this.view.showScore(hudLayout.playerTwo.score, session.alternate.score);
    }

    this.view.showScore(hudLayout.playerOne.score, session.active.score);
  }
}
