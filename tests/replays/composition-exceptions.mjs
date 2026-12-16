// Frames of recorded tapes where the whole-frame composition (src/game/rendering/scene/compose.ts) shows
// another picture than the original. The picture of every other presented frame of every tape, in both
// profiles, is the one the original shows (the 64,332-present study in tests/prototypes/full-redraw).
// Each rule here is an original quirk of its repaint boxes that a frame composed whole does not
// reproduce; the decision whether to keep it alive in the renderer is open, so the gate lists the frames
// instead of weakening any comparison. Frame numbers count stage frames of the tape from 1 (the pins
// in composition-suite.mjs count 70 more: they include the menu and stage card presents).
//
// The gates (tools/reference/compare-candidate.mjs, which verify:candidate and verify:reference run, and
// the replay tests in gameplay-suite.mjs) do not skip these tapes. They leave out only the picture
// digests (gameplay pixels and timed video presentations) of each interval of 32 stage frames that
// contains a listed frame, and say which exception they used; the state, the random draws, the sounds
// and every other interval of the tape are compared with the original as before. An exception whose
// interval no longer differs from the original is an error, so a listed frame cannot go stale.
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

/**
 * Compare the picture digests of one interval of a tape with the original's. An interval holding a
 * listed frame is not compared: its digests must differ from the original's, and the exception is
 * returned; otherwise the digests must equal the original's and the result is undefined. `first` and
 * `actual.frame` are the interval's stage frames, `dos` the original's digests, `assert` node's
 * strict assert.
 */
export function assertPictures(assert, tape, first, actual, dos, label) {
  const exception = compositionExceptions.find(
    (entry) =>
      entry.tape === tape && entry.frames.some((frame) => frame >= first && frame <= actual.frame),
  );

  if (!exception) {
    assert.equal(actual.pixels, dos.pixels, `${label}: gameplay pixels`);
    assert.equal(actual.presentations, dos.presentations, `${label}: timed video presentations`);

    return undefined;
  }

  const stale = `${label}: listed exception ${exception.rule} (frames ${exception.frames.join(', ')}) no longer differs from the original`;

  assert.notEqual(actual.pixels, dos.pixels, stale);
  assert.notEqual(actual.presentations, dos.presentations, stale);

  return exception;
}

/** The menu and stage-card presents that come before stage frame 1 in the pins' frame numbers (composition-pins.mjs). */
const PRESENTS_BEFORE_STAGE = 70;

/**
 * Whether a pin's frame number (counting from the first present) is a listed exception's frame. The
 * pin holds the original's picture, which an exception no longer shows: its interval pins the
 * picture we show instead (assertPictures).
 */
export function isListedFrame(tape, pinnedFrame) {
  return compositionExceptions.some(
    (entry) => entry.tape === tape && entry.frames.includes(pinnedFrame - PRESENTS_BEFORE_STAGE),
  );
}

/** Every listed exception of a tape must have been met by its replay: a frame beyond the tape is an error. */
export function assertExceptionsUsed(assert, tape, used, label) {
  for (const entry of compositionExceptions.filter((candidate) => candidate.tape === tape)) {
    assert.ok(used.has(entry), `${label}: listed exception ${entry.rule} was never met`);
  }
}
