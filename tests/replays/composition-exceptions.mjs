// Frames of recorded tapes where the whole-frame composition (src/game/rendering/scene/compose.ts) shows
// another picture than the original. The picture of every other presented frame of every tape, in both
// profiles, is the one the original shows (the 64,332-present study in tests/prototypes/full-redraw).
// Each rule here is an original quirk of its repaint boxes that a frame composed whole does not
// reproduce, or (enemy-gauge-shows-now) a departure Alex approved. The quirks were given up on
// 2026-12-16, so the gate lists the frames instead of weakening any comparison. Frame numbers count stage frames of the tape from 1 (the pins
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
  // Approved by Alex on 2026-12-16: the enemy's gauge shows the right value at once (the original's
  // repaint boxes left it lagging). 469 presents differ from the build before the change, listed by tape and
  // stage frame as the full-redraw oracle and the candidate tapes find them.
  {
    tape: 'clear-10',
    frames: [119, 152],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 2 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'clear-4',
    frames: [649, 650, 1045, 1046],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 4 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'clear-5',
    frames: [1159, 1347],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 2 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'clear-6',
    frames: [
      279, 280, 423, 424, 451, 452, 710, 711, 712, 713, 714, 715, 716, 717, 718, 719, 767, 908, 909,
      910, 911, 912, 913, 914, 915, 916, 917,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 27 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'clear-7',
    frames: [
      32, 111, 191, 223, 473, 474, 475, 476, 477, 478, 479, 480, 481, 482, 483, 484, 507, 659, 707,
      951,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 20 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'clear-8',
    frames: [
      212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 288, 289, 1367, 1368, 1424, 1425,
      1476, 1477,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 20 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'clear-9',
    frames: [
      151, 152, 187, 188, 198, 199, 207, 208, 209, 210, 211, 212, 213, 246, 247, 354, 355, 714, 715,
      772, 773, 774, 775, 776, 777, 778, 1282, 1283, 3169, 3170, 3171, 3172, 3173, 3174, 3175, 3306,
      3307, 3308, 3309, 3310, 3311, 3312,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 42 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'death-10-cp2',
    frames: [119, 152],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 2 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'death-6-cp1',
    frames: [279, 280],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 2 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'death-8-deep',
    frames: [330, 331, 332, 333, 334, 335, 336, 337, 338, 339, 340, 341, 541, 614, 615, 761, 762],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 17 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'death-9-deep',
    frames: [
      151, 152, 187, 188, 198, 199, 207, 208, 209, 210, 211, 212, 213, 246, 247, 354, 355, 714, 715,
      772, 773, 774, 775, 776, 777, 778, 1274, 1275,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 28 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-1',
    frames: [
      96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 189, 190, 191, 192, 193, 194, 195, 196, 197,
      198, 345, 346, 347, 348, 349, 350, 351, 352, 353, 354, 561, 562, 563, 564, 565, 566, 567, 568,
      569, 570, 642, 643, 644, 645, 646, 647, 648, 649, 650, 651, 702, 778, 779, 780, 781, 782, 783,
      784, 785, 786, 787, 788, 789, 790, 791, 792, 793, 794, 795,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 69 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-10',
    frames: [249],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 1 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-3',
    frames: [
      351, 352, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365, 366, 367, 368, 369,
      370, 371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388,
      389, 390, 391, 392, 393, 394, 395, 396, 397, 780, 781, 882, 883, 961, 962, 963, 964, 965, 966,
      967, 968, 969, 970, 971, 972,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 63 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-4',
    frames: [138, 139, 149, 150, 161, 162, 281, 282],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 8 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-5',
    frames: [
      113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 179, 180, 181, 182, 183, 184, 185, 186,
      187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 300, 301, 302, 303, 304, 305, 306, 307, 308,
      309, 310, 311, 312, 313, 314, 315, 316, 317, 318, 319, 320, 321, 322, 323, 324, 325, 326, 327,
      328, 329, 330, 331, 332, 333, 334, 335, 336, 337, 338, 339, 340, 341, 342, 343, 344, 345, 346,
      347, 348, 349, 350, 351, 352, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365,
      366, 367, 368, 369, 370, 371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384,
      385, 386, 387, 388, 389, 390, 391, 392, 393, 394, 395, 396, 397, 398, 399, 400, 401, 402, 427,
    ],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 133 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-6',
    frames: [95, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 11 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-7',
    frames: [455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 12 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'ending-9',
    frames: [113, 114],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 2 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'karate-followup',
    frames: [130],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 1 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'opening-10',
    frames: [124],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 1 stage frames, a few segments of the gauge each',
  },
  {
    tape: 'victory',
    frames: [555],
    rule: 'enemy-gauge-shows-now',
    approved: '2026-12-16',
    summary:
      "the enemy's stamina gauge shows its value at once; the original keeps the segments of an earlier value " +
      'until a later repaint rectangle covers them: 1 stage frames, a few segments of the gauge each',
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
