import { SPEAKER_VOLUME_DELAYS } from '../../data/sound-tables.js';
import { LOW_NIBBLE_MASK, requiredAt } from '../encoding.js';
import {
  frequencyForPitch,
  MIN_AUDIBLE_PITCH,
  NOISE_BURST_MILLISECONDS,
  PITCH_COMPONENT_RANGE,
} from './tuning.js';
import type { GameComponents } from '../components.js';

/** Audio requests describe sound; the browser owns how it is produced. */
export interface GameSpeaker {
  playTone(frequencyHz: number): void;
  playNoise(durationMilliseconds: number): void;
  silence(): void;
}
export enum VoiceControl {
  Retrigger = 1,
}

/** Mix the soundtrack's voices into a sequence of audible tones. */
export class SpeakerMixer {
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
    const { voices, synthVoices } = this.game.audio;
    const sourceVoices = [0, 2] as const;

    for (const index of sourceVoices) {
      const synthesized = requiredAt(synthVoices, index);
      const voice = requiredAt(voices, index);
      const retrigger = (synthesized.control & VoiceControl.Retrigger) !== 0;
      const pitch = synthesized.pitch;
      const pitchRange = Math.floor(pitch / PITCH_COMPONENT_RANGE);
      const previousRange = Math.floor(voice.cachedPitch / PITCH_COMPONENT_RANGE);

      if (pitch < MIN_AUDIBLE_PITCH || (!retrigger && pitch === voice.cachedPitch)) {
        voice.countdown = 0;
        continue;
      }

      // A coarse change, a fine change and a held trigger are separate refreshes.
      // Acknowledging all three together clips the tail and changes which voice wins.
      if (pitchRange !== previousRange) {
        voice.cachedPitch =
          pitchRange * PITCH_COMPONENT_RANGE + (voice.cachedPitch % PITCH_COMPONENT_RANGE);
      } else if (pitch !== voice.cachedPitch) {
        voice.cachedPitch = pitch;
      } else {
        synthesized.control &= ~VoiceControl.Retrigger;
      }

      voice.frequencyHz = frequencyForPitch(pitch);
      voice.countdown = requiredAt(SPEAKER_VOLUME_DELAYS, synthesized.volume & LOW_NIBBLE_MASK);
    }

    const previous = this.game.audio.speakerVoiceCursor;

    for (let offset = 1; offset <= voices.length; offset++) {
      const index = (previous + offset) % voices.length;
      const voice = requiredAt(voices, index);

      if (voice.countdown === 0) {
        continue;
      }

      this.game.audio.speakerVoiceCursor = index;
      speaker.playTone(voice.frequencyHz);

      for (const pending of voices) {
        pending.countdown = Math.max(0, pending.countdown - 1);
      }

      return { voice: index, frequencyHz: voice.frequencyHz };
    }

    speaker.silence();

    return { voice: null, frequencyHz: null };
  }
}
