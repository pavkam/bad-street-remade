import type { Beat, Track } from '../audio/index.js';
import { type GameSound, Strength } from './game-sound.js';
import { instrument, notes } from './notation.js';

const plain = instrument();
const pulse = instrument({ transpose: -1, vibrato: { depth: 5, halfCycleSteps: 8 } });
const fanfare = instrument({ glide: 4, vibrato: { depth: 30, halfCycleSteps: 4 } });

const openingArpeggio = [
  plain,
  ...notes(`
  C2/8 E2/8 G2/8 A2/7 A2/1 A#2/8
  A2/8 G2/8 E2/8
`),
];
const subdominantArpeggio = notes(`
  F2/8 A2/8 C3/8 D3/7 D3/1 D#3/8
  D3/8 C3/8 A2/8
`);
const turnaround = notes(`
  G2/8 B2/8 D3/8 E3/7 E3/1 F2/8
  A2/8 C3/8 D3/7 D3/1 C2/8 E2/8
  G2/8 A2/7 A2/1 G2/8 F2/8 E2/8
  D2/7 D2/1
`);
const bassPulse = [pulse, ...notes('C4/8 hold/24 C4/8 hold/4 C4/12~ C4/8')];
const bassAnswer = notes(`
  D4/8 hold/24 C4/8 hold/4 C4/12~ C4/8
  C4/6 hold/2 C4/4 G3/4 A#3/4 C4/4
  hold/4 C4/4 G3/8 hold/4 G3/12~ G3/8
`);
const upperPulse = [plain, ...notes('E4/8 hold/24 E4/8 hold/4 E4/12~ E4/8')];
const upperAnswer = notes('F4/8 hold/24 F4/8 hold/4 F4/12~ F4/8');
const upperTurn = notes(`
  G4/8 hold/24 F4/8 hold/4 F4/12~ F4/8
  E4/8 hold/24 D4/8 hold/4 D4/12~ D4/8
`);
const fanfareCall = [fanfare, ...notes('A#4/4~ C5/4 C5/2 C5/2 C5/4 C5/4')];
const fanfareRun = notes(`
  G4/4 A#4/4 C4/24 hold/12 A#4/4~ C5/4
  C5/4 C5/4 F#4/4~ G4/4 F4/4 D#4/4
  C4/24 A#4/4~ C5/4 C5/4 C5/4 G4/4
  F5/4~ G5/4~ F5/4 D#5/4 F5/4 D#5/4
  C5/24 F5/8~ D#5/8 A#4/1 B4/1 C5/6
  G4/8 F#4/8 F4/8 D#4/8 B3/2~ G3/12
  hold/2 C5/4~ D5/4 D5/2 D5/2 D5/4
  D5/4 D5/4 C5/4
`);
const fanfareClose = notes(`
  C5/4 A#4/8 C3/6 hold/2 C3/4 G2/4
  A#2/4 C3/4 hold/4 C3/4 A#4/4 G4/4
  F#4/4 F4/4 B4/4 G4/4 F4/4 D4/4
`);
const walkingLine = notes(`
  C2/4 C2/4 D#2/4 D#2/4 F2/4 F2/4
  D#2/4 D#2/4 C2/4 C2/4 D#2/4 D#2/4
  F2/4 F2/4 D#2/4 D#2/4
`);
const walkingAnswer = notes(`
  F2/4 F2/4 G#2/4 G#2/4 A#2/4 A#2/4
  G#2/4 G#2/4
`);
const walkingTurn = notes(`
  G2/4 G2/4 A#2/4 A#2/4 C3/4 C3/4
  A#2/4 A#2/4 F2/4 F2/4 G#2/4 G#2/4
  A#2/4 A#2/4 G#2/4 G#2/4 C2/4 C2/4
  D#2/4 D#2/4 F2/4 F2/4 D#2/4 D#2/4
  G2/4 G2/4 A#2/4 A#2/4 C3/4 C3/4
  A#2/4 A#2/4
`);
const minorPulse = [plain, ...notes('D#4/8 hold/24 D#4/8 hold/4 D#4/12~ D#4/8')];
const upperLift = notes(`
  G4/8 hold/24 F4/8 hold/4 F4/12~ F4/8
  D#4/8 hold/24 D4/8 hold/4 D4/12~ D4/8
`);

/** The walking part that the arpeggio and the melody both play. */
function* walk(): Iterable<Beat> {
  yield* walkingLine;
  yield* walkingLine;
  yield* walkingAnswer;
  yield* walkingAnswer;
  yield* walkingLine;
  yield* walkingTurn;
}

/** The music of the title and the streets. */
export const streetTheme: GameSound & Track = {
  name: 'street-theme',
  strength: Strength.Theme,
  // The title enters one note after the last refrain begins: 32 seconds in, the melody is at its
  // fanfareCall and the arpeggio at its last walkingLine.
  entersAfterSteps: 1160,
  pauseSteps: 15,
  pauseRegrowsEvery: 8,
  voices: [
    function* arpeggio() {
      for (;;) {
        yield* openingArpeggio;
        yield* openingArpeggio;
        yield* subdominantArpeggio;
        yield* openingArpeggio;
        yield* turnaround;
        yield* walk();
        yield* walk();
        yield* walk();
      }
    },
    function* bass() {
      for (;;) {
        yield* bassPulse;
        yield* bassPulse;
        yield* bassPulse;
        yield* bassPulse;
        yield* bassAnswer;
      }
    },
    function* melody() {
      for (;;) {
        yield* upperPulse;
        yield* upperPulse;
        yield* upperAnswer;
        yield* upperPulse;
        yield* upperTurn;
        yield* walk();
        yield* minorPulse;
        yield* walkingLine;
        yield* upperAnswer;
        yield* walkingLine;
        yield* upperLift;
        yield* fanfareCall;
        yield* fanfareRun;
        yield* fanfareCall;
        yield* fanfareClose;
      }
    },
  ],
};
