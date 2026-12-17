// Shared by actor-actions and actor-transitions tests (no JSON fixture): drives one actor class natively and reads its entity record through recorded-entity.mjs.
import assert from 'node:assert/strict';
import { GameComponents } from '../../dist/game/components.js';
import { SpawnPreset } from './recorded/kind-numbers.mjs';

export function actorFixture(preset, random) {
  let randomCalls = 0;
  const game = new GameComponents({
    randomInteger: random ?? ((limit) => (++randomCalls * 37) % limit),
  });

  game.session.mode = { kind: 'players', count: 1 };
  game.session.turn = 'first';
  game.session.active.streetId = 1;
  game.spawner.clearSlots();
  assert.equal(
    game.spawner.spawn(game.slots.at(0), game.cast.spawns[SpawnPreset.Player]) === 'spawned',
    true,
  );

  if (preset !== SpawnPreset.Player) {
    assert.equal(
      game.spawner.spawn(game.slots.at(1), game.cast.spawns[preset]) === 'spawned',
      true,
    );
  }

  game.slots.items[0].x = 100;
  game.slots.items[1].x = 150;
  const services = game.actionFrames.createServices({ redrawLives() {} });

  return { game, services };
}
