import { AUDIBLE_FLOOR_HZ, refreshBand, sameRefreshOffset } from './pc-speaker-model.js';
import type { VoiceSignal } from './part.js';

export interface GameSpeaker {
  playTone(frequencyHz: number): void;
  playNoise(durationMilliseconds: number): void;
  silence(): void;
}

/** An excursion to another band, settling its exact frequency, and a held
 * onset each sustain one more refresh. Interruptions can occur between any
 * two of these ticks. Both remembered values are voice frequencies in Hz. */
export class VoiceEnvelope {
  private lastFrequencyHz = 0;
  private settledFrequencyHz = 0;
  offer(signal: VoiceSignal): number | null {
    const { frequencyHz } = signal;

    if (frequencyHz < AUDIBLE_FLOOR_HZ) {
      return null;
    }

    const crossedBand = refreshBand(frequencyHz) !== refreshBand(this.lastFrequencyHz);
    const needsAdjustment = !sameRefreshOffset(frequencyHz, this.settledFrequencyHz);

    if (!crossedBand && !needsAdjustment && !signal.triggered) {
      return null;
    }

    this.lastFrequencyHz = frequencyHz;

    if (!crossedBand) {
      this.settledFrequencyHz = frequencyHz;

      if (!needsAdjustment) {
        signal.triggered = false;
      }
    }

    return frequencyHz;
  }
}
