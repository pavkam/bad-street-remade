import { ok } from '../utils.js';
import { CENTS_PER_OCTAVE } from './pitch.js';
import { validateFrequencies, validateNoise } from './validation.js';
import type { AudioSink, NoiseBurst, Voicing } from './index.js';
import { type Patch, renderPatch } from './percussion.js';

/** The gain of the output, which the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.18;
/** The gain of the percussive patches, which skip the tone's filters so their snap comes through. */
const PATCH_VOLUME = 0.45;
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
const HALF = 0.5;
/**
 * Duty cycle of the music's pulse wave in each slot: accompaniment, bass, melody. The accompaniment
 * is thin and plucked, the bass a full square and the melody thin and bright, so its short notes stand
 * out. Effects keep plain squares.
 */
const MUSIC_DUTY = [PULSE_NARROW, PULSE_SQUARE, PULSE_NARROW] as const;
/** Levels of the music's parts against an even share of the volume. */
const ACCOMPANIMENT_LEVEL = 0.65;
const BASS_LEVEL = 0.5;
const MELODY_LEVEL = 1.5;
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

/**
 * The hit that goes with a shake of the screen: a low thump, a rounded body of noise and a short high
 * crack, as long as the burst asked for.
 */
function impactPatch(milliseconds: number): Patch {
  return {
    layers: [
      { wave: 'sine', hz: 130, toHz: 50, level: 0.9, decayMs: milliseconds, curve: 1.3 },
      {
        wave: 'noise',
        level: 1,
        decayMs: milliseconds,
        curve: 1.3,
        filter: { type: 'lowpass', hz: 1200 },
      },
      { wave: 'noise', level: 0.5, decayMs: 16, filter: { type: 'highpass', hz: 3000 } },
    ],
  };
}

/**
 * While an effect sounds, the tune drops to this share of its level and loses only its highest
 * overtones. Fights keep the tune ducked most of the time, so its melody has to stay bright there.
 */
const DUCKED_LEVEL = 0.4;
const DUCKED_HERTZ = 3000;
/** Time constants of dropping under an effect and swelling back, in seconds. Neither clicks. */
const DUCK_SECONDS = 0.004;
const SWELL_SECONDS = 0.09;
/** The tune swells back once a ducking percussive sound is this far through: its tail rings over the music. */
const DUCK_SHARE = 0.6;

/** One set of oscillators: the tune's, or those of the pitched effects that play over it. */
interface Bank {
  readonly voices: Voice[];
  readonly gate: GainNode;
  plays: boolean;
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
 * Play each part through its own oscillator. The tune and each pitched effect have their own, so they
 * all mix, and the tune carries on, turned down under the cues that ask for it. Percussive sounds play from buffers.
 * Call `activate()` to open the Web Audio context and `close()` to release it. A browser keeps the
 * context suspended until a user gesture: calling `activate()` again from the gesture resumes it.
 */
export function browserAudioSink(): AudioSink {
  let context: AudioContext | undefined;
  let music: Bank | undefined;
  /** The voices of each pitched effect now sounding, by its instruments. */
  const effects = new Map<Voicing, Bank>();
  let outputGain: GainNode | undefined;
  /** Where the percussion joins the mix: past the tone's filters, ahead of the output. */
  let master: AudioNode | undefined;
  let duckGain: GainNode | undefined;
  let duckFilter: BiquadFilterNode | undefined;
  let patchGain: GainNode | undefined;
  /** The context time until which percussion keeps the tune down. */
  let duckedUntil = 0;
  const pulses = new Map<number, PeriodicWave>();
  const rendered = new WeakMap<Patch, AudioBuffer>();
  const impacts = new Map<number, Patch>();
  const ringing = new Map<Patch, { source: AudioBufferSourceNode; gain: GainNode }>();

  function makePulse(audio: BaseAudioContext, duty: number): PeriodicWave {
    const wave = pulseWave(audio, duty);

    pulses.set(duty, wave);

    return wave;
  }

  function bankInto(audio: BaseAudioContext, output: AudioNode): Bank {
    const gate = audio.createGain();

    gate.gain.value = 0;
    gate.connect(output);

    return { voices: [], gate, plays: false };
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

      outputGain = context.createGain();
      duckFilter = context.createBiquadFilter();
      duckGain = context.createGain();
      const highPass = context.createBiquadFilter();
      const limiter = context.createWaveShaper();
      const lowPass = context.createBiquadFilter();

      outputGain.gain.value = OUTPUT_VOLUME;
      duckFilter.type = 'lowpass';
      // At half the sample rate the filter passes everything: it colours only a ducked tune.
      duckFilter.frequency.value = context.sampleRate / 2;
      duckFilter.Q.value = LOW_PASS_Q;
      duckGain.gain.value = 1;
      duckFilter.connect(duckGain).connect(outputGain);
      highPass.type = 'highpass';
      highPass.frequency.value = HIGH_PASS_HERTZ;
      limiter.curve = limiterCurve();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = LOW_PASS_HERTZ;
      lowPass.Q.value = LOW_PASS_Q;
      outputGain.connect(highPass).connect(lowPass).connect(limiter).connect(context.destination);
      master = limiter;
      music = bankInto(context, duckFilter);
      addTone(context, music);
      await context.resume();
    } catch (error) {
      console.warn('Browser audio activation unavailable', error);
      await close();
    }
  }

