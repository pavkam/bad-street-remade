/** Offline original continuation correspondence; never imported by production. */
import { readFileSync } from 'node:fs';
import { STAGE_STEPS } from '../.analysis/test-data-codecs/stage-programs.js';
import { levelOneOriginalContinuation } from './level-one-projection.mjs';

const continuations = JSON.parse(readFileSync('tests/fixtures/level-continuations.json'));

export function levelOriginalContinuation(level) {
  if (level.definition.id === 1) {
    return levelOneOriginalContinuation(level);
  }

  const evidence = continuations[level.definition.id];
  const label = level.currentLabel;
  const index =
    !label || label === 'initialize-player'
      ? level.encounter.finished
        ? evidence.finish
        : evidence.entry[level.entryCheckpoint]
      : evidence.labels[label];

  if (index === undefined) {
    throw new Error(`Missing original continuation for level ${level.definition.id}: ${label}`);
  }

  return STAGE_STEPS[index];
}
