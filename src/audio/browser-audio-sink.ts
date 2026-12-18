import type { AudioSink, NoiseBurst } from './index.js';

/** The gain of the output, which the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.1;
/** Sound below this frequency is filtered out of the output. */
const HIGH_PASS_HERTZ = 80;

function ok(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

/**
 * The browser's sound: one square wave, and a noise that takes its place while it plays (mixed with the
 * tone it would sound brighter).
 */
export function browserAudioSink(): AudioSink {
  let context: AudioContext | undefined;
  let oscillator: OscillatorNode | undefined;
  let toneGain: GainNode | undefined;
  let outputGain: GainNode | undefined;
  let activeNoise: AudioBufferSourceNode | undefined;
  let tonePlays = false;

  /** Without browser audio the sink stays silent. */
  async function activate(): Promise<void> {
    ok(!context, 'Close the audio sink before activating it again');

    try {
      // Keep the context available for cleanup even if creating a node fails.
      context = new AudioContext();
      const tone = context.createOscillator();

      toneGain = context.createGain();
      outputGain = context.createGain();
      const highPass = context.createBiquadFilter();

      tone.type = 'square';
      toneGain.gain.value = 0;
      outputGain.gain.value = OUTPUT_VOLUME;
      highPass.type = 'highpass';
      highPass.frequency.value = HIGH_PASS_HERTZ;
      tone.connect(toneGain).connect(outputGain);
      outputGain.connect(highPass).connect(context.destination);
      tone.start();
      oscillator = tone;
      await context.resume();
    } catch (error) {
      console.warn('Browser audio activation unavailable', error);
      await close();
    }
  }

  async function close(): Promise<void> {
    const closing = context;

    activeNoise?.stop();
    activeNoise = undefined;
    oscillator?.stop();
    oscillator = undefined;
    toneGain = undefined;
    outputGain = undefined;
    context = undefined;
    tonePlays = false;

    try {
      await closing?.close();
    } catch (error) {
      // Cleanup must still restore the page when a browser has already closed audio.
      console.warn('Browser audio cleanup unavailable', error);
    }
  }

  function updateToneGain(): void {
    if (!context) {
      return;
    }

    ok(toneGain, 'An active audio sink needs a tone gain');
    toneGain.gain.setValueAtTime(tonePlays && !activeNoise ? 1 : 0, context.currentTime);
  }

  function playTone(frequencyHz: number): void {
    if (!context) {
      return;
    }

    ok(oscillator, 'An active audio sink needs an oscillator');
    oscillator.frequency.setValueAtTime(frequencyHz, context.currentTime);
    tonePlays = true;
    updateToneGain();
  }

  function silence(): void {
    tonePlays = false;
    updateToneGain();
  }

  function playNoise(noise: NoiseBurst): void {
    if (!context) {
      return;
    }

    ok(outputGain, 'An active audio sink needs an output gain');
    const length = Math.ceil((context.sampleRate * noise.milliseconds) / 1000);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const source = context.createBufferSource();

    fillWithPulses(buffer.getChannelData(0), noise);
    source.buffer = buffer;
    source.connect(outputGain);
    source.onended = () => {
      if (activeNoise === source) {
        activeNoise = undefined;
        updateToneGain();
      }
    };

    activeNoise?.stop();
    activeNoise = source;
    updateToneGain();
    source.start();
  }

  return { activate, close, playTone, playNoise, silence };
}

/**
 * Fills `samples` with pulses of irregular length, stretched together to fill it. They keep full strength to
 * the end: an early fade turns a rough impact into a short, bright click.
 */
function fillWithPulses(samples: Float32Array, noise: NoiseBurst): void {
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