  async function close(): Promise<void> {
    const closing = context;

    for (const bank of [music, ...effects.values()]) {
      for (const { oscillator } of bank?.voices ?? []) {
        oscillator.stop();
      }
    }

    for (const { source } of ringing.values()) {
      source.stop();
    }

    ringing.clear();
    music = undefined;
    effects.clear();
    outputGain = undefined;
    master = undefined;
    duckGain = undefined;
    duckFilter = undefined;
    patchGain = undefined;
    context = undefined;
    duckedUntil = 0;
    pulses.clear();

    try {
      await closing?.close();
    } catch (error) {
      // Cleanup must still restore the page when a browser has already closed audio.
      console.warn('Browser audio cleanup unavailable', error);
    }
  }

  function openGate(bank: Bank, at: number): void {
    bank.gate.gain.setTargetAtTime(bank.plays ? 1 : 0, at, FADE_SECONDS);
  }

  /**
   * Keep the tune down while a cue that ducks it sounds (`ducksMusic`), and until such a strike has
   * mostly rung out. Each change eases from wherever the level is, so nothing clicks or restarts.
   */
  function duck(): void {
    if (!context || !duckGain || !duckFilter) {
      return;
    }

    const at = context.currentTime;
    const held =
      [...effects].some(([voicing, bank]) => bank.plays && voicing.ducksMusic) ||
      [...ringing.keys()].some((patch) => patch.loop && patch.ducksMusic);
    const params = [
      [duckGain.gain, DUCKED_LEVEL, 1],
      [duckFilter.frequency, DUCKED_HERTZ, context.sampleRate / 2],
    ] as const;

    for (const [param, ducked, open] of params) {
      param.cancelScheduledValues(at);

      if (held || duckedUntil > at) {
        param.setTargetAtTime(ducked, at, DUCK_SECONDS);
      }

      if (!held) {
        param.setTargetAtTime(open, Math.max(at, duckedUntil), SWELL_SECONDS);
      }
    }
  }

  function addTone(audio: BaseAudioContext, bank: Bank): Voice {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const voice = { oscillator, gain, hz: 0, bendingUntil: 0, duty: 0, lift: 1, shaped: false };

    oscillator.type = 'square';
    gain.gain.value = 0;
    oscillator.connect(gain).connect(bank.gate);
    oscillator.start();
    bank.voices.push(voice);

    return voice;
  }

  /** Give a voice the wave its part asks for: a pulse of the tune, or a native shape of an effect. */
  function shape(audio: BaseAudioContext, voice: Voice, index: number, voicing?: Voicing): void {
    const wave = voicing?.waves[index] ?? 'square';
    const duty = voicing ? 0 : (MUSIC_DUTY[index] ?? 0);

    if (duty === voice.duty && (duty !== 0 || voice.oscillator.type === wave)) {
      return;
    }

    if (duty) {
      voice.oscillator.setPeriodicWave(pulses.get(duty) ?? makePulse(audio, duty));
    } else {
      voice.oscillator.type = wave;
    }

    voice.duty = duty;
    voice.lift = duty ? 1 + NARROW_PULSE_LIFT * (HALF / duty - 1) * HALF : 1;
  }

