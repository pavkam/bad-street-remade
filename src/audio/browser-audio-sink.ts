import { ok } from '../utils.js';
import { CENTS_PER_OCTAVE } from './pitch.js';
import { readRecording, RECORDING_RATE, type Recordings } from './recording.js';
import { validateCue, validateFrequencies, validateNoise } from './validation.js';
import type { AudioSink, Beat, Cue, NoiseBurst } from './index.js';

/** The gain of the music (1 is full scale). */
const MUSIC_VOLUME = 0.18;
/** The gain of the recordings, which skip the music's filters so their snap comes through. */
const CUE_VOLUME = 0.45;
/** Time constant of the fade that takes a cue out early, in seconds, and when it is over. */
const CUE_FADE_SECONDS = 0.003;
const CUE_STOP_SECONDS = 0.025;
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

/*
 * The page's timers wake late whenever it is busy, and a note that starts when the page happens to wake
 * stumbles. So the music is written ahead: each tick sounds this long after it was due, in seconds, and a
 * wake that is late by less than that changes nothing. Nothing on the screen goes by the music.
 */
const AHEAD_SECONDS = 0.1;
/**
 * The page's clock and the audio clock each move in steps of their own. The difference between them is
 * followed slowly, by this share of each new reading, which leaves the steps out.
 */
const CLOCK_SHARE = 0.05;
/**
 * After a stall the audio clock can read behind for a moment, in Firefox by as long as the page was busy.
 * So a reading that would move the tune forward counts for much less.
 */
const CLOCK_BEHIND_SHARE = 0.005;
/** A larger difference, in seconds, is no unevenness: one of the clocks stood still or began again. */
const CLOCK_JUMP_SECONDS = 0.25;

/** Duty cycles of the music's pulses. */
const PULSE_NARROW = 0.25;
/** A zero duty means the native square wave. */
const PULSE_SQUARE = 0;
const HALF = 0.5;
/**
 * Duty cycle of the music's pulse wave in each slot: accompaniment, bass, melody. The accompaniment
 * is thin and plucked, the bass a full square and the melody thin and bright, so its short notes stand
 * out.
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
 * The mix: every sound plays to its end, and while it does, the music and every sound of a lower priority
 * are turned down by its `duckDb`. The strongest duck from above applies. Nothing is silenced.
 */
/** A duck this deep also takes the highest overtones off the music, so that the sound over it stands out. */
const MUFFLE_DB = 6;
const MUFFLED_HERTZ = 3000;
/** Time constants of dropping under a sound and swelling back, in seconds. Neither clicks. */
const DUCK_SECONDS = 0.004;
const SWELL_SECONDS = 0.09;
/** A cue holds the mix down while it is louder than this share of its peak. */
const AUDIBLE_SHARE = 0.1;
/** More strikes than this at once cannot be told apart: the oldest makes room. */
const MOST_STRIKES = 48;

/** A sound that is holding down what lies under it. */
interface Holding {
  readonly priority: number;
  /** The level it leaves to lower priorities, as a factor. */
  readonly level: number;
  /** The context time it lets go; a held sound lets go when it is stopped. */
  readonly until: number;
}

/** A recording ready to play. */
interface Take {
  readonly buffer: AudioBuffer;
  /** How long it holds the mix down, in seconds. */
  readonly audibleSeconds: number;
}

/** One strike of a cue, ringing. */
interface Strike {
  readonly cue: Cue;
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
  readonly holding: Holding;
}

/** How long a recording stays loud enough to hold others down, in seconds. */
function audibleSeconds(samples: Float32Array, sampleRate: number): number {
  const floor = AUDIBLE_SHARE * samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);

  let length = samples.length;

  while (length > 0 && Math.abs(samples[length - 1] ?? 0) <= floor) {
    length--;
  }

  return length / sampleRate;
}

/** The oscillators of the tune. */
interface Bank {
  readonly voices: Voice[];
  readonly gate: GainNode;
  plays: boolean;
}

interface Voice {
  readonly oscillator: OscillatorNode;
  readonly gain: GainNode;
  hz: number;
  /** The pluck scheduled on the gain, if any. */
  pluck: Pluck | undefined;
  /** Level multiplier that evens out the loudness of different waves. */
  lift: number;
}

/** A note that sinks from its level to a share of it between two moments. */
interface Pluck {
  readonly level: number;
  readonly from: number;
  readonly to: number;
}

