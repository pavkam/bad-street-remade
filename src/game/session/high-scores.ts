import { TILE_TEXT } from '../../data/tile-text.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt, WORD_MASK } from '../encoding.js';
import type { GameComponents } from '../components.js';
import {
  drawBcdScore,
  drawEncodedTileText,
  type InvalidateTiles,
  writePrimaryTile,
} from '../rendering/tiles.js';

export interface HighScoreServices {
  invalidate: InvalidateTiles;
  renderFrame(): Promise<void>;
  waitWithSceneUpdates(delay: number): Promise<boolean>;
  checkAttractExit(): Promise<boolean>;
  pollKey(): string | undefined;
  readNameKey(): string | undefined;
  readFire(): boolean;
  yieldInput(): Promise<void>;
}
/** HighScores owns this subsystem's values and operations. */
export interface HighScoreEntry {
  score: [number, number, number];
  name: [number, number, number];
}
export class HighScores {
  highScoreNameCursor = 0;
  nameTarget = { rank: 0, position: 0 };
  get highScoreNameByteOffset(): number {
    return this.nameTarget.rank * 6 + this.nameTarget.position;
  }

  set highScoreNameByteOffset(offset: number) {
    this.nameTarget = { rank: Math.floor(offset / 6), position: offset % 6 };
  }

  highScoreEntryTimeout = 0;
  entries: HighScoreEntry[] = Array.from({ length: 11 }, () => ({
    score: [0, 0, 0],
    name: [0, 0, 0],
  }));

  blinkCharacter = 0;
  highlightCell = 0;
  constructor(readonly game: GameComponents) {}
  drawHighScoreTable(invalidate: InvalidateTiles): void {
    drawEncodedTileText(this.game, TILE_TEXT.highScoreTitle, 294, invalidate);
    drawEncodedTileText(this.game, TILE_TEXT.highScoreColumns, 376, invalidate);

    for (let rank = 0; rank < 10; rank++) {
      const destination = 407 + rank * 40;
      const entry = requiredAt(this.entries, rank);

      this.game.session.active.score[2] = 0;
      this.game.session.active.score[1] = 0;
      this.game.session.active.score[0] = (rank === 9 ? 16 : rank + 1) & 255;
      drawBcdScore(this.game, destination, invalidate);

      for (let character = 0; character < 3; character++) {
        writePrimaryTile(
          this.game,
          destination + 9 + character,
          requiredAt(entry.name, character),
          invalidate,
        );
      }

      this.game.session.active.score[2] = entry.score[0] & 255;
      this.game.session.active.score[1] = entry.score[1] & 255;
      this.game.session.active.score[0] = entry.score[2] & 255;
      drawBcdScore(this.game, destination + 15, invalidate);
    }
  }

  async blinkHighScoreNameEntry(services: HighScoreServices): Promise<void> {
    await services.renderFrame();
    const value = this.blinkCharacter ^ 17;

    this.blinkCharacter = value & 255;

    if (this.highScoreNameCursor < 3) {
      requiredAt(this.entries, this.nameTarget.rank).name[this.nameTarget.position] = value & 255;
    }

    this.drawHighScoreTable(services.invalidate);
  }

