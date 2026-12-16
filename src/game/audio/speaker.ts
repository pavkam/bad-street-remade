import { AUDIBLE_FLOOR_HZ, pitchBand, sameNoteWithinBands } from './pc-speaker-model.js';
import type { VoiceSignal } from './part.js';

export interface GameSpeaker {
  playTone(frequencyHz: number): void;
  playNoise(durationMilliseconds: number): void;
  silence(): void;
}

/**
 * What a voice asks of the speaker. A slide sounds like many short notes: the speaker is asked again
 * each time the pitch moves into another band, once more to settle on its exact pitch, and while a
 * new note is held. Interruptions can occur between any two of these ticks. Both remembered values
 * are voice frequencies in Hz.
 */
export class VoiceEnvelope {
  private lastFrequencyHz = 0;
  private settledFrequencyHz = 0;
  offer(signal: VoiceSignal): number | null {
    const { frequencyHz } = signal;

    if (frequencyHz < AUDIBLE_FLOOR_HZ) {
      return null;
    }

    const enteredNewBand = pitchBand(frequencyHz) !== pitchBand(this.lastFrequencyHz);
    const needsAdjustment = !sameNoteWithinBands(frequencyHz, this.settledFrequencyHz);

    if (!enteredNewBand && !needsAdjustment && !signal.triggered) {
      return null;
    }

    this.lastFrequencyHz = frequencyHz;

    if (!enteredNewBand) {
      this.settledFrequencyHz = frequencyHz;

      if (!needsAdjustment) {
        signal.triggered = false;
      }
    }

    return frequencyHz;
  }
}