  function playTones(
    frequenciesHz: readonly number[],
    voicing?: Voicing,
    attacks?: readonly boolean[],
  ): void {
    validateFrequencies(frequenciesHz, voicing);

    if (!context || !music) {
      return;
    }

    const audio = context;
    let bank = voicing ? effects.get(voicing) : music;

    if (!bank) {
      ok(voicing, 'Only an effect makes its voices when it sounds');
      bank = bankInto(audio, ensureOutput());
      effects.set(voicing, bank);
    }

    const entering = !bank.plays;

    while (bank.voices.length < frequenciesHz.length) {
      addTone(audio, bank);
    }

    // An effect starts from the notes the tune is playing, so its first pitch grows out of them.
    if (voicing && !bank.plays) {
      for (const [index, voice] of bank.voices.entries()) {
        voice.hz = music.plays ? (music.voices[index]?.hz ?? 0) : 0;
      }
    }

    // Share the original volume across the sounding parts. A rest never renumbers
    // the other oscillators or resets their phase.
    const count = frequenciesHz.filter((hz) => hz > 0).length;
    const at = audio.currentTime;

    // A cue's own level against the others.
    const volume = 10 ** ((voicing?.gainDb ?? 0) / DECIBELS_PER_TEN_FOLD);
    const glide = entering ? voicing?.bendMs : voicing?.portamentoMs;
    const bendMs = bank.plays || (voicing && music.plays) ? (glide ?? 0) : 0;

    for (const [index, voice] of bank.voices.entries()) {
      const hz = frequenciesHz[index] ?? 0;

      shape(audio, voice, index, voicing);

      // A new note on a part that is already sounding is separated from the one before.
      const attack = !entering && hz > 0 && voice.hz > 0 && attacks?.[index] === true;
      const strike = attack || entering || !voice.hz;

      tune(voice, hz, at, bendMs, bank.plays && !entering && !attack);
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

      if (voicing?.decayMs?.[index] || voice.shaped) {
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

    const ducking = voicing?.ducksMusic === true && bank.plays !== count > 0;

    bank.plays = count > 0;
    openGate(bank, at);

    if (ducking) {
      duck();
    }
  }

  function ensureOutput(): GainNode {
    ok(outputGain, 'An active audio sink needs an output gain');

    return outputGain;
  }

  /** An effect is over: close its voices, and let the tune swell back if it was ducked. Without one, all. */
  function releaseEffect(voicing?: Voicing): void {
    if (!context) {
      return;
    }

    const at = context.currentTime;

    for (const [key, bank] of effects) {
      if (voicing !== undefined && key !== voicing) {
        continue;
      }

      effects.delete(key);
      bank.plays = false;
      openGate(bank, at);

      // The gate has faded the voices out by then.
      for (const { oscillator } of bank.voices) {
        oscillator.stop(at + PATCH_STOP_SECONDS);
      }

      if (key.ducksMusic) {
        duck();
      }
    }
  }

  function silence(): void {
    releaseEffect();

    if (context && music) {
      music.plays = false;
      openGate(music, context.currentTime);
    }
  }

  function playNoise(noise: NoiseBurst): void {
    validateNoise(noise);
    // The page shares its random draws with gameplay, so the burst still takes the ones it used to.
    // The sound itself is the same every time.
    drawPulses(noise);
    let patch = impacts.get(noise.milliseconds);

    if (!patch) {
      patch = impactPatch(noise.milliseconds);
      impacts.set(noise.milliseconds, patch);
    }

    playPatch(patch);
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

      if (patch.ducksMusic) {
        duck();
      }
    }
  }

  function stopPatches(): void {
    duckedUntil = 0;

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
    const buffer = bufferOf(context, patch);

    source.buffer = buffer;
    source.loop = patch.loop === true;
    source.connect(gain).connect(patchBus(context, master));

    source.onended = () => {
      if (ringing.get(patch)?.source === source) {
        ringing.delete(patch);
      }
    };

    ringing.set(patch, { source, gain });
    source.start();

    if (!patch.ducksMusic) {
      return;
    }

    if (!patch.loop) {
      duckedUntil = Math.max(duckedUntil, context.currentTime + buffer.duration * DUCK_SHARE);
    }

    duck();
  }

  return {
    activate,
    close,
    playTones,
    playNoise,
    silence,
    releaseEffect,
    playPatch,
    stopPatch,
    stopPatches,
  };
}

/** The random draws of a burst's irregular pulses, in their number and order. */
function drawPulses({ pulses }: NoiseBurst): void {
  for (let pulse = 0; pulse < pulses; pulse++) {
    Math.random();
  }
}
