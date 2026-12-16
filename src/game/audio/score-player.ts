import score from './compiled-score.js';
import { GameParameters } from '../parameters.js';
import { type ScoreInstrument, type ScoreInstruments, soundCue } from './score.js';
import { CueBook } from './cue-book.js';
import { SoundCueId } from './sound-cues.js';
import { requiredAt } from '../encoding.js';
import { PlayingPart, type VoiceSignal } from './playing-part.js';
import type { GameSpeaker } from './speaker.js';
import { AUDIBLE_FLOOR_HZ, pitchBand, sameNoteWithinBands } from './pc-speaker-model.js';

/**
 * The score has three voices, named for what the street theme plays on each: its tracks in this
 * order. An effect's tracks sit in the same three seats; each seat has a music part and an effect part.
 */
const VOICE_NAMES = ['arpeggio', 'pulse', 'melody'] as const;

type Voice = (typeof VOICE_NAMES)[number];

type Voices<T> = Readonly<Record<Voice, T>>;

function voicesOf<T>(make: (voice: Voice) => T): Voices<T> {
  return { arpeggio: make('arpeggio'), pulse: make('pulse'), melody: make('melody') };
}

/** Voices step from the melody back, so the arpeggio, the lead the others follow, advances last. */
const VOICE_STEP_ORDER = ['melody', 'pulse', 'arpeggio'] as const satisfies readonly Voice[];
/** The speaker alternates between the arpeggio and the melody; the pulse never drives it. */
const SPEAKER_VOICES = { first: 'arpeggio', last: 'melody' } as const;

type SpeakerVoice = (typeof SPEAKER_VOICES)[keyof typeof SPEAKER_VOICES];

/** Audio ticks run this many sequencer steps. */
const STEPS_PER_TICK = 2;

/** After an effect the street theme waits this many steps before it starts again. */
const THEME_WAIT_STEPS = 15;
/** The wait grows back to that, one step for every this many steps the theme plays. */
const THEME_RECOVERY_STEPS = 8;

/**
 * How long the street theme must still wait before it starts again. It is the full wait after every
 * step of an effect, counts down while the theme is held back, and after the theme restarts grows
 * back to the full wait (so a request that ends before its first step finds a shorter wait).
 */
class ThemeWait {
  private steps = THEME_WAIT_STEPS;
  private stepsSinceGrowth = 0;

  /** A step of an effect: whatever follows waits the full time. */
  effectStep(): void {
    this.steps = THEME_WAIT_STEPS;
  }

  /** A step of the held-back theme; whether it is still held back after it. */
  holdBack(): boolean {
    if (this.steps === 0) {
      return false;
    }

    this.steps--;

    return true;
  }

  /** A step of the playing theme. */
  themeStep(): void {
    if (this.steps < THEME_WAIT_STEPS && ++this.stepsSinceGrowth === THEME_RECOVERY_STEPS) {
      this.stepsSinceGrowth = 0;
      this.steps++;
    }
  }
}

/**
 * A frequency of the saved title performance, counted in `frequencyStepHz` steps: every frequency
 * a voice sounds is a whole number of them, and `sweepFrequency` snaps to them (see `pc-speaker-model.ts`).
 */
const units = (count: number): number => count * score.frequencyStepHz;

/** An instrument with no gate, slide or vibrato: a voice takes its own from the score's first event. */
const UNSET_INSTRUMENT: ScoreInstrument = {
  transpose: 0,
  gateOpen: false,
  glideHz: null,
  vibrato: null,
};

function voiceOf(
  instruments: ScoreInstruments,
  patch: string,
  saved: ConstructorParameters<typeof PlayingPart>[1],
): PlayingPart {
  const instrument = instruments[patch];

  if (!instrument) {
    throw new Error(`Missing title instrument ${patch}`);
  }

  return new PlayingPart(instrument, saved);
}

/**
 * The music's own parts: the theme played silently from its start up to where the title enters it
 * (`enter after` in its score), with every voice's vibrato armed as at the start.
 */
function titleParts(instruments: ScoreInstruments): Voices<PlayingPart> {
  const music = soundCue(SoundCueId.StreetTheme);
  const parts = music.parts.map((part) => {
    const player = new PlayingPart(UNSET_INSTRUMENT);

    player.start(music, part);
    player.rearmVibrato();

    return player;
  });
  const [arpeggio, pulse, melody, ...others] = parts;

  if (arpeggio === undefined || pulse === undefined || melody === undefined || others.length > 0) {
    throw new Error(`The street theme has ${String(parts.length)} parts, not three voices`);
  }

  const voices: Voices<PlayingPart> = { arpeggio, pulse, melody };
  const signals = voicesOf(newSignal);

  for (let step = 0; step < music.enterAfterSteps; step++) {
    for (const voice of VOICE_STEP_ORDER) {
      voices[voice].advance(instruments, arpeggio, signals[voice]);
    }
  }

  return voices;
}

