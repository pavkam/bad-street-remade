// Shared by actor-actions and actor-transitions tests (no JSON fixture): drives one actor class natively and reads its entity record through recorded-entity.mjs.
import { sourceOf } from './buttons.mjs';
import assert from 'node:assert/strict';
import { GameComponents } from '../../dist/game/components.js';
import { SpawnPreset } from '../../dist/game/entities/spawn-presets.js';

export function actorFixture(preset, random) {
  let randomCalls = 0;
  const game = new GameComponents(random ?? ((limit) => (++randomCalls * 37) % limit));

  game.session.mode = { kind: 'players', count: 1 };
  game.session.activePlayerOrdinal = 1;
  game.session.active.streetId = 1;
  game.scenes.resetStageAttackProgress();
  game.entityAssets.resetEntityPool();
  assert.equal(
    game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(0), SpawnPreset.Player) ===
      'spawned',
    true,
  );

  if (preset !== SpawnPreset.Player) {
    assert.equal(
      game.entityAssets.initializeEntityFromDescriptor(game.entities.slot(1), preset) === 'spawned',
      true,
    );
  }

  game.entities.items[0].x = 100;
  game.entities.items[1].x = 150;
  const controls = sourceOf(0);
  const services = game.actionFrames.createEntityActionServices({ controls, redrawLives() {} });

  return { game, services };
}
