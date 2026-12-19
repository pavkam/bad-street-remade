import type { AudioSink, NoiseBurst } from '../audio/index.js';
import type { ScriptedClock } from './scripted-clock.js';
import type { SpeakerRequest } from './index.js';

/** A speaker that makes no sound and keeps what it was asked, in order. */
export class RecordingSpeaker implements AudioSink {
  readonly requests: SpeakerRequest[] = [];

  constructor(
    private readonly clock: Pick<ScriptedClock, 'readTick'>,
    private readonly onNoise?: (milliseconds: number) => void,
  ) {}

  activate(): Promise<void> {
    return Promise.resolve();
  }

  close(): Promise<void> {
    return Promise.resolve();
  }

  playTones(frequenciesHz: readonly number[]): void {
    this.requests.push({
      tick: this.clock.readTick(),
      kind: 'tones',
      frequenciesHz: [...frequenciesHz],
    });
  }

  playNoise({ milliseconds }: NoiseBurst): void {
    this.requests.push({ tick: this.clock.readTick(), kind: 'noise', milliseconds });
    this.onNoise?.(milliseconds);
  }

  silence(): void {
    this.requests.push({ tick: this.clock.readTick(), kind: 'silence' });
  }
}