/** The pitches each voice was left on, in `frequencyStepHz` steps: where it was heading, where it sounded, where its vibrato was and where it had last been heading. */
const PARKED_STEPS = {
  arpeggio: { target: 4288, sounding: 4544, vibrato: 4544, previousTarget: 192 },
  pulse: { target: 7216, sounding: 7216, vibrato: 7216, previousTarget: 48 },
  melody: { target: 5088, sounding: 4992, vibrato: 4992, previousTarget: 224 },
} as const;

function parkedPitches(steps: (typeof PARKED_STEPS)[Voice]): {
  targetHz: number;
  frequencyHz: number;
  vibratoHz: number;
  previousVibratoTargetHz: number;
} {
  return {
    targetHz: units(steps.target),
    frequencyHz: units(steps.sounding),
    vibratoHz: units(steps.vibrato),
    previousVibratoTargetHz: units(steps.previousTarget),
  };
}

/**
 * What one hears of these: at the very start of the knockdown, before its own notes begin, the three
 * voices still sound the pitches they were left on, each with its vibrato running: a C on the
 * arpeggio, an A on the pulse (both in the fourth octave) and a pitch between notes on the melody. The numbers are
 * the voices' timer values as they stood before any effect had played, and every recorded tick of
 * the knockdown (tests/audio-cues) depends on them to the last unit.
 */
function parkedVoices(instruments: ScoreInstruments): Voices<PlayingPart> {
  return {
    arpeggio: voiceOf(instruments, 'knockdown-vibrato', {
      octave: 4,
      ...parkedPitches(PARKED_STEPS.arpeggio),
      vibratoSteps: 2,
      vibratoRising: false,
    }),
    pulse: voiceOf(instruments, 'knockdown-vibrato', {
      octave: 4,
      ...parkedPitches(PARKED_STEPS.pulse),
      vibratoSteps: 1,
      vibratoRising: true,
    }),
    melody: voiceOf(instruments, 'knockdown-vibrato', {
      octave: 4,
      ...parkedPitches(PARKED_STEPS.melody),
      vibratoSteps: 0,
      vibratoRising: false,
    }),
  };
}

function newSignal(): VoiceSignal {
  return { frequencyHz: 0, triggered: false };
}

/**
 * What a voice asks of the speaker. A slide sounds like many short notes: the speaker is asked again
 * each time the pitch moves into another band, once more to settle on its exact pitch, and while a
 * new note is held. Interruptions can occur between any two of these ticks. Both remembered values
 * are voice frequencies in Hz.
 */
class VoiceEnvelope {
  private lastFrequencyHz = 0;
  private settledFrequencyHz = 0;
  offer(signal: VoiceSignal): number | null {
    const { frequencyHz } = signal;

    if (frequencyHz < AUDIBLE_FLOOR_HZ) {
      return null;
    }

    const enteredNewBand = pitchBand(frequencyHz) !== pitchBand(this.lastFrequencyHz);
    const needsAdjustment = !sameNoteWithinBands(frequencyHz, this.settledFrequencyHz);

    if (!enteredNewBand && !needsAdjustment && !signal.triggered) {
      return null;
    }

    this.lastFrequencyHz = frequencyHz;

    if (!enteredNewBand) {
      this.settledFrequencyHz = frequencyHz;

      if (!needsAdjustment) {
        signal.triggered = false;
      }
    }

    return frequencyHz;
  }
}

export class ScorePlayer {
  /** @param book The cues the game can play: the shipped ones and the ones its families bring. */
  constructor(private readonly book: CueBook = new CueBook()) {}

  /** The cue being played (the street theme between effects); silence until the title starts it. */
  private current: SoundCueId = SoundCueId.Silence;
  /** The cue whose voices have been started; silence forces the next step to start `current` afresh. */
  private started: SoundCueId = SoundCueId.Silence;
  soundEnabled = true;
  musicEnabled = true;
  /** What each outer voice has asked of the speaker so far. */
  private readonly firstEnvelope = new VoiceEnvelope();
  private readonly lastEnvelope = new VoiceEnvelope();
  /** The outer voice the speaker played last; the other has the next say when both ask. */
  private speakerVoiceCursor: SpeakerVoice = SPEAKER_VOICES.first;

  /** The music's parts, one per voice; the arpeggio is the lead the other voices follow. */
  readonly music = titleParts(score.instruments);
  /** The effects' parts, one per voice. */
  readonly effects = parkedVoices(score.instruments);

  readonly signals: Voices<VoiceSignal> = voicesOf(newSignal);

  private readonly themeWait = new ThemeWait();

  /** The cue that is playing: the street theme between effects, silence before the title starts it. */
  get playing(): SoundCueId {
    return this.current;
  }

