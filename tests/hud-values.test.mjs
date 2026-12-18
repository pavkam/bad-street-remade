import assert from 'node:assert/strict';
import test from 'node:test';
import { fontTiles } from '../dist/artwork/font-tiles.js';
import { Game } from '../dist/game/game.js';
import { drawnBy } from './adapters/recording-surface.mjs';

// Every place of the status panel, in percents of the screen: where each word, figure and bar is drawn.
const PLACES = {
  hudLayout: {
    labels: [
      { at: { x: 45, top: 0, align: 'right' }, glyphs: [37, 26, 30, 22] },
      { at: { x: 45, top: 4, align: 'right' }, glyphs: [33, 29, 18, 42, 22, 35] },
    ],
    timer: { at: { x: 47.5, top: 0 }, digits: 3 },
    stamina: { player: { left: 47.5, top: 4 }, opponent: { left: 47.5, top: 8 }, segments: 10 },
    opponentLabel: { x: 45, top: 8, align: 'right' },
  },
  panels: {
    first: {
      turn: { x: 7.5, top: 0 },
      score: { x: 2.5, top: 4 },
      stage: { x: 20, top: 4 },
      livesRight: { left: 17.5, top: 8 },
    },
    second: {
      turn: { x: 80, top: 0 },
      score: { x: 75, top: 4 },
      stage: { x: 92.5, top: 4 },
      livesRight: { left: 90, top: 8 },
    },
  },
};

test('the panel draws its words, figures and bars at their places', () => {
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
    const texts = drawn.filter(({ kind }) => kind === 'text');
    const at = (wanted) => {
      const { x, top, align } = texts.find(({ text }) => text === wanted);

      return align ? { x, top, align } : { x, top };
    };

    const stage = at('42');
    const half = (x) => (name === 'first') === x < 50;

    places[name] = {
      turn: at(name === 'first' ? '1UP  S»' : '2UP  S»'),
      score: at('123456'),
      stage,
      livesRight: drawn
        .filter(({ picture, left }) => picture?.name === 'lives-end' && half(left))
        .map(({ left, top }) => ({ left, top }))[0],
    };

    if (name === 'second') {
      const label = (text) => ({ at: at(text), glyphs: fontTiles(text) });
      const segments = drawn.filter(({ picture }) => picture?.name === 'stamina-filled');

      assert.deepEqual(
        {
          labels: [label('TIME'), label('PLAYER')],
          timer: { at: at(' 45'), digits: 3 },
          stamina: {
            player: { left: segments[0].left, top: segments[0].top },
            opponent: { left: segments[10].left, top: segments[10].top },
            segments: segments.length / 2,
          },
          opponentLabel: at('ENEMY'),
        },
        PLACES.hudLayout,
      );
    }

    hud.panels[name].score = undefined;
  }

  assert.deepEqual(places, PLACES.panels);
});
