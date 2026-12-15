import assert from 'node:assert/strict';
import { ORIGINAL_ENTRY_NAMES } from './original-entry.mjs';

// What a tape hands the candidate: the reference tools write these keys (tools/reference/replay-contract.mjs)
// and the controller replays them (tests/replays/controller.mjs). Both sides check the same list, so a
// key renamed or dropped on one side fails when the tape is loaded, not as a different replay.
export const TAPE_INPUT_KEYS = [
  'checkpoint',
  'finishSpawnSchedule',
  'firstEntry',
  'frames',
  'id',
  'inputs',
  'level',
  'menuKeys',
  'name',
];

/** The tape has every key of TAPE_INPUT_KEYS (and, if exact, no other) and a first entry of known names. */
export function assertTapeInput(input, { exact }) {
  const where = `Tape ${input.id}`;

  for (const key of TAPE_INPUT_KEYS) {
    assert.ok(key in input, `${where}: missing key ${key}`);
  }

  if (exact) {
    for (const key of Object.keys(input)) {
      assert.ok(TAPE_INPUT_KEYS.includes(key), `${where}: unknown key ${key}`);
    }
  }

  for (const name of Object.keys(input.firstEntry ?? {})) {
    assert.ok(ORIGINAL_ENTRY_NAMES.includes(name), `${where}: unknown first-entry name ${name}`);
  }
}
