import { track } from '../../dist/audio/index.js';
import { NOTES } from '../../dist/audio/pitch.js';

// Only the unplayed inner voices and unreachable cues still use the original step notation.
export function archivedComposer() {
  let slide;
  let vibrato;
  const write =
    (sounds) =>
    (steps, { tied = false } = {}) => ({
      sounds,
      steps,
      tied,
      slide,
      vibrato,
      cents: 0,
    });
  const notes = Object.keys(NOTES).flatMap((pitch) =>
    Array.from({ length: 16 }, (_, octave) => [pitch + octave, write({ pitch, octave })]),
  );

  return {
    ...Object.fromEntries(notes),
    hold: write('hold'),
    rest: write('rest'),
    slide(speed) {
      slide = speed;
    },
    vibrato(next) {
      vibrato = next;
    },
    plain() {
      slide = undefined;
      vibrato = undefined;
    },
  };
}

export function archivedTrack(voices) {
  return track(voices.map((voice) => () => voice(archivedComposer())));
}
