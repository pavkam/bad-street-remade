import { ArtworkVariant } from '../../data/artwork-rules.js';
import { ASCII_TILE_OFFSET } from '../../data/font.js';
import { hudInk, hudLayout, playerPanel } from '../../data/hud-layout.js';
import { screenText } from '../../data/screen-text.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';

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
  leaderName: number[] = [0, 0, 0];
  scoreDigits: number[] = Array.from({ length: 6 }, () => 0);
  warningCountdown = 0;
  opponentCountdown = 0;
  opponentSlot = 0;
  previousOpponentSlot = 0;
  opponentPanelStatus = 0;
  playerTurnCharacter = 0;
  stageLabelTens = 0;
  stageLabelOnes = 0;
  constructor(readonly game: GameComponents) {}
  drawActivePlayerScore(invalidate: InvalidateTiles): void {
    const panel = playerPanel(this.game.session.activePlayerOrdinal);

    if (panel) {
      drawBcdScore(this.game, panel.score, invalidate);
    }
  }

  drawPlayerTurnLabel(invalidate: InvalidateTiles): void {
    if (this.game.session.mode.kind === 'attract') {
      return;
    }

    const player = this.game.session.activePlayerOrdinal;
    const panel = playerPanel(player);

    this.playerTurnCharacter = (player | 48) & 255;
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
    for (let digit = hudLayout.timer.digits - 1; digit >= 0; digit--) {
      const value = requiredAt(this.game.session.timeDigits, digit);
      const increment =
        digit === hudLayout.timer.digits - 1 ||
        requiredAt(this.game.session.timeDigits, 0) !== 0 ||
        value >= 1;
      const tile = (value + Number(increment)) & BYTE_MASK;

      if (requiredAt(this.game.renderer.primaryTiles, hudLayout.timer.at + digit) === tile) {
        continue;
      }

      this.game.renderer.primaryTiles[hudLayout.timer.at + digit] = tile & 255;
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
      (requiredAt(this.game.session.timeDigits, 0) |
        requiredAt(this.game.session.timeDigits, 1)) !==
        0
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
    this.opponentSlot = 255;
    this.previousOpponentSlot = 255;
    this.opponentPanelStatus = 255;
  }

  updateOpponentStaminaPanel(invalidate: InvalidateTiles): void {
    if (this.opponentSlot & BYTE_HIGH_BIT) {
      const countdown = this.opponentCountdown;

      if (countdown !== 0) {
        this.opponentCountdown = (countdown - 1) & 255;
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

          this.opponentSlot = entity & 255;
          this.opponentCountdown = 9;
          break;
        }
      }
    }

    const entity = this.opponentSlot;
    const previous = this.previousOpponentSlot;

    if (entity !== previous) {
      this.previousOpponentSlot = entity & 255;

      if (
        entity >= ENTITY_CAPACITY ||
        isUnusedEntityRole(requiredAt(this.game.entities.items, entity).role)
      ) {
        this.clearOpponentStaminaPanel(invalidate);

        return;
      }

      drawScreenText(this.game, screenText.opponentLabel, invalidate, 0, hudInk.text);
      drawStaminaBarFrame(this.game, hudLayout.stamina.opponent, invalidate);
      this.opponentPanelStatus = 0;
    }

    if (this.opponentPanelStatus & BYTE_HIGH_BIT) {
      return;
    }

    if (
      entity >= ENTITY_CAPACITY ||
      isUnusedEntityRole(requiredAt(this.game.entities.items, entity).role)
    ) {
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
    if (this.game.session.playerCount >>> 1 !== 0) {
      return;
    }

    this.game.session.active.score[2] = requiredAt(this.game.highScores.entries, 0).score[0] & 255;
    this.game.session.active.score[1] = requiredAt(this.game.highScores.entries, 0).score[1] & 255;
    this.game.session.active.score[0] = requiredAt(this.game.highScores.entries, 0).score[2] & 255;
    drawBcdScore(this.game, hudLayout.playerTwo.score, invalidate);

    if (
      (this.game.session.active.score[0] |
        this.game.session.active.score[1] |
        this.game.session.active.score[2]) !==
      0
    ) {
      let carry = 0;

      for (let character = 0; character < 3; character++) {
        const value =
          requiredAt(requiredAt(this.game.highScores.entries, 0).name, character) +
          ASCII_TILE_OFFSET +
          carry;

        this.game.hud.leaderName[character] = value & 255;
        carry = value > 255 ? 1 : 0;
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

      for (let digit = 0; digit < 3; digit++) {
        this.game.session.timeDigits[digit] = 0;
      }

      this.updateStageTimerTiles(invalidate);
      drawStaminaBarFrame(this.game, hudLayout.stamina.player, invalidate);
      this.clearOpponentStaminaPanel(invalidate);
      this.drawHighScoreLeader(invalidate);
    }

    for (let byte = 19; byte >= 0; byte--) {
      this.game.session.active.spawnMemory[byte] = 0;
      this.game.session.alternate.spawnMemory[byte] = 0;
    }

    for (const player of [this.game.session.active, this.game.session.alternate]) {
      player.bonusCounter = 0;
      player.rewardCounter = 0;
      player.score = [0, 0, 0];
      player.difficulty = 0;
      player.completionCountdown = 0;
    }

    if (this.game.session.mode.kind !== 'attract') {
      if (this.game.session.playerCount !== 1) {
        drawBcdScore(this.game, hudLayout.playerTwo.score, invalidate);
      }

      drawBcdScore(this.game, hudLayout.playerOne.score, invalidate);
    }
  }
}
