// Shared by the unit action and transition tests (no JSON fixture): drives one unit class as the game does.
import { useMode } from './session-probe.mjs';
import assert from 'node:assert/strict';
import { game as createGame } from '../../dist/game/game.js';

export function actorFixture(preset, random) {
  let randomCalls = 0;
  const game = createGame({
    randomInteger: random ?? ((limit) => (++randomCalls * 37) % limit),
  });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetId = 1;
  game.playfield.spawner.clearSlots();
  assert.equal(
    game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns['player']) === 'spawned',
    true,
  );

  if (preset !== 'player') {
    assert.equal(
      game.playfield.spawner.spawn(game.slots.at(1), game.cast.spawns[preset]) === 'spawned',
      true,
    );
  }

  game.slots.items[0].x = 100;
  game.slots.items[1].x = 150;
  const services = game.playfield.createServices({ redrawLives() {} });

  return { game, services };
}
