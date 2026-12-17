import score from './compiled-score.js';
import {
  type ScoreEvent,
  type ScoreInstrument,
  type ScoreInstruments,
  type ScorePart,
  type SoundCue,
  soundCue,
  type Vibrato,
} from './score.js';
import { CueBook } from './cue-book.js';
import { SoundCueId } from './sound-cues.js';
import { requiredAt } from '../utils.js';
import { type GameSpeaker, WebAudioSpeaker } from './speaker.js';

// The voice: one part of the score being played, bar by bar and event by event, with the instrument's
// transposition, glide and vibrato applied to each step's pitch.

/** What a part plays: a tone or a rest, not an instrument change. */
type NoteEvent = Exclude<ScoreEvent, { kind: 'instrument' }>;

/** Octaves the speaker's tone table covers; a transposition beyond them is silent. */
const OCTAVE_COUNT = 16;

function isTabulatedOctave(octave: number): boolean {
  return octave >= 0 && octave < OCTAVE_COUNT;
}

function atOctave(frequencyHz: number, octave: number): number {
  // Out-of-range transpositions in the octave sweeps collapse to zero. In-range
  // sweeps fold at the measured upper edge and can become audible again.
  return isTabulatedOctave(octave) ? WebAudioSpeaker.sweepFrequency(frequencyHz * 2 ** octave) : 0;
}

interface VoiceSignal {
  frequencyHz: number;
  triggered: boolean;
}

/** A voice's saved performance: what it was sounding and the vibrato phase it carries on from. */
interface VoiceState {
  readonly octave: number;
  readonly targetHz: number;
  readonly frequencyHz: number;
  readonly vibratoHz: number;
  readonly vibratoSteps: number;
  readonly vibratoRising: boolean;
  readonly previousVibratoTargetHz: number;
}

/** Where a voice is in its track: a bar (a named phrase) and the next event of that phrase. */
class TrackCursor {
  private cue: SoundCue | null = null;
  private part: ScorePart | null = null;
  private bar = 0;
  private nextEvent = 0;

  get active(): boolean {
    return this.part !== null;
  }

  start(cue: SoundCue, part: ScorePart, bar: number, nextEvent: number): void {
    this.cue = cue;
    this.part = part;
    this.bar = bar;
    this.nextEvent = nextEvent;
  }

  stop(): void {
    this.part = null;
  }

  /** The next event, going round a loop; the end of a track without one stops the cursor. */
  next(): ScoreEvent | undefined {
    const { cue, part } = this;

    if (!part || !cue) {
      return;
    }

    for (;;) {
      if (this.bar === part.bars.length) {
        if (part.loopFrom === null) {
          this.stop();

          return;
        }

        this.bar = part.loopFrom;
      }

      const phrase = cue.phrases[part.bars[this.bar] ?? ''];

      if (!phrase) {
        throw new Error(`Missing phrase in ${cue.name} at bar ${String(this.bar)}`);
      }

      const event = phrase[this.nextEvent];

      if (event) {
        this.nextEvent++;

        return event;
      }

      this.bar++;
      this.nextEvent = 0;
    }
  }
}

/**
 * The oscillator of an instrument's vibrato: the pitch it swings around, how many steps are left of
 * the half cycle and its direction. A new wave starts at the middle of a half cycle, rising.
 */
class VibratoWave {
  hz = 0;
  stepsLeft = 0;
  rising = false;
  /** The target the wave last started for, to tell a new refresh band from the same one. */
  previousTargetHz = 0;
  /** Whether the next glide or retune starts a new wave: set by every untied onset. */
  restartPending = false;

  private restart(vibrato: Vibrato): void {
    this.stepsLeft = Math.floor(vibrato.halfCycleSteps / 2);
    this.rising = true;
    this.restartPending = false;
  }

  /** A slide carries the wave with it; a new onset since the last slide starts it afresh. */
  followSlide(frequencyHz: number, vibrato: Vibrato): void {
    this.hz = frequencyHz;

    if (this.restartPending) {
      this.restart(vibrato);
    }
  }

  /** Without a slide a new wave starts when the target left its pitch band. */
  retune(targetHz: number, vibrato: Vibrato): void {
    // Two targets a whole number of bands apart share the old vibrato phase.
    if (!WebAudioSpeaker.sameNoteWithinBands(this.previousTargetHz, targetHz)) {
      this.previousTargetHz = targetHz;
      this.hz = targetHz;
      this.restart(vibrato);
    }
  }

  /** One step of the wave; whether the voice takes it on (a stepped patch only at two points). */
  step(vibrato: Vibrato): boolean {
    this.stepsLeft--;

    if (this.stepsLeft < 0) {
      this.stepsLeft = vibrato.halfCycleSteps - 1;
      this.rising = !this.rising;
    }

    this.hz = WebAudioSpeaker.sweepFrequency(
      this.hz + (this.rising ? vibrato.stepHz : -vibrato.stepHz),
    );

    return (
      !vibrato.stepped ||
      this.stepsLeft === 0 ||
      this.stepsLeft === Math.floor(vibrato.halfCycleSteps / 2)
    );
  }
}

