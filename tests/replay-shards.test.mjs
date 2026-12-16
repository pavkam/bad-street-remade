import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

// The gameplay replays are split over files so that node --test runs them in parallel, and
// `npm run verify` runs every file that matches tests/*.test.mjs. A shard missing from the files, or
// two files with the same shard, would leave replays out without a word: the files of a suite
// together must name every shard of its one count, once.
const SUITES = [
  { directory: 'tests', pattern: /^gameplay-rules-\d+\.test\.mjs$/, what: 'the rules check' },
  {
    directory: 'tests/pictures',
    pattern: /^gameplay-pictures-\d+\.test\.mjs$/,
    what: 'the picture comparison',
  },
];

for (const { directory, pattern, what } of SUITES) {
  test(`the files of ${what} are every shard of its replays, once`, () => {
    const shards = readdirSync(directory)
      .filter((name) => pattern.test(name))
      .map((name) =>
        readFileSync(`${directory}/${name}`, 'utf8').match(/defineGameplayReplays\((\d+), (\d+)/),
      );

    assert.ok(shards.length > 0, 'there are shard files');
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
}
