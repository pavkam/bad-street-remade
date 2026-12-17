import type { Game } from '../game/game.js';
import type { GameBoundary, GameEnvironment } from '../game/index.js';
import { BrowserKeyboard } from '../keyboard/browser-keyboard.js';
import type { TestHost, TestHostOptions } from './index.js';
import { RecordingPresenter } from './recording-presenter.js';
import { RecordingSpeaker } from './recording-speaker.js';
import { ScriptedClock } from './scripted-clock.js';
import { StopRun } from './stop-run.js';

/**
 * A host for a game in Node: a scripted clock, a recording speaker and presenter, no random draws unless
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
  const keyboard = new BrowserKeyboard();
  const presenter = new RecordingPresenter(presentationBudget, keepPictures, onPicture);
  const environment: GameEnvironment = {
    randomInteger: () => 0,
    ...rest,
    clock,
    speaker,
    keyboard,
    present: (picture) => {
      presenter.present(picture);
    },
    waitMilliseconds: () => Promise.resolve(),
    yieldInput: () =>
      Promise.reject(new RangeError('The game asked for input outside the scenario')),
    ...(onBoundary && {
      onBoundary: (boundary: GameBoundary, game: Game) => {
        if (onBoundary(boundary, game) === true) {
          throw new StopRun();
        }
      },
    }),
  };

  return { environment, clock, speaker, keyboard, presenter };
}
