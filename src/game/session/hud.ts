import {
  HUD_PLAYER_DESTINATIONS,
  OPPONENT_DESTINATIONS,
  SCORE_DESTINATIONS,
} from '../../data/hud-layout.js';
import { TILE_TEXT } from '../../data/tile-text.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, isUnusedEntityRole } from '../game-rules.js';

import type { GameComponents } from '../components.js';
import {
  drawBcdScore,
  drawEncodedTileText,
  drawLivesBar,
  type DrawnLivesBar,
  drawStaminaBarFill,
  drawStaminaBarFrame,
  fillTileTextSpan,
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
    const player = this.game.session.activePlayerOrdinal;

    if (player !== 0) {
      drawBcdScore(this.game, requiredAt(SCORE_DESTINATIONS, player), invalidate);
    }
  }

  drawPlayerTurnLabel(invalidate: InvalidateTiles): void {
    if (this.game.session.mode.kind === 'attract') {
      return;
    }

    const player = this.game.session.activePlayerOrdinal;
    const destination = requiredAt(HUD_PLAYER_DESTINATIONS, player);

    this.playerTurnCharacter = (player | 48) & 255;
    const end = drawEncodedTileText(this.game, TILE_TEXT.playerTurn, destination, invalidate);

    fillTileTextSpan(this.game, TILE_TEXT.playerTurn, end, 7);

    if (this.game.session.playerCount === 2) {
      drawEncodedTileText(
        this.game,
        TILE_TEXT.blankPlayerTurn,
        requiredAt(HUD_PLAYER_DESTINATIONS, player + 1),
        invalidate,
      );
    }
  }

  updateStageTimerTiles(invalidate: InvalidateTiles): void {
    for (let digit = 2; digit >= 0; digit--) {
      const value = requiredAt(this.game.session.timeDigits, digit);
      const increment =
        digit === 2 || requiredAt(this.game.session.timeDigits, 0) !== 0 || value >= 1;
      const tile = (value + Number(increment)) & BYTE_MASK;

      if (requiredAt(this.game.renderer.primaryTiles, 19 + digit) === tile) {
        continue;
      }

      this.game.renderer.primaryTiles[19 + digit] = tile & 255;
      invalidate({ left: 76, right: 88, top: 0, bottom: 8 });
    }
  }

  markTimerTileCellsDirty(): void {
    for (let cell = 7; cell >= 0; cell--) {
      this.game.renderer.overlayTiles[19 + cell] = 1;
    }

    this.warningCountdown = 255;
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

    const countdown = (this.warningCountdown - 1) & BYTE_MASK;

    this.warningCountdown = countdown & 255;

    if (!(countdown & BYTE_HIGH_BIT)) {
      return;
    }

    this.warningCountdown = 2;
    const color = requiredAt(this.game.renderer.overlayTiles, 19) ^ 7;

    for (let cell = 2; cell >= 0; cell--) {
      this.game.renderer.overlayTiles[19 + cell] = color & 255;
    }

    invalidate({ left: 76, right: 88, top: 0, bottom: 8 });
  }

  drawActivePlayerLives(invalidate: InvalidateTiles): DrawnLivesBar | undefined {
    const player = this.game.session.activePlayerOrdinal;

    if (player === 0) {
      return undefined;
    }

    return drawLivesBar(
      this.game,
      requiredAt(OPPONENT_DESTINATIONS, player),
      this.game.session.active.lives,
      invalidate,
    );
  }

  drawPlayerStamina(invalidate: InvalidateTiles): void {
    drawStaminaBarFill(
      this.game,
      59,
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).health,
      invalidate,
    );
  }

  clearOpponentStaminaPanel(invalidate: InvalidateTiles): void {
    drawEncodedTileText(this.game, TILE_TEXT.blankPanel, 93, invalidate);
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
            variant === 9 ||
            variant === 2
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

      if (entity >= 5 || isUnusedEntityRole(requiredAt(this.game.entities.items, entity).role)) {
        this.clearOpponentStaminaPanel(invalidate);

        return;
      }

      const end = drawEncodedTileText(this.game, TILE_TEXT.opponentLabel, 93, invalidate);

      fillTileTextSpan(this.game, TILE_TEXT.opponentLabel, end, 7);
      drawStaminaBarFrame(this.game, 99, 13, invalidate);
      this.opponentPanelStatus = 0;
    }

    if (this.opponentPanelStatus & BYTE_HIGH_BIT) {
      return;
    }

    if (entity >= 5 || isUnusedEntityRole(requiredAt(this.game.entities.items, entity).role)) {
      this.clearOpponentStaminaPanel(invalidate);

      return;
    }

    drawStaminaBarFill(
      this.game,
      99,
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
    drawBcdScore(this.game, 70, invalidate);

    if (
      (this.game.session.active.score[0] |
        this.game.session.active.score[1] |
        this.game.session.active.score[2]) !==
      0
    ) {
      let carry = 0;

      for (let character = 0; character < 3; character++) {
        const value =
          requiredAt(requiredAt(this.game.highScores.entries, 0).name, character) + 47 + carry;

        this.game.hud.leaderName[character] = value & 255;
        carry = value > 255 ? 1 : 0;
      }
    }

    const end = drawEncodedTileText(this.game, TILE_TEXT.leader, 32, invalidate);

    fillTileTextSpan(this.game, TILE_TEXT.leader, end, 7);
  }

  initializePlayerSessionState(invalidate: InvalidateTiles): void {
    if (this.game.session.mode.kind !== 'attract') {
      this.game.session.active.lives = 5;
      this.game.session.alternate.lives = 5;

      if (this.game.session.playerCount !== 1) {
        this.game.session.activePlayerOrdinal = 2;
        this.drawActivePlayerLives(invalidate);
      } else {
        drawEncodedTileText(this.game, TILE_TEXT.blankPanel, 110, invalidate);
      }

      this.game.session.activePlayerOrdinal = 1;
      this.drawActivePlayerLives(invalidate);

      for (let digit = 0; digit < 3; digit++) {
        this.game.session.timeDigits[digit] = 0;
      }

      this.updateStageTimerTiles(invalidate);
      drawStaminaBarFrame(this.game, 59, 13, invalidate);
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
        drawBcdScore(this.game, 70, invalidate);
      }

      drawBcdScore(this.game, 41, invalidate);
    }
  }
}
