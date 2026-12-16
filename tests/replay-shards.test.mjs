import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

// The gameplay replays are split over files so that node --test runs them in parallel, and
// `npm run verify` runs every file that matches tests/*.test.mjs. A shard missing from the files, or
// two files with the same shard, would leave replays out of verify without a word: the files
// together must name every shard of the one count, once.
test('the replay files together are every shard of the replays, once', () => {
  const shards = readdirSync(new URL('./', import.meta.url))
    .filter((name) => /^gameplay-replays(-\d+)?\.test\.mjs$/.test(name))
    .map((name) =>
      readFileSync(new URL(name, import.meta.url), 'utf8').match(
        /defineGameplayReplays\((\d+), (\d+)\)/,
      ),
    );

  assert.ok(
    shards.every((match) => match !== null),
    'each file defines one shard',
  );

  const count = Number(shards[0][2]);

  assert.ok(
    shards.every((match) => Number(match[2]) === count),
    'every file counts the same',
  );
  assert.deepEqual(
    shards.map((match) => Number(match[1])).sort((a, b) => a - b),
    Array.from({ length: count }, (_, shard) => shard),
  );
});
