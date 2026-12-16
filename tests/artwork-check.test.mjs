import assert from 'node:assert/strict';
import test from 'node:test';
import { FAMILIES } from '../dist/game/actors/families.js';
import { rolesOf, spawnsOf } from '../dist/game/actors/family-tables.js';
import { bulldog } from '../dist/game/actors/bulldog/bulldog.js';
import { fatty } from '../dist/game/actors/fatty/fatty.js';
import { gorilla } from '../dist/game/actors/gorilla/gorilla.js';
import { karateGuy } from '../dist/game/actors/karate/karate.js';
import { mafioso } from '../dist/game/actors/mafioso/mafioso.js';
import { motorcyclist } from '../dist/game/actors/motorcyclist/motorcyclist.js';
import { basketBaller } from '../dist/game/actors/basket-baller/basket-baller.js';
import { SIZE_MEASURES } from '../dist/game/entities/street-room.js';
import { checkStreetArtwork, checkStreetEntry } from '../tools/gates/artwork-check.mjs';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';

// The development-time artwork and entity-slot check (tools/gates/artwork-check.mjs). It changes
// nothing in play; these tests pin what it reports for the shipped streets and for small authored ones.
const roles = rolesOf(FAMILIES);
const artworkOf = (kind) => roles[kind];

/** A street whose script is `play`, with one restart point. */
function street(play) {
  return { id: 99, checkpoints: [{ play }] };
}

/**
 * What the check says of the shipped ten, once per street, wave, spawn and kind (the same wave is
 * reported for each restart point that plays it). None is a defect to repair: the shipped scripts are
 * the original's encounters and their recorded tapes pass, so each is listed with what the engine does.
 * All nineteen are the engine's first limit, two enemies at a time (MAX_ROOM_HOLDERS): the
 * spawn that comes while two others of its wave are alive. Before the check named its reasons in the
 * engine's order, the rows of level 3 to 10 read 'no-room' (the tiles never refused them: two
 * ordinary enemies and a tall one always fit) and the level 9 karate wave and level 10 closing
 * motorcyclists read 'entity-cap' (the five slots are never reached by enemies: the third is refused
 * first). Each row below lists the same spawn as before, only the reason changed.
 * - waits: the script spawns the actors back to back and the engine retries the later one until one
 *   of the two enemies has left, so the wave arrives in turns;
 * - skipped: in a repeating wave a spawn that finds no room is dropped, which thins that repeat.
 * The check starts each wave empty, so it reports the room inside one wave only.
 */
const SHIPPED = [
  [1, 'Granny with bulldog', 'Bulldog', 'enemy-limit', 'waits'],
  [3, 'First mafioso', 'Granny', 'enemy-limit', 'skipped'],
  [3, 'First mafioso', 'Mafioso wave', 'enemy-limit', 'skipped'],
  [4, 'Checkpoint scalper', 'Gorilla wave', 'enemy-limit', 'skipped'],
  [5, 'Checkpoint scalper', 'Slow mafioso wave', 'enemy-limit', 'skipped'],
  [6, 'Repeated mafioso', 'Checkpoint granny', 'enemy-limit', 'waits'],
  [7, 'Closing gorilla', 'Closing granny', 'enemy-limit', 'waits'],
  [8, 'First patrolling karate guy', 'Third patrolling karate guy', 'enemy-limit', 'waits'],
  [9, 'First checkpoint fatty', 'Checkpoint gorilla', 'enemy-limit', 'waits'],
  [9, 'Final margin mafioso', 'Final bulldog', 'enemy-limit', 'skipped'],
  [9, 'Final margin mafioso', 'Final scalper', 'enemy-limit', 'skipped'],
  [9, 'Final margin mafioso', 'Patrolling karate wave', 'enemy-limit', 'skipped'],
  [9, 'Closing karate guy', 'Closing margin mafioso', 'enemy-limit', 'waits'],
  [10, 'Margin mafioso', 'Basket baller checkpoint guard', 'enemy-limit', 'waits'],
  [10, 'Final mafioso', 'Motorcyclist wave', 'enemy-limit', 'skipped'],
  [10, 'Final basket baller', 'Final repeated mafioso', 'enemy-limit', 'waits'],
  [10, 'Final basket baller', 'Final margin mafioso', 'enemy-limit', 'waits'],
  [10, 'Final basket baller', 'First closing motorcyclist', 'enemy-limit', 'waits'],
  [10, 'Final basket baller', 'Second closing motorcyclist', 'enemy-limit', 'waits'],
];

test('the shipped streets report exactly the listed waits and skips', () => {
  const found = new Map();

  for (const original of ORIGINAL_STREETS) {
    for (const f of checkStreetArtwork(original, artworkOf)) {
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
      yield scene.spawn(mafioso.cast, 'First', { from: 'right' });
      yield scene.spawn(gorilla.cast, 'Second');
      yield scene.waitPast(50);
    }),
    0,
    artworkOf,
  );

  assert.deepEqual(found, []);
});

