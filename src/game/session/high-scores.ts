import { GameParameters } from '../parameters.js';
import { SCENE_BACKGROUND_COLOR } from '../rendering/scene/setup.js';
import { fontTiles, GlyphTile } from '../ui/font.js';
import { hudInk } from '../ui/hud-layout.js';
import { NAME_LENGTH, NameEntry } from './name-entry.js';
import { TileGrid } from '../rendering/video-format.js';
import { highScoreTable, screenText, type ScreenTextContext } from '../ui/screen-text.js';
import { requiredAt } from '../encoding.js';
import type { FlowStep, PlayerSession } from './players.js';
import type { GameInput } from '../input/controls.js';
import { type HighScoreEntry, HighScoreTable } from './high-score-table.js';
import { SCORE_PLACES, scoreFromPoints } from './score-value.js';
import {
  drawScore,
  drawScreenText,
  type TileContext,
  writePrimaryTile,
} from '../rendering/tiles.js';

/**
 * The finished name's row is highlighted from the rank number to the last digit of the points: this
 * many tiles after the first one.
 */
const HIGHLIGHT_LAST_TILE =
  highScoreTable.pointsColumn + SCORE_PLACES - 1 - highScoreTable.rankColumn;

export interface HighScoreServices {
  renderFrame(): Promise<void>;
  /** Loads the plain scene the table is drawn on: the colour, and the tiles to redraw. */
  loadScene(color: number): void;
  waitWithSceneUpdates(delay: number): Promise<boolean>;
  checkAttractExit(): Promise<FlowStep>;
  pollKey(): string | undefined;
  readNameKey(): string | undefined;
  readFire(): boolean;
  yieldInput(): Promise<void>;
}
/** What the high-score table needs of the game: the players, input and the overlay tiles. */
export type HighScoresContext = TileContext &
  ScreenTextContext & {
    readonly session: Pick<PlayerSession, 'mode' | 'active'>;
    readonly input: Pick<GameInput, 'controls'>;
  };

/** The high-score table: ranking a new score, entering its name and drawing the table. */
export class HighScores {
  /** The name being typed; undefined unless one is being entered. */
  nameEntry: NameEntry | undefined;
  readonly table = new HighScoreTable();

  /** The best score, which the HUD shows beside the players' scores. */
  get leader(): HighScoreEntry {
    return this.table.leader;
  }

  /** Whether the next blink shows the underscore; the phase carries over between cells. */
  cursorBlinkedOn = false;
  constructor(private readonly game: HighScoresContext) {}
  /**
   * Draws the table; the name being typed shows `cursor` in its next cell (the blink alternates it,
   * an edit blanks it).
   */
  private drawHighScoreTable(cursor: 'underscore' | 'blank' = 'blank'): void {
    drawScreenText(this.game, screenText.highScoreTitle);
    drawScreenText(this.game, screenText.highScoreColumns);

    for (const [rank, entry] of this.table.rows.entries()) {
      const rowStart = (highScoreTable.firstRow + rank) * TileGrid.Columns;

      const rankNumber = scoreFromPoints(rank + 1);

      drawScore(this.game, rowStart + highScoreTable.rankColumn, rankNumber);

      const nameTiles = fontTiles(entry.name);
      const typing = this.nameEntry;

      if (typing?.rank === rank && typing.letters < NAME_LENGTH) {
        nameTiles[typing.letters] =
          cursor === 'underscore' ? GlyphTile.underscore : GlyphTile.blank;
      }

      for (const [character, tile] of nameTiles.entries()) {
        writePrimaryTile(this.game, rowStart + highScoreTable.nameColumn + character, tile);
      }

      drawScore(this.game, rowStart + highScoreTable.pointsColumn, entry.score);
    }
  }

