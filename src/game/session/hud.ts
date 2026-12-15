import type { PurseBonus } from '../actors/granny/purse-bonus.js';
import { ArtworkVariant } from '../entities/artwork-rules.js';
import { hudInk, hudLayout, playerPanel } from '../ui/hud-layout.js';
import { numberTiles } from '../ui/font.js';
import { screenText, type ScreenTextContext } from '../ui/screen-text.js';
import { requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../entities/entity-slots.js';
import { isNoScore, NO_SCORE } from './score-value.js';
import { GameParameters } from '../parameters.js';
import { PlayerOrdinal } from './player-ordinal.js';
import { STAGE_FINISHED_COUNTDOWN } from './stage-completion.js';

import type { PlayerSession } from './players.js';
import type { EntityPool } from '../entities/pool.js';
import type { HighScores } from './high-scores.js';
import {
  drawLivesBar,
  type DrawnLivesBar,
  drawScore,
  drawScreenText,
  drawStaminaBarFill,
  drawStaminaBarFrame,
  type InvalidateTiles,
  type TileContext,
} from '../rendering/tiles.js';

/** What the HUD needs of the game: the players, the entity pool, the tile layers and the high scores. */
export type GameHudContext = TileContext &
  ScreenTextContext & {
    readonly session: Pick<
      PlayerSession,
      | 'mode'
      | 'active'
      | 'alternate'
      | 'activePlayerOrdinal'
      | 'playerCount'
      | 'stageSecondsRemaining'
    >;
    readonly entities: Pick<EntityPool, 'items' | 'playerEntitySlot'>;
    readonly highScores: Pick<HighScores, 'entries'>;
    /** A game starts every player's purse counters from nothing. */
    readonly purse: Pick<PurseBonus, 'reset'>;
  };

/** Draws and updates the HUD: scores, lives, timer, stamina bars and the high-score leader. */
export class GameHud {
  /** The leader's initials; "TOP" until a score is on the table. */
  leaderName = 'TOP';
  warningCountdown = 0;
  opponentCountdown = 0;
  /** The actor the opponent panel follows; undefined while nobody is tracked. */
  opponentSlot: number | undefined = 0;
  /** The slot the panel last drew for, to notice when the tracked opponent changes. */
  previousOpponentSlot: number | undefined = 0;
  /** Whether the opponent's label and stamina frame are on screen; a blank panel draws nothing. */
  opponentPanel: 'framed' | 'blank' = 'framed';
  /** The player the "nUP  S" label names. */
  turnPlayer = 1;
  /** The stage number the "STAGE nn" label shows. */
  labelledStageNumber = 0;
  constructor(private readonly game: GameHudContext) {}

  resetForNewSession(): void {
    this.opponentSlot = 0;
    this.previousOpponentSlot = 0;
    this.opponentPanel = 'framed';
  }

  drawActivePlayerScore(invalidate: InvalidateTiles): void {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);

    if (panel) {
      drawScore(this.game, panel.score, this.game.session.active.score, invalidate);
    }
  }

  drawPlayerTurnLabel(invalidate: InvalidateTiles): void {
    if (this.game.session.mode.kind === 'attract') {
      return;
    }

    const player = this.game.session.activePlayerOrdinal;
    const panel = playerPanel(player);

    this.turnPlayer = player;
    drawScreenText(
      this.game,
      screenText.playerTurn,
      invalidate,
      panel?.turn ?? hudLayout.unassignedIndicator,
      hudInk.text,
    );

    if (this.game.session.playerCount === 2) {
      drawScreenText(
        this.game,
        screenText.blankPlayerTurn,
        invalidate,
        (panel === hudLayout.playerOne ? hudLayout.playerTwo : hudLayout.playerOne).turn,
      );
    }
  }

  updateStageTimerTiles(invalidate: InvalidateTiles): void {
    // The clock is a right-aligned number: leading zeros stay blank and the ones place always shows.
    const tiles = numberTiles(this.game.session.stageSecondsRemaining, hudLayout.timer.digits);

    for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
      const tile = requiredAt(tiles, digit);

      if (requiredAt(this.game.renderer.primaryTiles, hudLayout.timer.at + digit) === tile) {
        continue;
      }

      this.game.renderer.primaryTiles[hudLayout.timer.at + digit] = tile;
      invalidate(hudLayout.timer.dirty);
    }
  }

  markTimerTileCellsDirty(): void {
    this.game.renderer.overlayTiles.fill(
      hudInk.blank,
      hudLayout.timer.at,
      hudLayout.timer.at + hudLayout.timer.resetColorCells,
    );

    this.warningCountdown = 0;
  }

  blinkLowTimeWarning(invalidate: InvalidateTiles): void {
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
    const color = requiredAt(this.game.renderer.overlayTiles, hudLayout.timer.at) ^ hudInk.text;

    this.game.renderer.overlayTiles.fill(
      color,
      hudLayout.timer.at,
      hudLayout.timer.at + hudLayout.timer.digits,
    );

    invalidate(hudLayout.timer.dirty);
  }

  drawActivePlayerLives(invalidate: InvalidateTiles): DrawnLivesBar | undefined {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);

    if (!panel) {
      return undefined;
    }

    return drawLivesBar(this.game, panel.livesRight, this.game.session.active.lives, invalidate);
  }

  drawPlayerStamina(invalidate: InvalidateTiles): void {
    drawStaminaBarFill(
      this.game,
      hudLayout.stamina.player,
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).health,
      invalidate,
    );
  }

  clearOpponentStaminaPanel(invalidate: InvalidateTiles): void {
    drawScreenText(this.game, screenText.blankPanel, invalidate, hudLayout.opponentLabel);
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
      isUnusedEntityRole(requiredAt(this.game.entities.items, slot).role)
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

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const variant = requiredAt(this.game.entities.items, entity).assetVariant;

      if (
        isUnusedEntityRole(requiredAt(this.game.entities.items, entity).role) ||
        entity === this.game.entities.playerEntitySlot ||
        variant === ArtworkVariant.Prop ||
        variant === ArtworkVariant.UpperBand
      ) {
        continue;
      }

      this.opponentSlot = entity;
      this.opponentCountdown = GameParameters.hud.opponentSearchDelayUpdates;
      break;
    }
  }

  updateOpponentStaminaPanel(invalidate: InvalidateTiles): void {
    if (this.opponentSlot === undefined) {
      this.searchForOpponent();
    }

    if (this.opponentSlot !== this.previousOpponentSlot) {
      this.previousOpponentSlot = this.opponentSlot;

      if (this.liveOpponentSlot() === undefined) {
        this.clearOpponentStaminaPanel(invalidate);

        return;
      }

      drawScreenText(this.game, screenText.opponentLabel, invalidate, 0, hudInk.text);
      drawStaminaBarFrame(this.game, hudLayout.stamina.opponent, invalidate);
      this.opponentPanel = 'framed';
    }

    if (this.opponentPanel === 'blank') {
      return;
    }

    const entity = this.liveOpponentSlot();

    if (entity === undefined) {
      this.clearOpponentStaminaPanel(invalidate);

      return;
    }

    drawStaminaBarFill(
      this.game,
      hudLayout.stamina.opponent,
      requiredAt(this.game.entities.items, entity).health,
      invalidate,
    );
  }

  drawHighScoreLeader(invalidate: InvalidateTiles): void {
    if (this.game.session.playerCount >= 2) {
      return;
    }

    const leader = requiredAt(this.game.highScores.entries, 0);

    drawScore(this.game, hudLayout.playerTwo.score, leader.score, invalidate);

    if (!isNoScore(leader.score)) {
      this.leaderName = leader.name;
    }

    drawScreenText(this.game, screenText.leader, invalidate, 0, hudInk.text);
  }

  initializePlayerSessionState(invalidate: InvalidateTiles): void {
    if (this.game.session.mode.kind !== 'attract') {
      this.drawStartingPanels(invalidate);
    }

    this.game.purse.reset();

    for (const player of [this.game.session.active, this.game.session.alternate]) {
      player.score = NO_SCORE;
      player.checkpoint = 0;
      player.completionCountdown = STAGE_FINISHED_COUNTDOWN;
    }

    if (this.game.session.mode.kind !== 'attract') {
      this.drawStartingScores(invalidate);
    }
  }

  /** Give both players five lives and draw the lives, timer, stamina frame and high-score leader. */
  private drawStartingPanels(invalidate: InvalidateTiles): void {
    this.game.session.active.lives = GameParameters.player.startingLives;
    this.game.session.alternate.lives = GameParameters.player.startingLives;

    if (this.game.session.playerCount !== 1) {
      this.game.session.activePlayerOrdinal = PlayerOrdinal.Second;
      this.drawActivePlayerLives(invalidate);
    } else {
      drawScreenText(this.game, screenText.blankPanel, invalidate, hudLayout.singlePlayerBlank);
    }

    this.game.session.activePlayerOrdinal = PlayerOrdinal.First;
    this.drawActivePlayerLives(invalidate);

    this.game.session.stageSecondsRemaining = 0;

    this.updateStageTimerTiles(invalidate);
    drawStaminaBarFrame(this.game, hudLayout.stamina.player, invalidate);
    this.clearOpponentStaminaPanel(invalidate);
    this.drawHighScoreLeader(invalidate);
  }

  private drawStartingScores(invalidate: InvalidateTiles): void {
    if (this.game.session.playerCount !== 1) {
      drawScore(
        this.game,
        hudLayout.playerTwo.score,
        this.game.session.alternate.score,
        invalidate,
      );
    }

    drawScore(this.game, hudLayout.playerOne.score, this.game.session.active.score, invalidate);
  }
}
