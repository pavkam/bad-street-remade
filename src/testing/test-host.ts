import type { TestHost, TestHostOptions } from './index.js';
import { RecordingRenderer } from './recording-renderer.js';
import { RecordingSpeaker } from './recording-speaker.js';
import { ScriptedClock } from './scripted-clock.js';
import { StopRun } from './stop-run.js';

/**
 * A host for a game in Node: a scripted clock, a recording speaker and renderer, no random draws unless
 * `randomInteger` says so, no waiting in milliseconds and no input to wait for.
 */
export function testHost(options: TestHostOptions = {}): TestHost {
  const {
    presentationBudget = 3000,
    keepPictures,
    onPicture,
    onWait,
    onNoise,
    onBoundary,
    ...rest
  } = options;
  const clock = new ScriptedClock(0, onWait);
  const speaker = new RecordingSpeaker(clock, onNoise);
  const renderer = new RecordingRenderer(presentationBudget, keepPictures, onPicture);

  return {
    randomInteger: () => 0,
    ...rest,
    clock,
    speaker,
    renderer,
    ...(onBoundary && {
      onBoundary(boundary, game) {
        if (onBoundary(boundary, game) === true) {
          throw new StopRun();
        }
      },
    }),
  };
}