test('a third ordinary enemy names the street, the wave and who holds its tiles', () => {
  const [finding, ...rest] = checkStreetEntry(
    street(function* play(scene) {
      yield scene.spawn(mafioso.cast, 'Lead mafioso', { from: 'right' });
      yield scene.spawn(bulldog.cast, 'Bulldog');
      yield scene.spawn(fatty.cast, 'Fatty');
      yield scene.waitPast(50);
    }),
    0,
    artworkOf,
  );

  assert.equal(rest.length, 0);
  assert.equal(finding.kind, 'enemy-limit');
  assert.equal(finding.streetId, 99);
  assert.equal(finding.wave, 'Lead mafioso');
  assert.equal(finding.spawn, 'Fatty');
  assert.equal(finding.outcome, 'waits');
  assert.deepEqual(finding.conflictsWith, ['Lead mafioso (Mafioso)', 'Bulldog (Bulldog)']);
  assert.match(
    finding.message,
    /street 99 \(restart point 0\), wave "Lead mafioso": Fatty \(Fatty\)/u,
  );
});

test('a tall sprite fits beside one ordinary enemy but not two, and a repeating wave skips it', () => {
  const found = checkStreetEntry(
    street(function* play(scene) {
      do {
        yield scene.spawn(mafioso.cast, 'Mafioso', { from: 'left' });
        yield scene.spawn(gorilla.cast, 'Gorilla');
        yield scene.spawn(basketBaller.cast, 'Baller');
      } while (yield scene.repeatThrough(50));
    }),
    0,
    artworkOf,
  );

  assert.deepEqual(
    found.map(({ kind, spawn, outcome, conflictsWith }) => [kind, spawn, outcome, conflictsWith]),
    [['enemy-limit', 'Baller', 'skipped', ['Mafioso (Mafioso)', 'Gorilla (Gorilla)']]],
  );
});

test('the full-field motorcyclist conflicts with one other enemy, and with two it is the enemy limit', () => {
  const found = checkStreetEntry(
    street(function* play(scene) {
      yield scene.spawn(karateGuy.cast, 'Karate');
      yield scene.spawn(gorilla.cast, 'Gorilla');
      yield scene.spawn(motorcyclist.cast, 'Rider');
      yield scene.waitPast(50);
    }),
    0,
    artworkOf,
  );

  assert.deepEqual(
    found.map(({ kind, conflictsWith }) => [kind, conflictsWith]),
    [['enemy-limit', ['Karate (KarateGuy)', 'Gorilla (Gorilla)']]],
  );
});

test('the full-field motorcyclist conflicts with every other enemy', () => {
  const [finding] = checkStreetEntry(
    street(function* play(scene) {
      yield scene.spawn(karateGuy.cast, 'Karate');
      yield scene.spawn(motorcyclist.cast, 'Rider');
      yield scene.waitPast(50);
    }),
    0,
    artworkOf,
  );

  assert.equal(finding.kind, 'no-room');
  assert.deepEqual(finding.conflictsWith, ['Karate (KarateGuy)']);
});

test('more spawns in a wave than the entity slots hold are named', () => {
  // Sizes that never conflict (each is a size of its own, drawn on its own), so only the slots limit the wave.
  let made = 0;
  const free = () => {
    const size = `test-size-${String(made++)}`;

    SIZE_MEASURES[size] = { ...SIZE_MEASURES.prop };

    return { size };
  };

  const found = checkStreetEntry(
    street(function* play(scene) {
      for (const label of ['A', 'B', 'C', 'D', 'E', 'F']) {
        yield scene.spawn(mafioso.cast, label, { from: 'right' });
      }
    }),
    0,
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
      yield scene.spawn(mafioso.cast, 'A', { from: 'right' });
      yield scene.spawn(mafioso.cast, 'B', { from: 'right' });
      yield scene.waitForEnemies(mafioso.cast, 'wait', { from: 'right' });
      yield scene.spawn(mafioso.cast, 'C', { from: 'right' });
      yield scene.spawn(mafioso.cast, 'D', { from: 'right' });
    }),
    0,
    artworkOf,
  );

  assert.deepEqual(found, []);
});

test('a cast the game does not have is named with its street and label', () => {
  const stranger = { entries: { right: {} } };
  const spawns = spawnsOf(FAMILIES);
  const strangerStreet = street(function* (scene) {
    yield scene.spawn(mafioso.cast, 'Margin mafioso', { from: 'right' });
    yield scene.spawn(stranger, 'Unregistered visitor');
  });

  assert.throws(
    () => checkStreetArtwork(strangerStreet, artworkOf, spawns),
    /Street 99 names "Unregistered visitor", a cast the game does not have/,
  );
});

test('a stretch that never ends is named, not waited for', () => {
  const endless = street(function* (scene) {
    while (!(yield scene.repeatThrough(50))) {
      // The check answers every repeat no.
    }
  });

  assert.throws(() => checkStreetArtwork(endless, artworkOf), /Street 99, stretch 0: no end after/);
});
