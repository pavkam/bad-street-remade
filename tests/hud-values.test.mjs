import assert from 'node:assert/strict';
import test from 'node:test';
import { hud as panel } from '../dist/hud/hud.js';
import { stageStart } from '../dist/game/stage-play.js';
import { drawnBy } from './adapters/recording-surface.mjs';

const font = { print: () => assert.fail('Unexpected rasterization') };

// Every place of the status panel, in percents of the screen: where each word, figure and bar is drawn.
const PLACES = {
  hudLayout: {
    labels: [
      { at: { x: 45, top: 1, align: 'right' }, text: 'TIME' },
      { at: { x: 45, top: 6, align: 'right' }, text: 'PLAYER' },
    ],
    timer: { at: { x: 47.5, top: 1 }, digits: 3 },
    stamina: { player: { left: 47.5, top: 6 }, opponent: { left: 47.5, top: 11 }, segments: 10 },
    opponentLabel: { x: 45, top: 11, align: 'right' },
  },
  panels: {
    first: {
      turn: { x: 10, top: 1 },
      score: { x: 10, top: 6 },
      stage: { x: 22.5, top: 1 },
      life: { left: 10, top: 11 },
    },
    second: {
      turn: { x: 73.75, top: 1 },
      score: { x: 73.75, top: 6 },
      stage: { x: 86.25, top: 1 },
      life: { left: 73.75, top: 11 },
    },
  },
};

