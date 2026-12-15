import { SCORE_INSTRUMENTS, type ScoreInstruments, soundCue } from '../../data/music.js';
import { SoundCueId } from '../../data/sound-cues.js';
import { SoundSequence } from '../game-rules.js';
import { requiredAt } from '../encoding.js';
import { PlayingPart, type VoiceSignal } from './part.js';
import type { GameComponents } from '../components.js';
import type { GameSpeaker } from './speaker.js';

/** Music tracks come first, then the effect tracks; each group has one track per voice. */
const VOICES = 3;
const FIRST_EFFECT_TRACK = VOICES;
/** Voices step from the highest so the lead voice, which the others follow, advances last. */
const VOICE_STEP_ORDER = [2, 1, 0] as const;
/** The music's first track is the lead the other voices follow. */
const MUSIC_LEAD_TRACK = 0;
/** Audio ticks run this many sequencer steps. */
const STEPS_PER_TICK = 2;
/**
 * Priority of each sound cue. An actor's cue replaces the playing one only when its priority is
 * higher, so the music always yields.
 */
const CUE_PRIORITIES: Readonly<Record<keyof typeof SoundCueId, number>> = {
  Silence: 0,
  StreetTheme: 0,
  HeldStrikeFinale: 255,
  BulldogAttack: 127,
  ExtraLife: 126,
  UnusedRisingSlide: 100,
  GrannyTurn: 1,
  ForwardStrike: 0,
  LowHit: 129,
  SpinningHit: 129,
  MafiosoMiddleStrike: 4,
  Jump: 90,
  Landing: 1,
  UnusedOctaveSweep: 120,
  LiftStrike: 3,
  Punch: 0,
  MafiosoOuterStrike: 4,
  Knockback: 0,
  GrannyProjectile: 126,
  UnusedSustainedFifth: 0,
  HeldStrike: 130,
  FuseImpact: 160,
  Recovery: 160,
  Knockdown: 255,
};
/** The priorities by selector, for the actors that compare the cue they request with the playing one. */
const SEQUENCE_PRIORITIES: readonly number[] = Object.entries(SoundCueId).reduce<number[]>(
  (priorities, [name, selector]) => {
    priorities[selector] = CUE_PRIORITIES[name as keyof typeof SoundCueId];

    return priorities;
  },
  [],
);

const STEPS_PER_MUSIC_FADE = 8;
const EFFECT_RELEASE_STEPS = 15;

interface TitleEntrance {
  readonly patch: string;
  readonly phrase: string;
  readonly visit: number;
  readonly nextEvent: number;
  readonly state: Partial<PlayingPart>;
}

// The saved title performance includes each voice's release and vibrato phase.
const titleEntrances: Readonly<Record<string, TitleEntrance>> = {
  arpeggio: {
    patch: 'street-arpeggio',
    phrase: 'walking-line',
    visit: 7,
    nextEvent: 2,
    state: {
      note: 'C',
      octave: 2,
      targetHz: 65.53458939045508,
      frequencyHz: 65.53458939045508,
      remainingSteps: 1,
      restartVibrato: true,
    },
  },
  pulse: {
    patch: 'street-pulse',
    phrase: 'bass-pulse',
    visit: 1,
    nextEvent: 2,
    state: {
      note: 'C',
      octave: 3,
      targetHz: 131.06917878091016,
      frequencyHz: 131.06917878091016,
      remainingSteps: 1,
      vibratoHz: 131.06917878091016,
      vibratoSteps: 4,
      previousVibratoTargetHz: 5.868769199145232,
    },
  },
  melody: {
    patch: 'street-fanfare',
    phrase: 'fanfare-call',
    visit: 1,
    nextEvent: 3,
    state: {
      note: 'C',
      octave: 5,
      targetHz: 524.2767151236407,
      frequencyHz: 496.03326335275426,
      remainingSteps: 1,
      vibratoHz: 496.03326335275426,
      vibratoSteps: 2,
      vibratoRising: true,
    },
  },
};