  async blinkHighScoreNameEntry(services: HighScoreServices): Promise<void> {
    await services.renderFrame();
    this.cursorBlinkedOn = !this.cursorBlinkedOn;

    this.drawHighScoreTable(this.cursorBlinkedOn ? 'underscore' : 'blank');
  }

  /** Blink once, then again while a key is held: the original waits a key out before polling for the next. */
  private async blinkUntilKeysReleased(services: HighScoreServices): Promise<void> {
    do {
      await this.blinkHighScoreNameEntry(services);
    } while (services.pollKey() !== undefined);
  }

  /** Takes the name for the row at `rank` from the keys, until Enter, fire or the idle limit; the finished entry. */
  async collectHighScoreName(rank: number, services: HighScoreServices): Promise<NameEntry> {
    // The rank comes from `insertHighScore` (below the table's rows), so the row exists.
    const typing = new NameEntry(rank, requiredAt(this.table.rows, rank));

    this.nameEntry = typing;
    this.drawHighScoreTable();
    await this.blinkUntilKeysReleased(services);

    // The name is taken as typed once the player has been idle this long; any key restarts the wait.
    while (++typing.idlePolls !== GameParameters.highScores.nameEntryIdlePolls) {
      if (services.readFire()) {
        break;
      }

      await this.blinkHighScoreNameEntry(services);
      const key = services.readNameKey();

      if (key === undefined) {
        continue;
      }

      typing.idlePolls = 0;
      const result = typing.press(key);

      if (result === 'finished') {
        break;
      }

      // The original redraws the cursor after an edit only; a key that changed nothing is just waited out.
      if (result === 'edited') {
        this.drawHighScoreTable();
      }

      await this.blinkUntilKeysReleased(services);
    }

    this.finishName(typing);

    return typing;
  }

  /** Mark the end of a short name, remove the cursor and highlight the row. */
  private finishName(typing: NameEntry): void {
    typing.finish();
    this.nameEntry = undefined;
    this.drawHighScoreTable();
    const highlight = this.highlightCellOf(typing.rank);

    for (let tile = HIGHLIGHT_LAST_TILE; tile >= 0; tile--) {
      this.game.renderer.overlayTiles[highlight + tile] = hudInk.text;
    }
  }

  /** The first tile of the table row at `rank`: the rank number, which the highlight starts from. */
  private highlightCellOf(rank: number): number {
    return (highScoreTable.firstRow + rank) * TileGrid.Columns + highScoreTable.rankColumn;
  }

  /** The whole high-score screen: ranks the finished game's score, takes a name for it if it ranks, and shows the table. */
  async runHighScoreScreen(services: HighScoreServices): Promise<{
    returnToMenu: boolean;
    inserted: boolean;
  }> {
    services.loadScene(SCENE_BACKGROUND_COLOR);
    const playerScore = this.game.session.active.score;

    this.drawHighScoreTable();
    const rank = this.table.insert(playerScore);
    const inserted = rank !== undefined;

    if (inserted) {
      this.drawHighScoreTable();

      while (services.readFire()) {
        await services.yieldInput();
      }

      await this.collectHighScoreName(rank, services);
    }

    const returnToMenu = await this.showTable(inserted, services);

    return { returnToMenu, inserted };
  }

  /** Leave the table up until a key, fire or the end of the wait; true when the demo should exit. */
  private async showTable(inserted: boolean, services: HighScoreServices): Promise<boolean> {
    if (inserted && this.game.input.controls.attack) {
      return false;
    }

    const waits = inserted
      ? GameParameters.highScores.rankedScoreWaits
      : GameParameters.highScores.unrankedScoreWaits;

    for (let remaining = waits; remaining > 0; remaining--) {
      if (
        (await services.waitWithSceneUpdates(GameParameters.highScores.waitUpdates)) ||
        (await services.checkAttractExit()) === 'to-menu'
      ) {
        return true;
      }

      if (this.game.session.mode.kind !== 'attract' && services.readFire()) {
        return false;
      }
    }

    return false;
  }
}
