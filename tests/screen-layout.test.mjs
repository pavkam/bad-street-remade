import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { screenLines, watchCards } from './adapters/recording-surface.mjs';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { menu } from '../dist/lobby/lobby.js';
import { stageComplete, stageStart, timeBonus } from '../dist/game/stage-play.js';

// Where every line of every screen stands, in percents of the screen, how it is aligned there and what it
// says: [x, top, align, text].
const LINES = {
  menu: [
    [8.75, 58, 'left', '1'],
    [15, 58, 'left', 'STAGE 1'],
    [8.75, 68, 'left', '2'],
    [15, 68, 'left', '1 PLAYER'],
    [8.75, 78, 'left', '3'],
    [15, 78, 'left', 'START'],
    [8.75, 88, 'left', '4'],
    [15, 88, 'left', 'HIGH SCORES'],
  ],
  stageComplete: [[50, 62, 'centre', 'STAGE COMPLETE']],
  timeBonus: [[50, 74, 'centre', 'TIME BONUS 10 ×  10']],
  stageStart: [[50, 66, 'centre', 'STAGE  1']],
  highScores: [
    [27.5, 5, 'centre', 'HIGH SCORES'],
    [5, 16, 'left', 'RANK'],
    [20, 16, 'left', 'NAME'],
    [50, 16, 'right', 'SCORE'],
  ],
};

const row = ({ x, top, align, text }) => [x, top, align ?? 'left', text];

test('every screen line keeps its place and its text', async () => {
  const game = watchCards(createGame({ ...STAND_IN_DISPLAY, ...testHost() }));

  await game.highScores.show();

  assert.deepEqual(
    {
      menu: menu({ street: 1, players: 1 }).map(row),
      stageComplete: stageComplete.map(row),
      timeBonus: timeBonus(10).map(row),
      stageStart: stageStart(1).map(row),
      highScores: screenLines(game).slice(0, 4).map(row),
    },
    LINES,
  );
});
