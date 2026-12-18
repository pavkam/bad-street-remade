import { type Beat, type Composer, track, type Vibrato } from '../audio/index.js';

const FANFARE: Vibrato = { depth: 30, periodMs: 222, pull: 4 };

function* openingArpeggio({ play }: Composer): Iterable<Beat> {
  yield* [play('C2', 222), play('E2', 222), play('G2', 222), play('A2', 194)];
  yield* [play('A2', 28), play('A#2', 222), play('A2', 222), play('G2', 222)];
  yield* [play('E2', 222)];
}

function* subdominantArpeggio({ play }: Composer): Iterable<Beat> {
  yield* [play('F2', 222), play('A2', 222), play('C3', 222), play('D3', 194)];
  yield* [play('D3', 28), play('D#3', 222), play('D3', 222), play('C3', 222)];
  yield* [play('A2', 222)];
}

function* turnaround({ play }: Composer): Iterable<Beat> {
  yield* [play('G2', 222), play('B2', 222), play('D3', 222), play('E3', 194)];
  yield* [play('E3', 28), play('F2', 222), play('A2', 222), play('C3', 222)];
  yield* [play('D3', 194), play('D3', 28), play('C2', 222), play('E2', 222)];
  yield* [play('G2', 222), play('A2', 194), play('A2', 28), play('G2', 222)];
  yield* [play('F2', 222), play('E2', 222), play('D2', 194), play('D2', 28)];
}

function* upperPulse({ play, hold }: Composer): Iterable<Beat> {
  yield* [play('E4', 222), hold(667), play('E4', 222), hold(111)];
  yield* [play('E4', 333, { legato: true }), play('E4', 222)];
}

function* upperAnswer({ play, hold }: Composer): Iterable<Beat> {
  yield* [play('F4', 222), hold(667), play('F4', 222), hold(111)];
  yield* [play('F4', 333, { legato: true }), play('F4', 222)];
}

function* upperTurn({ play, hold }: Composer): Iterable<Beat> {
  yield* [play('G4', 222), hold(667), play('F4', 222), hold(111)];
  yield* [play('F4', 333, { legato: true }), play('F4', 222), play('E4', 222), hold(667)];
  yield* [play('D4', 222), hold(111), play('D4', 333, { legato: true }), play('D4', 222)];
}

function* fanfareCall({ play, glideTo }: Composer): Iterable<Beat> {
  yield* [
    play('A#4', 111, { vibrato: FANFARE, legato: true }),
    glideTo('B4', 111, { cents: 10.2, vibrato: FANFARE }),
    play('C5', 56, { vibrato: FANFARE }),
    play('C5', 56, { vibrato: FANFARE }),
  ];
  yield* [play('C5', 111, { vibrato: FANFARE }), play('C5', 111, { vibrato: FANFARE })];
}

function* fanfareRun({ play, glideTo, hold }: Composer): Iterable<Beat> {
  yield* [
    play('G4', 111, { vibrato: FANFARE }),
    play('A#4', 111, { vibrato: FANFARE }),
    play('C4', 667, { vibrato: FANFARE }),
    hold(333, { vibrato: FANFARE }),
  ];
  yield* [
    play('A#4', 111, { vibrato: FANFARE, legato: true }),
    glideTo('B4', 111, { cents: 10.2, vibrato: FANFARE }),
    play('C5', 111, { vibrato: FANFARE }),
    play('C5', 111, { vibrato: FANFARE }),
  ];
  yield* [
    play('F#4', 111, { vibrato: FANFARE, legato: true }),
    glideTo('G4', 111, { cents: -26, vibrato: FANFARE }),
    play('F4', 111, { vibrato: FANFARE }),
    play('D#4', 111, { vibrato: FANFARE }),
  ];
  yield* [
    play('C4', 667, { vibrato: FANFARE }),
    play('A#4', 111, { vibrato: FANFARE, legato: true }),
    glideTo('B4', 111, { cents: 10.2, vibrato: FANFARE }),
    play('C5', 111, { vibrato: FANFARE }),
  ];
  yield* [
    play('C5', 111, { vibrato: FANFARE }),
    play('G4', 111, { vibrato: FANFARE }),
    play('F5', 111, { vibrato: FANFARE, legato: true }),
    glideTo('F#5', 111, { cents: -23, vibrato: FANFARE, legato: true }),
  ];
  yield* [
    glideTo('F5', 111, { vibrato: FANFARE }),
    play('D#5', 111, { vibrato: FANFARE }),
    play('F5', 111, { vibrato: FANFARE }),
    play('D#5', 111, { vibrato: FANFARE }),
  ];
  yield* [
    play('C5', 667, { vibrato: FANFARE }),
    play('F5', 222, { vibrato: FANFARE, legato: true }),
    glideTo('D#5', 222, { cents: 43, vibrato: FANFARE }),
    play('A#4', 28, { vibrato: FANFARE }),
  ];
  yield* [
    play('B4', 28, { vibrato: FANFARE }),
    play('C5', 167, { vibrato: FANFARE }),
    play('G4', 222, { vibrato: FANFARE }),
    play('F#4', 222, { vibrato: FANFARE }),
  ];
  yield* [
    play('F4', 222, { vibrato: FANFARE }),
    play('D#4', 222, { vibrato: FANFARE }),
    play('B3', 56, { vibrato: FANFARE, legato: true }),
    glideTo('A3', 333, { cents: 26.7, vibrato: FANFARE }),
  ];
  yield* [
    hold(56, { on: 'G3', vibrato: FANFARE }),
    play('C5', 111, { vibrato: FANFARE, legato: true }),
    glideTo('C#5', 111, { vibrato: FANFARE }),
    play('D5', 56, { vibrato: FANFARE }),
  ];
  yield* [
    play('D5', 56, { vibrato: FANFARE }),
    play('D5', 111, { vibrato: FANFARE }),
    play('D5', 111, { vibrato: FANFARE }),
    play('D5', 111, { vibrato: FANFARE }),
  ];
  yield* [play('C5', 111, { vibrato: FANFARE })];
}

