// Frames of recorded tapes where the whole-frame composition (src/game/rendering/scene/compose.ts) shows
// another picture than the original. The picture of every other presented frame of every tape, in both
// profiles, is the one the original shows (the 64,332-present study in tests/prototypes/full-redraw).
// Each rule here is an original quirk of its repaint boxes that a frame composed whole does not
// reproduce; the decision whether to keep it alive in the renderer is open, so the gate lists the frames
// instead of weakening any comparison. Frame numbers count stage frames of the tape from 1 (the pins
// in composition-suite.mjs count 70 more: they include the menu and stage card presents).
export const compositionExceptions = [
  {
    tape: 'death-6-cp1',
    frames: [305],
    rule: 'repaint-box-parity',
    summary:
      'a sprite crossing the top of a repaint box restarts its doubled lines there: one frame of the ' +
      "player's dither lines shifted by a line, 152 pixels",
  },
  {
    tape: 'death-8-deep',
    frames: [651, 652, 653],
    rule: 'work-surface-spill',
    summary:
      'a doubled sprite line on the last row of a repaint rectangle is painted off screen and shows ' +
      "only after a later scroll: three frames of the player's lines, 262 to 286 pixels",
  },
];

/** The exception that covers a tape, or undefined. */
export function exceptionOf(tape) {
  return compositionExceptions.find((entry) => entry.tape === tape);
}