/** One voice of the score: where it is in its track and the pitch it sounds. */
export class PlayingPart {
  private readonly cursor = new TrackCursor();
  private readonly wave = new VibratoWave();
  // What the voice is sounding. The voice hands its pitch and gate to the speaker through the
  // VoiceSignal given to advance(); only the audio tests read these fields directly.
  private remainingSteps = 0;
  private legato = false;
  private gateOpen = false;
  private targetHz = 0;
  private frequencyHz = 0;
  private octave = 0;
  /** A voice given a saved performance carries on from it. */
  constructor(
    private instrument: ScoreInstrument,
    saved?: VoiceState,
  ) {
    if (saved !== undefined) {
      this.octave = saved.octave;
      this.targetHz = saved.targetHz;
      this.frequencyHz = saved.frequencyHz;
      this.wave.hz = saved.vibratoHz;
      this.wave.stepsLeft = saved.vibratoSteps;
      this.wave.rising = saved.vibratoRising;
      this.wave.previousTargetHz = saved.previousVibratoTargetHz;
    }
  }

  get active(): boolean {
    return this.cursor.active;
  }

  start(cue: SoundCue, part: ScorePart, bar = 0, nextEvent = 0): void {
    this.cursor.start(cue, part, bar, nextEvent);
    this.remainingSteps = 0;
  }

  stop(): void {
    this.cursor.stop();
    this.release();
  }

  /** What a voice that has ended leaves behind. */
  private release(): void {
    this.legato = false;
    this.gateOpen = false;
    // A leading hold in a replacement effect inherits the previous voice's
    // frequency and vibrato phase. Its old transposition and slide end here.
    this.instrument = { ...this.instrument, transpose: 0, glideHz: null };
  }

  /** Every untied onset of another voice rearms this one's vibrato; its next glide observes it. */
  rearmVibrato(): void {
    this.wave.restartPending = true;
  }

  private modulate(): void {
    const { glideHz, vibrato } = this.instrument;

    if (glideHz !== null) {
      this.glide(glideHz);

      // A slide-only patch leaves the previous vibrato oscillator parked. A
      // replacement patch can continue that phase even after several glides.
      if (vibrato) {
        this.wave.followSlide(this.frequencyHz, vibrato);
      }
    } else if (vibrato) {
      this.wave.retune(this.targetHz, vibrato);
    } else {
      this.frequencyHz = this.targetHz;
    }

    if (vibrato && this.wave.step(vibrato)) {
      this.frequencyHz = this.wave.hz;
    }
  }

  /** Slides the frequency one step towards the target. */
  private glide(glideHz: number): void {
    if (this.frequencyHz === this.targetHz) {
      return;
    }

    const rising = this.frequencyHz < this.targetHz;
    const step = atOctave(glideHz, this.octave);
    const changed = WebAudioSpeaker.sweepFrequency(this.frequencyHz + (rising ? step : -step));

    this.frequencyHz = rising ? Math.min(changed, this.targetHz) : Math.max(changed, this.targetHz);
  }

  advance(instruments: ScoreInstruments, musicLead: PlayingPart, signal: VoiceSignal): void {
    if (!this.active) {
      return;
    }

    if (this.remainingSteps > 1) {
      this.remainingSteps--;

      if (this.remainingSteps === 1 && !this.legato) {
        this.gateOpen = false;
      }
    } else {
      const event = this.readNote(instruments);

      if (!event) {
        return;
      }

      this.startNote(event, musicLead);
    }

    this.modulate();
    signal.frequencyHz = this.frequencyHz;
    signal.triggered = this.gateOpen;
  }

  /** The next tone or rest of the part; instrument changes before it take effect on the way. */
  private readNote(instruments: ScoreInstruments): NoteEvent | undefined {
    let event = this.cursor.next();

    while (event?.kind === 'instrument') {
      const patch = instruments[event.instrument];

      if (!patch) {
        throw new Error(`Missing score instrument ${event.instrument}`);
      }

      this.instrument = patch;
      this.gateOpen = patch.gateOpen;
      event = this.cursor.next();
    }

    if (!event && !this.active) {
      this.release();
    }

    return event;
  }

  private startNote(event: NoteEvent, musicLead: PlayingPart): void {
    if (event.kind === 'tone') {
      this.octave = event.octave + this.instrument.transpose;
      this.targetHz = isTabulatedOctave(this.octave)
        ? WebAudioSpeaker.sweepFrequency(event.frequencyHz * 2 ** this.instrument.transpose)
        : 0;
      this.gateOpen = true;
    }

    if (!this.legato) {
      this.frequencyHz = this.targetHz;
      // Every untied onset rearms the music lead, including effect onsets
      // while that lead is suspended. The next lead glide observes it.
      musicLead.rearmVibrato();
    }

    this.legato = event.legato;
    this.remainingSteps = event.steps;
  }
}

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