  /** Asks for an effect: it starts from its beginning only when its priority is above the cue playing. */
  play(cue: SoundCueId): void {
    if (this.book.place(cue) > this.book.place(this.current)) {
      this.current = cue;
      this.started = SoundCueId.Silence;
    }
  }

  /** Goes back to the street theme; the theme restarts only if it was not the cue last started. */
  playMusic(): void {
    this.current = SoundCueId.StreetTheme;
  }

  /**
   * The extra-life fanfare takes over whatever is playing, whatever its priority. Unlike `play` it does
   * not restart: a second life awarded while the fanfare still plays (or has just ended) selects the
   * cue that has already been started, because the original's award routine stored the cue directly, with no
   * priority test or restart.
   */
  playExtraLife(): void {
    this.current = SoundCueId.ExtraLife;
  }

  private quietVoices(): void {
    for (const signal of Object.values(this.signals)) {
      signal.frequencyHz = 0;
      signal.triggered = false;
    }
  }

  private advanceStep(): void {
    const cue = this.current;

    if (cue === SoundCueId.Silence) {
      return;
    }

    const music = cue === SoundCueId.StreetTheme;
    const voicesPlay = music ? this.resumeMusic(cue) : this.startEffect(cue);

    if (voicesPlay) {
      this.playVoices(music);
    }
  }

  /**
   * The music's step: after an effect the theme is held back for its wait, then restarts (and the wait
   * grows back, see `ThemeWait`). False while it is held back.
   */
  private resumeMusic(cue: SoundCueId): boolean {
    if (this.started !== cue) {
      if (this.themeWait.holdBack()) {
        return false;
      }

      this.started = cue;
      this.quietVoices();
    }

    this.themeWait.themeStep();

    return true;
  }

  /** An effect's step: its first step starts the cue's parts and plays no voice yet (false). */
  private startEffect(cue: SoundCueId): boolean {
    this.themeWait.effectStep();

    if (this.started === cue) {
      return true;
    }

    this.started = cue;
    this.quietVoices();
    const effect = this.book.score(cue);

    for (const [seat, part] of effect.parts.entries()) {
      // A cue's part count is its own data, so this seat is checked.
      const track = this.effects[requiredAt(VOICE_NAMES, seat)];

      track.stop();
      track.start(effect, part);
    }

    return false;
  }

  /** Advances the three voices of the music or of the effect, in the original's voice order. */
  private playVoices(music: boolean): void {
    const parts = music ? this.music : this.effects;
    const leadTrack = this.music.arpeggio;
    let hadActivePart = false;
    let stillPlaying = false;

    for (const voice of VOICE_STEP_ORDER) {
      const part = parts[voice];

      hadActivePart ||= part.active;
      part.advance(this.book.instruments, leadTrack, this.signals[voice]);
      stillPlaying ||= part.active;
    }

    // Return to music once, when the last effect part ends. A second extra
    // life awarded during that return selects the already-ended cue directly.
    if (!music && hadActivePart && !stillPlaying) {
      this.current = SoundCueId.StreetTheme;
    }
  }

  tick(speaker: GameSpeaker): void {
    if (!this.soundEnabled) {
      return;
    }

    if (this.current === SoundCueId.StreetTheme && !this.musicEnabled) {
      speaker.silence();

      return;
    }

    for (let step = 0; step < STEPS_PER_TICK; step++) {
      this.advanceStep();
    }

    this.refreshSpeaker(speaker);
  }

  /**
   * One refresh of the speaker: each outer voice offers its tone, and when both have something new
   * they take turns. Silences the speaker when neither does. Gives the voice that played and its
   * frequency.
   */
  private refreshSpeaker(speaker: GameSpeaker): {
    voice: Voice | null;
    frequencyHz: number | null;
  } {
    // The inner part advances in the score but never drives a speaker refresh.
    // Both outer envelopes refresh before the alternating choice is made.
    const firstHz = this.firstEnvelope.offer(this.signals[SPEAKER_VOICES.first]);
    const lastHz = this.lastEnvelope.offer(this.signals[SPEAKER_VOICES.last]);
    const useLast =
      lastHz !== null && (firstHz === null || this.speakerVoiceCursor === SPEAKER_VOICES.first);
    const frequencyHz = useLast ? lastHz : firstHz;

    if (frequencyHz === null) {
      speaker.silence();

      return { voice: null, frequencyHz: null };
    }

    this.speakerVoiceCursor = useLast ? SPEAKER_VOICES.last : SPEAKER_VOICES.first;
    speaker.playTone(frequencyHz);

    return { voice: this.speakerVoiceCursor, frequencyHz };
  }

  /** The impact's noise on the speaker: how long it lasts, none when the sound is off. */
  playNoiseBurst(speaker: GameSpeaker): number {
    if (!this.soundEnabled) {
      return 0;
    }

    speaker.playNoise(GameParameters.audio.impact.milliseconds);

    return GameParameters.audio.impact.milliseconds;
  }
}
