import { requiredAt } from '../encoding.js';
import { AUDIBLE_FLOOR_HZ, refreshBand, sameRefreshOffset } from './frequency.js';
import { NOISE_BURST_MILLISECONDS } from './impact-noise.js';
import type { VoiceSignal } from './part.js';
import type { ScorePlayer } from './score-player.js';

export interface GameSpeaker {
  playTone(frequencyHz: number): void;
  playNoise(durationMilliseconds: number): void;
  silence(): void;
}

/** An excursion to another band, settling its exact frequency, and a held
 * onset each sustain one more refresh. Interruptions can occur between any
 * two of these ticks. Both remembered values are voice frequencies in Hz. */
class VoiceEnvelope {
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

/** The speaker alternates between the music's outer voices; the inner voice never drives it. */
const OUTER_VOICES = { first: 0, last: 2 } as const;

/** What the speaker mixer reads of the game: the score player's voices and sound switch. */
export interface SpeakerMixerContext {
  readonly audio: Pick<ScorePlayer, 'soundEnabled' | 'signals' | 'speakerVoiceCursor'>;
}

export class SpeakerMixer {
  private readonly first = new VoiceEnvelope();
  private readonly last = new VoiceEnvelope();
  constructor(private readonly game: SpeakerMixerContext) {}
  playNoiseBurst(speaker: GameSpeaker): number {
    if (!this.game.audio.soundEnabled) {
      return 0;
    }

    speaker.playNoise(NOISE_BURST_MILLISECONDS);

    return NOISE_BURST_MILLISECONDS;
  }

  renderTick(speaker: GameSpeaker): { voice: number | null; frequencyHz: number | null } {
    const audio = this.game.audio;
    // The inner part advances in the score but never drives a speaker refresh.
    // Both outer envelopes refresh before the alternating choice is made.
    const firstHz = this.first.offer(requiredAt(audio.signals, OUTER_VOICES.first));
    const lastHz = this.last.offer(requiredAt(audio.signals, OUTER_VOICES.last));
    const useLast =
      lastHz !== null && (firstHz === null || audio.speakerVoiceCursor === OUTER_VOICES.first);
    const frequencyHz = useLast ? lastHz : firstHz;

    if (frequencyHz === null) {
      speaker.silence();

      return { voice: null, frequencyHz: null };
    }

    audio.speakerVoiceCursor = useLast ? OUTER_VOICES.last : OUTER_VOICES.first;
    speaker.playTone(frequencyHz);

    return { voice: audio.speakerVoiceCursor, frequencyHz };
  }
}
