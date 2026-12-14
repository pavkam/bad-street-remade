import { ArtworkVariant } from '../../data/artwork-rules.js';
import { ASCII_TILE_OFFSET } from '../../data/font.js';
import { hudInk, hudLayout, playerPanel } from '../../data/hud-layout.js';
import { screenText } from '../../data/screen-text.js';
import { requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';
import { NO_SCORE } from './score-value.js';
import { clockDigits } from './stage-clock.js';
import { STAGE_FINISHED_COUNTDOWN } from './stage-completion.js';
import { DIGIT_CHARACTER_BASE } from './stage-number.js';

/** Updates the panel waits before it looks for another opponent once it has none. */
const OPPONENT_SEARCH_DELAY_UPDATES = 9;

/** The low-time warning flashes only once the tens and hundreds digits are both zero. */
const SECONDS_BELOW_WARNING_LIMIT = 10;

import type { GameComponents } from '../components.js';
import {
  drawBcdScore,
  drawLivesBar,
  type DrawnLivesBar,
  drawScreenText,
  drawStaminaBarFill,
  drawStaminaBarFrame,
  type InvalidateTiles,
} from '../rendering/tiles.js';

/** GameHud owns this subsystem's values and operations. */
export class GameHud {
  /** The leader's initials as stored characters; "TOP" until a score is on the table. */
  leaderName: number[] = [84, 79, 80];
  warningCountdown = 0;
  opponentCountdown = 0;
  /** The actor the opponent panel follows; undefined while nobody is tracked. */
  opponentSlot: number | undefined = 0;
  /** The slot the panel last drew for, to notice when the tracked opponent changes. */
  previousOpponentSlot: number | undefined = 0;
  /** Whether the opponent's label and stamina frame are on screen; a blank panel draws nothing. */
  opponentPanel: 'framed' | 'blank' = 'framed';
  playerTurnCharacter = DIGIT_CHARACTER_BASE + 1;
  stageLabelTens = 0;
  stageLabelOnes = 0;
  constructor(readonly game: GameComponents) {}

  resetForNewSession(): void {
    this.opponentSlot = 0;
    this.previousOpponentSlot = 0;
    this.opponentPanel = 'framed';
  }

  drawActivePlayerScore(invalidate: InvalidateTiles): void {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);

    if (panel) {
      drawBcdScore(this.game, panel.score, this.game.session.active.score, invalidate);
    }
  }

  drawPlayerTurnLabel(invalidate: InvalidateTiles): void {
    if (this.game.session.mode.kind === 'attract') {
      return;
    }

    const player = this.game.session.activePlayerOrdinal;
    const panel = playerPanel(player);

    this.playerTurnCharacter = DIGIT_CHARACTER_BASE + player;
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
    const { hundreds, tens, ones } = clockDigits(this.game.session.stageSecondsRemaining);
    const places = [hundreds, tens, ones];

    for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
      const value = requiredAt(places, digit);
      // Leading zeros stay blank; the ones place always shows.
      const increment = digit === hudLayout.timer.digits - 1 || hundreds !== 0 || value >= 1;
      const tile = value + Number(increment);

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
      this.game.session.stageSecondsRemaining >= SECONDS_BELOW_WARNING_LIMIT
    ) {
      return;
    }

    if (this.warningCountdown > 0) {
      this.warningCountdown--;

      return;
    }

    this.warningCountdown = hudLayout.timer.updatesBetweenFlashes - 1;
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

  updateOpponentStaminaPanel(invalidate: InvalidateTiles): void {
    if (this.opponentSlot === undefined) {
      const countdown = this.opponentCountdown;

      if (countdown !== 0) {
        this.opponentCountdown = countdown - 1;
      } else {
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
          this.opponentCountdown = OPPONENT_SEARCH_DELAY_UPDATES;
          break;
        }
      }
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

    drawBcdScore(this.game, hudLayout.playerTwo.score, leader.score, invalidate);

    if (leader.score !== NO_SCORE) {
      // Names hold font tiles (at most the capital Z), so the stored character never exceeds a byte.
      for (let character = 0; character < 3; character++) {
        this.game.hud.leaderName[character] =
          requiredAt(leader.name, character) + ASCII_TILE_OFFSET;
      }
    }

    drawScreenText(this.game, screenText.leader, invalidate, 0, hudInk.text);
  }

  initializePlayerSessionState(invalidate: InvalidateTiles): void {
    if (this.game.session.mode.kind !== 'attract') {
      this.game.session.active.lives = 5;
      this.game.session.alternate.lives = 5;

      if (this.game.session.playerCount !== 1) {
        this.game.session.activePlayerOrdinal = 2;
        this.drawActivePlayerLives(invalidate);
      } else {
        drawScreenText(this.game, screenText.blankPanel, invalidate, hudLayout.singlePlayerBlank);
      }

      this.game.session.activePlayerOrdinal = 1;
      this.drawActivePlayerLives(invalidate);

      this.game.session.stageSecondsRemaining = 0;

      this.updateStageTimerTiles(invalidate);
      drawStaminaBarFrame(this.game, hudLayout.stamina.player, invalidate);
      this.clearOpponentStaminaPanel(invalidate);
      this.drawHighScoreLeader(invalidate);
    }

    this.game.session.active.spawnMemory.fill(0);
    this.game.session.alternate.spawnMemory.fill(0);

    for (const player of [this.game.session.active, this.game.session.alternate]) {
      player.bonusCounter = 0;
      player.rewardCounter = 0;
      player.score = NO_SCORE;
      player.difficulty = 0;
      player.completionCountdown = STAGE_FINISHED_COUNTDOWN;
    }

    if (this.game.session.mode.kind !== 'attract') {
      if (this.game.session.playerCount !== 1) {
        drawBcdScore(
          this.game,
          hudLayout.playerTwo.score,
          this.game.session.alternate.score,
          invalidate,
        );
      }

      drawBcdScore(
        this.game,
        hudLayout.playerOne.score,
        this.game.session.active.score,
        invalidate,
      );
    }
  }
}
