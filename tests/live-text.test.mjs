import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { menu } from '../dist/lobby/menu.js';
import { stageStart } from '../dist/game/stage-play.js';

// What the screens say of the values they show (a street, a stage number). These
// cases pin the text each one gives.
const initial = {
  street: 1,
  sound: true,
  music: true,
  paused: false,
  page: 'main',
  selected: 0,
};
const textOf = (lines, text) => lines.find((line) => line.text.includes(text))?.text;

test('menu text shows the street and offers no choice of players', () => {
  for (const street of [1, 2, 8]) {
    const { lines } = menu({ ...initial, street });

    assert.equal(textOf(lines, 'STAGE'), `STAGE ${String(street)}`);
    assert.equal(textOf(lines, 'PLAYER'), undefined);
  }
});

test('both menus show the audio settings and highlight a safe default', () => {
  for (const paused of [false, true]) {
    const { actions, lines } = menu({ ...initial, paused });

    assert.deepEqual(
      actions,
      paused
        ? ['resume', 'sound', 'music', 'controls', 'scores', 'leave']
        : ['start', 'stage', 'sound', 'music', 'controls', 'scores', 'quit'],
    );
    const cursor = lines.find(({ text }) => text === '>');
    const selected = lines.find(({ text }) => text === (paused ? 'RESUME' : 'START GAME'));

    assert.equal(selected.top, cursor.top);
    assert.equal(lines.filter(({ text }) => text === 'ON').length, 2);
    assert.ok(lines.every(({ text }) => !/^\d$/.test(text)));
  }
});

test('an inactive master switch distinguishes muted music from disabled music', () => {
  const muted = menu({ ...initial, sound: false });
  const off = menu({ ...initial, sound: false, music: false });

  assert.equal(textOf(muted.lines, 'MUTED'), 'MUTED');
  assert.equal(off.lines.filter(({ text }) => text === 'OFF').length, 2);
});

test('stage start label blanks a zero tens digit', () => {
  for (const stage of [0, 5, 10, 42, 99]) {
    assert.equal(
      stageStart(stage)[0].text,
      `STAGE ${stage < 10 ? ' ' : String(Math.floor(stage / 10))}${String(stage % 10)}`,
    );
  }
});

test('the menu rejects invalid street choice', () => {
  assert.throws(() => menu(null), TypeError);
  assert.throws(() => menu({ ...initial, street: 0 }), RangeError);
  assert.throws(() => menu({ ...initial, selected: 7 }), RangeError);
  assert.throws(() => menu({ ...initial, sound: 0 }), TypeError);
  assert.throws(() => menu({ ...initial, page: 'unknown' }), RangeError);
  const { lobby } = createGame();

  assert.throws(() => lobby.offerStreet(1.5), RangeError);
  // The Ritz is the seventh street played and the Strip the eighth, which the menu does not keep.
  lobby.offerStreet(5);
  lobby.offerStreet(11);
  lobby.offerStreet(1);
  assert.equal(lobby.furthestStage, 6);
});

test('invalid lines cannot reach the renderer', async () => {
  const host = testHost();
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });
  const line = { x: 10, top: 20, text: 'HELLO' };

  assert.throws(() => game.showCard(null), TypeError);

  assert.throws(() => game.showCard([line], true), TypeError);

  for (const change of [
    { x: NaN },
    { top: Infinity },
    { text: null },
    { color: -1 },
    { align: 'bad' },
  ]) {
    game.showCard([line, { ...line, ...change }]);
    await assert.rejects(game.waitFrame());
  }

  assert.equal(host.renderer.presented, 0);
});
