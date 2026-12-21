import { ok } from '../utils.js';
import { CENTS_PER_OCTAVE } from './pitch.js';
import { validateFrequencies, validateNoise } from './validation.js';
import type { AudioSink, NoiseBurst, Voicing } from './index.js';
import { type Patch, renderPatch } from './percussion.js';

/** The gain of the output, which the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.18;
/** The gain of the percussive patches, which skip the tone's filters so their snap comes through. */
const PATCH_VOLUME = 0.55;
/** Time constant of the fade that takes a patch out early or before its next strike, in seconds. */
const PATCH_FADE_SECONDS = 0.003;
const PATCH_STOP_SECONDS = 0.025;
/** Below this level the master limiter leaves the mix untouched. */
const LIMITER_KNEE = 0.35;
/** Samples in the limiter's transfer curve across the input range from -1 to 1. */
const LIMITER_CURVE_POINTS = 2049;

/**
 * A stateless soft limiter. The curve is exactly linear up to the knee, then bends smoothly toward
 * full scale, so a mix of parts, noise or filter ringing can never clip. It adds no latency and
 * no envelope of its own, unlike a dynamics compressor, which ramps in over about 50 ms
 * and would blunt every hit.
 */
function limiterCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(LIMITER_CURVE_POINTS);
  const room = 1 - LIMITER_KNEE;

  for (let index = 0; index < LIMITER_CURVE_POINTS; index++) {
    const input = (2 * index) / (LIMITER_CURVE_POINTS - 1) - 1;
    const over = Math.abs(input) - LIMITER_KNEE;

    curve[index] =
      over <= 0 ? input : Math.sign(input) * (LIMITER_KNEE + room * Math.tanh(over / room));
  }

  return curve;
}

/** The high-pass filter only removes DC and rumble. The accompaniment's lowest notes sit at 65 to 82 Hz. */
const HIGH_PASS_HERTZ = 30;
/**
 * A gentle low-pass tames the harshest overtones of the square waves. The speaker could not
 * reproduce them either. Every fundamental in the game is below 2 kHz, so the notes keep their bite.
 */
const LOW_PASS_HERTZ = 4500;
/** Resonance of the low-pass in decibels: a little under flat so that edges do not ring. */
const LOW_PASS_Q = -1;
/**
 * Time constant of the short fade that every gain change uses, in seconds. A hard step in
 * level clicks, because an oscillator rarely sits at zero when a part starts or stops. About
 * four constants (3 ms) settle the change, a fraction of the 27.8 ms tick, so rhythm stays sharp.
 */
const FADE_SECONDS = 0.0007;
/** Time after which a fade has effectively reached its target. */
const FADE_SETTLED_SECONDS = 0.0035;
/**
 * Silence before a part strikes its next note while still sounding, in seconds. Without it a run
 * of equal notes sounds as one long tone, and the next note of a tune slurs in from the last.
 */
const ARTICULATION_SECONDS = 0.015;
/** Time constant of the glide that joins successive small pitch steps, in seconds. */
const PITCH_SMOOTH_SECONDS = 0.012;
/** Larger moves in one tick are separate notes and keep a sharp change. */
const SMOOTH_MAX_CENTS = 400;

/** Duty cycles of the music's pulses. */
const PULSE_NARROW = 0.25;
/** A zero duty means the native square wave. */
const PULSE_SQUARE = 0;
const PULSE_REEDY = 0.375;
const HALF = 0.5;
/**
 * Duty cycle of the music's pulse wave in each slot: accompaniment, bass, melody. The accompaniment
 * is thin and plucked, the bass a full square and the melody reedy. Effects keep plain squares.
 */
const MUSIC_DUTY = [PULSE_NARROW, PULSE_SQUARE, PULSE_REEDY] as const;
/** Levels of the music's parts against an even share of the volume. */
const ACCOMPANIMENT_LEVEL = 0.65;
const BASS_LEVEL = 0.5;
const MELODY_LEVEL = 1.3;
/**
 * Level of the music's part in each slot: accompaniment, bass, melody. The tune leads. The other
 * parts sit under it, the bass lowest, as its long C3 would otherwise drone as loud as the melody.
 */
