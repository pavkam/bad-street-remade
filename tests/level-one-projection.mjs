/** Original continuation correspondence belongs only to verification, never to level execution. */
import { STAGE_STEPS } from '../.analysis/test-data-codecs/stage-programs.js';

const originalSteps = {
  'opening.first-enemy': 1,
  'opening.progress-50': 2,
  'opening.second-enemy': 3,
  'opening.progress-60': 4,
  'opening.third-enemy': 6,
  'opening.granny': 7,
  'opening.progress-70': 8,
  'opening.command-01': 11,
  'opening.progress-80': 12,
  'opening.command-02': 16,
  'opening.clear-mafioso': 17,
  'second.first-enemy': 20,
  'second.progress-90': 21,
  'second.mafioso-b': 23,
  'second.progress-100': 24,
  'second.granny-b': 26,
  'second.mafioso-a': 27,
  'second.bulldog': 28,
  'second.clear-bulldog': 29,
  'second.final-enemy': 31,
};

export function levelOneOriginalContinuation(level) {
  const label = level.currentLabel;
  const index =
    !label || label === 'initialize-player'
      ? level.encounter.finished
        ? 32
        : level.entryCheckpoint === 'opening'
          ? 1
          : 20
      : originalSteps[label];

  if (index === undefined) {
    throw new Error(`Missing original continuation evidence for ${label}`);
  }

  return STAGE_STEPS[index];
}
