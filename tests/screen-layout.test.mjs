import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { screenLines, watchCards } from './adapters/recording-surface.mjs';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { menu } from '../dist/lobby/lobby.js';
import { stageComplete, stageStart, timeBonus } from '../dist/streets/stage-play.js';

// Where every line of every screen stands, in percents of the screen, how it is aligned there and what it
// says: [x, top, align, text].
const LINES = {
  menu: [
    [25, 20, 'left', 'BAD STREET BRAWLER'],
    [32.5, 40, 'left', '1'],
    [42.5, 40, 'left', 'STAGE 1'],
    [32.5, 48, 'left', '2'],
    [42.5, 48, 'left', '1 PLAYER'],
    [32.5, 56, 'left', '3'],
    [42.5, 56, 'left', 'START'],
    [37.5, 76, 'right', 'PROGRAM'],
    [42.5, 76, 'left', 'ANDREW DAVIE'],
    [42.5, 80, 'left', 'DAVID PENTECOST'],
    [37.5, 84, 'right', 'ART'],
    [42.5, 84, 'left', 'RUSSEL COMTE'],
    [12.5, 92, 'left', 'COPYRIGHT © 1987 BEAM SOFTWARE'],
    [50, 96, 'centre', 'ALL RIGHTS RESERVED'],
  ],
  stageComplete: [[30, 40, 'left', 'STAGE COMPLETE']],
  timeBonus: [[22.5, 48, 'left', 'TIME BONUS 10 ×  10']],
  stageStart: [[37.5, 40, 'left', 'STAGE  1']],
  highScores: [
    [50, 28, 'centre', 'THE TOP TEN'],
    [40, 36, 'left', 'NAME   SCORE'],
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
      highScores: screenLines(game).slice(0, 2).map(row),
    },
    LINES,
  );
});
