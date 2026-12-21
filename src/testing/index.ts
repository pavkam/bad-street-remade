/*
 * What a test or a tool puts in the place of a game's host (`testHost`, test-host.ts): a clock it moves, a
 * speaker that writes down what it is asked, a renderer that counts or keeps the pictures, and the observer
 * of the loop's boundaries. Nothing in the shipped page imports this folder.
 */
import type { Game, GameBoundary, GameOptions } from '../game/index.js';
import type { Image } from '../rendering/index.js';
import type { RecordingRenderer } from './recording-renderer.js';
import type { RecordingSpeaker } from './recording-speaker.js';
import type { ScriptedClock } from './scripted-clock.js';

/** One request the game made of the speaker, with the tick it was made on. */
export type SpeakerRequest =
  | { readonly tick: number; readonly kind: 'tones'; readonly frequenciesHz: readonly number[] }
  | { readonly tick: number; readonly kind: 'noise'; readonly milliseconds: number }
  | { readonly tick: number; readonly kind: 'silence' };

/** What `testHost` is told: the game's options, and what to watch and steer. */
export interface TestHostOptions extends Pick<
  GameOptions,
  'streets' | 'nextStreetIndex' | 'families' | 'randomInteger' | 'chatterInteger'
> {
  /** The most pictures the game may show (3000). */
  readonly presentationBudget?: number;
  /** Keep a copy of every picture shown (`renderer.pictures`). */
  readonly keepPictures?: boolean;
  /** Called with each picture as it is shown. */
  readonly onPicture?: (picture: Image) => void;
  /** Called as the game starts to wait for a tick: see `ScriptedClock`. */
  readonly onWait?: (tick: number) => void;
  /** Called with the length of each burst of noise the speaker is asked for. */
  readonly onNoise?: (milliseconds: number) => void;
  /** Called at each point of the loop named by `GameBoundary`; return true to stop the run there (see `StopRun`). */
  readonly onBoundary?: (boundary: GameBoundary, game: Game) => boolean | undefined;
}

/** Pass these options straight to game() and inspect the recordings afterwards. */
export interface TestHost extends GameOptions {
  readonly clock: ScriptedClock;
  readonly speaker: RecordingSpeaker;
  readonly renderer: RecordingRenderer;
}
