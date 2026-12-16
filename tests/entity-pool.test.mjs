import assert from 'node:assert/strict';
import test from 'node:test';
import { recordedEntity, recordedPool } from './adapters/recorded/recorded-entity.mjs';
import { GameComponents } from '../dist/game/components.js';
import { readFileSync } from 'node:fs';

// The session's reset used to put every entity record back to its starting values; it ran once, on a
// pool just built. tests/fixtures/entity-pool-start.json is the pool as that reset left it, recorded
// from 556056e before the reset was removed (docs/evidence/removed-actor-routines.md, "The entity pool is built
// in its session-start state"): a newly built game must hold exactly that, field by field.
test('a new game holds the entity state the session reset left', () => {
  const game = new GameComponents({ randomInteger: () => 0 });
  const held = JSON.parse(
    JSON.stringify(
      {
        ...recordedPool(game.entities, game.cast.shared),
        items: game.entities.items.map(recordedEntity),
      },
      (key, value) => (key === 'game' ? undefined : value),
    ),
  );
  const left = JSON.parse(
    readFileSync(new URL('./fixtures/entity-pool-start.json', import.meta.url)),
  );

  assert.deepEqual(held, left);
});
