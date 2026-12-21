import { ok } from '../utils.js';
import { CENTS_PER_OCTAVE } from './pitch.js';
import { validateFrequencies, validateNoise } from './validation.js';
import type { AudioSink, Mixing, NoiseBurst, Voicing } from './index.js';
import { type Patch, renderPatch } from './percussion.js';

/** The gain of the output, which the tone and the noise share (1 is full scale). */
const OUTPUT_VOLUME = 0.18;
/** The gain of the percussive patches, which skip the tone's filters so their snap comes through. */
const PATCH_VOLUME = 0.45;
/** Time constant of the fade that takes a patch out early or before its next strike, in seconds. */
const PATCH_FADE_SECONDS = 0.003;
const PATCH_STOP_SECONDS = 0.025;
/*
 * The master bus: everything sums into a trim that leaves headroom, then a compressor working as a
 * limiter, then a gain that takes back the lift the compressor adds by itself, then a safety curve.
 * A busy fight sums past full scale; the compressor turns it down as a whole instead of distorting it.
 */
/** Headroom left ahead of the limiter. */
const MASTER_TRIM = 0.8;
const LIMITER_THRESHOLD_DB = -6;
const LIMITER_RATIO = 20;
const LIMITER_KNEE_DB = 0;
const LIMITER_ATTACK_SECONDS = 0.003;
const LIMITER_RELEASE_SECONDS = 0.1;
/**
 * A compressor lifts its whole output by the specification's makeup gain: 0.6 of what it would take off
 * a full-scale signal, in decibels. The mix takes it back, so anything under the threshold is untouched.
 */
const MAKEUP_SHARE = 0.6;
const MAKEUP_DB = -MAKEUP_SHARE * (LIMITER_THRESHOLD_DB - LIMITER_THRESHOLD_DB / LIMITER_RATIO);
/** Below this level the safety curve leaves the mix untouched. Only a transient gets past it. */
const SAFETY_KNEE = 0.8;
/** The output never goes past this level. */
const SAFETY_CEILING = 0.97;
/** Samples in the limiter's transfer curve across the input range from -1 to 1. */
const LIMITER_CURVE_POINTS = 2049;

/**
 * The last guard before the speaker, for what slips past the limiter while it is still reacting. The curve
 * is exactly linear up to its knee, then bends smoothly toward the ceiling.
 */
function safetyCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(LIMITER_CURVE_POINTS);
  const room = SAFETY_CEILING - SAFETY_KNEE;

  for (let index = 0; index < LIMITER_CURVE_POINTS; index++) {
    const input = (2 * index) / (LIMITER_CURVE_POINTS - 1) - 1;
    const over = Math.abs(input) - SAFETY_KNEE;

    curve[index] =
      over <= 0 ? input : Math.sign(input) * (SAFETY_KNEE + room * Math.tanh(over / room));
  }

  return curve;
}

