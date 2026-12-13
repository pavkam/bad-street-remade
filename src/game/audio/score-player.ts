import { SCORE_INSTRUMENTS, type ScoreInstrument, SOUND_CUES } from '../../data/music.js';
import { SoundSequence } from '../game-rules.js';
import { requiredAt } from '../encoding.js';
import { PlayingPart, type VoiceSignal } from './part.js';
import type { GameComponents } from '../components.js';
import type { GameSpeaker } from './speaker.js';

const STEPS_PER_MUSIC_FADE = 8;
const EFFECT_RELEASE_STEPS = 15;

function openingParts(instruments: readonly ScoreInstrument[]): PlayingPart[] {
  const parts = [34, 35, 37, 38, 38, 38].map((id) => new PlayingPart(requiredAt(instruments, id)));
  const music = requiredAt(SOUND_CUES, 0);

  // The title resumes a saved performance. After expanding the written repeats,
  // these are the walking-line's last refrain, bass-pulse and fanfare-call.
  for (const [voice, bar, event] of [
    [0, 17, 2],
    [1, 0, 2],
    [2, 16, 3],
  ] as const) {
    requiredAt(parts, voice).start(music, requiredAt(music.parts, voice), bar, event);
  }

  // Audible state at that boundary, in hertz and remaining sequencer steps.
  Object.assign(requiredAt(parts, 0), {
    note: 'C',
    octave: 2,
    targetHz: 65.53458939045508,
    frequencyHz: 65.53458939045508,
    remainingSteps: 1,
    restartVibrato: true,
  });
  Object.assign(requiredAt(parts, 1), {
    note: 'C',
    octave: 3,
    targetHz: 131.06917878091016,
    frequencyHz: 131.06917878091016,
    remainingSteps: 1,
    vibratoHz: 131.06917878091016,
    vibratoSteps: 4,
    previousVibratoTargetHz: 5.868769199145232,
  });
  Object.assign(requiredAt(parts, 2), {
    note: 'C',
    octave: 5,
    targetHz: 524.2767151236407,
    frequencyHz: 496.03326335275426,
    remainingSteps: 1,
    vibratoHz: 496.03326335275426,
    vibratoSteps: 2,
    vibratoRising: true,
  });
  Object.assign(requiredAt(parts, 3), {
    note: 'C',
    octave: 4,
    targetHz: 262.1383575618203,
    frequencyHz: 277.78840875954097,
    vibratoHz: 277.78840875954097,
    vibratoSteps: 2,
    previousVibratoTargetHz: 11.737538398290464,
  });
  Object.assign(requiredAt(parts, 4), {
    note: 'A',
    octave: 4,
    targetHz: 441.1358181357499,
    frequencyHz: 441.1358181357499,
    vibratoHz: 441.1358181357499,
    vibratoSteps: 1,
    vibratoRising: true,
    previousVibratoTargetHz: 2.934384599572616,
  });
  Object.assign(requiredAt(parts, 5), {
    octave: 4,
    targetHz: 311.0447675546973,
    frequencyHz: 305.17599835555205,
    vibratoHz: 305.17599835555205,
    previousVibratoTargetHz: 13.693794798005541,
  });

  return parts;
}

export class ScorePlayer {
  soundSequence = 0;
  initializedSoundSequence = 0;
  soundEnabled = 255;
  musicEnabled = 255;
  speakerVoiceCursor = 0;
  readonly sequencePriorities = [
    0, 0, 255, 127, 126, 100, 1, 0, 129, 129, 4, 90, 1, 120, 3, 0, 4, 0, 126, 0, 130, 160, 160, 255,
  ];

  readonly tracks = openingParts(SCORE_INSTRUMENTS);
  readonly signals: VoiceSignal[] = Array.from({ length: 3 }, () => ({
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
        const effect = requiredAt(SOUND_CUES, cue - 1);

        for (const [voice, part] of effect.parts.entries()) {
          const track = requiredAt(this.tracks, 3 + voice);

          track.stop();
          track.start(effect, part);
        }

        return;
      }
    }

    const first = music ? 0 : 3;
    const lead = requiredAt(this.tracks, 0);
    let hadActivePart = false;
    let stillPlaying = false;

    for (const voice of [2, 1, 0] as const) {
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

    this.advanceStep();
    this.advanceStep();
    this.game.speaker.renderTick(speaker);
  }
}
