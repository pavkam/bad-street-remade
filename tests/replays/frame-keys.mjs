// The keys a frame case presses by name, as the original takes them ([scan code, ASCII]) and as the game
// takes them ([physical key, character]).
const named = {
  Enter: { scan: 0x1c, ascii: 13, code: 'Enter', character: '\r' },
  Space: { scan: 0x39, ascii: 32, code: 'Space', character: ' ' },
  Escape: { scan: 0x01, ascii: 27, code: 'Escape', character: '\u001b' },
  F1: { scan: 0x3b, ascii: 0, code: 'F1', character: undefined },
  F2: { scan: 0x3c, ascii: 0, code: 'F2', character: undefined },
};
const DIGIT_SCANS = [0x0b, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a];
const LETTER_SCANS = {
  A: 0x1e,
  B: 0x30,
  C: 0x2e,
  D: 0x20,
  X: 0x2d,
  Z: 0x2c,
};

function keyNamed(name) {
  if (named[name]) {
    return named[name];
  }

  if (/^[0-9]$/.test(name)) {
    return {
      scan: DIGIT_SCANS[Number(name)],
      ascii: name.charCodeAt(0),
      code: `Digit${name}`,
      character: name,
    };
  }

  if (LETTER_SCANS[name]) {
    return {
      scan: LETTER_SCANS[name],
      ascii: name.charCodeAt(0),
      code: `Key${name}`,
      character: name,
    };
  }

  throw new Error(`No key named ${name}`);
}

/** The original's [scan code, ASCII] of a named key. */
export function originalKey(name) {
  const { scan, ascii } = keyNamed(name);

  return [scan, ascii];
}

/** The game's [physical key, character] of a named key. */
export function gameKey(name) {
  const { code, character } = keyNamed(name);

  return [code, character];
}
