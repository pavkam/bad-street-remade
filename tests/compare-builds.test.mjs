import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

// tools/compare-builds.mjs is only worth trusting if it turns red when a build changes what the actors
// do. Two builds are made from this one (a copy of dist and the stage adapter) and one of them is
// mutated where the actors save and restore the artwork of a transformed actor, a step the recorded
// replays and the hand-written pins do not reach.
const root = new URL('../', import.meta.url).pathname;
const TRANSFORM = 'dist/game/actors/combat/transform.js';

function copyOfBuild(directory) {
  cpSync(join(root, 'dist'), join(directory, 'dist'), { recursive: true });
  cpSync(join(root, 'tests/adapters'), join(directory, 'tests/adapters'), { recursive: true });
}

function compare(oldBuild, newBuild, ...more) {
  return spawnSync(
    'node',
    [
      join(root, 'tools/compare-builds.mjs'),
      oldBuild,
      newBuild,
      '--seeds',
      '10',
      '--skip-spawns',
      ...more,
    ],
    { encoding: 'utf8' },
  );
}

/** Makes the actor go back to the previous artwork instead of the one before the transformation. */
function restoringThePreviousArtwork(directory) {
  const file = join(directory, 'dist/game/actors/shared/combat-moves.js');
  const source = readFileSync(file, 'utf8');
  const pattern = /(restoreTransformedAsset: \{\s*restoreVariant: )'untransformed'/;

  assert.match(source, pattern, 'the restore of a transformation moved: update this test');
  writeFileSync(file, source.replace(pattern, "$1'previous'"));
}

/** Comment out the line of the transform moves that matches `pattern`. */
function withoutLine(directory, pattern) {
  const file = join(directory, TRANSFORM);
  const lines = readFileSync(file, 'utf8').split('\n');
  const index = lines.findIndex((line) => pattern.test(line));

  assert.ok(index >= 0, `${String(pattern)} is no longer in ${TRANSFORM}: update this test`);
  lines[index] = `// ${lines[index]}`;
  writeFileSync(file, lines.join('\n'));
}

test('compare-builds finds no difference between two copies of one build', () => {
  const directory = mkdtempSync(join(tmpdir(), 'compare-builds-'));

  try {
    copyOfBuild(join(directory, 'old'));
    copyOfBuild(join(directory, 'new'));
    const result = compare(join(directory, 'old'), join(directory, 'new'));

    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /scenarios, 0 differ/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

for (const [name, mutate] of [
  ['the actor does not give back the artwork of a transformation', restoringThePreviousArtwork],
  [
    'the actor does not keep the artwork it had before a transformation',
    (directory) => withoutLine(directory, /untransformedArtwork = actor\.state\.previousArtwork/),
  ],
]) {
  test(`compare-builds turns red when ${name}`, () => {
    const directory = mkdtempSync(join(tmpdir(), 'compare-builds-'));

    try {
      copyOfBuild(join(directory, 'old'));
      copyOfBuild(join(directory, 'new'));
      mutate(join(directory, 'new'));
      const result = compare(join(directory, 'old'), join(directory, 'new'));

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
    // Two copies of one build do not hold projectedX twice as large, so the converted field differs.
    const result = compare(
      join(directory, 'old'),
      join(directory, 'new'),
      '--new-unit',
      'projectedX=2',
    );

    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /projectedX: /);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