/**
 * Take a gain over from its pluck at a moment. Cancelling a ramp in flight would put the gain straight
 * back to where the ramp began, which clicks: it has to be held where it will be by then. Firefox has no
 * `cancelAndHoldAtTime`, so there that level is worked out and written by hand.
 */
function endPluck(param: AudioParam, { level, from, to }: Pluck, at: number): void {
  if ('cancelAndHoldAtTime' in param) {
    param.cancelAndHoldAtTime(at);

    return;
  }

  const share = Math.min(1, Math.max(0, (at - from) / (to - from)));
  const held = level * (1 - share * (1 - PLUCK_FLOOR));

  (param as AudioParam).cancelScheduledValues(at);

  if (at > from) {
    // The moment may lie ahead. Cancelling took away the whole ramp, so it still has to sink until then.
    (param as AudioParam).linearRampToValueAtTime(held, at);
  } else {
    (param as AudioParam).setValueAtTime(held, at);
  }
}

/** Give a sounding oscillator its next pitch. */
function tune(voice: Voice, hz: number, at: number, smooth: boolean): void {
  const { frequency } = voice.oscillator;

  if (hz > 0) {
    // A small move inside a sounding note (vibrato, a fall, a sampled glide) is eased in over the
    // tick, so it does not step. A new note, a rest or a leap stays sharp.
    const cents = voice.hz > 0 ? Math.abs(CENTS_PER_OCTAVE * Math.log2(hz / voice.hz)) : Infinity;

    if (smooth && cents > 0 && cents <= SMOOTH_MAX_CENTS) {
      frequency.setTargetAtTime(hz, at, PITCH_SMOOTH_SECONDS);
    } else {
      frequency.setValueAtTime(hz, at);
    }
  }

  voice.hz = hz;
}

/** Open the page's sound at the rate of the recordings. A browser that cannot plays them at its own. */
function openContext(): AudioContext {
  try {
    return new AudioContext({ sampleRate: RECORDING_RATE });
  } catch {
    return new AudioContext();
  }
}

/**
 * Play each part of the tune through its own oscillator, and every strike of a cue from its recording. All
 * of them mix, each at the level that the sounds of higher priority leave it. The recordings are read when the
 * sound first opens, so no cue waits for its own.
 * Call `activate()` to open the Web Audio context and `close()` to release it. A browser keeps the
 * context suspended until a user gesture: calling `activate()` again from the gesture resumes it.
 */
