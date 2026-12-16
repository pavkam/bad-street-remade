// What the original does when a street is entered at a restart point the street does not have (#1258).
//
// A life lost while the clear delay runs takes the player to the next street with the restart point
// reached on the old one (badstr.exe: the death path enters at 06DA, past the reset of [7620] at 06D8).
// Streets 5 and 10 have three restart points and street 6, which follows both, has two.
//
// Run: TAG_ROOT=<built dos-verification-v1 checkout> node unlisted-restart-point.mjs
// It starts a game on the unmodified original and, from stage frame 5, POKES what keys would take
// minutes to reach: the street [7589] and the restart point [7620] once, then the clear delay [7598]
// at 20 and the player's health at 0 every frame until a life is lost. Everything after that is the
// original's own. Recorded 2026-12-16 (clock in seconds; script start relative to the street's script;
// world column at the first stage frame, which counts the 40 columns of prefill):
//
//   street won  restart point   enters   clock  script start  world column
//        5            0         6 at 0    120        1             40
//        5            1         6 at 1     90       23             80
//        5            2         6 at 2     80        1             40
//       10            2         6 at 2     80        1             40
//        5            3         6 at 3     60       31            102
//
// So restart point 2 on street 6 is the street's opening with the third point's 40 seconds taken off.
// (Point 3, for the record: the original reads on into street 7's entries of the same tables.)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.env.TAG_ROOT;

if (!root) {
  throw new Error('Set TAG_ROOT to a built dos-verification-v1 checkout');
}

const { createSceneReference } = await import(
  pathToFileURL(join(root, 'tests/scene-reference.mjs')).href
);
const files = ['badstr.exe', 'brchr.bin', 'brnib.dat', 'mindscap.pic', 'newmat.dat', 'title.pic'];
const assets = new Map(
  files.map((name) => [name, new Uint8Array(readFileSync(join(root, 'game', name)))]),
);
const address = {
  street: 0x7589,
  restartPoint: 0x7620,
  completion: 0x7598,
  lives: 0x7599,
  playerIndex: 0x7577,
  health: 0x75fd,
  timeDigits: 0x75af,
  scriptStart: 0x7593,
  streetScripts: 0x1378,
};
const point = {
  menuReady: 0xe84,
  render: 0x7ae7,
  afterStageFrame: 0x658,
  clockSet: 0x789,
  scriptSet: 0x1339,
};
const START_KEY = 0x0534;

function run(street, restartPoint) {
  const { game, bios } = createSceneReference(assets, 'ega');
  const read = (offset) => game.memory.read8(0x1000, offset);
  const word = (offset) => read(offset) | (read(offset + 1) << 8);
  const write = (offset, value) => game.memory.write8(0x1000, offset, value);
  const done = Symbol('recorded');
  const found = { won: street, reached: restartPoint };
  let frame = 0;
  let menus = 0;
  let rendered = false;
  let died = false;
  let lives;

  game.beforePoint = () => {
    const at = game.moduleOffset();

    if (at === point.menuReady && menus++ === 0) {
      bios.keys.push(START_KEY);
    } else if (at === point.render) {
      rendered = true;
    } else if (at === point.clockSet && died) {
      found.clock =
        read(address.timeDigits) * 100 +
        read(address.timeDigits + 1) * 10 +
        read(address.timeDigits + 2);
    } else if (at === point.scriptSet && died) {
      found.street = read(address.street);
      found.restartPoint = read(address.restartPoint);
      found.scriptStart =
        (word(address.scriptStart) - word(address.streetScripts + 2 * found.street)) & 0xffff;
    } else if (at === point.afterStageFrame && rendered) {
      rendered = false;

      if (++frame < 5) {
        return;
      }

      if (lives === undefined) {
        lives = read(address.lives);
        write(address.street, street);
        write(address.restartPoint, restartPoint);
      }

      died ||= read(address.lives) < lives;

      if (!died) {
        write(address.completion, 20);
        write(address.health + read(address.playerIndex), 0);
      } else if (found.street !== undefined) {
        found.worldColumn = game.state.worldColumn.value;
        throw done;
      }
    }
  };

  try {
    for (;;) {
      game.run(100000);
    }
  } catch (error) {
    if (error !== done) {
      throw error;
    }
  }

  return found;
}

for (const [street, restartPoint] of [
  [5, 0],
  [5, 1],
  [5, 2],
  [10, 2],
  [5, 3],
]) {
  console.log(JSON.stringify(run(street, restartPoint)));
}
