// Packed-decimal score arithmetic, kept for tests only. The browser build holds a
// score as a plain number (src/game/session.ts); this is the byte-wise form it
// replaced, so tests can prove that the plain rule gives the same results.
const BYTE_MASK = 0xff;
const NIBBLE_MASK = 0x0f;

/** One decimal-adjusted byte addition, as the low, middle and high additions do it. */
export function addDecimalByte(inputLeft, inputRight, incoming) {
  const left = inputLeft & BYTE_MASK;
  const right = inputRight & BYTE_MASK;
  const ones = (left & NIBBLE_MASK) + (right & NIBBLE_MASK) + Number(incoming);
  const sum = left + right + Number(incoming);
  const carry = sum > 0x99;
  const adjusted = sum + (ones > 9 ? 0x06 : 0) + (carry ? 0x60 : 0);

  return { digit: adjusted & BYTE_MASK, carry };
}

/** The packed score after adding the two low bytes of an addend (the three-byte add). */
export function addPacked(score, { low, middle }) {
  const lowResult = addDecimalByte(low, score, false);
  const middleResult = addDecimalByte(middle, score >>> 8, lowResult.carry);
  const highResult = addDecimalByte(0, score >>> 16, middleResult.carry);

  return (highResult.digit << 16) | (middleResult.digit << 8) | lowResult.digit;
}

/** A packed score from whole points, one decimal digit to a nibble. */
export function packedFromPoints(points) {
  return Number.parseInt(String(points).padStart(6, '0'), 16);
}

/** The cell left of the redrawn lives bar, which the next tens addition takes: 5,000 points. */
const BAR_CELL = 0x50;
const MAX_LIVES = 5;
const ROUNDS = 10;

/** Whether a packed score is in a band that awards a life: 50,000 to 59,999 or 100,000 to 109,999. */
function inExtraLifeBand(packed) {
  const top = (packed >>> 16) & 0xff;

  return top === 0x05 || top === 0x10;
}

/**
 * The time bonus on packed scores, byte by byte: ten rounds of ones, tens and hundreds
 * additions; an extra life redraws the lives bar, which restarts the rounds at the lives drawn and
 * hands the tile left of the bar to the next tens addition. Without a drawn bar neither happens.
 */
export function timeBonusPacked({ barDrawn, score, lives, seconds }) {
  const ones = seconds % 10;
  const tens = Math.floor(seconds / 10) % 10;
  const hundreds = Math.floor(seconds / 100) % 10;
  let packed = score;
  let livesNow = lives;
  let roundsLeft = ROUNDS;

  const add = (low, middle) => {
    packed = addPacked(packed, { low, middle });

    if (!inExtraLifeBand(packed) || livesNow === MAX_LIVES) {
      return 0;
    }

    livesNow++;

    if (!barDrawn) {
      return 0;
    }

    roundsLeft = livesNow;

    return BAR_CELL;
  };

  while (roundsLeft > 0) {
    const cell = add(ones, 0);

    add(tens * 16, cell);
    add(0, hundreds);
    roundsLeft--;
  }

  return { packed, lives: livesNow };
}
