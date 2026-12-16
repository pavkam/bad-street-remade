import { readFileSync } from 'node:fs';
import { replayInput, tapeInputOf } from './controller.mjs';
import { openingClearTapes } from './opening-clears.mjs';
import { scenarios } from './scenarios.mjs';
import { soundWatcher } from './sound-frames.mjs';

const karate = JSON.parse(
  readFileSync(new URL('../fixtures/karate-followup.json', import.meta.url), 'utf8'),
);

/** Every tape, by id, as the input a replay takes: the tag's 23 and the ones recorded later. */
export async function soundTapes() {
  const tapes = new Map();

  for (const scenario of [...scenarios, karate]) {
    tapes.set(scenario.id, await tapeInputOf(scenario));
  }

  for (const tape of openingClearTapes) {
    tapes.set(tape.id, { ...tape, finishSpawnSchedule: null });
  }

  return tapes;
}

/** The runs (as text) of a tape in one profile on the game, given the original's random draws as `drawRandom`. */
export async function replaySoundFrames(input, graphics, drawRandom) {
  const watcher = soundWatcher();

  await replayInput(
    input,
    graphics,
    drawRandom,
    () => {},
    watcher.inspectFrame,
    undefined,
    watcher.onBoundary,
  );

  return watcher.encoded();
}
