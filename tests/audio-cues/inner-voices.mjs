// The inner voices of the original's sounds: the second of its three, which its speaker never played. The game
// dropped them (Alex, 2026-12-18); they stay here as the evidence of the original's score, so that the catalog and
// the content hashes of its notes are still checked (catalog.mjs). Each is the voice as the game had it, by the
// name of its cue (tests/adapters/recorded/cue-numbers.mjs).

/** How often it repeats its last note. */
const REPEATS = 9;

const PULSE = { depth: 5, halfCycleSteps: 8 };

function* bassPulse(composer) {
  composer.vibrato(PULSE);
  yield* [composer.C3(8), composer.hold(24), composer.C3(8), composer.hold(4)];
  yield* [composer.C3(12, { tied: true }), composer.C3(8)];
}

function* bassAnswer(composer) {
  yield* [composer.D3(8), composer.hold(24), composer.C3(8), composer.hold(4)];
  yield* [composer.C3(12, { tied: true }), composer.C3(8), composer.C3(6), composer.hold(2)];
  yield* [composer.C3(4), composer.G2(4), composer.ASharp2(4), composer.C3(4)];
  yield* [composer.hold(4), composer.C3(4), composer.G2(8), composer.hold(4)];
  yield* [composer.G2(12, { tied: true }), composer.G2(8)];
}

/** The inner voice of each cue that had one. */
export const INNER_VOICES = {
  *'bulldog-attack'(composer) {
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C9(4);
    yield composer.hold(2);
  },
  *'extra-life'(composer) {
    composer.slide(3);
    yield composer.G3(72);
  },
  *'forward-strike'(composer) {
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C9(48, { tied: true });
    yield composer.C9(48);
  },
  *'fuse-impact'(composer) {
    yield composer.G5(48, { tied: true });
    yield composer.G5(48);
  },
  *'granny-projectile'(composer) {
    composer.slide(12);
    yield composer.G5(2, { tied: true });
    yield composer.G6(6, { tied: true });
    yield composer.G4(48);
  },
  *'held-strike-finale'(composer) {
    composer.slide(3);
    composer.vibrato({ depth: 40, halfCycleSteps: 4, stepped: true, begins: 'rising' });
    yield composer.F4(1, { tied: true });
    yield composer.F1(8, { tied: true });
    composer.plain();
    composer.slide(17);
    yield composer.F1(8);
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C9(48, { tied: true });
    yield composer.C9(8);
  },
  *'held-strike'(composer) {
    for (;;) {
      yield composer.G4(2);
      yield composer.hold(3);
      yield composer.F3(2);
      yield composer.hold(2);
      yield composer.F1(2);
      yield composer.C4(2);
      yield composer.hold(1);
    }
  },
  *jump(composer) {
    composer.slide(3);
    yield composer.D5(1, { tied: true });
    yield composer.G6(36);
  },
  *knockback(composer) {
    composer.vibrato({ depth: 79, halfCycleSteps: 4 });
    yield composer.C1(24);
  },
  *knockdown(composer) {
    yield composer.hold(2);
    composer.vibrato({ depth: 48, halfCycleSteps: 3 });
    yield composer.C5(12);
    yield composer.hold(4);
    yield composer.B4(12);
    yield composer.hold(4);
    yield composer.ASharp4(12);
    yield composer.hold(4);

    for (let time = 0; time < REPEATS; time++) {
      yield composer.A4(4);
    }
  },
  *landing(composer) {
    composer.vibrato({ depth: 79, halfCycleSteps: 4 });
    yield composer.F3(24);
  },
  *'lift-strike'(composer) {
    composer.slide(3);
    composer.vibrato({ depth: 254, halfCycleSteps: 4, stepped: true, begins: 'rising' });
    yield composer.D3(1, { tied: true });
    yield composer.A2(24);
  },
  *'low-hit'(composer) {
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C8(24);
  },
  *'mafioso-middle-strike'(composer) {
    composer.slide(21);
    yield composer.G5(3);
    yield composer.hold(12);
    yield composer.hold(2);
  },
  *'mafioso-outer-strike'(composer) {
    composer.slide(52);
    composer.vibrato({ depth: 255, halfCycleSteps: 2, begins: 'rising' });
    yield composer.ASharp5(2, { tied: true });
    yield composer.ASharp6(3, { tied: true });
    yield composer.ASharp5(3, { tied: true });
    yield composer.hold(12);
  },
  *recovery(composer) {
    composer.slide(7);
    yield composer.D1(1, { tied: true });
    yield composer.A3(18);
    composer.slide(2);
    yield composer.C2(1, { tied: true });
    yield composer.B3(48, { tied: true });
    yield composer.B3(48);
  },
  *'spinning-hit'(composer) {
    composer.slide(1);
    composer.vibrato({ depth: 252, halfCycleSteps: 2 });
    yield composer.C8(12);
  },
  *'street-theme'(composer) {
    for (;;) {
      yield* bassPulse(composer);
      yield* bassPulse(composer);
      yield* bassPulse(composer);
      yield* bassPulse(composer);
      yield* bassAnswer(composer);
    }
  },
  *'unused-rising-slide'(composer) {
    composer.vibrato({ depth: 79, halfCycleSteps: 4 });
    yield composer.G4(24);
    yield composer.hold(12);
  },
};
