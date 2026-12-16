import {
  FREQUENCY_STEP_HZ,
  SCORE_INSTRUMENTS,
  type ScoreInstrument,
  type ScoreInstruments,
  soundCue,
} from './music.js';
import { CUE_PRIORITIES, SoundCueId } from './sound-cues.js';
import { requiredAt, requiredNamed } from '../encoding.js';
import { PlayingPart, type VoiceSignal, type VoiceState } from './part.js';
import { type GameSpeaker, SpeakerMixer } from './speaker.js';

/** The score has three voices; each has a music track and an effect track. */
type Voice = 0 | 1 | 2;

type Voices<T> = readonly [T, T, T];

/** Voices step from the highest so the lead voice, which the others follow, advances last. */
const VOICE_STEP_ORDER = [2, 1, 0] as const satisfies readonly Voice[];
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
 * A frequency of the saved title performance, counted in `FREQUENCY_STEP_HZ` steps: every frequency
 * a voice sounds is a whole number of them, and `sweepFrequency` snaps to them (see `pc-speaker-model.ts`).
 */
const units = (count: number): number => count * FREQUENCY_STEP_HZ;

/**
 * The title starts the street theme at its last refrain: this many steps into the score, at the
 * seventh `walking-line` of the arpeggio, the first `bass-pulse` and the first `fanfare-call`. Playing
 * the score that far gives the original's saved performance of the arpeggio and the pulse, notes,
 * releases and vibrato phase; of the melody it gives the place only.
 */
const TITLE_ENTRANCE_STEPS = 1160;

/**
 * The melody's pitch and vibrato at that place as the original saved them, which silent play of the
 * score does not reach (it arrives eight units later, with the vibrato half a swing on).
 */
const TITLE_MELODY_STATE: VoiceState = {
  frequencyHz: units(8114),
  vibratoHz: units(8114),
  vibratoSteps: 2,
  vibratoRising: true,
};

/** An instrument with no gate, slide or vibrato: a voice takes its own from the score's first event. */
const UNSET_INSTRUMENT: ScoreInstrument = {
  transpose: 0,
  gateOpen: false,
  glideHz: null,
  vibrato: null,
};

function voiceOf(instruments: ScoreInstruments, patch: string): PlayingPart {
  const instrument = instruments[patch];

  if (!instrument) {
    throw new Error(`Missing title instrument ${patch}`);
  }

  return new PlayingPart(instrument);
}

/** The music's own parts: the theme played silently from its start up to the title's entrance. */
function titleParts(instruments: ScoreInstruments): Voices<PlayingPart> {
  const music = soundCue(SoundCueId.StreetTheme);
  const parts = music.parts.map((part) => {
    const player = new PlayingPart(UNSET_INSTRUMENT);

    player.start(music, part);

    return player;
  });
  const [lead, second, third, ...others] = parts;

  if (lead === undefined || second === undefined || third === undefined || others.length > 0) {
    throw new Error(`The street theme has ${String(parts.length)} parts, not three voices`);
  }

  const voices: Voices<PlayingPart> = [lead, second, third];
  const signals = [newSignal(), newSignal(), newSignal()] as const;

  for (let step = 0; step < TITLE_ENTRANCE_STEPS; step++) {
    for (const voice of VOICE_STEP_ORDER) {
      voices[voice].advance(instruments, lead, signals[voice]);
    }
  }

  third.resume(TITLE_MELODY_STATE);

  return voices;
}

/** A first effect beginning with a hold inherits these three distinct parked voices. */
function parkedVoices(instruments: ScoreInstruments): Voices<PlayingPart> {
  const voice = (patch: string): PlayingPart => voiceOf(instruments, patch);

  return [
    voice('knockdown-vibrato').resume({
      note: 'C',
      octave: 4,
      targetHz: units(4288),
      frequencyHz: units(4544),
      vibratoHz: units(4544),
      vibratoSteps: 2,
      previousVibratoTargetHz: units(192),
    }),
    voice('knockdown-vibrato').resume({
      note: 'A',
      octave: 4,
      targetHz: units(7216),
      frequencyHz: units(7216),
      vibratoHz: units(7216),
      vibratoSteps: 1,
      vibratoRising: true,
      previousVibratoTargetHz: units(48),
    }),
    voice('knockdown-vibrato').resume({
      octave: 4,
      targetHz: units(5088),
      frequencyHz: units(4992),
      vibratoHz: units(4992),
      previousVibratoTargetHz: units(224),
    }),
  ];
}

function newSignal(): VoiceSignal {
  return { frequencyHz: 0, triggered: false };
}

function priorityOf(cue: SoundCueId): number {
  return requiredNamed(CUE_PRIORITIES, cue);
}

export class ScorePlayer {
  /** The cue being played (the street theme between effects); silence until the title starts it. */
  private current: SoundCueId = SoundCueId.Silence;
  /** The cue whose voices have been started; silence forces the next step to start `current` afresh. */
  private started: SoundCueId = SoundCueId.Silence;
  soundEnabled = true;
  musicEnabled = true;
  /** Renders the voices as the speaker hears them; it reads this player's signals and switches. */
  readonly speaker: SpeakerMixer = new SpeakerMixer(this);
  speakerVoiceCursor = 0;

  /** The music's parts, one per voice; the first is the lead the other voices follow. */
  readonly music = titleParts(SCORE_INSTRUMENTS);
  /** The effects' parts, one per voice. */
  readonly effects = parkedVoices(SCORE_INSTRUMENTS);

  readonly signals: Voices<VoiceSignal> = [newSignal(), newSignal(), newSignal()];

  private readonly themeWait = new ThemeWait();

  /** The cue that is playing: the street theme between effects, silence before the title starts it. */
  get playing(): SoundCueId {
    return this.current;
  }

  /** Asks for an effect: it starts from its beginning only when its priority is above the cue playing. */
  play(cue: SoundCueId): void {
    if (priorityOf(cue) > priorityOf(this.current)) {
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
    for (const signal of this.signals) {
      signal.frequencyHz = 0;
      signal.triggered = false;
    }
  }

  advanceStep(): void {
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
   * The music's step: after an effect it waits out its resume delay, then restarts the theme and fades
   * the delay back up. False while the delay holds the music back.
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
    const effect = soundCue(cue);

    for (const [voice, part] of effect.parts.entries()) {
      // A cue's part count is its own data, so this index is checked.
      const track = requiredAt(this.effects, voice);

      track.stop();
      track.start(effect, part);
    }

    return false;
  }

  /** Advances the three voices of the music or of the effect, in the original's voice order. */
  private playVoices(music: boolean): void {
    const parts = music ? this.music : this.effects;
    const [leadTrack] = this.music;
    let hadActivePart = false;
    let stillPlaying = false;

    for (const voice of VOICE_STEP_ORDER) {
      const part = parts[voice];

      hadActivePart ||= part.active;
      part.advance(SCORE_INSTRUMENTS, leadTrack, this.signals[voice]);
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

    this.speaker.renderTick(speaker);
  }
}
