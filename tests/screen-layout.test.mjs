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
    [6.25, 65, 'left', '1'],
    [12.5, 65, 'left', 'STAGE 1'],
    [6.25, 74, 'left', '2'],
    [12.5, 74, 'left', '1 PLAYER'],
    [6.25, 83, 'left', '3'],
    [12.5, 83, 'left', 'START'],
    [6.25, 92, 'left', '4'],
    [12.5, 92, 'left', 'HIGH SCORES'],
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
      menu: menu({ street: 1, players: 1 }).map(row),
      stageComplete: stageComplete.map(row),
      timeBonus: timeBonus(10).map(row),
      stageStart: stageStart(1).map(row),
      highScores: screenLines(game).slice(0, 4).map(row),
    },
    LINES,
  );
});
