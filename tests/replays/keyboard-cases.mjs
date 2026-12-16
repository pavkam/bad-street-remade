// The keyboard at the title menu, played on the original's own key poll and on the game's (the tag's
// tests/keyboard-original.test.mjs, with the original's answers recorded in tests/fixtures/keyboard.json by
// tools/reference/record-keyboard.mjs). A step is ['press', key, character?], ['release', key] or ['poll'].

/** The scan codes of the keys the browser game accepts (the original's keyboard). */
export const scanCodes = {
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

/** Every key alone, with a menu digit, and released before the poll; then the interplays of the tag's test. */
export function keyboardSteps() {
  const steps = [['poll']];

  for (const key of Object.keys(scanCodes)) {
    steps.push(['press', key], ['poll']);
    steps.push(['press', key, '2'], ['poll']);
    steps.push(['press', key, '4'], ['release', key], ['poll']);
  }

  steps.push(['press', 'Enter', '\r'], ['press', 'Numpad5', '5'], ['release', 'Enter'], ['poll']);
  steps.push(['release', 'Numpad5']);

  for (let count = 0; count < 15; count++) {
    steps.push(['press', 'F1']);
  }

  steps.push(['press', 'ArrowLeft', '3'], ['press', 'F2'], ['poll']);
  steps.push(['release', 'ArrowLeft'], ['press', 'KeyA', 'a'], ['press', 'KeyZ', 'z'], ['poll']);
  steps.push(['press', 'ControlLeft'], ['press', 'KeyX', '\x18'], ['press', 'F1'], ['poll']);

  return steps;
}
