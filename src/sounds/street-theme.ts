import { type Beat, type Composer, Track, type Vibrato } from '../audio/index.js';

const PULSE: Vibrato = { depth: 5, halfCycleSteps: 8 };
const FANFARE: Vibrato = { depth: 30, halfCycleSteps: 4 };
const FANFARE_SLIDE = 4;

function* openingArpeggio(composer: Composer): Iterable<Beat> {
  composer.plain();
  yield* [composer.C2(8), composer.E2(8), composer.G2(8), composer.A2(7)];
  yield* [composer.A2(1), composer.ASharp2(8), composer.A2(8), composer.G2(8)];
  yield* [composer.E2(8)];
}

function* subdominantArpeggio(composer: Composer): Iterable<Beat> {
  yield* [composer.F2(8), composer.A2(8), composer.C3(8), composer.D3(7)];
  yield* [composer.D3(1), composer.DSharp3(8), composer.D3(8), composer.C3(8)];
  yield* [composer.A2(8)];
}

function* turnaround(composer: Composer): Iterable<Beat> {
  yield* [composer.G2(8), composer.B2(8), composer.D3(8), composer.E3(7)];
  yield* [composer.E3(1), composer.F2(8), composer.A2(8), composer.C3(8)];
  yield* [composer.D3(7), composer.D3(1), composer.C2(8), composer.E2(8)];
  yield* [composer.G2(8), composer.A2(7), composer.A2(1), composer.G2(8)];
  yield* [composer.F2(8), composer.E2(8), composer.D2(7), composer.D2(1)];
}

function* bassPulse(composer: Composer): Iterable<Beat> {
  composer.vibrato(PULSE);
  yield* [composer.C3(8), composer.hold(24), composer.C3(8), composer.hold(4)];
  yield* [composer.C3(12, { tied: true }), composer.C3(8)];
}

function* bassAnswer(composer: Composer): Iterable<Beat> {
  yield* [composer.D3(8), composer.hold(24), composer.C3(8), composer.hold(4)];
  yield* [composer.C3(12, { tied: true }), composer.C3(8), composer.C3(6), composer.hold(2)];
  yield* [composer.C3(4), composer.G2(4), composer.ASharp2(4), composer.C3(4)];
  yield* [composer.hold(4), composer.C3(4), composer.G2(8), composer.hold(4)];
  yield* [composer.G2(12, { tied: true }), composer.G2(8)];
}

function* upperPulse(composer: Composer): Iterable<Beat> {
  composer.plain();
  yield* [composer.E4(8), composer.hold(24), composer.E4(8), composer.hold(4)];
  yield* [composer.E4(12, { tied: true }), composer.E4(8)];
}

function* upperAnswer(composer: Composer): Iterable<Beat> {
  yield* [composer.F4(8), composer.hold(24), composer.F4(8), composer.hold(4)];
  yield* [composer.F4(12, { tied: true }), composer.F4(8)];
}

function* upperTurn(composer: Composer): Iterable<Beat> {
  yield* [composer.G4(8), composer.hold(24), composer.F4(8), composer.hold(4)];
  yield* [composer.F4(12, { tied: true }), composer.F4(8), composer.E4(8), composer.hold(24)];
  yield* [composer.D4(8), composer.hold(4), composer.D4(12, { tied: true }), composer.D4(8)];
}

function* fanfareCall(composer: Composer): Iterable<Beat> {
  composer.slide(FANFARE_SLIDE);
  composer.vibrato(FANFARE);
  yield* [composer.ASharp4(4, { tied: true }), composer.C5(4), composer.C5(2), composer.C5(2)];
  yield* [composer.C5(4), composer.C5(4)];
}

function* fanfareRun(composer: Composer): Iterable<Beat> {
  yield* [composer.G4(4), composer.ASharp4(4), composer.C4(24), composer.hold(12)];
  yield* [composer.ASharp4(4, { tied: true }), composer.C5(4), composer.C5(4), composer.C5(4)];
  yield* [composer.FSharp4(4, { tied: true }), composer.G4(4), composer.F4(4), composer.DSharp4(4)];
  yield* [composer.C4(24), composer.ASharp4(4, { tied: true }), composer.C5(4), composer.C5(4)];
  yield* [
    composer.C5(4),
    composer.G4(4),
    composer.F5(4, { tied: true }),
    composer.G5(4, { tied: true }),
  ];
  yield* [composer.F5(4), composer.DSharp5(4), composer.F5(4), composer.DSharp5(4)];
  yield* [
    composer.C5(24),
    composer.F5(8, { tied: true }),
    composer.DSharp5(8),
    composer.ASharp4(1),
  ];
  yield* [composer.B4(1), composer.C5(6), composer.G4(8), composer.FSharp4(8)];
  yield* [composer.F4(8), composer.DSharp4(8), composer.B3(2, { tied: true }), composer.G3(12)];
  yield* [composer.hold(2), composer.C5(4, { tied: true }), composer.D5(4), composer.D5(2)];
  yield* [composer.D5(2), composer.D5(4), composer.D5(4), composer.D5(4)];
  yield* [composer.C5(4)];
}