function* fanfareClose({ play, hold }: Composer): Iterable<Beat> {
  yield* [
    play('C5', 111, { vibrato: FANFARE }),
    play('A#4', 222, { vibrato: FANFARE }),
    play('C3', 167, { vibrato: FANFARE }),
    hold(56, { vibrato: FANFARE }),
  ];
  yield* [
    play('C3', 111, { vibrato: FANFARE }),
    play('G2', 111, { vibrato: FANFARE }),
    play('A#2', 111, { vibrato: FANFARE }),
    play('C3', 111, { vibrato: FANFARE }),
  ];
  yield* [
    hold(111, { vibrato: FANFARE }),
    play('C3', 111, { vibrato: FANFARE }),
    play('A#4', 111, { vibrato: FANFARE }),
    play('G4', 111, { vibrato: FANFARE }),
  ];
  yield* [
    play('F#4', 111, { vibrato: FANFARE }),
    play('F4', 111, { vibrato: FANFARE }),
    play('B4', 111, { vibrato: FANFARE }),
    play('G4', 111, { vibrato: FANFARE }),
  ];
  yield* [play('F4', 111, { vibrato: FANFARE }), play('D4', 111, { vibrato: FANFARE })];
}

function* walkingLine({ play }: Composer): Iterable<Beat> {
  yield* [play('C2', 111), play('C2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('C2', 111), play('C2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('D#2', 111), play('D#2', 111)];
}

function* walkingAnswer({ play }: Composer): Iterable<Beat> {
  yield* [play('F2', 111), play('F2', 111), play('G#2', 111), play('G#2', 111)];
  yield* [play('A#2', 111), play('A#2', 111), play('G#2', 111), play('G#2', 111)];
}

function* walkingTurn({ play }: Composer): Iterable<Beat> {
  yield* [play('G2', 111), play('G2', 111), play('A#2', 111), play('A#2', 111)];
  yield* [play('C3', 111), play('C3', 111), play('A#2', 111), play('A#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('G#2', 111), play('G#2', 111)];
  yield* [play('A#2', 111), play('A#2', 111), play('G#2', 111), play('G#2', 111)];
  yield* [play('C2', 111), play('C2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('G2', 111), play('G2', 111), play('A#2', 111), play('A#2', 111)];
  yield* [play('C3', 111), play('C3', 111), play('A#2', 111), play('A#2', 111)];
}

function* minorPulse({ play, hold }: Composer): Iterable<Beat> {
  yield* [play('D#4', 222), hold(667), play('D#4', 222), hold(111)];
  yield* [play('D#4', 333, { legato: true }), play('D#4', 222)];
}

function* upperLift({ play, hold }: Composer): Iterable<Beat> {
  yield* [play('G4', 222), hold(667), play('F4', 222), hold(111)];
  yield* [play('F4', 333, { legato: true }), play('F4', 222), play('D#4', 222), hold(667)];
  yield* [play('D4', 222), hold(111), play('D4', 333, { legato: true }), play('D4', 222)];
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
export const streetTheme = track(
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
    entersAfterMs: 32222,
    pauseMs: 417,
  },
);
