import type { PurseBonus } from '../actors/granny/purse-bonus.js';
import { ArtworkVariant } from '../entities/artwork-rules.js';
import { hudInk, hudLayout, playerPanel } from '../ui/hud-layout.js';
import { type DrawnLivesBar, HudView } from '../ui/hud-view.js';
import { screenText, type ScreenTextContext } from '../ui/screen-text.js';
import { ENTITY_CAPACITY } from '../entities/entity-slots.js';
import { isNoScore, NO_SCORE } from './score-value.js';
import { GameParameters } from '../parameters.js';
import { PlayerOrdinal } from './player-ordinal.js';
import { STAGE_CLEARED } from './stage-completion.js';

import type { PlayerSession } from './players.js';
import type { EntityPool } from '../entities/pool.js';
import type { HighScores } from './high-scores.js';
import { drawScreenText, type TileContext } from '../rendering/tiles.js';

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
      | 'playerCount'
      | 'isTwoPlayerGame'
      | 'stageSecondsRemaining'
    >;
    readonly entities: Pick<EntityPool, 'slot' | 'player' | 'playerEntitySlot' | 'enemies'>;
    readonly highScores: Pick<HighScores, 'leader'>;
    /** A game starts every player's purse counters from nothing. */
    readonly purse: Pick<PurseBonus, 'reset'>;
  };

/** Draws and updates the HUD: scores, lives, timer, stamina bars and the high-score leader. */
export class GameHud {
  /** Updates to pass before the low-time clock flashes again; it flashes when this is zero. */
  warningCountdown = 0;
  /** Updates to pass before the panel looks for an opponent again; zero looks, and only a find reloads it. */
  opponentCountdown = 0;
  /** The actor the opponent panel follows; undefined while nobody is tracked. */
  opponentSlot: number | undefined = 0;
  /**
   * The slot the panel last drew for, to notice when the tracked opponent changes. Kept apart from
   * `opponentSlot` because a hit sets that one between two updates (hit A, B, A draws nothing).
   */
  previousOpponentSlot: number | undefined = 0;
  /**
   * Whether the opponent's label and stamina frame are on screen; a blank panel draws nothing. In
   * play it is blank only while the previous slot is undefined, but the session-residue pin sets
   * every combination, so it stays a field of its own.
   */
  opponentPanel: 'framed' | 'blank' = 'framed';
  /** Draws the readouts; the HUD decides what to show and when. */
  readonly view: HudView;

  constructor(private readonly game: GameHudContext) {
    this.view = new HudView(game);
  }

  resetForNewSession(): void {
    this.opponentSlot = 0;
    this.previousOpponentSlot = 0;
    this.opponentPanel = 'framed';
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
    drawScreenText(
      this.game,
      screenText.playerTurn,
      panel?.turn ?? hudLayout.unassignedIndicator,
      hudInk.text,
    );

    if (this.game.session.isTwoPlayerGame) {
      drawScreenText(
        this.game,
        screenText.blankPlayerTurn,
        (panel === hudLayout.playerOne ? hudLayout.playerTwo : hudLayout.playerOne).turn,
      );
    }
  }

  updateStageTimerTiles(): void {
    this.view.showClock(this.game.session.stageSecondsRemaining);
  }

  markTimerTileCellsDirty(): void {
    this.view.resetClockInk();
    this.warningCountdown = 0;
  }

  blinkLowTimeWarning(): void {
    if (
      this.game.session.mode.kind === 'attract' ||
      this.game.session.stageSecondsRemaining >= GameParameters.hud.lowTimeSeconds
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

  clearOpponentStaminaPanel(): void {
    drawScreenText(this.game, screenText.blankPanel, hudLayout.opponentLabel);
    this.opponentSlot = undefined;
    this.previousOpponentSlot = undefined;
    this.opponentPanel = 'blank';
  }

  /** The tracked opponent's slot, or undefined when it names no live actor. */
  private liveOpponentSlot(): number | undefined {
    const slot = this.opponentSlot;

    if (
      slot === undefined ||
      slot >= ENTITY_CAPACITY ||
      this.game.entities.slot(slot).role === undefined
    ) {
      return undefined;
    }

    return slot;
  }

  /** Every few updates, pick the highest-numbered live fighter (not a prop or band) as the opponent. */
  private searchForOpponent(): void {
    const countdown = this.opponentCountdown;

    if (countdown !== 0) {
      this.opponentCountdown = countdown - 1;

      return;
    }

    for (const { slot, entity } of this.game.entities.enemies()) {
      if (entity.artwork === ArtworkVariant.Prop || entity.artwork === ArtworkVariant.UpperBand) {
        continue;
      }

      this.opponentSlot = slot;
      this.opponentCountdown = GameParameters.hud.opponentSearchDelayUpdates;
      break;
    }
  }

  updateOpponentStaminaPanel(): void {
    if (this.opponentSlot === undefined) {
      this.searchForOpponent();
    }

    if (this.opponentSlot !== this.previousOpponentSlot) {
      this.previousOpponentSlot = this.opponentSlot;

      if (this.liveOpponentSlot() === undefined) {
        this.clearOpponentStaminaPanel();

        return;
      }

      drawScreenText(this.game, screenText.opponentLabel, 0, hudInk.text);
      this.view.showStaminaFrame(hudLayout.stamina.opponent);
      this.opponentPanel = 'framed';
    }

    if (this.opponentPanel === 'blank') {
      return;
    }

    const entity = this.liveOpponentSlot();

    if (entity === undefined) {
      this.clearOpponentStaminaPanel();

      return;
    }

    this.view.showStamina(hudLayout.stamina.opponent, this.game.entities.slot(entity).health);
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

    drawScreenText(this.game, screenText.leader, 0, hudInk.text);
  }

  initializePlayerSessionState(): void {
    if (this.game.session.mode.kind !== 'attract') {
      this.drawStartingPanels();
    }

    this.game.purse.reset();

    for (const player of this.game.session.players) {
      player.score = NO_SCORE;
      player.checkpoint = 0;
      player.completion = STAGE_CLEARED;
    }

    if (this.game.session.mode.kind !== 'attract') {
      this.drawStartingScores();
    }
  }

  /** Give both players five lives and draw the lives, timer, stamina frame and high-score leader. */
  private drawStartingPanels(): void {
    const { session } = this.game;

    // A new game starts with player one's turn.
    session.activePlayerOrdinal = PlayerOrdinal.First;
    session.active.lives = GameParameters.player.startingLives;
    session.alternate.lives = GameParameters.player.startingLives;

    if (session.playerCount !== 1) {
      this.drawLivesOn(hudLayout.playerTwo, session.alternate.lives);
    } else {
      drawScreenText(this.game, screenText.blankPanel, hudLayout.singlePlayerBlank);
    }

    this.drawLivesOn(hudLayout.playerOne, session.active.lives);

    this.game.session.stageSecondsRemaining = 0;

    this.updateStageTimerTiles();
    this.view.showStaminaFrame(hudLayout.stamina.player);
    this.clearOpponentStaminaPanel();
    this.drawHighScoreLeader();
  }

  private drawStartingScores(): void {
    if (this.game.session.playerCount !== 1) {
      this.view.showScore(hudLayout.playerTwo.score, this.game.session.alternate.score);
    }

    this.view.showScore(hudLayout.playerOne.score, this.game.session.active.score);
  }
}
