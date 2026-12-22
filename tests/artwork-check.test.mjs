import assert from 'node:assert/strict';
import test from 'node:test';
import { cast } from '../dist/playfield/cast.js';
import { FAMILIES } from '../dist/units/families.js';
import { rolesOf, unitSpawns } from './adapters/shipped.mjs';
import { bulldog } from '../dist/units/enemies/bulldog.js';
import { bruiser } from '../dist/units/enemies/bruiser.js';
import { gorilla } from '../dist/units/enemies/gorilla.js';
import { blackBelt } from '../dist/units/enemies/black-belt.js';
import { thug } from '../dist/units/enemies/thug.js';
import { biker } from '../dist/units/enemies/biker.js';
import { dribbler } from '../dist/units/enemies/dribbler.js';
import { SIZE_MEASURES } from '../dist/units/unit-size.js';
import { checkStreetArtwork, checkStreetEntry } from '../tools/gates/artwork-check.mjs';
import { SHIPPED_STREETS } from '../dist/streets/shipped-streets.js';

// The development-time check of the artwork and of who fits in the street (tools/gates/artwork-check.mjs). It changes
// nothing in play; these tests pin what it reports for the shipped streets and for small authored ones.
const roles = rolesOf(FAMILIES);
const artworkOf = (kind) => roles[kind];

/** A street whose script is `play`, with one restart point. */
function street(play) {
  return { checkpoints: [{ play }] };
}

/**
 * What the check says of the shipped ten, once per street, wave, spawn and kind (the same wave is
 * reported for each restart point that plays it). Keep the expected capacity warnings explicit.
 * All nineteen are the engine's first limit, two enemies at a time: the
 * spawn that comes while two others of its wave are alive. Before the check named its reasons in the
 * engine's order, the rows of level 3 to 10 read 'no-room' (the tiles never refused them: two
 * ordinary enemies and a tall one always fit) and the level 9 Black Belt wave and level 10 closing
 * bikers read 'entity-cap' (a street full of others is never reached by enemies: the third is refused
 * first). Each row below lists the same spawn as before, only the reason changed.
 * - waits: the script spawns the actors back to back and the engine retries the later one until one
 *   of the two enemies has left, so the wave arrives in turns;
 * - skipped: in a repeating wave a spawn that finds no room is dropped, which thins that repeat.
 * The check starts each wave empty, so it reports the room inside one wave only.
 */
const SHIPPED = [
  [1, 'Granny with bulldog', 'Bulldog', 'enemy-limit', 'waits'],
  [3, 'First thug', 'Granny', 'enemy-limit', 'skipped'],
  [3, 'First thug', 'Thug wave', 'enemy-limit', 'skipped'],
  [4, 'Checkpoint shorty', 'Gorilla wave', 'enemy-limit', 'skipped'],
  [5, 'Checkpoint shorty', 'Slow thug wave', 'enemy-limit', 'skipped'],
  [6, 'Repeated thug', 'Checkpoint granny', 'enemy-limit', 'waits'],
  [7, 'Closing gorilla', 'Closing granny', 'enemy-limit', 'waits'],
  [8, 'First patrolling black belt', 'Third patrolling black belt', 'enemy-limit', 'waits'],
  [9, 'First checkpoint bruiser', 'Checkpoint gorilla', 'enemy-limit', 'waits'],
  [9, 'Final margin thug', 'Final bulldog', 'enemy-limit', 'skipped'],
  [9, 'Final margin thug', 'Final shorty', 'enemy-limit', 'skipped'],
  [9, 'Final margin thug', 'Patrolling Black Belt wave', 'enemy-limit', 'skipped'],
  [9, 'Closing black belt', 'Closing margin thug', 'enemy-limit', 'waits'],
  [10, 'Margin thug', 'Dribbler checkpoint guard', 'enemy-limit', 'waits'],
  [10, 'Final thug', 'Biker wave', 'enemy-limit', 'skipped'],
  [10, 'Final dribbler', 'Final repeated thug', 'enemy-limit', 'waits'],
  [10, 'Final dribbler', 'Final margin thug', 'enemy-limit', 'waits'],
  [10, 'Final dribbler', 'First closing biker', 'enemy-limit', 'waits'],
  [10, 'Final dribbler', 'Second closing biker', 'enemy-limit', 'waits'],
  // Bingo Avenue, the thirteenth of the list: two grannies are in the street when the wave repeats.
  [13, 'Granny', 'Slow thug wave', 'enemy-limit', 'skipped'],
];

