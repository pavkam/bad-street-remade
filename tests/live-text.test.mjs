import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { menu } from '../dist/lobby/lobby.js';
import { stageStart } from '../dist/game/stage-play.js';

// What the screens say of the values they show (a street, a player count, a stage number). These
// cases pin the text each one gives.
const textOf = (lines, text) => lines.find((line) => line.text.includes(text))?.text;

test('menu text shows the street, the player count and the plural S', () => {
  for (const street of [1, 2, 8]) {
    for (const players of [1, 2]) {
      const lines = menu({ street, players });

      assert.equal(textOf(lines, 'STAGE'), `STAGE ${String(street)}`);
      assert.equal(textOf(lines, 'PLAYER'), `${String(players)} PLAYER${players === 1 ? '' : 'S'}`);
    }
  }
});

test('the menu offers a street, players, start and scores, numbered from one', () => {
  const options = menu({ street: 1, players: 1 });

  assert.deepEqual(
    options.map(({ text }) => text),
    ['1', 'STAGE 1', '2', '1 PLAYER', '3', 'START', '4', 'HIGH SCORES'],
  );
  assert.deepEqual(
    options.map(({ top }) => top),
    [65, 65, 74, 74, 83, 83, 92, 92],
  );
});

test('stage start label blanks a zero tens digit', () => {
  for (const stage of [0, 5, 10, 42, 99]) {
    assert.equal(
      stageStart(stage)[0].text,
      `STAGE ${stage < 10 ? ' ' : String(Math.floor(stage / 10))}${String(stage % 10)}`,
    );
  }
});

test('the menu rejects invalid street and player choices', () => {
  assert.throws(() => menu(null), TypeError);
  assert.throws(() => menu({ street: 0, players: 1 }), RangeError);
  assert.throws(() => menu({ street: 1, players: 3 }), RangeError);
  const { lobby } = createGame();

  assert.throws(() => lobby.offerStreet(1.5), RangeError);
  lobby.offerStreet(6);
  lobby.offerStreet(7);
  lobby.offerStreet(1);
  assert.equal(lobby.furthestStreetIndex, 6);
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
