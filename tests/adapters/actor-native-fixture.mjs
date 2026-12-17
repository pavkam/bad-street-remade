// Shared by actor-actions and actor-transitions tests (no JSON fixture): drives one actor class natively and reads its entity record through recorded-entity.mjs.
import { useMode } from './session-probe.mjs';
import assert from 'node:assert/strict';
import { Game } from '../../dist/game/game.js';
import { SpawnPreset } from './recorded/kind-numbers.mjs';

export function actorFixture(preset, random) {
  let randomCalls = 0;
  const game = new Game({
    randomInteger: random ?? ((limit) => (++randomCalls * 37) % limit),
  });

  useMode(game, 1);
  game.session.turn = 'first';
  game.session.active.streetId = 1;
  game.playfield.spawner.clearSlots();
  assert.equal(
    game.playfield.spawner.spawn(game.slots.at(0), game.cast.spawns[SpawnPreset.Player]) ===
      'spawned',
    true,
  );

  if (preset !== SpawnPreset.Player) {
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
