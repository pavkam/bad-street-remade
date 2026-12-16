import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { ButtonSet } from '../dist/game/input/control-button.js';
import { maskOf } from './adapters/buttons.mjs';
import { pendingKeys } from './adapters/engine-views.mjs';
import { keyboardSteps, scanCodes } from './replays/keyboard-cases.mjs';
import { PROFILES } from './graphics.mjs';

// The original's key poll routine (tools/record-keyboard.mjs, run at the title menu on the original's
// own code) answered each poll step of keyboardSteps() with the key delivered, the controls byte (active
// low), the sound and music switches, the speaker silences and the keys left in its buffer; or with the
// exit of Ctrl-X. The game's keyboard gets the same presses, releases and polls.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/keyboard.json', import.meta.url), 'utf8'),
);
const ALL_BUTTONS = 31;
const NAMED_KEY = 0x80;
const ON = 255;

/** The value the original's poll leaves in its register: a character's code, or a named key's scan code with the high bit. */
function menuValueOf(key) {
  if (key === undefined) {
    return 0;
  }

  return key.length === 1 ? key.charCodeAt(0) : scanCodes[key] | NAMED_KEY;
}

/** The answers of the game's keyboard to the steps, in the original's format. */
function play() {
  const game = new GameComponents();
  const answers = [];
  let silences = 0;
  const speaker = {
    silence() {
      silences++;
    },
  };

  // The original starts at the menu with every control released.
  game.input.heldButtons = ButtonSet.none;

  for (const [step, key, character] of keyboardSteps()) {
    if (step === 'press') {
      game.keyboard.press(key, character);
    } else if (step === 'release') {
      game.keyboard.release(key);
    } else {
      const polled = game.keyboard.pollKeys(speaker);

      answers.push(
        polled.exited
          ? `exit ${pendingKeys(game.keyboard)}`
          : [
              menuValueOf(polled.key),
              ALL_BUTTONS ^ maskOf(game.keyboard.readHeldButtons()),
              game.audio.soundEnabled ? ON : 0,
              game.audio.musicEnabled ? ON : 0,
              silences,
              pendingKeys(game.keyboard),
            ].join(' '),
      );
    }
  }

  return answers;
}

for (const profile of PROFILES) {
  test(`keyboard polls, hotkeys and Ctrl-X are the original's (${profile})`, () => {
    assert.deepEqual(play(), fixture[profile]);
  });
}
