import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

// tools/gates/compare-builds.mjs is only worth trusting if it turns red when a build changes what the actors
// do. Two builds are made from this one (a copy of dist and the stage adapter) and one of them is
// mutated where the actors save and restore the artwork of a transformed actor, a step the recorded
// replays and the hand-written pins do not reach.
//
// Seeds: each seed is 46 scenarios (about 4.5 s). Measured on the build of the day, seed 1 alone shows
// the first mutation in 28 of its 46 scenarios (from update 32) and the second in 31 (from update 29),
// so two seeds, one to spare. The unit factor differs at update 0 in all 46 of seed 1, so two seeds
// again. Two copies of one build get three seeds: the seed picks the player's column from three and
// the side from two, and three seeds play every column.
const MUTATION_SEEDS = 2;
const AGREEMENT_SEEDS = 3;
const UNIT_SEEDS = 2;
const root = new URL('../../', import.meta.url).pathname;
const TRANSFORM = 'dist/units/enemies/reactions/transform.js';

function copyOfBuild(directory) {
  cpSync(join(root, 'dist'), join(directory, 'dist'), { recursive: true });
  cpSync(join(root, 'tests/adapters'), join(directory, 'tests/adapters'), { recursive: true });
}

function compare(oldBuild, newBuild, seeds, ...more) {
  return spawnSync(
    'node',
    [
      join(root, 'tools/gates/compare-builds.mjs'),
      oldBuild,
      newBuild,
      '--seeds',
      String(seeds),
      '--skip-spawns',
      ...more,
    ],
    { encoding: 'utf8' },
  );
}

/** Makes the actor go back to the previous artwork instead of the one before the transformation. */
function restoringThePreviousArtwork(directory) {
  const file = join(directory, TRANSFORM);
  const source = readFileSync(file, 'utf8');
  const pattern = /const untransformed = heldBefore\(unit\);/;

  assert.match(source, pattern, 'the transformation moved: update this test');
  writeFileSync(file, source.replace(pattern, "const untransformed = 'previous';"));
}

test('compare-builds finds no difference between two copies of one build', () => {
  const directory = mkdtempSync(join(tmpdir(), 'compare-builds-'));

  try {
    copyOfBuild(join(directory, 'old'));
    copyOfBuild(join(directory, 'new'));
    const result = compare(join(directory, 'old'), join(directory, 'new'), AGREEMENT_SEEDS);

    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /scenarios, 0 differ/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

for (const [name, mutate] of [
  ['the actor does not give back the artwork of a transformation', restoringThePreviousArtwork],
]) {
  test(`compare-builds turns red when ${name}`, () => {
    const directory = mkdtempSync(join(tmpdir(), 'compare-builds-'));

    try {
      copyOfBuild(join(directory, 'old'));
      copyOfBuild(join(directory, 'new'));
      mutate(join(directory, 'new'));
      const result = compare(join(directory, 'old'), join(directory, 'new'), MUTATION_SEEDS);

      assert.equal(result.status, 1, result.stdout + result.stderr);
      assert.doesNotMatch(result.stdout, /scenarios, 0 differ/);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
}

test('compare-builds divides a field of the new build by its --new-unit factor and still compares it', () => {
  const directory = mkdtempSync(join(tmpdir(), 'compare-builds-'));

  try {
    copyOfBuild(join(directory, 'old'));
    copyOfBuild(join(directory, 'new'));
    // Two copies of one build do not hold seen.projectedX twice as large, so the converted field differs.
    const result = compare(
      join(directory, 'old'),
      join(directory, 'new'),
      UNIT_SEEDS,
      '--new-unit',
      'seen.projectedX=2',
    );

    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /seen\.projectedX: /);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
