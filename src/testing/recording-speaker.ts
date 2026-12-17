import type { Noise, SoundOutput } from '../audio/index.js';
import type { GameClock } from '../game/index.js';
import type { SpeakerRequest } from './index.js';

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
