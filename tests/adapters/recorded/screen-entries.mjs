// The recordings held each screen's text as lines of glyph numbers, some of them live (read from a stored
// character when the line was drawn). The game builds a screen's lines from what it shows, as text; this
// builds the recorded entries from them: the lines as glyph numbers, and with `marker` (a stored
// character code, tile + 47) the live cells replaced by what that code reads.
import { fontTiles } from '../../../dist/game/ui/font.js';
import {
  highScoreHeadings,
  menu,
  stageComplete,
  stageStart,
  timeBonus,
} from '../../../dist/game/ui/screen-text.js';

const CODE_TO_TILE = 47;

function glyphLines(lines, liveCells, marker) {
  return lines.map(({ column, row, text }, index) => {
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
  const shown = { street: 0, players: 1 };
  const keyboard = menu({ ...shown, controls: 'keyboard' });
  const joystick = menu({ ...shown, controls: 'joystick' });
  const body = keyboard.slice(0, -2);
  const live = {};

  // The street digit ends the stage label; the player count starts the players label and the plural ends it.
  live[body.findIndex(({ text }) => text.startsWith('STAGE '))] = [-1];
  live[body.findIndex(({ text }) => text.includes('PLAYER'))] = [0, -1];

  return {
    menu: glyphLines(body, live, marker),
    keyboardControls: glyphLines(keyboard.slice(-2), {}, marker),
    joystickControls: glyphLines(joystick.slice(-2), {}, marker),
    stageComplete: glyphLines(stageComplete, {}, marker),
    // The seconds left stand in a line of their own, before the words.
    timeBonus: glyphLines(timeBonus('   ').slice(1), {}, marker),
    stageStart: glyphLines(stageStart(0), { 0: [-2, -1] }, marker),
    highScoreTitle: glyphLines(highScoreHeadings.slice(0, 1), {}, marker),
    highScoreColumns: glyphLines(highScoreHeadings.slice(1), {}, marker),
  };
}
