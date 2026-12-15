import assert from 'node:assert/strict';
import { EntityKind } from '../dist/game/entities/kinds.js';
import test from 'node:test';
import { FAMILIES, rolesOf } from '../dist/game/actors/families.js';
import { bulldog } from '../dist/game/actors/bulldog/spawn.js';
import { fatty } from '../dist/game/actors/fatty/spawn.js';
import { gorilla } from '../dist/game/actors/gorilla/spawn.js';
import { karateGuy } from '../dist/game/actors/karate/spawn.js';
import { mafioso } from '../dist/game/actors/mafioso/spawn.js';
import { motorcyclist } from '../dist/game/actors/motorcyclist/spawn.js';
import { basketBaller } from '../dist/game/actors/basket-baller/spawn.js';
import {
  checkStreetArtwork,
  checkStreetEntry,
  placeArtwork,
} from '../dist/game/streets/artwork-check.js';
import { GameComponents } from '../dist/game/components.js';
import { ORIGINAL_SCENARIOS } from '../dist/scenarios/original-streets.js';

// The development-time artwork and entity-slot check (src/game/streets/artwork-check.ts). It changes
// nothing in play; these tests pin what it reports for the shipped streets and for small authored ones.
const roles = rolesOf(FAMILIES);
const artworkOf = (kind) => roles[kind];

/** A street whose script is `play`, with one entry. */
function street(play) {
  return { definition: { id: 99 }, entries: ['opening'], play };
}

/**
 * What the check says of the shipped ten, once per street, wave, spawn and kind (the same wave is
 * reported for each restart point that plays it). None is a defect to repair: the shipped scripts are
 * the original's encounters and their recorded tapes pass, so each is listed with what the engine does:
 * - waits: the script spawns the actors back to back and the engine retries the later one until the
 *   artwork tiles or an entity slot are free, so the wave arrives in turns;
 * - skipped: in a repeating wave a spawn that finds no room is dropped, which thins that repeat.
 * The check starts each wave empty, so it reports the room inside one wave only.
 */
const SHIPPED = [
  [1, 'Granny with bulldog', 'Bulldog', 'artwork-region', 'waits'],
  [3, 'First mafioso', 'Granny', 'artwork-region', 'skipped'],
  [3, 'First mafioso', 'Mafioso wave', 'artwork-region', 'skipped'],
  [4, 'Checkpoint scalper', 'Gorilla wave', 'artwork-region', 'skipped'],
  [5, 'Checkpoint scalper', 'Slow mafioso wave', 'artwork-region', 'skipped'],
  [6, 'Repeated mafioso', 'Checkpoint granny', 'artwork-region', 'waits'],
  [7, 'Closing gorilla', 'Closing granny', 'artwork-region', 'waits'],
  [8, 'First patrolling karate guy', 'Third patrolling karate guy', 'artwork-region', 'waits'],
  [9, 'First checkpoint fatty', 'Checkpoint gorilla', 'artwork-region', 'waits'],
  [9, 'Final margin mafioso', 'Final bulldog', 'artwork-region', 'skipped'],
  [9, 'Final margin mafioso', 'Final scalper', 'artwork-region', 'skipped'],
  [9, 'Final margin mafioso', 'Patrolling karate wave', 'entity-cap', 'skipped'],
  [9, 'Closing karate guy', 'Closing margin mafioso', 'artwork-region', 'waits'],
  [10, 'Margin mafioso', 'Basket baller checkpoint guard', 'artwork-region', 'waits'],
  [10, 'Final mafioso', 'Motorcyclist wave', 'artwork-region', 'skipped'],
  [10, 'Final basket baller', 'Final repeated mafioso', 'artwork-region', 'waits'],
  [10, 'Final basket baller', 'Final margin mafioso', 'artwork-region', 'waits'],
  [10, 'Final basket baller', 'First closing motorcyclist', 'entity-cap', 'waits'],
  [10, 'Final basket baller', 'Second closing motorcyclist', 'entity-cap', 'waits'],
];

test('the shipped streets report exactly the listed waits and skips', () => {
  const found = new Map();

  for (const scenario of ORIGINAL_SCENARIOS) {
    for (const f of checkStreetArtwork(scenario, artworkOf)) {
      found.set(JSON.stringify([f.streetId, f.wave, f.spawn, f.kind, f.outcome]), [
        f.streetId,
        f.wave,
        f.spawn,
        f.kind,
        f.outcome,
      ]);
    }
  }

  assert.deepEqual(
    [...found.values()].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    SHIPPED.map((row) => [...row]).sort((a, b) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b)),
    ),
  );
});

