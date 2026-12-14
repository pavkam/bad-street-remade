// Stands in for the tag's tests/replays/scenarios.mjs inside the tag's frozen native controller.
// The controller only reads entryState from it. Tapes recorded in the candidate carry their
// first-entry fields in firstEntry; the tagged tapes keep the tagged function.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { workerData } from 'node:worker_threads';

const tagged = await import(
  pathToFileURL(join(workerData.root, 'tests/replays/scenarios.mjs')).href
);

export const scenarios = tagged.scenarios;
export function entryState(scenario) {
  return scenario.firstEntry ?? tagged.entryState(scenario);
}
