import {
  glideTo,
  hold,
  type Instruction,
  play,
  track,
  type VibratoOptions,
} from '../audio/index.js';

const FANFARE: VibratoOptions = { depth: 30, periodMs: 222, pull: 4 };

const BASS: VibratoOptions = { depth: 5, periodMs: 444 };

function* bassPulse(): Iterable<Instruction> {
  yield play('C3', 222, { vibrato: BASS });
  yield hold(667, { vibrato: BASS });
  yield play('C3', 222, { vibrato: BASS });
  yield hold(111, { vibrato: BASS });
  yield play('C3', 333, { vibrato: BASS, legato: true });
  yield play('C3', 222, { vibrato: BASS });
}

function* bassAnswer(): Iterable<Instruction> {
  yield play('D3', 222, { vibrato: BASS });
  yield hold(667, { vibrato: BASS });
  yield play('C3', 222, { vibrato: BASS });
  yield hold(111, { vibrato: BASS });
  yield play('C3', 333, { vibrato: BASS, legato: true });
  yield play('C3', 222, { vibrato: BASS });
  yield play('C3', 167, { vibrato: BASS });
  yield hold(56, { vibrato: BASS });
  yield play('C3', 111, { vibrato: BASS });
  yield play('G2', 111, { vibrato: BASS });
  yield play('A#2', 111, { vibrato: BASS });
  yield play('C3', 111, { vibrato: BASS });
  yield hold(111, { vibrato: BASS });
  yield play('C3', 111, { vibrato: BASS });
  yield play('G2', 222, { vibrato: BASS });
  yield hold(111, { vibrato: BASS });
  yield play('G2', 333, { vibrato: BASS, legato: true });
  yield play('G2', 222, { vibrato: BASS });
}

function* openingArpeggio(): Iterable<Instruction> {
  yield* [play('C2', 222), play('E2', 222), play('G2', 222), play('A2', 194)];
  yield* [play('A2', 28), play('A#2', 222), play('A2', 222), play('G2', 222)];
  yield* [play('E2', 222)];
}

function* subdominantArpeggio(): Iterable<Instruction> {
  yield* [play('F2', 222), play('A2', 222), play('C3', 222), play('D3', 194)];
  yield* [play('D3', 28), play('D#3', 222), play('D3', 222), play('C3', 222)];
  yield* [play('A2', 222)];
}

function* turnaround(): Iterable<Instruction> {
  yield* [play('G2', 222), play('B2', 222), play('D3', 222), play('E3', 194)];
  yield* [play('E3', 28), play('F2', 222), play('A2', 222), play('C3', 222)];
  yield* [play('D3', 194), play('D3', 28), play('C2', 222), play('E2', 222)];
  yield* [play('G2', 222), play('A2', 194), play('A2', 28), play('G2', 222)];
  yield* [play('F2', 222), play('E2', 222), play('D2', 194), play('D2', 28)];
}

function* upperPulse(): Iterable<Instruction> {
  yield* [play('E4', 222), hold(667), play('E4', 222), hold(111)];
  yield* [play('E4', 333, { legato: true }), play('E4', 222)];
}

function* upperAnswer(): Iterable<Instruction> {
  yield* [play('F4', 222), hold(667), play('F4', 222), hold(111)];
  yield* [play('F4', 333, { legato: true }), play('F4', 222)];
}

function* upperTurn(): Iterable<Instruction> {
  yield* [play('G4', 222), hold(667), play('F4', 222), hold(111)];
  yield* [play('F4', 333, { legato: true }), play('F4', 222), play('E4', 222), hold(667)];
  yield* [play('D4', 222), hold(111), play('D4', 333, { legato: true }), play('D4', 222)];
}

function* fanfareCall(): Iterable<Instruction> {
  yield* [
    play('A#4', 111, { vibrato: FANFARE, legato: true }),
    glideTo('B4', 111, { cents: 10.2, vibrato: FANFARE }),
    play('C5', 56, { vibrato: FANFARE }),
    play('C5', 56, { vibrato: FANFARE }),
  ];
  yield* [play('C5', 111, { vibrato: FANFARE }), play('C5', 111, { vibrato: FANFARE })];
}

function* fanfareRun(): Iterable<Instruction> {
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

function* fanfareClose(): Iterable<Instruction> {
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

function* walkingLine(): Iterable<Instruction> {
  yield* [play('C2', 111), play('C2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('C2', 111), play('C2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('D#2', 111), play('D#2', 111)];
}

function* walkingAnswer(): Iterable<Instruction> {
  yield* [play('F2', 111), play('F2', 111), play('G#2', 111), play('G#2', 111)];
  yield* [play('A#2', 111), play('A#2', 111), play('G#2', 111), play('G#2', 111)];
}

function* walkingTurn(): Iterable<Instruction> {
  yield* [play('G2', 111), play('G2', 111), play('A#2', 111), play('A#2', 111)];
  yield* [play('C3', 111), play('C3', 111), play('A#2', 111), play('A#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('G#2', 111), play('G#2', 111)];
  yield* [play('A#2', 111), play('A#2', 111), play('G#2', 111), play('G#2', 111)];
  yield* [play('C2', 111), play('C2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('F2', 111), play('F2', 111), play('D#2', 111), play('D#2', 111)];
  yield* [play('G2', 111), play('G2', 111), play('A#2', 111), play('A#2', 111)];
  yield* [play('C3', 111), play('C3', 111), play('A#2', 111), play('A#2', 111)];
}

function* minorPulse(): Iterable<Instruction> {
  yield* [play('D#4', 222), hold(667), play('D#4', 222), hold(111)];
  yield* [play('D#4', 333, { legato: true }), play('D#4', 222)];
}

function* upperLift(): Iterable<Instruction> {
  yield* [play('G4', 222), hold(667), play('F4', 222), hold(111)];
  yield* [play('F4', 333, { legato: true }), play('F4', 222), play('D#4', 222), hold(667)];
  yield* [play('D4', 222), hold(111), play('D4', 333, { legato: true }), play('D4', 222)];
}

/** The walking part that the arpeggio and the melody both play. */
function* walk(): Iterable<Instruction> {
  yield* walkingLine();
  yield* walkingLine();
  yield* walkingAnswer();
  yield* walkingAnswer();
  yield* walkingLine();
  yield* walkingTurn();
}

/** The music of the title and the streets. */
export const streetTheme = track(
  [
    function* () {
      for (;;) {
        yield* openingArpeggio();
        yield* openingArpeggio();
        yield* subdominantArpeggio();
        yield* openingArpeggio();
        yield* turnaround();
        yield* walk();
        yield* walk();
        yield* walk();
      }
    },
    function* () {
      for (;;) {
        yield* bassPulse();
        yield* bassPulse();
        yield* bassPulse();
        yield* bassPulse();
        yield* bassAnswer();
      }
    },
    function* () {
      for (;;) {
        yield* upperPulse();
        yield* upperPulse();
        yield* upperAnswer();
        yield* upperPulse();
        yield* upperTurn();
        yield* walk();
        yield* minorPulse();
        yield* walkingLine();
        yield* upperAnswer();
        yield* walkingLine();
        yield* upperLift();
        yield* fanfareCall();
        yield* fanfareRun();
        yield* fanfareCall();
        yield* fanfareClose();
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