/** A pitch of a parked voice, which is a whole number of the speaker's pitch units (see `WebAudioSpeaker`). */
const units = (count: number): number => count * score.frequencyUnitHz;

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

/**
 * What one hears of these: at the very start of the knockdown, before its own notes begin, the three
 * voices still sound the pitches they were left on, each with its vibrato running: a C on the
 * arpeggio, an A on the pulse (both in the fourth octave) and a pitch between notes on the melody. The numbers are
 * the voices' pitches as the original's timer values gave them before any effect had played, and every recorded tick of
 * the knockdown (tests/audio-cues) depends on them to the last unit.
 */
/* eslint-disable @typescript-eslint/no-magic-numbers -- measured pitches, each a whole number of the speaker's pitch units */
function parkedVoices(instruments: ScoreInstruments): Voices<PlayingPart> {
  return {
    arpeggio: voiceOf(instruments, 'knockdown-vibrato', {
      octave: 4,
      targetHz: units(4288),
      frequencyHz: units(4544),
      vibratoHz: units(4544),
      previousVibratoTargetHz: units(192),
      vibratoSteps: 2,
      vibratoRising: false,
    }),
    pulse: voiceOf(instruments, 'knockdown-vibrato', {
      octave: 4,
      targetHz: units(7216),
      frequencyHz: units(7216),
      vibratoHz: units(7216),
      previousVibratoTargetHz: units(48),
      vibratoSteps: 1,
      vibratoRising: true,
    }),
    melody: voiceOf(instruments, 'knockdown-vibrato', {
      octave: 4,
      targetHz: units(5088),
      frequencyHz: units(4992),
      vibratoHz: units(4992),
      previousVibratoTargetHz: units(224),
      vibratoSteps: 0,
      vibratoRising: false,
    }),
  };
}
/* eslint-enable @typescript-eslint/no-magic-numbers */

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

    if (frequencyHz < WebAudioSpeaker.audibleFloorHz) {
      return null;
    }

    const enteredNewBand =
      WebAudioSpeaker.pitchBand(frequencyHz) !== WebAudioSpeaker.pitchBand(this.lastFrequencyHz);
    const needsAdjustment = !WebAudioSpeaker.sameNoteWithinBands(
      frequencyHz,
      this.settledFrequencyHz,
    );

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
  /** The cue whose voices were started last. */
  private started: SoundCueId = SoundCueId.Silence;
  /** The next step starts `current` afresh, also when its voices are the ones started last. */
  private restartPending = false;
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

  /*
   * The three ways to change what is playing:
   *
   *                   only if stronger    from its beginning
   *   play            yes                 always
   *   playMusic       no                  unless the theme was started last
   *   playExtraLife   no                  unless the fanfare was started last
   */

  /** Asks for an effect. */
  play(cue: SoundCueId): void {
    if (this.book.place(cue) > this.book.place(this.current)) {
      this.current = cue;
      this.restartPending = true;
    }
  }

  /** Goes back to the street theme. */
  playMusic(): void {
    this.current = SoundCueId.StreetTheme;
  }

  /**
   * The extra-life fanfare. A second life awarded while it still plays, or has just ended, does not
   * start it again: the original's award stored the cue directly.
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
    if (this.restartPending || this.started !== cue) {
      if (this.themeWait.holdBack()) {
        return false;
      }

      this.started = cue;
      this.restartPending = false;
      this.quietVoices();
    }

    this.themeWait.themeStep();

    return true;
  }

  /** An effect's step: its first step starts the cue's parts and plays no voice yet (false). */
  private startEffect(cue: SoundCueId): boolean {
    this.themeWait.effectStep();

    if (!this.restartPending && this.started === cue) {
      return true;
    }

    this.started = cue;
    this.restartPending = false;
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
   * they take turns. Silences the speaker when neither does.
   */
  private refreshSpeaker(speaker: GameSpeaker): void {
    // The inner part advances in the score but never drives a speaker refresh.
    // Both outer envelopes refresh before the alternating choice is made.
    const firstHz = this.firstEnvelope.offer(this.signals[SPEAKER_VOICES.first]);
    const lastHz = this.lastEnvelope.offer(this.signals[SPEAKER_VOICES.last]);
    const useLast =
      lastHz !== null && (firstHz === null || this.speakerVoiceCursor === SPEAKER_VOICES.first);
    const frequencyHz = useLast ? lastHz : firstHz;

    if (frequencyHz === null) {
      speaker.silence();

      return;
    }

    this.speakerVoiceCursor = useLast ? SPEAKER_VOICES.last : SPEAKER_VOICES.first;
    speaker.playTone(frequencyHz);
  }
}
