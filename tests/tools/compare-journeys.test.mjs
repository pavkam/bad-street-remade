import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

// This seed navigates the title menu to Quit and confirms. Reaching the end of
// the game is a legitimate result even though the input stream has more keys.
test('matching lobby quits finish a random comparison after comparing every picture', () => {
  const result = spawnSync(
    process.execPath,
    [
      'tools/gates/compare-journeys.mjs',
      '.',
      '.',
      '--random',
      '50',
      '--only',
      'random keys 49',
      '--jobs',
      '1',
    ],
    { encoding: 'utf8' },
  );

  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(result.stderr, /random keys 49: [1-9]\d* presents, 0 differ, both quit at the menu/);
  assert.match(result.stdout, /1 journeys, [1-9]\d* presents, 0 differ/);
});
