// The recordings held each screen's text as lines of glyph numbers, some of them live (read from a stored
// character when the line was drawn). The game builds a screen's lines from what it shows, as text; this
// builds the recorded entries from them: the lines as glyph numbers, and with `marker` (a stored
// character code, tile + 47) the live cells replaced by what that code reads.
import { fontTiles } from '../../../dist/artwork/font-tiles.js';
import { highScoreHeadings } from '../../../dist/lobby/high-score-screen.js';
import { menu } from '../../../dist/lobby/menu.js';
import { stageComplete, stageStart, timeBonus } from '../../../dist/streets/stage-play.js';
import { recordedMenuLines } from './recorded-menu.mjs';
import { inCells } from './text-cells.mjs';

const CODE_TO_TILE = 47;
const CONTROLS_ROW = 14;
/** The cells of "TIME BONUS 10 ×". */
const TIME_BONUS_WORDS = 15;

// The recordings' lines carried blanks that only erased cells of a plane the next screen was drawn over
// (the menu's key numbers and PLAYER's plural cell, the title's two leading cells, the longer word of the
// controls); the game paints each frame anew and keeps none of them.
function recordedLine({ column, row, text }, shown) {
  if (text === 'BAD STREET BRAWLER') {
    return { column: column - 2, row, text: `  ${text}` };
  }

  if (/^\d$/.test(text)) {
    return { column, row, text: `${text} ` };
  }

  if (text.includes('PLAYER')) {
    return { column, row, text: shown.players === 1 ? `${text} ` : text };
  }

  return { column, row, text: text === 'KEYBOARD' ? `${text}   ` : text };
}

function glyphLines(lines, liveCells, marker, shown = { players: 1 }) {
  return lines.map((line, index) => {
    const { column, row, text } = recordedLine(line, shown);
    const glyphs = fontTiles(text);

    for (const cell of liveCells[index] ?? []) {
      if (marker !== undefined) {
        glyphs[cell < 0 ? glyphs.length + cell : cell] = marker - CODE_TO_TILE;
      }
    }

    return { column, row, glyphs };
  });
}

/** The recorded entries, by name (the menu's controls were two entries of their own). */
export function recordedScreens(marker) {
  const shown = { street: 1, players: 1 };
  const keyboard = recordedMenuLines(menu(shown), 'keyboard').map(inCells);
  const joystick = recordedMenuLines(menu(shown), 'joystick').map(inCells);
  // The controls' option is the one on the menu's third row of options.
  const isControls = ({ row }) => row === CONTROLS_ROW;
  const body = keyboard.filter((line) => !isControls(line));
  const live = {};

  // The street digit ends the stage label; the player count starts the players label and the plural ends it.
  live[body.findIndex(({ text }) => text.startsWith('STAGE '))] = [-1];
  live[body.findIndex(({ text }) => text.includes('PLAYER'))] = [0, -1];

  return {
    menu: glyphLines(body, live, marker),
    keyboardControls: glyphLines(keyboard.filter(isControls), {}, marker),
    joystickControls: glyphLines(joystick.filter(isControls), {}, marker),
    stageComplete: glyphLines(stageComplete.map(inCells), {}, marker),
    // The seconds left stood in a line of their own, after the words.
    timeBonus: glyphLines(
      timeBonus('   ')
        .map(inCells)
        .map((line) => ({ ...line, text: line.text.slice(0, TIME_BONUS_WORDS) })),
      {},
      marker,
    ),
    stageStart: glyphLines(stageStart(0).map(inCells), { 0: [-2, -1] }, marker),
    highScoreTitle: glyphLines(highScoreHeadings.slice(0, 1).map(inCells), {}, marker),
    highScoreColumns: glyphLines(highScoreHeadings.slice(1).map(inCells), {}, marker),
  };
}