test('the shipped streets report exactly the listed waits and skips', () => {
  const found = new Map();

  for (const [index, original] of SHIPPED_STREETS.entries()) {
    // A street must carry every entrance its checkpoint scripts use, even on its own.
    const { kinds, spawns } = cast([], [original]);

    for (const f of checkStreetArtwork(
      original,
      (kind) => kinds[kind]?.attributes,
      spawns,
      index,
    )) {
      found.set(JSON.stringify([f.streetIndex + 1, f.wave, f.spawn, f.kind, f.outcome]), [
        f.streetIndex + 1,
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
      yield* scene.spawn(thug, 'First', { from: 'right' });
      yield* scene.spawn(gorilla, 'Second');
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
      yield* scene.spawn(thug, 'Lead thug', { from: 'right' });
      yield* scene.spawn(bulldog, 'Bulldog');
      yield* scene.spawn(bruiser, 'Bruiser');
      yield scene.waitPast(50);
    }),
    0,
    artworkOf,
  );

  assert.equal(rest.length, 0);
  assert.equal(finding.kind, 'enemy-limit');
  assert.equal(finding.streetIndex, 0);
  assert.equal(finding.wave, 'Lead thug');
  assert.equal(finding.spawn, 'Bruiser');
  assert.equal(finding.outcome, 'waits');
  assert.deepEqual(finding.conflictsWith, ['Lead thug (Thug)', 'Bulldog (Bulldog)']);
  assert.match(
    finding.message,
    /street 1 \(restart point 0\), wave "Lead thug": Bruiser \(Bruiser\)/u,
  );
});

test('a tall sprite fits beside one ordinary enemy but not two, and a repeating wave skips it', () => {
  const found = checkStreetEntry(
    street(function* play(scene) {
      do {
        yield* scene.spawn(thug, 'Thug', { from: 'left' });
        yield* scene.spawn(gorilla, 'Gorilla');
        yield* scene.spawn(dribbler, 'Baller');
      } while (yield scene.repeatThrough(50));
    }),
    0,
    artworkOf,
  );

  assert.deepEqual(
    found.map(({ kind, spawn, outcome, conflictsWith }) => [kind, spawn, outcome, conflictsWith]),
    [['enemy-limit', 'Baller', 'skipped', ['Thug (Thug)', 'Gorilla (Gorilla)']]],
  );
});

test('the full-field biker conflicts with one other enemy, and with two it is the enemy limit', () => {
  const found = checkStreetEntry(
    street(function* play(scene) {
      yield* scene.spawn(blackBelt, 'Black Belt');
      yield* scene.spawn(gorilla, 'Gorilla');
      yield* scene.spawn(biker, 'Rider');
      yield scene.waitPast(50);
    }),
    0,
    artworkOf,
  );

  assert.deepEqual(
    found.map(({ kind, conflictsWith }) => [kind, conflictsWith]),
    [['enemy-limit', ['Black Belt (BlackBelt)', 'Gorilla (Gorilla)']]],
  );
});

test('the full-field biker conflicts with every other enemy', () => {
  const [finding] = checkStreetEntry(
    street(function* play(scene) {
      yield* scene.spawn(blackBelt, 'Black Belt');
      yield* scene.spawn(biker, 'Rider');
      yield scene.waitPast(50);
    }),
    0,
    artworkOf,
  );

  assert.equal(finding.kind, 'no-room');
  assert.deepEqual(finding.conflictsWith, ['Black Belt (BlackBelt)']);
});

test('more spawns in a wave than a street holds others are named', () => {
  // Sizes that never conflict (each is a size of its own, drawn on its own), so only the number of others limits the wave.
  let made = 0;
  const free = () => {
    const size = `test-size-${String(made++)}`;

    SIZE_MEASURES[size] = { ...SIZE_MEASURES.prop };

    return { size };
  };

  const found = checkStreetEntry(
    street(function* play(scene) {
      for (const label of ['A', 'B', 'C', 'D', 'E', 'F']) {
        yield* scene.spawn(thug, label, { from: 'right' });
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
      yield* scene.spawn(thug, 'A', { from: 'right' });
      yield* scene.spawn(thug, 'B', { from: 'right' });
      yield scene.waitForEnemies(thug, 'wait', { from: 'right' });
      yield* scene.spawn(thug, 'C', { from: 'right' });
      yield* scene.spawn(thug, 'D', { from: 'right' });
    }),
    0,
    artworkOf,
  );

  assert.deepEqual(found, []);
});

test('a cast the game does not have is named with its street and label', () => {
  const stranger = { entries: { right: {} } };
  const spawns = unitSpawns;
  const strangerStreet = street(function* (scene) {
    yield* scene.spawn(thug, 'Margin thug', { from: 'right' });
    yield* scene.spawn(stranger, 'Unregistered visitor');
  });

  assert.throws(
    () => checkStreetArtwork(strangerStreet, artworkOf, spawns),
    /Street 1 names "Unregistered visitor", a cast the game does not have/,
  );
});

test('a stretch that never ends is named, not waited for', () => {
  const endless = street(function* (scene) {
    while (!(yield scene.repeatThrough(50))) {
      // The check answers every repeat no.
    }
  });

  assert.throws(() => checkStreetArtwork(endless, artworkOf), /Street 1, stretch 0: no end after/);
});