function* fanfareClose(composer: Composer): Iterable<Beat> {
  yield* [composer.C5(4), composer.ASharp4(8), composer.C3(6), composer.hold(2)];
  yield* [composer.C3(4), composer.G2(4), composer.ASharp2(4), composer.C3(4)];
  yield* [composer.hold(4), composer.C3(4), composer.ASharp4(4), composer.G4(4)];
  yield* [composer.FSharp4(4), composer.F4(4), composer.B4(4), composer.G4(4)];
  yield* [composer.F4(4), composer.D4(4)];
}

function* walkingLine(composer: Composer): Iterable<Beat> {
  yield* [composer.C2(4), composer.C2(4), composer.DSharp2(4), composer.DSharp2(4)];
  yield* [composer.F2(4), composer.F2(4), composer.DSharp2(4), composer.DSharp2(4)];
  yield* [composer.C2(4), composer.C2(4), composer.DSharp2(4), composer.DSharp2(4)];
  yield* [composer.F2(4), composer.F2(4), composer.DSharp2(4), composer.DSharp2(4)];
}

function* walkingAnswer(composer: Composer): Iterable<Beat> {
  yield* [composer.F2(4), composer.F2(4), composer.GSharp2(4), composer.GSharp2(4)];
  yield* [composer.ASharp2(4), composer.ASharp2(4), composer.GSharp2(4), composer.GSharp2(4)];
}

function* walkingTurn(composer: Composer): Iterable<Beat> {
  yield* [composer.G2(4), composer.G2(4), composer.ASharp2(4), composer.ASharp2(4)];
  yield* [composer.C3(4), composer.C3(4), composer.ASharp2(4), composer.ASharp2(4)];
  yield* [composer.F2(4), composer.F2(4), composer.GSharp2(4), composer.GSharp2(4)];
  yield* [composer.ASharp2(4), composer.ASharp2(4), composer.GSharp2(4), composer.GSharp2(4)];
  yield* [composer.C2(4), composer.C2(4), composer.DSharp2(4), composer.DSharp2(4)];
  yield* [composer.F2(4), composer.F2(4), composer.DSharp2(4), composer.DSharp2(4)];
  yield* [composer.G2(4), composer.G2(4), composer.ASharp2(4), composer.ASharp2(4)];
  yield* [composer.C3(4), composer.C3(4), composer.ASharp2(4), composer.ASharp2(4)];
}

function* minorPulse(composer: Composer): Iterable<Beat> {
  composer.plain();
  yield* [composer.DSharp4(8), composer.hold(24), composer.DSharp4(8), composer.hold(4)];
  yield* [composer.DSharp4(12, { tied: true }), composer.DSharp4(8)];
}

function* upperLift(composer: Composer): Iterable<Beat> {
  yield* [composer.G4(8), composer.hold(24), composer.F4(8), composer.hold(4)];
  yield* [composer.F4(12, { tied: true }), composer.F4(8), composer.DSharp4(8), composer.hold(24)];
  yield* [composer.D4(8), composer.hold(4), composer.D4(12, { tied: true }), composer.D4(8)];
}

/** The walking part that the arpeggio and the melody both play. */
function* walk(composer: Composer): Iterable<Beat> {
  yield* walkingLine(composer);
  yield* walkingLine(composer);
  yield* walkingAnswer(composer);
  yield* walkingAnswer(composer);
  yield* walkingLine(composer);
  yield* walkingTurn(composer);
}

/** The music of the title and the streets. */
export const streetTheme = new Track(
  [
    function* (composer) {
      for (;;) {
        yield* openingArpeggio(composer);
        yield* openingArpeggio(composer);
        yield* subdominantArpeggio(composer);
        yield* openingArpeggio(composer);
        yield* turnaround(composer);
        yield* walk(composer);
        yield* walk(composer);
        yield* walk(composer);
      }
    },
    function* (composer) {
      for (;;) {
        yield* bassPulse(composer);
        yield* bassPulse(composer);
        yield* bassPulse(composer);
        yield* bassPulse(composer);
        yield* bassAnswer(composer);
      }
    },
    function* (composer) {
      for (;;) {
        yield* upperPulse(composer);
        yield* upperPulse(composer);
        yield* upperAnswer(composer);
        yield* upperPulse(composer);
        yield* upperTurn(composer);
        yield* walk(composer);
        yield* minorPulse(composer);
        yield* walkingLine(composer);
        yield* upperAnswer(composer);
        yield* walkingLine(composer);
        yield* upperLift(composer);
        yield* fanfareCall(composer);
        yield* fanfareRun(composer);
        yield* fanfareCall(composer);
        yield* fanfareClose(composer);
      }
    },
  ],
  {
    // The title enters one note after the last refrain begins: 32 seconds in, the melody is at its
    // fanfareCall and the arpeggio at its last walkingLine.
    entersAfterSteps: 1160,
    pauseSteps: 15,
  },
);
