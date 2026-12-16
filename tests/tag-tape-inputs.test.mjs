import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { soundTapes } from './replays/sound-tapes.mjs';

// The candidate replays (the rules check, the picture comparison) play the game's own definitions of
// every tape. The tag's replays played its definitions (tools/reference/record-tag-tape-inputs.mjs recorded them
// from the tag): the menu keys, the key edges, the first entry and the length of each tape, and how many
// random requests it makes. They must be the same, or the tapes are not those the original played.
const recorded = JSON.parse(
  readFileSync(new URL('./fixtures/tag-tape-inputs.json', import.meta.url), 'utf8'),
);
const random = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url), 'utf8'));
const tapes = await soundTapes();

/** What the tag's definition of a tape holds; the game's own adds what it tests with (the ending). */
function tagFields({
  id,
  name,
  level,
  checkpoint,
  frames,
  menuKeys,
  firstEntry,
  inputs,
  finishSpawnSchedule,
}) {
  return { id, name, level, checkpoint, frames, menuKeys, firstEntry, inputs, finishSpawnSchedule };
}

test('the game plays the tapes of the tag, and no other', () => {
  assert.deepEqual([...tapes.keys()].sort(), Object.keys(recorded).sort());
});

for (const [id, input] of tapes) {
  test(`tape ${id}: input and random requests are the tag's`, () => {
    assert.deepEqual(tagFields(input), recorded[id].input);
    assert.equal(random[id].length, recorded[id].randomRequests);
  });
}
