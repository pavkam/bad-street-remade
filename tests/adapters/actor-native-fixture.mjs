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
  game.spawner.resetEntityPool();
  assert.equal(
    game.spawner.spawn(game.entities.slot(0), game.spawns[SpawnPreset.Player]) === 'spawned',
    true,
  );

  if (preset !== SpawnPreset.Player) {
    assert.equal(
      game.spawner.spawn(game.entities.slot(1), game.spawns[preset]) === 'spawned',
      true,
    );
  }

  game.entities.items[0].x = 100;
  game.entities.items[1].x = 150;
  const services = game.actionFrames.createEntityActionServices({ redrawLives() {} });

  return { game, services };
}