const MUSIC_LEVEL = [ACCOMPANIMENT_LEVEL, BASS_LEVEL, MELODY_LEVEL] as const;
/** A narrow pulse carries less energy than a square. This lifts it back part of the way. */
const NARROW_PULSE_LIFT = 1;
/** Decibels for a tenfold change in amplitude. */
const DECIBELS_PER_TEN_FOLD = 20;
/** The slot that plucks its notes: the accompaniment. */
const PLUCK_SLOT = 0;
/** Level a plucked note sinks to, as a fraction of its start, and the time it takes. */
const PLUCK_FLOOR = 0.45;
const PLUCK_SECONDS = 0.2;
/** Harmonics of a pulse wave: far more than any note of the game can use below the low-pass. */
const PULSE_HARMONICS = 64;

/** The Fourier series of a pulse wave that is high for the given fraction of each cycle. */
function pulseWave(context: BaseAudioContext, duty: number): PeriodicWave {
  const real = new Float32Array(PULSE_HARMONICS + 1);
  const imag = new Float32Array(PULSE_HARMONICS + 1);

  for (let harmonic = 1; harmonic <= PULSE_HARMONICS; harmonic++) {
    const angle = harmonic * Math.PI * duty;
    const size = Math.sin(angle) / harmonic;

    real[harmonic] = size * Math.cos(angle);
    imag[harmonic] = size * Math.sin(angle);
  }

  return context.createPeriodicWave(real, imag);
}

/** Levels of the three layers of an impact, before the output gain. */
const IMPACT_BODY_LEVEL = 0.8;
const IMPACT_CRACK_LEVEL = 0.4;
const IMPACT_THUMP_LEVEL = 0.7;
/** The body of the noise is rounded off here; the crack is whatever sits above the other cut. */
const IMPACT_BODY_HERTZ = 1200;
const IMPACT_CRACK_HERTZ = 3000;
/** The thump falls from the first pitch to the second over the burst. */
const IMPACT_THUMP_START_HERTZ = 130;
const IMPACT_THUMP_END_HERTZ = 50;
/** The crack rings only this long, in seconds; the body and thump fade out by the end. */
const IMPACT_CRACK_SECONDS = 0.016;
const IMPACT_ATTACK_SECONDS = 0.0008;
/** The body and thump sink to this fraction of their level a little over half way, then fade out. */
const IMPACT_TAIL = 0.4;
const IMPACT_TAIL_AT = 0.6;

/**
 * Wire the irregular pulses of an impact into three layers: a low thump (a falling sine), a body
 * (the pulses, low-passed) and a short high crack. Together they last the spec'd burst and
 * fade out at its end, so neither edge clicks.
 */
function shapeImpact(
  context: BaseAudioContext,
  source: OscillatorNode,
  thump: OscillatorNode,
  output: AudioNode,
  duration: number,
): void {
  const at = context.currentTime;
  const end = at + duration;
  const layer = (input: AudioNode, kind: BiquadFilterType, hertz: number): GainNode => {
    const filter = context.createBiquadFilter();
    const gain = context.createGain();

    filter.type = kind;
    filter.frequency.value = hertz;
    input.connect(filter).connect(gain).connect(output);

    return gain;
  };

  const strike = (gain: GainNode, level: number): void => {
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + IMPACT_ATTACK_SECONDS);
    gain.gain.linearRampToValueAtTime(level * IMPACT_TAIL, at + duration * IMPACT_TAIL_AT);
    gain.gain.linearRampToValueAtTime(0, end);
  };

  source.type = 'square';
  strike(layer(source, 'lowpass', IMPACT_BODY_HERTZ), IMPACT_BODY_LEVEL);
  const crack = layer(source, 'highpass', IMPACT_CRACK_HERTZ).gain;

  crack.setValueAtTime(0, at);
  crack.linearRampToValueAtTime(IMPACT_CRACK_LEVEL, at + IMPACT_ATTACK_SECONDS);
  crack.linearRampToValueAtTime(0, at + IMPACT_CRACK_SECONDS);
  thump.type = 'sine';
  thump.frequency.setValueAtTime(IMPACT_THUMP_START_HERTZ, at);
  thump.frequency.linearRampToValueAtTime(IMPACT_THUMP_END_HERTZ, end);
  const thumpGain = context.createGain();

  thump.connect(thumpGain).connect(output);
  strike(thumpGain, IMPACT_THUMP_LEVEL);
}

