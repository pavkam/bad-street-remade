// The numbers the recordings hold for sound cues (their selectors). The game names its cues by the
// name of their score file; nothing in it orders or counts with them. The three cues nothing
// requests (5, 13 and 19) are test evidence only and have no name in the game's table.
import { SoundCueId } from '../../../dist/game/audio/sound-cues.js';

/** The cue of each selector, from 0 (silence). */
export const RECORDED_CUES = [
  SoundCueId.Silence,
  SoundCueId.StreetTheme,
  SoundCueId.HeldStrikeFinale,
  SoundCueId.BulldogAttack,
  SoundCueId.ExtraLife,
  'unused-rising-slide',
  SoundCueId.GrannyTurn,
  SoundCueId.ForwardStrike,
  SoundCueId.LowHit,
  SoundCueId.SpinningHit,
  SoundCueId.MafiosoMiddleStrike,
  SoundCueId.Jump,
  SoundCueId.Landing,
  'unused-octave-sweep',
  SoundCueId.LiftStrike,
  SoundCueId.Punch,
  SoundCueId.MafiosoOuterStrike,
  SoundCueId.Knockback,
  SoundCueId.GrannyProjectile,
  'unused-sustained-fifth',
  SoundCueId.HeldStrike,
  SoundCueId.FuseImpact,
  SoundCueId.Recovery,
  SoundCueId.Knockdown,
];

/** The selector a recording holds for a cue; a number is a selector already (a build before names). */
export function selectorOfCue(cue) {
  if (typeof cue === 'number') {
    return cue;
  }

  const selector = RECORDED_CUES.indexOf(cue);

  if (selector < 0) {
    throw new RangeError(`The recordings have no sound cue ${String(cue)}`);
  }

  return selector;
}

/** The cue named by a recorded selector (a name stays the name it is). */
export function cueOfSelector(selector) {
  return typeof selector === 'string' ? selector : RECORDED_CUES[selector];
}

/** Whether a build's player holds cues by name: the one playing is silence, a name or the number 0. */
export function holdsNames(audio) {
  return typeof audio.playing === 'string';
}

/** Each cue's name by its score name, numbered by selector: the table a score is read with. */
export function recordedCueSelectors() {
  return Object.fromEntries(
    RECORDED_CUES.map((name, selector) => [name, selector]).filter(
      ([name]) => name !== SoundCueId.Silence,
    ),
  );
}

/** The priority of each cue by its selector, as the recordings list them (a hole where no cue is). */
export function recordedPriorities(soundCues) {
  if (soundCues.CUE_PRIORITIES_BY_SELECTOR !== undefined) {
    return [...soundCues.CUE_PRIORITIES_BY_SELECTOR];
  }

  const priorities = [];

  RECORDED_CUES.forEach((name, selector) => {
    if (soundCues.CUE_PRIORITIES[name] !== undefined) {
      priorities[selector] = soundCues.CUE_PRIORITIES[name];
    }
  });

  return [...priorities];
}