function openingParts(instruments: ScoreInstruments): PlayingPart[] {
  const music = soundCue(SoundSequence.Music);

  function voice(patch: string): PlayingPart {
    const instrument = instruments[patch];

    if (!instrument) {
      throw new Error(`Missing title instrument ${patch}`);
    }

    return new PlayingPart(instrument);
  }

  // The shipped title resumes partway through the final refrain. Locate
  // that performance by the authored track, phrase and visit within the form.
  const parts = music.parts.map((part) => {
    const start = titleEntrances[part.name];

    if (!start) {
      throw new Error(`Missing title entrance for ${part.name}`);
    }

    let visits = 0;
    const bar = part.bars.findIndex(
      (phrase) => phrase === start.phrase && ++visits === start.visit,
    );

    if (bar < 0) {
      throw new Error(`Missing title entrance at ${part.name}/${start.phrase}`);
    }

    const player = voice(start.patch);

    player.start(music, part, bar, start.nextEvent);

    return Object.assign(player, start.state);
  });

  // A first effect beginning with a hold inherits these three distinct parked voices.
  return [
    ...parts,
    Object.assign(voice('knockdown-vibrato'), {
      note: 'C',
      octave: 4,
      targetHz: 262.1383575618203,
      frequencyHz: 277.78840875954097,
      vibratoHz: 277.78840875954097,
      vibratoSteps: 2,
      previousVibratoTargetHz: 11.737538398290464,
    }),
    Object.assign(voice('knockdown-vibrato'), {
      note: 'A',
      octave: 4,
      targetHz: 441.1358181357499,
      frequencyHz: 441.1358181357499,
      vibratoHz: 441.1358181357499,
      vibratoSteps: 1,
      vibratoRising: true,
      previousVibratoTargetHz: 2.934384599572616,
    }),
    Object.assign(voice('knockdown-vibrato'), {
      octave: 4,
      targetHz: 311.0447675546973,
      frequencyHz: 305.17599835555205,
      vibratoHz: 305.17599835555205,
      previousVibratoTargetHz: 13.693794798005541,
    }),
  ];
}

export class ScorePlayer {
  soundSequence = 0;
  initializedSoundSequence = 0;
  soundEnabled = true;
  musicEnabled = true;
  speakerVoiceCursor = 0;
  readonly sequencePriorities: readonly number[] = SEQUENCE_PRIORITIES;

  readonly tracks = openingParts(SCORE_INSTRUMENTS);
  readonly signals: VoiceSignal[] = Array.from({ length: VOICES }, () => ({
    frequencyHz: 0,
    triggered: false,
  }));

  private resumeDelay = EFFECT_RELEASE_STEPS;
  private fadeSteps = 0;
  constructor(readonly game: GameComponents) {}

  private quietVoices(): void {
    for (const signal of this.signals) {
      signal.frequencyHz = 0;
      signal.triggered = false;
    }
  }

  advanceStep(): void {
    const cue = this.soundSequence;

    if (cue === SoundSequence.None) {
      return;
    }

    const music = cue === SoundSequence.Music;

    if (music) {
      if (this.initializedSoundSequence !== cue) {
        if (this.resumeDelay > 0) {
          this.resumeDelay--;

          return;
        }

        this.initializedSoundSequence = cue;
        this.quietVoices();
      }

      if (this.resumeDelay < EFFECT_RELEASE_STEPS) {
        this.fadeSteps++;

        if (this.fadeSteps === STEPS_PER_MUSIC_FADE) {
          this.fadeSteps = 0;
          this.resumeDelay++;
        }
      }
    } else {
      this.resumeDelay = EFFECT_RELEASE_STEPS;

      if (this.initializedSoundSequence !== cue) {
        this.initializedSoundSequence = cue;
        this.quietVoices();
        const effect = soundCue(cue);

        for (const [voice, part] of effect.parts.entries()) {
          const track = requiredAt(this.tracks, FIRST_EFFECT_TRACK + voice);

          track.stop();
          track.start(effect, part);
        }

        return;
      }
    }

    const first = music ? 0 : FIRST_EFFECT_TRACK;
    const lead = requiredAt(this.tracks, MUSIC_LEAD_TRACK);
    let hadActivePart = false;
    let stillPlaying = false;

    for (const voice of VOICE_STEP_ORDER) {
      const part = requiredAt(this.tracks, first + voice);

      hadActivePart ||= part.active;
      part.advance(this.game.definitions.instruments, lead, requiredAt(this.signals, voice));
      stillPlaying ||= part.active;
    }

    // Return to music once, when the last effect part ends. A second extra
    // life awarded during that return selects the already-ended cue directly.
    if (!music && hadActivePart && !stillPlaying) {
      this.soundSequence = SoundSequence.Music;
    }
  }

  tick(speaker: GameSpeaker): void {
    if (!this.soundEnabled) {
      return;
    }

    if (this.soundSequence === SoundSequence.Music && !this.musicEnabled) {
      speaker.silence();

      return;
    }

    for (let step = 0; step < STEPS_PER_TICK; step++) {
      this.advanceStep();
    }

    this.game.speaker.renderTick(speaker);
  }
}
