import assert from 'node:assert/strict';
import test from 'node:test';
import { fontTiles } from '../dist/artwork/font-tiles.js';
import { Game } from '../dist/game/game.js';
import { cellAt, inCells } from './adapters/recorded/text-cells.mjs';
import { drawnBy } from './adapters/recording-surface.mjs';

// Every place and dirty rectangle of the status panel, as authored before the layout was built from
// the panel rules (tests/hud-layout.test.mjs pins the frames they draw). Places are a column and a
// row; the pin first held them as cell numbers (row * 40 + column), converted by script.
const ORIGINAL = {
  hudLayout: {
    labels: [
      { at: { column: 14, row: 0 }, glyphs: [37, 26, 30, 22] },
      { at: { column: 12, row: 1 }, glyphs: [33, 29, 18, 42, 22, 35] },
    ],
    timer: {
      at: { column: 19, row: 0 },
      digits: 3,
    },
    stamina: { player: { column: 19, row: 1 }, opponent: { column: 19, row: 2 }, segments: 10 },
    opponentLabel: { column: 13, row: 2 },
  },
  panels: {
    first: {
      turn: { column: 3, row: 0 },
      score: { column: 1, row: 1 },
      stageOnes: { column: 9, row: 1 },
      livesRight: { column: 7, row: 2 },
    },
    second: {
      turn: { column: 32, row: 0 },
      score: { column: 30, row: 1 },
      stageOnes: { column: 38, row: 1 },
      livesRight: { column: 36, row: 2 },
    },
  },
};

test('the panel draws its words, figures and bars at the original places', () => {
  const pictures = new Map(
    ['stamina-filled', 'stamina-depleted', 'stamina-end', 'life', 'lives-end'].map((name) => [
      name,
      { name },
    ]),
  );
  const { hud } = new Game({ artwork: { glyphs: [], sprites: new Map(), hud: pictures } });

  hud.reset();
  hud.stageNumber = undefined;
  hud.clock.seconds = 45;
  hud.gauges.player = 10;
  hud.gauges.opponentGauge = 10;

  const places = {};

  for (const name of ['first', 'second']) {
    Object.assign(hud.panels[name], { turnLabel: true, score: 123456, lives: 1 });
    hud.stageNumber = { player: name, number: 42 };

    const drawn = drawnBy(hud);
    const texts = drawn.filter(({ kind }) => kind === 'text').map((text) => inCells(text));
    const at = (wanted) => {
      const { column, row } = texts.find(({ text }) => text === wanted);

      return { column, row };
    };

    const stage = at('42');
    const half = (x) => (name === 'first') === x < 50;

    places[name] = {
      turn: at(name === 'first' ? '1UP  S»' : '2UP  S»'),
      score: at('123456'),
      stageOnes: { ...stage, column: stage.column + 1 },
      livesRight: drawn
        .filter(({ picture, left }) => picture?.name === 'lives-end' && half(left))
        .map(({ left, top }) => cellAt(left, top))[0],
    };

    if (name === 'second') {
      const label = (text) => ({ at: at(text), glyphs: fontTiles(text) });
      const segments = drawn.filter(({ picture }) => picture?.name === 'stamina-filled');

      assert.deepEqual(
        {
          labels: [label('TIME'), label('PLAYER')],
          timer: { at: at(' 45'), digits: 3 },
          stamina: {
            player: cellAt(segments[0].left, segments[0].top),
            opponent: cellAt(segments[10].left, segments[10].top),
            segments: segments.length / 2,
          },
          opponentLabel: at('ENEMY'),
        },
        ORIGINAL.hudLayout,
      );
    }

    hud.panels[name].score = undefined;
  }

  assert.deepEqual(places, ORIGINAL.panels);
});