interface Voice {
  readonly oscillator: OscillatorNode;
  readonly gain: GainNode;
  hz: number;
  bendingUntil: number;
  /** The duty of the pulse the oscillator plays, or zero for a native wave. */
  duty: number;
  /** True while a pluck's ramp is scheduled on the gain. */
  shaped: boolean;
  /** Level multiplier that evens out the loudness of different waves. */
  lift: number;
}

/** Reuse the sounding oscillator. Its detune starts at the old pitch and reaches
 * the requested pitch inside the first tick. A catch-up tick can end a bend early. */
function tune(voice: Voice, hz: number, at: number, bendMs: number, smooth: boolean): void {
  const { frequency, detune } = voice.oscillator;

  if (voice.bendingUntil > at) {
    detune.cancelScheduledValues(at);
    detune.setValueAtTime(0, at);
    voice.bendingUntil = 0;
  }

  if (hz > 0) {
    // A small move inside a sounding note (vibrato, a fall, a sampled glide) is eased in over the
    // tick, so it does not step. A new note, a rest or a leap stays sharp.
    const cents = voice.hz > 0 ? Math.abs(CENTS_PER_OCTAVE * Math.log2(hz / voice.hz)) : Infinity;

    if (smooth && bendMs === 0 && cents > 0 && cents <= SMOOTH_MAX_CENTS) {
      frequency.setTargetAtTime(hz, at, PITCH_SMOOTH_SECONDS);
    } else {
      frequency.setValueAtTime(hz, at);
    }

    if (bendMs > 0 && voice.hz > 0 && voice.hz !== hz) {
      voice.bendingUntil = at + bendMs / 1000;
      detune.setValueAtTime(CENTS_PER_OCTAVE * Math.log2(voice.hz / hz), at);
      detune.linearRampToValueAtTime(0, voice.bendingUntil);
    }
  }

  voice.hz = hz;
}

/**
 * Play each part through its own oscillator. Impact noise temporarily mutes the mix.
 * Call `activate()` to open the Web Audio context and `close()` to release it. A browser keeps the
 * context suspended until a user gesture: calling `activate()` again from the gesture resumes it.
 */
