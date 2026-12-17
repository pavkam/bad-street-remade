import type { GameSpeaker } from './speaker.js';

/** The gain of the one output the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.1;
/** Sound below this frequency is filtered out of the output. */
const HIGH_PASS_HERTZ = 80;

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

/** The nodes of one running audio graph: a square-wave tone and noise bursts through one output. */
interface AudioGraph {
  readonly context: AudioContext;
  readonly oscillator: OscillatorNode;
  readonly toneGain: GainNode;
  readonly outputGain: GainNode;
}

/**
 * The browser's speaker: one square-wave voice, plus an impact noise that replaces it while it
 * plays (one speaker produces both, and a simultaneously mixed tone would make the impact brighter).
 */
export class WebAudioSpeaker implements GameSpeaker {
  private graph: AudioGraph | undefined;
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