  async collectHighScoreName(entryOffset: number, services: HighScoreServices): Promise<void> {
    const rank = Math.floor((entryOffset & BYTE_MASK) / 6);
    const name = requiredAt(this.entries, rank).name;
    let entry = 0;

    this.highScoreNameCursor = 0;
    this.highScoreEntryTimeout = 57568;
    let finished = false;

    while (!finished) {
      this.nameTarget = { rank, position: entry };
      this.drawHighScoreTable(services.invalidate);
      do {
        await this.blinkHighScoreNameEntry(services);
      } while (services.pollKey() !== undefined);

      for (;;) {
        this.highScoreEntryTimeout = (this.highScoreEntryTimeout + 1) & 65535;

        if (this.highScoreEntryTimeout === 0) {
          this.game.input.cachedKey = 'timeout';
          finished = true;
          break;
        }

        if (services.readFire()) {
          finished = true;
          break;
        }

        await this.blinkHighScoreNameEntry(services);
        const key = services.readNameKey();

        this.game.input.cachedKey = key;

        if (key === undefined) {
          continue;
        }

        this.highScoreEntryTimeout = 57568;

        if (key === '\b') {
          const count = this.highScoreNameCursor;

          if (count === 0) {
            continue;
          }

          this.highScoreNameCursor = (this.highScoreNameCursor - 1) & 255;

          if (count < 3) {
            name[entry] = 0;
          }

          entry = (entry - 1) & BYTE_MASK;
          name[entry] = 0;
          break;
        }

        if (key === '\r' || key === '1') {
          finished = true;
          break;
        }

        if (key.length !== 1) {
          continue;
        }

        const character = (key.charCodeAt(0) - 47) & BYTE_MASK;

        if (character & BYTE_HIGH_BIT || character === 0 || character >= 44) {
          continue;
        }

        if (this.highScoreNameCursor >= 3) {
          break;
        }

        name[entry] = character & 255;
        entry = (entry + 1) & BYTE_MASK;
        this.highScoreNameCursor = (this.highScoreNameCursor + 1) & 255;
        break;
      }
    }

    const count = this.highScoreNameCursor;

    if (count < 3) {
      requiredAt(this.entries, this.nameTarget.rank).name[this.nameTarget.position] =
        (count === 0 ? 16 : 0) & 255;
    }

    this.drawHighScoreTable(services.invalidate);
    const highlight = this.highlightCell;

    for (let tile = 20; tile >= 0; tile--) {
      this.game.renderer.overlayTiles[highlight + tile] = 7;
    }
  }

  async insertHighScoreAndRequestName(services: HighScoreServices): Promise<{
    returnToMenu: boolean;
    inserted: boolean;
  }> {
    this.game.scenes.loadSceneResourceAndResetViewport(6, services.invalidate);
    this.game.background.backgroundProcessingMode = 0;
    const saved = [
      this.game.session.active.score[0],
      this.game.session.active.score[1],
      this.game.session.active.score[2],
    ] as const;

    for (let byte = 0; byte < 3; byte++) {
      this.game.renderer.workspace.savedScore[byte] = requiredAt(saved, byte) & 255;
    }

    let highlight = 807;

    this.highlightCell = highlight & 65535;
    this.drawHighScoreTable(services.invalidate);
    let entry = 60;
    const score = saved[2] * 65536 + saved[1] * 256 + saved[0];

    while (entry !== 0) {
      const previousEntry = requiredAt(this.entries, entry / 6 - 1);
      const previous =
        previousEntry.score[0] * 65536 + previousEntry.score[1] * 256 + previousEntry.score[2];

      if (score <= previous) {
        break;
      }

      this.entries[entry / 6] = { score: [...previousEntry.score], name: [...previousEntry.name] };
      entry -= 6;
      highlight = (highlight - 40) & WORD_MASK;
      this.highlightCell = highlight & 65535;
    }

    const inserted = entry !== 60;

    if (inserted) {
      this.entries[entry / 6] = { score: [saved[2], saved[1], saved[0]], name: [0, 0, 0] };
      this.drawHighScoreTable(services.invalidate);

      while (services.readFire()) {
        await services.yieldInput();
      }

      await this.collectHighScoreName(entry, services);
      this.game.renderer.workspace.temporaryValues[0] = 90;
    } else {
      this.game.renderer.workspace.temporaryValues[0] = 70;
    }

    let returnToMenu = false;
    const alreadyPressed =
      inserted &&
      Boolean(
        (requiredAt(this.game.input.players, 0).fireHistory |
          requiredAt(this.game.input.players, 1).fireHistory) &
        BYTE_HIGH_BIT,
      );

    if (inserted && !alreadyPressed) {
      this.game.renderer.workspace.temporaryValues[0] =
        (requiredAt(this.game.renderer.workspace.temporaryValues, 0) - 1) & 255;
    }

    if (!alreadyPressed) {
      do {
        if ((await services.waitWithSceneUpdates(3)) || (await services.checkAttractExit())) {
          returnToMenu = true;
          break;
        }

        if (this.game.session.mode.kind !== 'attract' && services.readFire()) {
          break;
        }

        this.game.renderer.workspace.temporaryValues[0] =
          (requiredAt(this.game.renderer.workspace.temporaryValues, 0) - 1) & 255;
      } while (requiredAt(this.game.renderer.workspace.temporaryValues, 0) !== 0);
    }

    this.game.session.active.score[2] = saved[2] & 255;
    this.game.session.active.score[1] = saved[1] & 255;
    this.game.session.active.score[0] = saved[0] & 255;

    return { returnToMenu, inserted };
  }
}
