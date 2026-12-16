import { numberText } from '../ui/font.js';
import {
  along,
  hudLayout,
  PANEL_HEIGHT,
  PANEL_NAMES,
  panelNameOf,
  PANELS,
  STAGE_NUMBER_CELLS,
} from '../ui/hud-layout.js';
import { placesOf, type Score } from '../session/score-value.js';
import { GameParameters } from '../parameters.js';
import { copyPicture, fillLines, writeText } from './drawing.js';
import type { Layer } from './renderer.js';
import type { HudShown } from '../ui/hud-shown.js';

import type { TextPlace } from '../ui/hud-layout.js';
import type { GameArtwork, IndexedBitmap } from '../../resources.js';

/**
 * The status panel's bar pieces, as pictures (`assets/graphics/hud/<name>.png`, built into the game like
 * the sprites): a gauge's segment filled or depleted and its end cap, one life and the end cap of the
 * lives bar. Each is one glyph cell in the scene's own colours.
 */
export const hudPictureNames = [
  'stamina-filled',
  'stamina-depleted',
  'stamina-end',
  'life',
  'lives-end',
] as const;

type HudPictureName = (typeof hudPictureNames)[number];

/** The letters of the leader's initials. */
const INITIALS = 3;

/** A score as text: its digits, the leading zeros blank and the last place always shown. */
function scoreText(score: Score): string {
  return placesOf(score)
    .join('')
    .replace(/^0+(?=\d)/, (zeros) => ' '.repeat(zeros.length));
}

/** The status panel at the top of the screen, painted from the values it shows (`HudShown`). */
export class StatusPanel implements Layer {
  constructor(
    private readonly shown: HudShown,
    private readonly artwork: Pick<GameArtwork, 'glyphs' | 'hud'>,
  ) {}

  /**
   * One statement per value, and what is undefined is not painted: the ground shows there. Text is
   * written glyph by glyph and bars are copied as pictures. Later statements cover earlier ones where
   * they share cells.
   */
  draw(picture: IndexedBitmap): void {
    const { shown, artwork } = this;

    const text = (at: TextPlace, content: string, colour: number): void => {
      writeText(picture, artwork.glyphs, content, at, {
        foreground: colour,
        background: GameParameters.colours.ground,
      });
    };

    const bar = (at: TextPlace, name: HudPictureName): void => {
      const bitmap = artwork.hud.get(name);

      if (bitmap === undefined) {
        throw new RangeError(`The panel has no picture ${name}`);
      }

      copyPicture(picture, bitmap, {
        left: at.column * bitmap.width,
        top: at.row * bitmap.height,
      });
    };

    const gauge = (first: TextPlace, stamina: number | undefined): void => {
      if (stamina === undefined) {
        return;
      }

      for (let segment = 0; segment < hudLayout.stamina.segments; segment++) {
        bar(along(first, segment), segment < stamina ? 'stamina-filled' : 'stamina-depleted');
      }

      bar(along(first, hudLayout.stamina.segments), 'stamina-end');
    };

    fillLines(picture, 0, PANEL_HEIGHT, GameParameters.colours.ground);

    if (shown.labelsBuilt) {
      for (const label of hudLayout.labels) {
        text(label.at, label.text, GameParameters.colours.text);
      }
    }

    for (const [index, name] of PANEL_NAMES.entries()) {
      if (shown.panels[name].turnLabel) {
        text(PANELS[name].turn, `${String(index + 1)}UP  S»`, GameParameters.colours.text);
      }
    }

    const stagePanel = shown.stageNumber && panelNameOf(shown.stageNumber.player);

    if (shown.stageNumber && stagePanel) {
      text(
        along(PANELS[stagePanel].stageOnes, 1 - STAGE_NUMBER_CELLS),
        numberText(shown.stageNumber.number, STAGE_NUMBER_CELLS),
        GameParameters.colours.highlight,
      );
    }

    for (const name of PANEL_NAMES) {
      const { score } = shown.panels[name];

      if (score !== undefined) {
        text(PANELS[name].score, scoreText(score), GameParameters.colours.highlight);
      }
    }

    // The leader's initials stand on the second panel's turn cells and cover its label.
    if (shown.leaderName !== undefined) {
      text(
        PANELS.second.turn,
        `${shown.leaderName.slice(0, INITIALS).padEnd(INITIALS)}    `,
        GameParameters.colours.text,
      );
    }

    if (shown.opponentGauge !== undefined) {
      text(hudLayout.opponentLabel, 'ENEMY', GameParameters.colours.text);
    }

    text(
      hudLayout.timer.at,
      shown.clockText(),
      shown.clockReading().dark ? GameParameters.colours.ground : GameParameters.colours.highlight,
    );

    for (const name of PANEL_NAMES) {
      const { lives } = shown.panels[name];

      if (lives !== undefined && lives > 0) {
        for (let life = 0; life < lives; life++) {
          bar(along(PANELS[name].livesRight, life - lives), 'life');
        }

        bar(PANELS[name].livesRight, 'lives-end');
      }
    }

    gauge(hudLayout.stamina.player, shown.playerGauge);
    gauge(hudLayout.stamina.opponent, shown.opponentGauge);
  }
}
