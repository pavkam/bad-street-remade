/** Historical hardware/BIOS encodings used only by original-format tests. */
export const originalScans = {
  ArrowUp: 0x48,
  ArrowDown: 0x50,
  ArrowLeft: 0x4b,
  ArrowRight: 0x4d,
  Enter: 0x1c,
  Numpad5: 0x4c,
  Digit1: 2,
  Digit2: 3,
  Digit3: 4,
  Digit4: 5,
  Digit5: 6,
  Digit6: 7,
  Digit7: 8,
  Digit8: 9,
  Digit9: 10,
  Digit0: 11,
  Minus: 12,
  Equal: 13,
  F1: 0x3b,
  F2: 0x3c,
  Escape: 1,
  Backspace: 0x0e,
  Tab: 0x0f,
  Space: 0x39,
  KeyQ: 0x10,
  KeyW: 0x11,
  KeyE: 0x12,
  KeyR: 0x13,
  KeyT: 0x14,
  KeyY: 0x15,
  KeyU: 0x16,
  KeyI: 0x17,
  KeyO: 0x18,
  KeyP: 0x19,
  BracketLeft: 0x1a,
  BracketRight: 0x1b,
  ControlLeft: 0x1d,
  ControlRight: 0x1d,
  KeyA: 0x1e,
  KeyS: 0x1f,
  KeyD: 0x20,
  KeyF: 0x21,
  KeyG: 0x22,
  KeyH: 0x23,
  KeyJ: 0x24,
  KeyK: 0x25,
  KeyL: 0x26,
  Semicolon: 0x27,
  Quote: 0x28,
  Backquote: 0x29,
  ShiftLeft: 0x2a,
  Backslash: 0x2b,
  KeyZ: 0x2c,
  KeyX: 0x2d,
  KeyC: 0x2e,
  KeyV: 0x2f,
  KeyB: 0x30,
  KeyN: 0x31,
  KeyM: 0x32,
  Comma: 0x33,
  Period: 0x34,
  Slash: 0x35,
  ShiftRight: 0x36,
  AltLeft: 0x38,
  AltRight: 0x38,
  CapsLock: 0x3a,
};
const keysByScan = new Map(Object.entries(originalScans).map(([key, scan]) => [scan, key]));

export function originalKeyChange(scan) {
  if (scan === 0) {
    return undefined;
  }

  const key = keysByScan.get(scan & 0x7f);

  if (key === undefined) {
    throw Error(`Unmapped fixture scan: ${scan}`);
  }

  return { key, pressed: (scan & 0x80) === 0 };
}

export function submitOriginalKey(keyboard, scan, ascii) {
  const { key, pressed } = originalKeyChange(scan);

  if (pressed) {
    keyboard.press(key, ascii ? String.fromCharCode(ascii) : undefined);
  } else {
    keyboard.release(key);
  }
}

export function originalMenuValue(key) {
  if (key === undefined) {
    return 0;
  }

  if (key === 'timeout') {
    return 1;
  }

  if (key.length === 1) {
    return key.charCodeAt(0);
  }

  if (!Object.hasOwn(originalScans, key)) {
    throw Error(`Unmapped menu key: ${key}`);
  }

  return originalScans[key] | 0x80;
}