test("a wave of two ordinary enemies fits: the lower quads are each other's twin", () => {
  const found = checkStreetEntry(
    street(function* play(scene) {
      yield scene.spawn(mafioso, 'First', { from: 'right' });
      yield scene.spawn(gorilla, 'Second');
      yield scene.waitPast({ name: 'x', at: 50 });
    }),
    'opening',
    artworkOf,
  );

  assert.deepEqual(found, []);
});

test('a third ordinary enemy names the street, the wave and who holds its tiles', () => {
  const [finding, ...rest] = checkStreetEntry(
    street(function* play(scene) {
      yield scene.spawn(mafioso, 'Lead mafioso', { from: 'right' });
      yield scene.spawn(bulldog, 'Bulldog');
      yield scene.spawn(fatty, 'Fatty');
      yield scene.waitPast({ name: 'x', at: 50 });
    }),
    'opening',
    artworkOf,
  );

  assert.equal(rest.length, 0);
  assert.equal(finding.kind, 'artwork-region');
  assert.equal(finding.streetId, 99);
  assert.equal(finding.wave, 'Lead mafioso');
  assert.equal(finding.spawn, 'Fatty');
  assert.equal(finding.outcome, 'waits');
  assert.deepEqual(finding.conflictsWith, ['Lead mafioso (Mafioso)', 'Bulldog (Bulldog)']);
  assert.match(finding.message, /street 99 \(opening\), wave "Lead mafioso": Fatty \(Fatty\)/u);
});

test('a tall sprite fits beside one ordinary enemy but not two, and a repeating wave skips it', () => {
  const found = checkStreetEntry(
    street(function* play(scene) {
      do {
        yield scene.spawn(mafioso, 'Mafioso', { from: 'left' });
        yield scene.spawn(gorilla, 'Gorilla');
        yield scene.spawn(basketBaller, 'Baller');
      } while (yield scene.repeatThrough({ name: 'x', at: 50 }));
    }),
    'opening',
    artworkOf,
  );

  assert.deepEqual(
    found.map(({ kind, spawn, outcome, conflictsWith }) => [kind, spawn, outcome, conflictsWith]),
    [['artwork-region', 'Baller', 'skipped', ['Mafioso (Mafioso)', 'Gorilla (Gorilla)']]],
  );
});

test('the full-field motorcyclist conflicts with every other enemy', () => {
  const [finding] = checkStreetEntry(
    street(function* play(scene) {
      yield scene.spawn(karateGuy, 'Karate');
      yield scene.spawn(motorcyclist, 'Rider');
      yield scene.waitPast({ name: 'x', at: 50 });
    }),
    'opening',
    artworkOf,
  );

  assert.equal(finding.kind, 'artwork-region');
  assert.deepEqual(finding.conflictsWith, ['Karate (KarateGuy)']);
});

test('more spawns in a wave than the entity slots hold are named', () => {
  // Artwork that never conflicts, so only the slots limit the wave.
  const free = () => ({ artwork: { shared: false, twin: undefined } });
  const found = checkStreetEntry(
    street(function* play(scene) {
      for (const label of ['A', 'B', 'C', 'D', 'E', 'F']) {
        yield scene.spawn(mafioso, label, { from: 'right' });
      }
    }),
    'opening',
    free,
  );

  assert.deepEqual(
    found.map(({ kind, spawn, outcome }) => [kind, spawn, outcome]),
    [
      ['entity-cap', 'E', 'waits'],
      ['entity-cap', 'F', 'waits'],
    ],
  );
});

test('a wait between two spawns starts a new wave', () => {
  const found = checkStreetEntry(
    street(function* play(scene) {
      yield scene.spawn(mafioso, 'A', { from: 'right' });
      yield scene.spawn(mafioso, 'B', { from: 'right' });
      yield scene.waitForEnemies(mafioso, 'wait', { from: 'right' });
      yield scene.spawn(mafioso, 'C', { from: 'right' });
      yield scene.spawn(mafioso, 'D', { from: 'right' });
    }),
    'opening',
    artworkOf,
  );

  assert.deepEqual(found, []);
});

test('placeArtwork agrees with the real allocator for every ordered pair of kinds', () => {
  for (const [held, first] of Object.entries(roles)) {
    for (const [requested, second] of Object.entries(roles)) {
      const game = new GameComponents(() => 0);

      game.entityAssets.resetEntityPool();
      // One actor of the first kind holds what it would be given on an empty pool.
      const holder = placeArtwork(first.artwork, []).placed;
      const actor = game.entities.items[1];

      actor.artwork = holder;
      actor.role = EntityKind.Mafioso;
      const real = game.entityAssets.selectAvailableAssetVariant(second.artwork);
      const model = placeArtwork(second.artwork, [{ artwork: holder, label: 'held' }]);

      assert.equal(model.placed !== undefined, real.available, `kind ${requested} beside ${held}`);

      if (real.available) {
        assert.equal(model.placed, real.variant, `kind ${requested} beside ${held}: variant`);
      }
    }
  }
});
