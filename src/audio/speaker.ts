import score from './compiled-score.js';

/** What the game asks of a speaker: one tone, or a burst of noise, or silence. */
export interface GameSpeaker {
  playTone(frequencyHz: number): void;
  playNoise(durationMilliseconds: number): void;
  silence(): void;
}

/** The gain of the one output the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.1;
/** Sound below this frequency is filtered out of the output. */
const HIGH_PASS_HERTZ = 80;

/** The speaker is silent below this many bands. */
const SILENT_BELOW_BANDS = 3;
/** A sweep wraps round after this many bands. */
const SWEEP_WRAPS_AT_BANDS = 256;

/** The impact sound: a rough burst of short pulses of the speaker's cone, not smooth noise. */
export const IMPACT_NOISE = {
  /** How long it lasts (measured on the original's recordings). */
  milliseconds: 80,
  /** How many irregular pulses make it up. */
  pulses: 75,
  /** The shortest and the longest a pulse can be, before the burst is stretched to its length. */
  shortestPulseMilliseconds: 0.05,
  longestPulseMilliseconds: 1.85,
} as const;

/**
 * The browser's speaker: one square-wave voice, plus an impact noise that replaces it while it
 * plays (one speaker produces both, and a simultaneously mixed tone would make the impact brighter).
 */
export class WebAudioSpeaker implements GameSpeaker {
  /*
   * What one hears of the PC speaker's pitch, as three rules the score and the effects are measured
   * against (the numbers are measured from the recorded scores):
   *
   *  - A tone below three pitch bands (about 47 Hz) is not heard: the speaker stays silent.
   *  - A slide or a vibrato sounds like many short notes: the tone is struck anew each time the pitch
   *    moves into another band of `pitchBandHz`, and pitches a whole number of bands apart sound alike.
   *  - A sweep wraps round at 256 bands, which is why a falling effect jumps back up an octave.
   *
   * `pitchBandHz` is a measured number: no whole-number division of a clock gives it to the bit. Every
   * pitch a voice sounds is a whole number of `frequencyUnitHz` of the compiled score.
   */

  /** The width of one band of pitches that sound as one note. */
  static readonly pitchBandHz = 15.650051197720618;
  /** The speaker is silent below this many hertz. */
  static readonly audibleFloorHz = SILENT_BELOW_BANDS * WebAudioSpeaker.pitchBandHz;

  /** A pitch moved by a sweep: wrapped into the sweep's range, on the grid every pitch sits on. */
  static sweepFrequency(hz: number): number {
    const period = SWEEP_WRAPS_AT_BANDS * WebAudioSpeaker.pitchBandHz;
    const folded = hz % period;
    const positive = folded < 0 ? folded + period : folded;

    // Snap glides approached from either direction to the same measured frequency.
    const snapped = Math.round(positive / score.frequencyUnitHz) * score.frequencyUnitHz;

    return snapped === period ? 0 : snapped;
  }

  /**
   * The band a pitch is in. The half-step margin keeps exact band edges on their upper side even when
   * floating-point division rounds just below the whole band number.
   */
  static pitchBand(hz: number): number {
    return Math.floor((hz + score.frequencyUnitHz / 2) / WebAudioSpeaker.pitchBandHz);
  }

  /** Whether two pitches are a whole number of bands apart, which one hears as the same note. */
  static sameNoteWithinBands(firstHz: number, secondHz: number): boolean {
    const bands = (firstHz - secondHz) / WebAudioSpeaker.pitchBandHz;

    return (
      Math.abs(bands - Math.round(bands)) <
      score.frequencyUnitHz / (2 * WebAudioSpeaker.pitchBandHz)
    );
  }

  private graph:
    | {
        readonly context: AudioContext;
        readonly oscillator: OscillatorNode;
        readonly toneGain: GainNode;
        readonly outputGain: GainNode;
      }
    | undefined;

  private noise: AudioBufferSourceNode | undefined;
  private toneRequested = false;

  /** Build the audio graph and resume it; without browser audio the speaker stays silent. */
  async activate(): Promise<void> {
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const toneGain = context.createGain();
      const outputGain = context.createGain();
      const coupling = context.createBiquadFilter();

      this.graph = { context, oscillator, toneGain, outputGain };
      oscillator.type = 'square';
      toneGain.gain.value = 0;
      outputGain.gain.value = OUTPUT_VOLUME;
      coupling.type = 'highpass';
      coupling.frequency.value = HIGH_PASS_HERTZ;
      oscillator.connect(toneGain).connect(outputGain);
      outputGain.connect(coupling).connect(context.destination);
      oscillator.start();
      await context.resume();
    } catch (error) {
      console.warn('Browser audio activation unavailable', error);
      await this.close();
    }
  }

  playTone(frequencyHz: number): void {
    const graph = this.graph;

    if (graph) {
      this.toneRequested = true;
      graph.oscillator.frequency.setValueAtTime(frequencyHz, graph.context.currentTime);
      graph.toneGain.gain.setValueAtTime(this.noise ? 0 : 1, graph.context.currentTime);
    }
  }

  silence(): void {
    this.toneRequested = false;
    this.graph?.toneGain.gain.setValueAtTime(0, this.graph.context.currentTime);
  }

  playNoise(durationMilliseconds: number): void {
    const graph = this.graph;

    if (!graph || durationMilliseconds <= 0) {
      return;
    }

    const { context, toneGain, outputGain } = graph;

    this.noise?.stop();
    const count = Math.ceil((context.sampleRate * durationMilliseconds) / 1000);
    const buffer = context.createBuffer(1, count, context.sampleRate);

    this.fillImpactNoise(buffer.getChannelData(0));

    const noise = context.createBufferSource();

    noise.buffer = buffer;
    noise.connect(outputGain);
    this.noise = noise;
    toneGain.gain.setValueAtTime(0, context.currentTime);
    noise.onended = () => {
      if (this.noise === noise) {
        this.noise = undefined;
        toneGain.gain.setValueAtTime(this.toneRequested ? 1 : 0, context.currentTime);
      }
    };

    noise.start();
  }

  /** Fill a Web Audio buffer with the impact's sustained, irregular pulse texture. */
  private fillImpactNoise(samples: Float32Array): void {
    const { pulses, shortestPulseMilliseconds, longestPulseMilliseconds } = IMPACT_NOISE;
    const durations = Array.from(
      { length: pulses },
      () =>
        shortestPulseMilliseconds +
        Math.random() * (longestPulseMilliseconds - shortestPulseMilliseconds),
    );
    const total = durations.reduce((sum, duration) => sum + duration, 0);
    let elapsed = 0;
    let start = 0;

    // Normalize to the requested duration. Keep full strength to the end: an early
    // fade turns the rough impact into a short, bright click.
    for (const duration of durations) {
      elapsed += duration;
      const end = Math.round((elapsed / total) * samples.length);
      const middle = Math.round((start + end) / 2);

      samples.fill(1, start, middle);
      samples.fill(-1, middle, end);
      start = end;
    }
  }

  /** Stop every sound and release the audio context. */
  async close(): Promise<void> {
    this.noise?.stop();
    this.noise = undefined;
    this.graph?.oscillator.stop();
    const context = this.graph?.context;

    this.graph = undefined;
    this.toneRequested = false;

    try {
      await context?.close();
    } catch (error) {
      // Cleanup must still restore the page when a browser has already closed audio.
      console.warn('Browser audio cleanup unavailable', error);
    }
  }
}
