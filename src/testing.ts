/*
 * What a test or a tool puts in the place of a game's host: a clock it moves, a speaker that writes down
 * what it is asked, a keyboard it types on, a presenter that counts or keeps the pictures, and the observer
 * of the loop's boundaries. Nothing in the shipped page imports this file.
 */
import type { Noise, SoundOutput } from './audio/index.js';
import { BrowserKeyboard } from './keyboard/browser-keyboard.js';
import type { KeySource } from './keyboard/index.js';
import type { Picture } from './rendering/index.js';
import type { Game, GameBoundary, GameEnvironment, GameOptions } from './game.js';
import type { GameClock } from './utils.js';

/** A clock that moves only when the game waits for it: each wait is one tick later. */
export class ScriptedClock implements GameClock {
  /** Called as the game starts to wait, with the tick it waits on: a test presses keys or stops there. */
  constructor(
    public tick = 0,
    private readonly onWait?: (tick: number) => void,
  ) {}

  readTick(): number {
    return this.tick;
  }

  waitForNextTick(previous: number): Promise<number> {
    if (previous !== this.tick) {
      throw new RangeError(
        `The game waited on tick ${String(previous)} at tick ${String(this.tick)}`,
      );
    }

    this.onWait?.(this.tick);

    return Promise.resolve(++this.tick);
  }
}

/** One request the game made of the speaker, with the tick it was made on. */
export type SpeakerRequest =
  | { readonly tick: number; readonly kind: 'tone'; readonly frequencyHz: number }
  | { readonly tick: number; readonly kind: 'noise'; readonly milliseconds: number }
  | { readonly tick: number; readonly kind: 'silence' };

/** A speaker that makes no sound and keeps what it was asked, in order. */
export class RecordingSpeaker implements SoundOutput {
  readonly requests: SpeakerRequest[] = [];

  constructor(
    private readonly clock: GameClock,
    private readonly onNoise?: (milliseconds: number) => void,
  ) {}

  playTone(frequencyHz: number): void {
    this.requests.push({ tick: this.clock.readTick(), kind: 'tone', frequencyHz });
  }

  playNoise({ milliseconds }: Noise): void {
    this.requests.push({ tick: this.clock.readTick(), kind: 'noise', milliseconds });
    this.onNoise?.(milliseconds);
  }

  silence(): void {
    this.requests.push({ tick: this.clock.readTick(), kind: 'silence' });
  }
}

/**
 * A presenter that counts the pictures it is shown and refuses more than `budget`, so a game that
 * never reaches what a test waits for ends with an error. It keeps a copy of each picture when asked
 * (the game draws every frame into one picture, so a reference would only show the last).
 */
export class RecordingPresenter {
  readonly pictures: Picture[] = [];
  presented = 0;

  constructor(
    private readonly budget: number,
    private readonly keep = false,
    private readonly onPicture?: (picture: Picture) => void,
  ) {}

  present(picture: Picture): void {
    if (++this.presented > this.budget) {
      throw new RangeError(`The game showed more than ${String(this.budget)} pictures`);
    }

    if (this.keep) {
      this.pictures.push({ ...picture, pixels: picture.pixels.slice() });
    }

    this.onPicture?.(picture);
  }
}

/** What `testHost` is told: the game's options, and what to watch and steer. */
export interface TestHostOptions extends Omit<GameOptions, 'artwork'> {
  /** The most pictures the game may show (3000). */
  readonly presentationBudget?: number;
  /** Keep a copy of every picture shown (`presenter.pictures`). */
  readonly keepPictures?: boolean;
  /** Called with each picture as it is shown. */
  readonly onPicture?: (picture: Picture) => void;
  /** Called as the game starts to wait for a tick: see `ScriptedClock`. */
  readonly onWait?: (tick: number) => void;
  /** Called with the length of each burst of noise the speaker is asked for. */
  readonly onNoise?: (milliseconds: number) => void;
  /** Called at each point of the loop named by `GameBoundary`; return true to stop the run there (see `StopRun`). */
  readonly onBoundary?: (boundary: GameBoundary, game: Game) => boolean | undefined;
}

/** Thrown by a host to end a run its test has seen enough of; `Game.run` rejects with it. */
export class StopRun extends Error {
  constructor() {
    super('The test stopped the run');
  }
}

/** A game's host as a test sees it: the environment to give a game, and the parts to read afterwards. */
export interface TestHost {
  readonly environment: GameEnvironment;
  readonly clock: ScriptedClock;
  readonly speaker: RecordingSpeaker;
  /** Where the test presses and releases the game's keys. */
  readonly keyboard: KeySource;
  readonly presenter: RecordingPresenter;
}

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
