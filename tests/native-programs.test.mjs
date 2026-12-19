import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SpawnBehavior } from '../dist/units/action.js';
import { UnitKind } from '../dist/units/kinds.js';
import { game as createGame } from '../dist/game/game.js';
import { GameParameters } from '../dist/parameters.js';
import { bringIn, othersOf } from './adapters/street-units.mjs';

test('a street that holds four others is full: nobody else comes in until one leaves', () => {
  const game = createGame();
  const { units } = game.playfield;
  const { playfield } = game;
  const blade = game.cast.spawns['mafioso-blade'];

  bringIn(game, 'player');
  const owner = bringIn(game, 'mafioso-from-right');

  bringIn(game, 'mafioso-from-left');
  bringIn(game, 'speech-bubble');
  const bomb = bringIn(game, 'bomb').state;

  assert.equal(othersOf(game).length, GameParameters.street.mostOthers);
  assert.equal(units.hasPlaceFor(UnitKind.MafiosoBlade), false);
  // A unit of the street's script waits, a unit makes no other, and bringing one in regardless is an error.
  assert.equal(playfield.enter(blade), 'retry');
  assert.equal(
    playfield.launch(owner, {
      kind: blade.role,
      behavior: SpawnBehavior.Default,
      xOffset: 0,
      yOffset: 0,
      inheritFacing: true,
    }),
    false,
  );
  assert.throws(() => playfield.spawn(blade), /The street is full/);
  // The player is in the street once.
  assert.equal(units.hasPlaceFor(UnitKind.Player), false);
  assert.throws(() => playfield.spawn(game.cast.spawns['player']), /The street is full/);

  units.leave(bomb);
  assert.equal(units.hasPlaceFor(UnitKind.MafiosoBlade), true);
  assert.equal(playfield.spawn(blade), 'spawned');
  assert.equal(othersOf(game).length, GameParameters.street.mostOthers);
});

test('every sixteenth pass expires opponents and exempts the player, one that has left and disabled timers', () => {
  const game = createGame();
  const { units } = game.playfield;
  const player = bringIn(game, 'player').state;
  const first = bringIn(game, 'mafioso-from-right').state;
  const untimed = bringIn(game, 'mafioso-from-left').state;
  const gone = bringIn(game, 'bomb').state;

  units.leave(gone);
  const last = bringIn(game, 'bomb').state;
  const states = [player, first, untimed, gone, last];
  // undefined: a timer that is disabled.
  const initial = [1, 1, undefined, 1, 2];

  for (const [at, state] of states.entries()) {
    state.timeout.stepsLeft = initial[at];
  }

  for (let tick = 0; tick < 15; tick++) {
    units.advanceTimeouts();
  }

  assert.deepEqual(
    states.map((state) => state.timeout.stepsLeft),
    initial,
  );
  units.advanceTimeouts();
  assert.deepEqual(
    states.map((state) => state.timeout.stepsLeft),
    [1, 0, undefined, 1, 1],
  );
  assert.deepEqual(
    states.map((state) => state.timeout.passed),
    [false, true, false, false, false],
  );

  for (let tick = 0; tick < 16; tick++) {
    units.advanceTimeouts();
  }

  assert.deepEqual(
    states.map((state) => state.timeout.stepsLeft),
    [1, undefined, undefined, 1, 0],
  );
  assert.deepEqual(
    states.map((state) => state.timeout.passed),
    [false, true, false, false, true],
  );
});
