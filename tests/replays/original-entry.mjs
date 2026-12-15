import assert from 'node:assert/strict';

// The one place that writes a tape's first entry into the ORIGINAL at its first stage.setup boundary
// (instruction 0x5b9). The recorders, the route search and the camera and cue checks used to repeat
// an `if (entry.x !== undefined)` per name, so a name they did not list was dropped without a word.
// Here every name an entry may carry is listed with where the original keeps it, and any other name
// is an error.
const DATA_SEGMENT = 0x1000;
const CHECKPOINT_ADDRESS = 0x7620;
const STAGE_DIGITS_ADDRESS = 0x1028;

const WRITERS = {
  variant: ({ state }, value) => {
    state.stageVariant.value = value;
  },
  progress: ({ state }, value) => {
    state.stageProgress.value = value;
  },
  completionCountdown: ({ state }, value) => {
    state.stageCompletionCountdown.value = value;
  },
  difficulty: ({ memory }, value) => {
    memory.write8(DATA_SEGMENT, CHECKPOINT_ADDRESS, value);
  },
  stageTens: ({ memory }, value) => {
    memory.write8(DATA_SEGMENT, STAGE_DIGITS_ADDRESS, value);
  },
  stageOnes: ({ memory }, value) => {
    memory.write8(DATA_SEGMENT, STAGE_DIGITS_ADDRESS + 1, value);
  },
};

export const ORIGINAL_ENTRY_NAMES = Object.keys(WRITERS).sort();

/** Writes every field of the entry into the original's `{ state, memory }`; an unknown name throws. */
export function writeOriginalEntry(game, entry) {
  for (const name of Object.keys(entry)) {
    assert.ok(name in WRITERS, `The original is given an entry field it has no place for: ${name}`);
  }

  for (const [name, write] of Object.entries(WRITERS)) {
    if (entry[name] !== undefined) {
      write(game, entry[name]);
    }
  }
}
