import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ORIGINAL_ENTRY_NAMES, writeOriginalEntry } from './replays/original-entry.mjs';

const tagged = JSON.parse(
  readFileSync(new URL('./fixtures/tag-entry-states.json', import.meta.url), 'utf8'),
);

function fakeOriginal() {
  const writes = [];
  const field = (name) => ({
    set value(value) {
      writes.push([name, value]);
    },
  });

  return {
    writes,
    state: {
      stageVariant: field('stageVariant'),
      stageProgress: field('stageProgress'),
      stageCompletionCountdown: field('stageCompletionCountdown'),
    },
    memory: {
      write8: (segment, address, value) => writes.push([segment, address, value]),
    },
  };
}

test('the original is given every name the tag hands over, at the place it keeps it', () => {
  const names = new Set(Object.values(tagged).flatMap((entry) => Object.keys(entry)));

  assert.deepEqual([...names].sort(), ORIGINAL_ENTRY_NAMES);
  const game = fakeOriginal();

  writeOriginalEntry(game, tagged['checkpoint-death']);
  assert.deepEqual(game.writes, [
    ['stageVariant', 4],
    ['stageProgress', 52],
    ['stageCompletionCountdown', 250],
    [0x1000, 0x7620, 2],
    [0x1000, 0x1028, 48],
    [0x1000, 0x1029, 52],
  ]);
});

test('an entry field the original has no place for is an error, not a dropped value', () => {
  assert.throws(
    () => writeOriginalEntry(fakeOriginal(), { variant: 4, completion: 250 }),
    /completion/,
  );
});