test('the panel draws its words, figures and bars at their places', () => {
  const hud = panel({ font });
  const places = {};

  for (const name of ['first', 'second']) {
    hud.reset();
    hud.showTime(45);
    hud.showStamina(10, { state: { health: 10 } });
    hud.showTurn(name, true);
    hud.showPlayer(name, { score: 123456, lives: 1, stage: 42 });

    const drawn = drawnBy(hud);
    const texts = drawn.filter(({ kind }) => kind === 'text');
    const at = (wanted) => {
      const { x, top, align } = texts.find(({ text }) => text === wanted);

      return align ? { x, top, align } : { x, top };
    };

    const stage = at('42');
    const half = (x) => (name === 'first') === x < 50;

    places[name] = {
      turn: at(name === 'first' ? '1P ST' : '2P ST'),
      score: at('123456'),
      stage,
      life: drawn
        .filter(({ picture, left }) => picture?.name === 'life' && half(left))
        .map(({ left, top }) => ({ left, top }))[0],
    };

    if (name === 'second') {
      const label = (text) => ({ at: at(text), text });
      const segments = drawn.filter(({ picture }) =>
        ['stamina-filled', 'stamina-enemy'].includes(picture?.name),
      );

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
  assert.throws(() => panel({ font: () => {} }), /print/);
  assert.throws(() => panel(null), TypeError);
  const hud = panel({ font, pictures: new Map() });

  assert.throws(() => hud.showPlayer('first', { score: '12' }), TypeError);
  assert.throws(() => hud.showTime(null), TypeError);
  assert.throws(() => hud.showStamina('10'), {
    name: 'TypeError',
    message: 'health must be a number',
  });
  hud.showPlayer('first', { lives: 3 });

  for (const invalid of [-1, 0.5, Infinity, NaN]) {
    assert.throws(() => hud.showPlayer('first', { score: invalid }), RangeError);
    assert.throws(() => hud.showPlayer('first', { stage: invalid }), RangeError);
    assert.throws(() => hud.showPlayer('first', { lives: invalid }), RangeError);
    assert.throws(() => hud.showTime(invalid), RangeError);
    assert.throws(() => stageStart(invalid), RangeError);
  }

  assert.throws(() => hud.showPlayer('first', { lives: 4, stage: -1 }), RangeError);
  assert.equal(drawnBy(hud).filter(({ picture }) => picture?.name === 'life').length, 3);
  assert.throws(() => hud.showPlayer('first', null), TypeError);
  assert.throws(() => hud.showTime(9, 'fast'), RangeError);
  assert.throws(() => hud.showPlayer('first', { lives: 100 }), RangeError);
  assert.throws(() => hud.showTurn('third', true), RangeError);
  assert.throws(() => hud.showTurn('first', 2), {
    name: 'TypeError',
    message: 'twoPlayers must be a boolean',
  });
  assert.throws(() => hud.showLeader({ name: null, score: 100 }), TypeError);
  assert.throws(() => hud.showStamina(1.5), RangeError);
  assert.throws(() => hud.showStamina(3, 5), TypeError);
  assert.throws(() => hud.showStamina(3, {}), TypeError);
  assert.throws(() => hud.showStamina(3, { state: { health: Infinity } }), RangeError);
  assert.throws(() => panel({ font, pictures: {} }), TypeError);
});

test('the stage counter wraps at 100 and keeps leading places blank', () => {
  const hud = panel({ font });

  for (const [stage, digits] of [
    [99, '99'],
    [100, ' 0'],
    [101, ' 1'],
  ]) {
    hud.showPlayer('first', { stage });
    assert.equal(drawnBy(hud).find((row) => row.x === 22.5 && row.top === 1).text, digits);
    assert.equal(stageStart(stage)[0].text, `STAGE ${digits}`);
  }
});

test('both stamina bars clamp health and distinguish an empty bar from a hidden one', () => {
  const hud = panel({ font });
  const bars = () => drawnBy(hud).filter(({ picture }) => picture?.name.startsWith('stamina-'));

  hud.reset();
  assert.equal(bars().length, 0);
  hud.showStamina(10);
  assert.equal(bars().length, 12);

  for (const [player, opponent] of [
    [255, -2],
    [-1, 11],
    [10, 0],
    [0, 10],
  ]) {
    const unit = { state: { health: opponent } };

    hud.showStamina(player, unit);
    unit.state.health = 5;
    const pieces = bars();

    assert.equal(pieces.length, 24);
    assert.equal(pieces[0].picture.name, player > 0 ? 'stamina-filled' : 'stamina-depleted');
    assert.equal(pieces[12].picture.name, opponent > 0 ? 'stamina-enemy' : 'stamina-depleted');
    assert.equal(
      pieces.filter(({ picture }) => ['stamina-filled', 'stamina-enemy'].includes(picture.name))
        .length,
      10,
    );
  }

  hud.showStamina(0);
  assert.equal(bars().length, 12);
  assert.ok(!drawnBy(hud).some(({ text }) => text === 'ENEMY'));
});

test('drawing never advances the warning or exposes mutable panel data', () => {
  const hud = panel({ font });

  hud.reset();
  assert.ok(Object.values(hud).every((value) => typeof value === 'function'));
  hud.showTime(9, 'running');
  const frame = drawnBy(hud);

  assert.deepEqual(drawnBy(hud), frame);
  const { picture, ...place } = frame[0];

  assert.equal(picture.name, 'background');
  assert.deepEqual(place, {
    kind: 'picture',
    left: 0,
    top: 0,
    width: 100,
    height: 16,
  });
  assert.ok(frame.every(({ kind }) => kind !== 'fill'));
  assert.ok(frame.every(({ background }) => background === undefined));
  assert.deepEqual(
    frame.filter(({ kind }) => kind === 'text').map(({ text }) => text),
    ['TIME', 'PLAYER'],
  );
  hud.showTime(100);
  assert.ok(drawnBy(hud).some(({ text }) => text === '100'));
});

test('a lost tooth pops once, the face recovers, and a new opponent starts fresh', () => {
  const hud = panel({ font });
  const dog = { state: { health: 9 } };
  const names = () => drawnBy(hud).map(({ picture }) => picture?.name);
  const hits = () => drawnBy(hud).filter(({ picture, top }) => picture?.name === 'pow' && top > 1);

  hud.reset();
  hud.showTime(60, 'running');
  hud.showStamina(10, dog);
  dog.state.health = 7;
  hud.showStamina(9, dog);
  assert.deepEqual(
    hits().map(({ left, top }) => [left, top]),
    [
      [70, 6],
      [65, 11],
    ],
  );
  assert.ok(names().includes('brawler-ouch') && names().includes('bulldog-ouch'));
  const reaction = drawnBy(hud);

  hud.showStamina(9, dog);
  assert.deepEqual(drawnBy(hud), reaction);

  for (let i = 0; i < 3; i++) {
    hud.showTime(60, 'running');
  }

  assert.equal(hits().length, 0);
  assert.ok(names().includes('brawler-ouch') && names().includes('bulldog-ouch'));
  hud.showStamina(9, { state: { health: 1 } });
  assert.ok(!names().includes('bulldog-ouch'));
  assert.ok(names().includes('brawler-ouch'));

  for (let i = 0; i < 5; i++) {
    hud.showTime(60, 'running');
  }

  assert.ok(names().includes('brawler-grin'));
  hud.showStamina(-1);
  assert.equal(hits().length, 1);
  assert.equal(hits()[0].left, 47.5);
  hud.showStamina(10);
  assert.equal(hits().length, 0);
  assert.ok(names().includes('brawler-grin'));
});

test('the idle faces follow the active side, while pauses and resets settle the panel', () => {
  const hud = panel({ font });
  const poses = () =>
    drawnBy(hud).filter(
      ({ picture }) => picture?.name.startsWith('brawler-') || picture?.name.startsWith('bulldog-'),
    );

  hud.reset();
  hud.showTurn('second', true);
  const idle = poses();

  assert.deepEqual(
    idle.map(({ left, mirrored }) => [left, mirrored]),
    [
      [91.25, true],
      [0, true],
    ],
  );
  const seen = new Set();

  for (let frame = 0; frame < 60; frame++) {
    hud.showTime(50, 'running');

    for (const { picture } of poses()) {
      seen.add(picture.name);
    }
  }

  assert.ok(seen.has('brawler-blink') && seen.has('bulldog-pant'));
  hud.showStamina(10);
  hud.showStamina(5);
  assert.equal(poses()[0].picture.name, 'brawler-ouch');
  hud.showTime(50);
  assert.deepEqual(poses(), idle);
  hud.showTurn('first', true);
  assert.equal(poses()[0].left, 0);
  hud.showPlayer('first', { lives: 7 });
  assert.equal(drawnBy(hud).filter(({ picture }) => picture?.name === 'life').length, 7);
  hud.reset();
  assert.ok(!drawnBy(hud).some(({ picture }) => picture?.name === 'life'));
});
