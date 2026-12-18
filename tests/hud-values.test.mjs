import assert from 'node:assert/strict';
import test from 'node:test';
import { hud as panel } from '../dist/hud/index.js';
import { numberText } from '../dist/hud/layout.js';
import { drawnBy } from './adapters/recording-surface.mjs';

// Every place of the status panel, in percents of the screen: where each word, figure and bar is drawn.
const PLACES = {
  hudLayout: {
    labels: [
      { at: { x: 45, top: 0, align: 'right' }, text: 'TIME' },
      { at: { x: 45, top: 4, align: 'right' }, text: 'PLAYER' },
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
  const hud = panel({ font: () => assert.fail('Unexpected rasterization'), pictures });
  const places = {};

  for (const name of ['first', 'second']) {
    hud.reset();
    hud.clock.show(45);
    hud.startStamina();
    hud.updateStamina(10, 10);
    hud.showTurn(name, true);
    hud.showScore(name, 123456);
    hud.showLives(name, 1);
    hud.showStage(name, 42);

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
      const label = (text) => ({ at: at(text), text });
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
  }

  assert.deepEqual(places, PLACES.panels);
});

test('the HUD validates inputs before changing a readout', () => {
  assert.throws(() => panel({}), TypeError);
  assert.throws(() => panel(null), TypeError);
  const hud = panel({ font: () => {}, pictures: new Map() });

  assert.throws(() => hud.showScore('first', '12'), TypeError);
  assert.throws(() => hud.clock.show(null), TypeError);
  assert.throws(() => hud.updateStamina('10'), TypeError);
  hud.showLives('first', 3);

  for (const invalid of [-1, 0.5, Infinity, NaN]) {
    assert.throws(() => hud.showScore('first', invalid), RangeError);
    assert.throws(() => hud.showStage('first', invalid), RangeError);
    assert.throws(() => hud.showLives('first', invalid), RangeError);
    assert.throws(() => hud.clock.show(invalid), RangeError);
    assert.throws(() => numberText(invalid, 2), RangeError);
  }

  assert.equal(hud.panels.first.lives, 3);
  assert.throws(() => hud.showLives('first', 100), RangeError);
  assert.throws(() => hud.showTurn('third', true), RangeError);
  assert.throws(() => hud.showTurn('first', 2), TypeError);
  assert.throws(() => hud.showLeader({ name: null, score: 100 }), TypeError);
  assert.throws(() => hud.updateStamina(1.5), RangeError);
  assert.throws(() => hud.updateStamina(3, Infinity), RangeError);
  assert.throws(() => numberText(5, 0), RangeError);
  assert.throws(() => numberText(5, Infinity), RangeError);
});

test('the stage counter wraps at 100 and keeps leading places blank', () => {
  assert.equal(numberText(99, 2), '99');
  assert.equal(numberText(100, 2), ' 0');
  assert.equal(numberText(101, 2), ' 1');
});

test('both stamina bars clamp health and distinguish an empty bar from a hidden one', () => {
  const pictures = new Map(
    ['stamina-filled', 'stamina-depleted', 'stamina-end'].map((name) => [name, { name }]),
  );
  const hud = panel({ font: () => {}, pictures });
  const bars = () => drawnBy(hud).filter(({ kind }) => kind === 'picture');

  hud.reset();
  assert.equal(bars().length, 0);
  hud.startStamina();
  assert.equal(bars().length, 11);

  for (const [player, opponent] of [
    [255, -2],
    [-1, 11],
    [10, 0],
    [0, 10],
  ]) {
    hud.updateStamina(player, opponent);
    const pieces = bars();

    assert.equal(pieces.length, 22);
    assert.equal(pieces[0].picture.name, player > 0 ? 'stamina-filled' : 'stamina-depleted');
    assert.equal(pieces[11].picture.name, opponent > 0 ? 'stamina-filled' : 'stamina-depleted');
    assert.equal(pieces.filter(({ picture }) => picture.name === 'stamina-filled').length, 10);
    assert.equal(hud.playerStamina, player > 0 ? 10 : 0);
    assert.equal(hud.opponentStamina, opponent > 0 ? 10 : 0);
  }

  hud.updateStamina(0);
  assert.equal(bars().length, 11);
  assert.ok(!drawnBy(hud).some(({ text }) => text === 'ENEMY'));
});

test('a held clock keeps its flash state and digits until the street is ready', () => {
  const hud = panel({ font: () => {}, pictures: new Map() });

  hud.reset();
  hud.clock.show(9);
  hud.clock.blinkLowTimeWarning();
  hud.clock.hold();
  hud.clock.resetFlash();
  hud.clock.show(100);

  const frame = drawnBy(hud);

  assert.deepEqual(drawnBy(hud), frame);
  assert.equal(frame.filter(({ kind }) => kind === 'fill').length, 1);
  assert.ok(frame.every(({ background }) => background === undefined));
  assert.deepEqual(
    frame.filter(({ kind }) => kind === 'text').map(({ text }) => text),
    ['TIME', 'PLAYER'],
  );
  assert.equal(hud.clock.text(), '  9');
  hud.clock.release();
  assert.ok(drawnBy(hud).some(({ text }) => text === '100'));
});