/** Make the master bus and return where the mix joins it. */
function masterBus(context: BaseAudioContext): AudioNode {
  const trim = context.createGain();
  const limiter = context.createDynamicsCompressor();
  const restore = context.createGain();
  const safety = context.createWaveShaper();

  trim.gain.value = MASTER_TRIM;
  limiter.threshold.value = LIMITER_THRESHOLD_DB;
  limiter.knee.value = LIMITER_KNEE_DB;
  limiter.ratio.value = LIMITER_RATIO;
  limiter.attack.value = LIMITER_ATTACK_SECONDS;
  limiter.release.value = LIMITER_RELEASE_SECONDS;
  restore.gain.value = 10 ** (-MAKEUP_DB / DECIBELS_PER_TEN_FOLD);
  safety.curve = safetyCurve();
  trim.connect(limiter).connect(restore).connect(safety).connect(context.destination);

  return trim;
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

/** Where the hit of a shaking screen sits in the mix: with the blows. */
const IMPACT_MIXING: Mixing = { priority: 2, duckDb: 4.5 };
/** A sound that says nothing of the mix sits over the music and turns nothing down. */
const UNRANKED = 1;

/**
 * The hit that goes with a shake of the screen: a low thump, a rounded body of noise and a short high
 * crack, as long as the burst asked for.
 */
function impactPatch(milliseconds: number): Patch {
  return {
    ...IMPACT_MIXING,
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
 * The mix: every sound plays to its end, and while it does, the music and every sound of a lower priority
 * are turned down by its `duckDb`. The strongest duck from above applies. Nothing is silenced.
 */
/** A duck this deep also takes the highest overtones off the music, so that the sound over it stands out. */
const MUFFLE_DB = 6;
const MUFFLED_HERTZ = 3000;
/** Time constants of dropping under a sound and swelling back, in seconds. Neither clicks. */
const DUCK_SECONDS = 0.004;
const SWELL_SECONDS = 0.09;
/** A percussive sound holds the mix down while it is louder than this share of its peak. */
const AUDIBLE_SHARE = 0.1;
/** More strikes than this at once cannot be told apart: the oldest makes room. */
const MOST_STRIKES = 32;

/** A sound that is holding down what lies under it. */
interface Holding {
  readonly priority: number;
  /** The level it leaves to lower priorities, as a factor. */
  readonly level: number;
  /** The context time it lets go; a held sound lets go when it is stopped. */
  until: number;
}

/** The two roads of one priority to the output: pitched voices and percussion. */
interface Rank {
  readonly tone: GainNode;
  readonly patch: GainNode;
}

/** One strike of a percussive sound, ringing. */
interface Strike {
  readonly patch: Patch;
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly holding: Holding;
}

function holdingOf({ priority = UNRANKED, duckDb = 0 }: Partial<Mixing>): Holding {
  return { priority, level: 10 ** (-duckDb / DECIBELS_PER_TEN_FOLD), until: Infinity };
}

/** How long a rendered sound stays loud enough to hold others down, in seconds. */
function audibleSeconds(samples: Float32Array, sampleRate: number): number {
  const floor = AUDIBLE_SHARE * samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);

  let length = samples.length;

  while (length > 0 && Math.abs(samples[length - 1] ?? 0) <= floor) {
    length--;
  }

  return length / sampleRate;
}

/** One set of oscillators: the tune's, or those of the pitched effects that play over it. */
interface Bank {
  readonly voices: Voice[];
  readonly gate: GainNode;
  plays: boolean;
  /** An effect's hold on the mix while it plays. */
  holding?: Holding;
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

/**
 * Take a gain over from whatever it is doing now. Cancelling a ramp in flight would put the gain
 * straight back to where the ramp began, which clicks: it has to be held where it is. Firefox has no
 * `cancelAndHoldAtTime`, so there its current value is written back by hand.
 */
function holdAt(param: AudioParam, at: number): void {
  if ('cancelAndHoldAtTime' in param) {
    param.cancelAndHoldAtTime(at);

    return;
  }

  const { value } = param as AudioParam;

  (param as AudioParam).cancelScheduledValues(at);
  (param as AudioParam).setValueAtTime(value, at);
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
 * Play each part through its own oscillator. The tune and each pitched effect have their own, and every
 * strike of a percussive sound plays from a buffer of its own, so all of them mix, each at the level that
 * the sounds of higher priority leave it.
 * Call `activate()` to open the Web Audio context and `close()` to release it. A browser keeps the
 * context suspended until a user gesture: calling `activate()` again from the gesture resumes it.
 */
export function browserAudioSink(): AudioSink {
  let context: AudioContext | undefined;
  let music: Bank | undefined;
  /** The voices of each pitched effect now sounding, by its instruments. */
  const effects = new Map<Voicing, Bank>();
  let outputGain: GainNode | undefined;
  /** The master bus, where the percussion joins past the tone's filters. */
  let master: AudioNode | undefined;
  let duckGain: GainNode | undefined;
  let duckFilter: BiquadFilterNode | undefined;
  let patchGain: GainNode | undefined;
  const ranks = new Map<number, Rank>();
  const holdings = new Set<Holding>();
  /** The level each ducked parameter was last sent to. */
  const levels = new Map<AudioParam, number>();
  const pulses = new Map<number, PeriodicWave>();
  const rendered = new WeakMap<Patch, AudioBuffer>();
  const audible = new WeakMap<Patch, number>();
  const impacts = new Map<number, Patch>();
  /** The strikes now ringing, the oldest first. */
  const ringing = new Set<Strike>();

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
      lowPass.type = 'lowpass';
      lowPass.frequency.value = LOW_PASS_HERTZ;
      lowPass.Q.value = LOW_PASS_Q;
      music = bankInto(context, duckFilter);
      addTone(context, music);
      // Made after the gains above, which is the order the browser tests know them by.
      master = masterBus(context);
      outputGain.connect(highPass).connect(lowPass).connect(master);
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

    for (const { source } of ringing) {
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
    ranks.clear();
    holdings.clear();
    levels.clear();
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

  /** The level that the sounds above a priority leave it at a moment. */
  function levelAt(priority: number, at: number): number {
    let level = 1;

    for (const holding of holdings) {
      if (holding.priority > priority && holding.until > at) {
        level = Math.min(level, holding.level);
      }
    }

    return level;
  }

  /** Ease a parameter through its values at these moments, from wherever it is now. */
  function glide(
    param: AudioParam,
    now: number,
    ends: readonly number[],
    value: (at: number) => number,
  ): void {
    const first = value(now);
    let last = levels.get(param) ?? param.value;

    param.cancelScheduledValues(now);
    param.setTargetAtTime(first, now, first < last ? DUCK_SECONDS : SWELL_SECONDS);
    levels.set(param, first);
    last = first;

    for (const at of ends) {
      const next = value(at);

      if (next !== last) {
        param.setTargetAtTime(next, at, next < last ? DUCK_SECONDS : SWELL_SECONDS);
        last = next;
      }
    }
  }

  /**
   * Set every level for the sounds now holding the mix down, and schedule the swells back as each lets
   * go. Called whenever a sound starts or is stopped.
   */
  function mix(): void {
    if (!context || !duckGain || !duckFilter) {
      return;
    }

    const now = context.currentTime;
    const open = context.sampleRate / 2;
    const muffled = 10 ** (-MUFFLE_DB / DECIBELS_PER_TEN_FOLD);

    for (const holding of holdings) {
      if (holding.until <= now) {
        holdings.delete(holding);
      }
    }

    const ends = [...new Set([...holdings].map(({ until }) => until))]
      .filter(Number.isFinite)
      .sort((a, b) => a - b);

    glide(duckGain.gain, now, ends, (at) => levelAt(0, at));
    glide(duckFilter.frequency, now, ends, (at) =>
      levelAt(0, at) < muffled ? MUFFLED_HERTZ : open,
    );

    for (const [priority, { tone, patch }] of ranks) {
      glide(tone.gain, now, ends, (at) => levelAt(priority, at));
      glide(patch.gain, now, ends, (at) => levelAt(priority, at));
    }
  }

  /** The roads of a priority, made when a sound of it first plays. */
  function rankOf(audio: BaseAudioContext, priority: number): Rank {
    let rank = ranks.get(priority);

    if (!rank) {
      ok(master, 'A playing sink has an output');
      patchGain ??= makePatchGain(audio, master);
      rank = { tone: audio.createGain(), patch: audio.createGain() };
      rank.tone.connect(ensureOutput());
      rank.patch.connect(patchGain);
      ranks.set(priority, rank);
    }

    return rank;
  }

  function makePatchGain(audio: BaseAudioContext, output: AudioNode): GainNode {
    const gain = audio.createGain();

    gain.gain.value = PATCH_VOLUME;
    gain.connect(output);

    return gain;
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
      bank = bankInto(audio, rankOf(audio, voicing.priority ?? UNRANKED).tone);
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
        holdAt(gain, at);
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

    bank.plays = count > 0;
    openGate(bank, at);

    if (voicing && bank.plays !== Boolean(bank.holding)) {
      if (bank.holding) {
        holdings.delete(bank.holding);
        delete bank.holding;
      } else {
        bank.holding = holdingOf(voicing);
        holdings.add(bank.holding);
      }

      mix();
    }
  }

  function ensureOutput(): GainNode {
    ok(outputGain, 'An active audio sink needs an output gain');

    return outputGain;
  }

  /** An effect is over: close its voices, and let what lay under it swell back. Without one, all. */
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

      if (bank.holding) {
        holdings.delete(bank.holding);
      }
    }

    mix();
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
      audible.set(patch, audibleSeconds(samples, audio.sampleRate));
    }

    return buffer;
  }

  function stopStrike(strike: Strike): void {
    if (!context) {
      return;
    }

    const at = context.currentTime;

    strike.gain.gain.setTargetAtTime(0, at, PATCH_FADE_SECONDS);
    strike.source.stop(at + PATCH_STOP_SECONDS);
    ringing.delete(strike);
    holdings.delete(strike.holding);
  }

  function stopPatch(patch: Patch): void {
    for (const strike of ringing) {
      if (strike.patch === patch) {
        stopStrike(strike);
      }
    }

    mix();
  }

  function stopPatches(): void {
    for (const strike of ringing) {
      stopStrike(strike);
    }

    mix();
  }

  function playPatch(patch: Patch): void {
    if (!context || !master) {
      return;
    }

    const audio = context;

    // A held loop has one voice. Too many strikes at once: the oldest makes room.
    for (const strike of ringing) {
      if ((patch.loop && strike.patch === patch) || ringing.size >= MOST_STRIKES) {
        stopStrike(strike);
      }
    }

    const rank = rankOf(audio, patch.priority ?? UNRANKED);
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    const buffer = bufferOf(audio, patch);
    const holding = holdingOf(patch);
    const strike = { patch, source, gain, holding };

    source.buffer = buffer;
    source.loop = patch.loop === true;
    source.connect(gain).connect(rank.patch);

    source.onended = () => {
      ringing.delete(strike);
    };

    if (!patch.loop) {
      holding.until = audio.currentTime + (audible.get(patch) ?? buffer.duration);
    }

    ringing.add(strike);
    holdings.add(holding);
    source.start();
    mix();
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
