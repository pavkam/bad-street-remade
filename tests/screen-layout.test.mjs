import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { screenLines, watchCards } from './adapters/recording-surface.mjs';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { menu } from '../dist/lobby/menu.js';
import { stageComplete, stageStart, timeBonus } from '../dist/game/stage-play.js';

// Where every line of every screen stands, in percents of the screen, how it is aligned there and what it
// says: [x, top, align, text].
const LINES = {
  menu: [
    [22.5, 6, 'centre', 'MAIN MENU'],
    [22.5, 5, 'centre', 'MAIN MENU'],
    [3.75, 22.25, 'left', '>'],
    [7.5, 22.25, 'left', 'START GAME'],
    [7.5, 30.75, 'left', 'STAGE 1'],
    [41.25, 30.75, 'right', '< >'],
    [7.5, 39.25, 'left', 'ALL SOUND'],
    [41.25, 39.25, 'right', 'ON'],
    [7.5, 47.75, 'left', 'MUSIC'],
    [41.25, 47.75, 'right', 'ON'],
    [7.5, 56.25, 'left', 'CONTROLS'],
    [7.5, 64.75, 'left', 'HIGH SCORES'],
    [7.5, 73.25, 'left', 'QUIT'],
    [22.5, 86, 'centre', 'UP/DOWN  MOVE'],
    [22.5, 92, 'centre', 'ENTER  SELECT'],
  ],
  stageComplete: [[50, 77, 'centre', 'STAGE COMPLETE']],
  timeBonus: [[50, 87, 'centre', 'TIME BONUS 10 ×  10']],
  stageStart: [[50, 80, 'centre', 'STAGE  1']],
  highScores: [
    [23.75, 5, 'centre', 'HIGH SCORES'],
    [3.75, 16, 'left', 'RANK'],
    [17.5, 16, 'left', 'NAME'],
    [43.75, 16, 'right', 'SCORE'],
  ],
};

const row = ({ x, top, align, text }) => [x, top, align ?? 'left', text];

test('every screen line keeps its place and its text', async () => {
  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...testHost() }));

  await game.highScores.show();

  assert.deepEqual(
    {
      menu: menu({
        street: 1,
        sound: true,
        music: true,
        paused: false,
        page: 'main',
        selected: 0,
      }).lines.map(row),
      stageComplete: stageComplete.map(row),
      timeBonus: timeBonus(10).map(row),
      stageStart: stageStart(1).map(row),
      highScores: screenLines(game).slice(0, 4).map(row),
    },
    LINES,
  );
});
