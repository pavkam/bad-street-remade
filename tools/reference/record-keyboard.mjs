// Records the original's answers to the keyboard steps of tests/replays/keyboard-cases.mjs:
//   node tools/reference/record-keyboard.mjs <prepared archive> [--write]
// The original runs to its title menu (0x0e84) on the tag's x86 interpreter; at each poll step the
// key poll routine (0x8eb6) runs from there, and the key delivered, the controls byte, the sound and
// music switches, the speaker silences (port 0x61 writes) and the keys left in the buffer are read.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { keyboardSteps, scanCodes } from '../../tests/replays/keyboard-cases.mjs';
import { loadOriginalAssets } from './observations/extra.mjs';

const MENU = 0x0e84;
const POLL = 0x8eb6;
const DATA = 0x1000;
const CONTROLS = 0x854a;
const SOUND = 0x8d6c;
const MUSIC = 0x8d6d;
const RELEASED = 0x80;
const [archive, flag] = process.argv.slice(2);
const fixture = new URL('../../tests/fixtures/keyboard.json', import.meta.url);
const { createSceneReference } = await import(
  pathToFileURL(join(archive, 'tests/scene-reference.mjs')).href
);
const assets = loadOriginalAssets(archive);

/** The original's answers to the steps, for one graphics profile. */
function record(profile) {
  const { game, bios } = createSceneReference(assets, profile);
  const boundary = Symbol('menu');
  let silences = 0;

  game.beforePoint = () => {
    if (game.moduleOffset() === MENU) {
      throw boundary;
    }
  };

  function runToMenu() {
    try {
      game.run(5_000_000);
    } catch (error) {
      if (error !== boundary) {
        throw error;
      }
    }

    assert.ok(game.halted || game.moduleOffset() === MENU, 'reached the menu or the exit');
  }

  runToMenu();
  bios.onPortEvent = ({ port }) => {
    if (port === 0x61) {
      silences++;
    }
  };

  return keyboardSteps()
    .map(([step, key, character]) => {
      if (step === 'press') {
        bios.hardwareKeys.push({ scan: scanCodes[key], ascii: character?.charCodeAt(0) ?? 0 });
      } else if (step === 'release') {
        bios.hardwareKeys.push({ scan: scanCodes[key] | RELEASED, ascii: 0 });
      } else {
        game.push(MENU);
        game.registers.ip = POLL;
        runToMenu();

        // The exit leaves the keys behind it in the buffer and answers with no key (its DOS exit code, 255,
        // is the browser's closing of the page and not compared).
        return game.halted
          ? `exit ${bios.keys.length}`
          : [
              game.registers.al,
              game.memory.read8(DATA, CONTROLS),
              game.memory.read8(DATA, SOUND),
              game.memory.read8(DATA, MUSIC),
              silences,
              bios.keys.length,
            ].join(' ');
      }

      return undefined;
    })
    .filter((answer) => answer !== undefined);
}

const recorded = { cga: record('cga'), ega: record('ega') };

if (flag === '--write') {
  writeFileSync(fixture, `${JSON.stringify(recorded, null, 1)}\n`);
  console.log('recorded', recorded.cga.length, 'polls in', fixture.pathname);
} else {
  assert.deepEqual(recorded, JSON.parse(readFileSync(fixture, 'utf8')));
  console.log(recorded.cga.length, 'polls equal the fixture');
}
