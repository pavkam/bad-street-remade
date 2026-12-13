import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { originalMenuValue, originalScans } from './components/keyboard.mjs';
import { createSceneReference } from './scene-reference.mjs';

const assets = new Map(
  ['badstr.exe', 'brchr.bin', 'brnib.dat', 'mindscap.pic', 'newmat.dat', 'title.pic'].map(
    (name) => [name, readFileSync(`game/${name}`)],
  ),
);

// Boot until the original has installed its actual keyboard handler. Call its poll routine
// at the menu with controlled hardware events; BIOS delivery and the speaker port are modeled.
function keyboardOracle(profile) {
  const { game, bios } = createSceneReference(assets, profile);
  const menu = 0x0e84;
  const boundary = Symbol();
  let silences = 0;
  let exitCode;

  function runToMenu() {
    try {
      game.run(5_000_000);
    } catch (error) {
      if (error !== boundary) {
        throw error;
      }
    }

    assert.ok(game.halted || game.moduleOffset() === menu, 'reached return or Ctrl-X exit');
  }

  game.beforePoint = () => {
    if (game.moduleOffset() === menu) {
      throw boundary;
    }
  };

  runToMenu();
  bios.onExit = (code) => {
    exitCode = code;
  };

  bios.onPortEvent = ({ port }) => {
    if (port === 0x61) {
      silences++;
    }
  };

  return {
    bios,
    poll() {
      game.push(menu);
      game.registers.ip = 0x8eb6;
      runToMenu();

      return {
        key: game.halted ? undefined : game.registers.al,
        exitCode,
        controls: game.memory.read8(0x1000, 0x854a),
        sound: game.memory.read8(0x1000, 0x8d6c),
        music: game.memory.read8(0x1000, 0x8d6d),
        silences,
      };
    },
  };
}

for (const profile of ['cga', 'ega']) {
  test(`${profile}: key presses, releases and polling match the installed original handler`, () => {
    const oracle = keyboardOracle(profile);
    const game = new GameComponents();
    let silences = 0;
    const speaker = {
      silence() {
        silences++;
      },
    };

    function press(key, character) {
      game.keyboard.press(key, character);
      oracle.bios.hardwareKeys.push({
        scan: originalScans[key],
        ascii: character?.charCodeAt(0) ?? 0,
      });
    }

    function release(key) {
      game.keyboard.release(key);
      oracle.bios.hardwareKeys.push({ scan: originalScans[key] | 0x80, ascii: 0 });
    }

    function compare(label) {
      const polled = game.keyboard.pollKeysAndHotkeys(speaker);
      const original = oracle.poll();

      // DOS disables its speaker once more while restoring devices on exit.
      if (polled.exited) {
        assert.equal(polled.exitCode, original.exitCode, label);
      } else {
        assert.deepEqual(
          {
            key: originalMenuValue(polled.key),
            exitCode: undefined,
            controls: game.keyboard.readActiveLowControls(),
            sound: game.audio.soundEnabled,
            music: game.audio.musicEnabled,
            silences,
          },
          original,
          label,
        );
      }

      assert.equal(game.keyboard.pending, oracle.bios.keys.length, label);
    }

    // The fixture starts at the menu, after BadstrGame.run releases all controls.
    game.input.activeLowControls = 31;
    compare('empty buffer');

    for (const key of Object.keys(originalScans)) {
      press(key);
      compare(key);
      press(key, '2');
      compare(`${key} with menu digit`);
      press(key, '4');
      release(key);
      compare(`${key} released before polling`);
    }

    press('Enter', '\r');
    press('Numpad5', '5');
    release('Enter');
    compare('attack aliases share release even while keypad 5 is held');
    release('Numpad5');

    for (let i = 0; i < 15; i++) {
      press('F1');
    }

    press('ArrowLeft', '3');
    press('F2');
    compare('full buffer drops later keys while still updating held controls');
    release('ArrowLeft');
    press('KeyA', 'a');
    press('KeyZ', 'z');
    compare('last buffered character wins');
    press('ControlLeft');
    press('KeyX', '\x18');
    press('F1');
    compare('Ctrl-X exits immediately, leaving later input pending');
  });
}
