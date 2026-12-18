import type { Noise, SoundOutput } from './index.js';

/** The gain of the output, which the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.1;
/** Sound below this frequency is filtered out of the output. */
const HIGH_PASS_HERTZ = 80;

interface Graph {
  readonly context: AudioContext;
  readonly oscillator: OscillatorNode;
  readonly toneGain: GainNode;
  readonly outputGain: GainNode;
}

export interface BrowserOutput extends SoundOutput {
  activate(): Promise<void>;
  close(): Promise<void>;
}

interface Playback extends BrowserOutput {
  graph: Graph | undefined;
  noise: AudioBufferSourceNode | undefined;
  tonePlays: boolean;
  updateToneGain(): void;
}

/**
 * The browser's sound: one square wave, and a noise that takes its place while it plays (mixed with the
 * tone it would sound brighter).
 */
export function browserOutput(): BrowserOutput {
  const output: Playback = {
    graph: undefined,
    noise: undefined,
    tonePlays: false,

    /** Build the audio graph and resume it; without browser audio the output stays silent. */
    async activate(): Promise<void> {
      try {
        const context = new AudioContext();
        const oscillator = context.createOscillator();
        const toneGain = context.createGain();
        const outputGain = context.createGain();
        const highPass = context.createBiquadFilter();

        this.graph = { context, oscillator, toneGain, outputGain };
        oscillator.type = 'square';
        toneGain.gain.value = 0;
        outputGain.gain.value = OUTPUT_VOLUME;
        highPass.type = 'highpass';
        highPass.frequency.value = HIGH_PASS_HERTZ;
        oscillator.connect(toneGain).connect(outputGain);
        outputGain.connect(highPass).connect(context.destination);
        oscillator.start();
        await context.resume();
      } catch (error) {
        console.warn('Browser audio activation unavailable', error);
        await this.close();
      }
    },

    playTone(frequencyHz: number): void {
      const { graph } = this;

      if (graph) {
        graph.oscillator.frequency.setValueAtTime(frequencyHz, graph.context.currentTime);
        this.tonePlays = true;
        this.updateToneGain();
      }
    },

    silence(): void {
      this.tonePlays = false;
      this.updateToneGain();
    },

    playNoise(noise: Noise): void {
      if (!this.graph) {
        return;
      }

      const { context, outputGain } = this.graph;
      const length = Math.ceil((context.sampleRate * noise.milliseconds) / 1000);
      const buffer = context.createBuffer(1, length, context.sampleRate);
      const source = context.createBufferSource();

      fillWithPulses(buffer.getChannelData(0), noise);
      source.buffer = buffer;
      source.connect(outputGain);
      source.onended = () => {
        if (this.noise === source) {
          this.noise = undefined;
          this.updateToneGain();
        }
      };

      this.noise?.stop();
      this.noise = source;
      this.updateToneGain();
      source.start();
    },

    /** Stop every sound and release the audio context. */
    async close(): Promise<void> {
      const { graph } = this;

      this.noise?.stop();
      this.noise = undefined;
      graph?.oscillator.stop();
      this.graph = undefined;
      this.tonePlays = false;

      try {
        await graph?.context.close();
      } catch (error) {
        // Cleanup must still restore the page when a browser has already closed audio.
        console.warn('Browser audio cleanup unavailable', error);
      }
    },

    updateToneGain(): void {
      const { graph } = this;

      graph?.toneGain.gain.setValueAtTime(
        this.tonePlays && !this.noise ? 1 : 0,
        graph.context.currentTime,
      );
    },
  };

  return output;
}

/**
 * Fills `samples` with pulses of irregular length, stretched together to fill it. They keep full strength to
 * the end: an early fade turns a rough impact into a short, bright click.
 */
function fillWithPulses(samples: Float32Array, noise: Noise): void {
  const { pulses, shortestPulseMilliseconds, longestPulseMilliseconds } = noise;
  const lengths = Array.from(
    { length: pulses },
    () =>
      shortestPulseMilliseconds +
      Math.random() * (longestPulseMilliseconds - shortestPulseMilliseconds),
  );
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let elapsed = 0;
  let start = 0;

  for (const length of lengths) {
    elapsed += length;
    const end = Math.round((elapsed / total) * samples.length);
    const middle = Math.round((start + end) / 2);

    samples.fill(1, start, middle);
    samples.fill(-1, middle, end);
    start = end;
  }
}