export function browserAudioSink(recordings: Recordings = {}): AudioSink {
  let context: AudioContext | undefined;
  let music: Bank | undefined;
  /** The master bus, where the music and the cues meet. */
  let master: AudioNode | undefined;
  let duckGain: GainNode | undefined;
  let duckFilter: BiquadFilterNode | undefined;
  let cueGain: GainNode | undefined;
  /** The road of each priority to the output. */
  const ranks = new Map<number, GainNode>();
  const holdings = new Set<Holding>();
  /** The level each ducked parameter was last sent to. */
  const levels = new Map<AudioParam, number>();
  /** The recordings by name, and the cues that bring samples of their own. */
  const takes = new Map<string | Cue, Take | undefined>();
  /** The strikes now ringing, the oldest first. */
  const ringing = new Set<Strike>();
  /** The audio clock less the clock that drives the music, in seconds. */
  let clockGap: number | undefined;
  /** When the clocks were last compared. The beats that one late wake catches up on share a reading. */
  let comparedAt = 0;
  /** The latest moment that the music is written to. */
  let written = 0;

  /** When a tick of the music sounds. Never before the one in front of it, and never in the past. */
  function timeOf(audio: BaseAudioContext, beat?: Beat): number {
    const now = audio.currentTime;
    let at = now;

    if (beat) {
      const gap = now - beat.now / 1000;

      if (clockGap === undefined || Math.abs(gap - clockGap) > CLOCK_JUMP_SECONDS) {
        clockGap = gap;
      } else if (beat.now !== comparedAt) {
        clockGap += (gap - clockGap) * (gap < clockGap ? CLOCK_BEHIND_SHARE : CLOCK_SHARE);
      }

      comparedAt = beat.now;
      at = beat.due / 1000 + clockGap + AHEAD_SECONDS;
    }

    written = Math.max(now, written, at);

    return written;
  }

  /** The gate of the tune's voices. Each part's voice is made by its first mix at the latest, and then stays. */
  function openMusic(audio: BaseAudioContext, output: AudioNode): Bank {
    const gate = audio.createGain();

    gate.gain.value = 0;
    gate.connect(output);

    return { voices: [], gate, plays: false };
  }

  function openVoice(
    audio: BaseAudioContext,
    gate: GainNode,
    duty: number,
    at = audio.currentTime,
  ): Voice {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = 'square';

    if (duty) {
      oscillator.setPeriodicWave(pulseWave(audio, duty));
    }

    gain.gain.value = 0;
    oscillator.connect(gain).connect(gate);
    oscillator.start(at);

    return {
      oscillator,
      gain,
      hz: 0,
      pluck: undefined,
      lift: duty ? 1 + NARROW_PULSE_LIFT * (HALF / duty - 1) * HALF : 1,
    };
  }

  /** Without browser audio the sink stays silent. */
  async function activate(): Promise<void> {
    try {
      if (context) {
        await context.resume();

        return;
      }

      // Keep the context available for cleanup even if creating a node fails.
      context = openContext();

      const outputGain = context.createGain();

      duckFilter = context.createBiquadFilter();
      duckGain = context.createGain();
      const highPass = context.createBiquadFilter();
      const lowPass = context.createBiquadFilter();

      outputGain.gain.value = MUSIC_VOLUME;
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
      music = openMusic(context, duckFilter);
      // The first voice runs from here on. How the parts' waves fall together depends on when each starts.
      music.voices.push(openVoice(context, music.gate, MUSIC_DUTY[0]));
      // Made after the gains above, which is the order the browser tests know them by.
      master = masterBus(context);
      outputGain.connect(highPass).connect(lowPass).connect(master);
      cueGain = context.createGain();
      cueGain.gain.value = CUE_VOLUME;
      cueGain.connect(master);

      for (const [name, base64] of Object.entries(recordings)) {
        if (!takes.has(name)) {
          takes.set(
            name,
            takeOf(name, context, () => readRecording(base64)),
          );
        }
      }

      await context.resume();
    } catch (error) {
      console.warn('Browser audio activation unavailable', error);
      await close();
    }
  }

  async function close(): Promise<void> {
    const closing = context;

    for (const { oscillator } of music?.voices ?? []) {
      oscillator.stop();
    }

    for (const { source } of ringing) {
      source.stop();
    }

    ringing.clear();
    music = undefined;
    master = undefined;
    duckGain = undefined;
    duckFilter = undefined;
    cueGain = undefined;
    context = undefined;
    ranks.clear();
    holdings.clear();
    levels.clear();
    clockGap = undefined;
    written = 0;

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

    for (const [priority, road] of ranks) {
      glide(road.gain, now, ends, (at) => levelAt(priority, at));
    }
  }

  /** The road of a priority, made when a cue of it first plays. */
  function roadOf(audio: BaseAudioContext, priority: number): GainNode {
    let road = ranks.get(priority);

    if (!road) {
      ok(cueGain, 'A playing sink has an output');
      road = audio.createGain();
      road.connect(cueGain);
      ranks.set(priority, road);
    }

    return road;
  }

  function playTones(
    frequenciesHz: readonly number[],
    attacks?: readonly boolean[],
    beat?: Beat,
  ): void {
    validateFrequencies(frequenciesHz);

    if (!context || !music) {
      return;
    }

    const bank = music;
    const at = timeOf(context, beat);
    // Share the volume across the sounding parts. A rest never renumbers the other oscillators or
    // resets their phase.
    const count = frequenciesHz.filter((hz) => hz > 0).length;
    const entering = !bank.plays;

    while (bank.voices.length < frequenciesHz.length) {
      bank.voices.push(openVoice(context, bank.gate, MUSIC_DUTY[bank.voices.length] ?? 0, at));
    }

    for (const [index, voice] of bank.voices.entries()) {
      const hz = frequenciesHz[index] ?? 0;
      // A new note on a part that is already sounding is separated from the one before.
      const attack = !entering && hz > 0 && voice.hz > 0 && attacks?.[index] === true;
      const strike = attack || entering || !voice.hz;

      tune(voice, hz, at, !entering && !attack);

      // The accompaniment's notes are plucked: they start at full level and sink while they sound.
      const pluck = index === PLUCK_SLOT && hz > 0;

      // A repeated pitch or a vibrato update must not pluck the same note again.
      if (pluck && !strike) {
        continue;
      }

      const gain = voice.gain.gain;
      const level = hz > 0 ? (voice.lift * (MUSIC_LEVEL[index] ?? 1)) / count : 0;

      if (voice.pluck) {
        endPluck(gain, voice.pluck, at);
        voice.pluck = undefined;
      }

      // Fade into each new level so that a part starting or stopping mid-wave cannot click.
      const from = attack ? at + ARTICULATION_SECONDS : at;

      if (attack) {
        gain.setTargetAtTime(0, at, FADE_SECONDS);
      }

      gain.setTargetAtTime(level, from, FADE_SECONDS);

      if (pluck) {
        voice.pluck = { level, from: from + FADE_SETTLED_SECONDS, to: from + PLUCK_SECONDS };
        gain.setValueAtTime(level, voice.pluck.from);
        gain.linearRampToValueAtTime(level * PLUCK_FLOOR, voice.pluck.to);
      }
    }

    bank.plays = count > 0;
    openGate(bank, at);
  }

  function silence(beat?: Beat): void {
    if (!context || !music) {
      return;
    }

    music.plays = false;

    if (beat) {
      openGate(music, timeOf(context, beat));
    } else {
      // Muted this moment, with whatever is written ahead.
      music.gate.gain.cancelScheduledValues(context.currentTime);
      openGate(music, context.currentTime);
    }
  }

  /** Make a recording ready to play. One that cannot be read is missed and the others still sound. */
  function takeOf(
    name: string,
    audio: BaseAudioContext,
    read: () => Float32Array<ArrayBuffer>,
  ): Take | undefined {
    try {
      const samples = read();
      const buffer = audio.createBuffer(1, samples.length, RECORDING_RATE);

      buffer.copyToChannel(samples, 0);

      return { buffer, audibleSeconds: audibleSeconds(samples, RECORDING_RATE) };
    } catch (error) {
      console.warn(`The sound ${name} is unavailable`, error);

      return undefined;
    }
  }

  /** The recording of a cue, or its own samples, worked out once. */
  function takeFor(audio: BaseAudioContext, cue: Cue): Take | undefined {
    const key = cue.samples ? cue : cue.name;

    if (!takes.has(key)) {
      takes.set(
        key,
        takeOf(cue.name, audio, () => {
          ok(cue.samples, 'There is no recording of it');

          return cue.samples();
        }),
      );
    }

    return takes.get(key);
  }

  function endStrike(strike: Strike, at: number): void {
    strike.gain.gain.setTargetAtTime(0, at, CUE_FADE_SECONDS);
    strike.source.stop(at + CUE_STOP_SECONDS);
    ringing.delete(strike);
    holdings.delete(strike.holding);
  }

  /** Fade out the strikes of one cue, or all of them. */
  function stop(cue?: Cue): void {
    if (!context) {
      return;
    }

    for (const strike of ringing) {
      if (cue === undefined || strike.cue === cue) {
        endStrike(strike, context.currentTime);
      }
    }

    mix();
  }

  function play(cue: Cue): void {
    validateCue(cue);

    if (!context || !cueGain) {
      return;
    }

    const at = context.currentTime;
    const take = takeFor(context, cue);

    if (!take) {
      return;
    }

    // A held loop has one voice. Too many strikes at once: the oldest makes room.
    for (const strike of ringing) {
      if ((cue.loop && strike.cue === cue) || ringing.size >= MOST_STRIKES) {
        endStrike(strike, at);
      }
    }

    const source = context.createBufferSource();
    const gain = context.createGain();
    const holding = {
      priority: cue.priority,
      level: 10 ** (-cue.duckDb / DECIBELS_PER_TEN_FOLD),
      until: cue.loop ? Infinity : at + take.audibleSeconds,
    };
    const strike = { cue, source, gain, holding };

    source.buffer = take.buffer;
    source.loop = cue.loop === true;
    source.connect(gain).connect(roadOf(context, cue.priority));

    source.onended = () => {
      ringing.delete(strike);
    };

    ringing.add(strike);
    holdings.add(holding);
    source.start();
    mix();
  }

  function playNoise(noise: NoiseBurst): void {
    validateNoise(noise);
    // The page shares its random draws with gameplay, so the burst still takes the ones it used to.
    // The sound itself is the same every time.
    drawPulses(noise);
    play(noise.cue);
  }

  return {
    activate,
    close,
    playTones,
    playNoise,
    silence,
    play,
    stop,
    stopAll: () => {
      stop();
    },
  };
}

/** The random draws of a burst's irregular pulses, in their number and order. */
function drawPulses({ pulses }: NoiseBurst): void {
  for (let pulse = 0; pulse < pulses; pulse++) {
    Math.random();
  }
}
