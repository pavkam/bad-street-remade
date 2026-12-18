import { ok } from '../utils.js';
import { validateFrequencies, validateNoise } from './validation.js';
import type { AudioSink, NoiseBurst } from './index.js';

/** The gain of the output, which the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.1;
/** The high-pass filter attenuates lower frequencies. */
const HIGH_PASS_HERTZ = 80;
/** Web Audio takes an unsigned 32-bit sample count. */
const MAX_BUFFER_SAMPLES = 0xffff_ffff;

/**
 * Play each part through its own square-wave oscillator. Impact noise temporarily mutes the mix.
 * Call `activate()` to open the Web Audio context and `close()` to release it.
 */
export function browserAudioSink(): AudioSink & {
  activate(): Promise<void>;
  close(): Promise<void>;
} {
  let context: AudioContext | undefined;
  const tones: { oscillator: OscillatorNode; gain: GainNode }[] = [];
  let toneGain: GainNode | undefined;
  let outputGain: GainNode | undefined;
  let activeNoise: AudioBufferSourceNode | undefined;
  let tonePlays = false;

  /** Without browser audio the sink stays silent. */
  async function activate(): Promise<void> {
    if (context) {
      throw new Error('Close the audio sink before activating it again');
    }

    try {
      // Keep the context available for cleanup even if creating a node fails.
      context = new AudioContext();

      toneGain = context.createGain();
      outputGain = context.createGain();
      const highPass = context.createBiquadFilter();

      toneGain.gain.value = 0;
      outputGain.gain.value = OUTPUT_VOLUME;
      highPass.type = 'highpass';
      highPass.frequency.value = HIGH_PASS_HERTZ;
      toneGain.connect(outputGain);
      outputGain.connect(highPass).connect(context.destination);
      addTone();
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

    for (const { oscillator } of tones) {
      oscillator.stop();
    }

    tones.length = 0;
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

  function addTone(): void {
    ok(context && toneGain, 'An oscillator needs an active audio context and tone gain');
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'square';
    gain.gain.value = 0;
    oscillator.connect(gain).connect(toneGain);
    oscillator.start();
    tones.push({ oscillator, gain });
  }

  function playTones(frequenciesHz: readonly number[]): void {
    validateFrequencies(frequenciesHz);

    if (!context) {
      return;
    }

    while (tones.length < frequenciesHz.length) {
      addTone();
    }

    // Share the original volume across the sounding parts. A rest never renumbers
    // the other oscillators or resets their phase.
    const count = frequenciesHz.filter((hz) => hz > 0).length;
    const at = context.currentTime;

    for (const [index, { oscillator, gain }] of tones.entries()) {
      const hz = frequenciesHz[index] ?? 0;

      if (hz > 0) {
        oscillator.frequency.setValueAtTime(hz, at);
      }

      gain.gain.setValueAtTime(hz > 0 ? 1 / count : 0, at);
    }

    tonePlays = count > 0;
    updateToneGain();
  }

  function silence(): void {
    tonePlays = false;
    updateToneGain();
  }

  function playNoise(noise: NoiseBurst): void {
    validateNoise(noise);

    if (!context) {
      return;
    }

    ok(outputGain, 'An active audio sink needs an output gain');
    const length = Math.ceil((context.sampleRate * noise.milliseconds) / 1000);

    if (!Number.isSafeInteger(length) || length < 1 || length > MAX_BUFFER_SAMPLES) {
      throw new RangeError('Noise duration exceeds the Web Audio buffer range');
    }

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

  return { activate, close, playTones, playNoise, silence };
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

  ok(total > 0 && Number.isFinite(total), 'Pulse lengths must have a finite positive sum');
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

  ok(start === samples.length, 'The pulses must fill the entire noise buffer');
}