export function browserAudioSink(): AudioSink {
  let context: AudioContext | undefined;
  const tones: Voice[] = [];
  let previousVoicing: Voicing | undefined;
  let toneGain: GainNode | undefined;
  let outputGain: GainNode | undefined;
  let activeNoise: OscillatorNode | undefined;
  let activeThump: OscillatorNode | undefined;
  let tonePlays = false;
  const pulses = new Map<number, PeriodicWave>();
  let patchGain: GainNode | undefined;
  /** Where the patches join the mix: past the tone's filters, ahead of the output. */
  let master: AudioNode | undefined;
  const rendered = new WeakMap<Patch, AudioBuffer>();
  const ringing = new Map<Patch, { source: AudioBufferSourceNode; gain: GainNode }>();

  function makePulse(audio: BaseAudioContext, duty: number): PeriodicWave {
    const wave = pulseWave(audio, duty);

    pulses.set(duty, wave);

    return wave;
  }

  /** Without browser audio the sink stays silent. */
  async function activate(): Promise<void> {
    try {
      if (context) {
        await context.resume();

        return;
      }

      // Keep the context available for cleanup even if creating a node fails.
      context = new AudioContext();

      toneGain = context.createGain();
      outputGain = context.createGain();
      const highPass = context.createBiquadFilter();
      const limiter = context.createWaveShaper();
      const lowPass = context.createBiquadFilter();

      toneGain.gain.value = 0;
      outputGain.gain.value = OUTPUT_VOLUME;
      highPass.type = 'highpass';
      highPass.frequency.value = HIGH_PASS_HERTZ;
      toneGain.connect(outputGain);
      limiter.curve = limiterCurve();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = LOW_PASS_HERTZ;
      lowPass.Q.value = LOW_PASS_Q;
      outputGain.connect(highPass).connect(lowPass).connect(limiter).connect(context.destination);
      master = limiter;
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
    activeThump?.stop();
    activeNoise = undefined;
    activeThump = undefined;

    for (const { oscillator } of tones) {
      oscillator.stop();
    }

    tones.length = 0;
    previousVoicing = undefined;
    toneGain = undefined;
    outputGain = undefined;
    patchGain = undefined;
    master = undefined;

    for (const { source } of ringing.values()) {
      source.stop();
    }

    ringing.clear();
    context = undefined;
    tonePlays = false;
    pulses.clear();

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
    toneGain.gain.setTargetAtTime(
      tonePlays && !activeNoise ? 1 : 0,
      context.currentTime,
      FADE_SECONDS,
    );
  }

  function addTone(): void {
    ok(context && toneGain, 'An oscillator needs an active audio context and tone gain');
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = 'square';
    gain.gain.value = 0;
    oscillator.connect(gain).connect(toneGain);
    oscillator.start();
    tones.push({ oscillator, gain, hz: 0, bendingUntil: 0, duty: 0, lift: 1, shaped: false });
  }

  function playTones(
    frequenciesHz: readonly number[],
    voicing?: Voicing,
    attacks?: readonly boolean[],
  ): void {
    validateFrequencies(frequenciesHz, voicing);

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

    // A cue's own level against the others.
    const volume = 10 ** ((voicing?.gainDb ?? 0) / DECIBELS_PER_TEN_FOLD);
    const entering = !tonePlays || voicing !== previousVoicing;
    const glide = entering ? voicing?.bendMs : voicing?.portamentoMs;
    const bendMs = tonePlays && !activeNoise ? (glide ?? 0) : 0;

    for (const [index, voice] of tones.entries()) {
      const hz = frequenciesHz[index] ?? 0;
      const wave = voicing?.waves[index] ?? 'square';
      const duty = voicing ? 0 : (MUSIC_DUTY[index] ?? 0);

      if (duty !== voice.duty || (!duty && voice.oscillator.type !== wave)) {
        if (duty) {
          ok(context, 'A pulse needs an active audio context');
          voice.oscillator.setPeriodicWave(pulses.get(duty) ?? makePulse(context, duty));
        } else {
          voice.oscillator.type = wave;
        }

        voice.duty = duty;
        voice.lift = duty ? 1 + NARROW_PULSE_LIFT * (HALF / duty - 1) * HALF : 1;
      }

      // A new note on a part that is already sounding is separated from the one before.
      const attack = !entering && hz > 0 && voice.hz > 0 && attacks?.[index] === true;
      const strike = attack || entering || !voice.hz;

      tune(voice, hz, at, bendMs, tonePlays && !activeNoise && !entering && !attack);
      const decay = (voicing?.decayMs?.[index] ?? 0) / 1000;

      // A repeated pitch or a vibrato update must not strike the same hit again.
      // The accompaniment's notes are plucked: they start at full level and sink while they sound.
      const pluck = !voicing && index === PLUCK_SLOT && hz > 0;

      if ((decay || pluck) && hz && !strike) {
        continue;
      }

      const gain = voice.gain.gain;
      const mix = voicing ? 1 : (MUSIC_LEVEL[index] ?? 1);
      const level = hz > 0 ? (voice.lift * mix * volume) / count : 0;

      if (previousVoicing?.decayMs?.[index] || voice.shaped) {
        gain.cancelScheduledValues(at);
        voice.shaped = false;
      }

      // Fade into each new level so that a part starting or stopping mid-wave cannot click.
      const from = attack ? at + ARTICULATION_SECONDS : at;

      if (attack) {
        gain.setTargetAtTime(0, at, FADE_SECONDS);
      }

      gain.setTargetAtTime(level, from, FADE_SECONDS);

      if (pluck) {
        gain.setValueAtTime(level, from + FADE_SETTLED_SECONDS);
        gain.linearRampToValueAtTime(level * PLUCK_FLOOR, from + PLUCK_SECONDS);
        voice.shaped = true;
      }

      if (decay && hz) {
        const settled = at + FADE_SETTLED_SECONDS;
        const release = Math.max(settled, at + (voicing?.sustainMs ?? 0) / 1000);

        gain.setValueAtTime(level, settled);

        if (release > settled) {
          gain.setValueAtTime(level, release);
        }

        // The fade-in uses the first few milliseconds; the fade-out still ends on time.
        gain.linearRampToValueAtTime(0, at + (voicing?.sustainMs ?? 0) / 1000 + decay);
      }
    }

    previousVoicing = voicing;
    tonePlays = count > 0;
    updateToneGain();
  }

  function silence(): void {
    tonePlays = false;
    updateToneGain();
  }

  function playNoise(noise: NoiseBurst): void {
    validateNoise(noise);
    const duration = noise.milliseconds / 1000;
    // Draw even while audio is locked or missing: gameplay shares the random sequence.
    const periods = pulsePeriods(noise, duration);

    if (!context) {
      return;
    }

    ok(outputGain, 'An active audio sink needs an output gain');
    // The thump is created first so that the noise stays the latest oscillator.
    const thump = context.createOscillator();
    const source = context.createOscillator();

    shapeImpact(context, source, thump, outputGain, duration);
    source.onended = () => {
      if (activeNoise === source) {
        activeNoise = undefined;
        updateToneGain();
      }
    };

    const at = context.currentTime;
    let start = at;

    for (const seconds of periods) {
      source.frequency.setValueAtTime(1 / seconds, start);
      start += seconds;
    }

    activeNoise?.stop();
    activeThump?.stop();
    activeNoise = source;
    activeThump = thump;
    updateToneGain();
    source.start(at);
    source.stop(at + duration);
    thump.start(at);
    thump.stop(at + duration);
  }

  /** The samples of a patch are worked out once and reused, so every strike is identical. */
  function bufferOf(audio: AudioContext, patch: Patch): AudioBuffer {
    let buffer = rendered.get(patch);

    if (buffer?.sampleRate !== audio.sampleRate) {
      const samples = renderPatch(patch, audio.sampleRate);

      buffer = audio.createBuffer(1, samples.length, audio.sampleRate);
      buffer.copyToChannel(samples, 0);
      rendered.set(patch, buffer);
    }

    return buffer;
  }

  function stopPatch(patch: Patch): void {
    const voice = ringing.get(patch);

    if (context && voice) {
      const at = context.currentTime;

      voice.gain.gain.setTargetAtTime(0, at, PATCH_FADE_SECONDS);
      voice.source.stop(at + PATCH_STOP_SECONDS);
      ringing.delete(patch);
    }
  }

  function stopPatches(): void {
    for (const patch of [...ringing.keys()]) {
      stopPatch(patch);
    }
  }

  function patchBus(audio: AudioContext, output: AudioNode): GainNode {
    if (!patchGain) {
      patchGain = audio.createGain();
      patchGain.gain.value = PATCH_VOLUME;
      patchGain.connect(output);
    }

    return patchGain;
  }

  function playPatch(patch: Patch): void {
    if (!context || !master) {
      return;
    }

    stopPatch(patch);

    const source = context.createBufferSource();
    const gain = context.createGain();

    source.buffer = bufferOf(context, patch);
    source.loop = patch.loop === true;
    source.connect(gain).connect(patchBus(context, master));

    source.onended = () => {
      if (ringing.get(patch)?.source === source) {
        ringing.delete(patch);
      }
    };

    ringing.set(patch, { source, gain });
    source.start();
  }

  return { activate, close, playTones, playNoise, silence, playPatch, stopPatch, stopPatches };
}

/**
 * Each irregular period lasts one cycle of the native oscillator. Preserve the
 * number and order of random draws because the page shares them with gameplay.
 */
function pulsePeriods(noise: NoiseBurst, duration: number): number[] {
  const { pulses, shortestPulseMilliseconds, longestPulseMilliseconds } = noise;
  const lengths = Array.from(
    { length: pulses },
    () =>
      shortestPulseMilliseconds +
      Math.random() * (longestPulseMilliseconds - shortestPulseMilliseconds),
  );
  const total = lengths.reduce((sum, length) => sum + length, 0);

  ok(total > 0 && Number.isFinite(total), 'Pulse lengths must have a finite positive sum');

  return lengths.map((length) => (length / total) * duration);
}
