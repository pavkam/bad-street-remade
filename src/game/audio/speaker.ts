import { SPEAKER_VOLUME_DELAYS } from '../../data/sound-tables.js';
import { requiredAt } from '../encoding.js';
import {
  AUDIBLE_FLOOR_HZ,
  FREQUENCY_STEP_HZ,
  REFRESH_BAND_HZ,
  sameRefreshOffset,
} from './frequency.js';
import { NOISE_BURST_MILLISECONDS } from './impact-noise.js';
import type { GameComponents } from '../components.js';

export interface GameSpeaker {
  playTone(frequencyHz: number): void;
  playNoise(durationMilliseconds: number): void;
  silence(): void;
}

/** An excursion to another band, settling its exact frequency, and a held
 * onset each sustain one more refresh. Interruptions can occur between any
 * two of these ticks. Both remembered frequencies are real played tones. */
class VoiceEnvelope {
  frequencyHz = 0;
  settledFrequencyHz = 0;
  remainingTicks = 0;
  refresh(frequencyHz: number, triggered: boolean, sustainTicks: number): boolean {
    if (frequencyHz < AUDIBLE_FLOOR_HZ) {
      this.remainingTicks = 0;

      return false;
    }

    const crossedBand =
      Math.floor(frequencyHz / REFRESH_BAND_HZ) !== Math.floor(this.frequencyHz / REFRESH_BAND_HZ);
    const needsAdjustment = !sameRefreshOffset(frequencyHz, this.settledFrequencyHz);

    if (!crossedBand && !needsAdjustment && !triggered) {
      this.remainingTicks = 0;

      return false;
    }

    this.frequencyHz = frequencyHz;
    this.remainingTicks = sustainTicks;

    if (!crossedBand) {
      this.settledFrequencyHz = frequencyHz;
    }

    return !crossedBand && !needsAdjustment;
  }
}

export class SpeakerMixer {
  private readonly envelopes = [new VoiceEnvelope(), new VoiceEnvelope(), new VoiceEnvelope()];
  constructor(readonly game: GameComponents) {}
  playNoiseBurst(speaker: GameSpeaker): number {
    if (this.game.audio.soundEnabled === 0) {
      return 0;
    }

    speaker.playNoise(NOISE_BURST_MILLISECONDS);

    return NOISE_BURST_MILLISECONDS;
  }

  mixVirtualVoicesToSpeaker(speaker: GameSpeaker): {
    voice: number | null;
    frequencyHz: number | null;
  } {
    const audio = this.game.audio;

    for (const index of [0, 2] as const) {
      const source = requiredAt(audio.synthVoices, index);
      const consumed = requiredAt(this.envelopes, index).refresh(
        source.pitch * FREQUENCY_STEP_HZ,
        source.control % 2 === 1,
        requiredAt(SPEAKER_VOLUME_DELAYS, source.volume % 16),
      );

      if (consumed) {
        source.control -= source.control % 2;
      }
    }

    const previous = audio.speakerVoiceCursor;

    for (let distance = 1; distance <= this.envelopes.length; distance++) {
      const index = (previous + distance) % this.envelopes.length;
      const envelope = requiredAt(this.envelopes, index);

      if (envelope.remainingTicks > 0) {
        audio.speakerVoiceCursor = index;
        speaker.playTone(envelope.frequencyHz);

        for (const voice of this.envelopes) {
          voice.remainingTicks = Math.max(0, voice.remainingTicks - 1);
        }

        return { voice: index, frequencyHz: envelope.frequencyHz };
      }
    }

    speaker.silence();

    return { voice: null, frequencyHz: null };
  }
}
