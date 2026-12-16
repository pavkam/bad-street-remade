import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { startCast } from './adapters/play-stage.mjs';
import { Impact } from '../dist/game/actors/action.js';
import { ActorKind } from '../dist/game/actors/kinds.js';

// What the lifecycles and the recordings do not reach of an enemy, played frame by frame: the rider thrown off
// his motorcycle, and the scalper's rounds, pauses, encounters and drops. The pins were taken from the build
// whose moves were tables (e2a7e777), so each number of those moves stands behind one of them.

/** Random numbers that repeat from run to run. */
function seeded(seed) {
  let state = seed;

  return (limit) => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;

    return (state >>> 8) % limit;
  };
}

/** Every actor of the stage after each frame: what it is, where it stands, what it shows. */
function play(stage, frames, beforeFrame = () => undefined) {
  const rows = [];

  for (let frame = 0; frame < frames; frame++) {
    beforeFrame(frame);
    stage.update();
    rows.push([
      stage.game.session.active.score,
      stage.game.audio.playing,
      ...[...stage.game.slots.inUse()].map((slot) => [
        slot.role,
        slot.x,
        slot.y,
        slot.facing,
        slot.health,
        slot.shownPose?.image,
        slot.motion.speed,
      ]),
    ]);
  }

  return createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0, 16);
}

/** The play of each scene as the build before had it: the start of its SHA-256. */
const PINS = {
  'motorcyclist: thrown off by a light blow': '5c398cd90743cdb0',
  'scalper: the player at 20': '306c55d480c1911c',
  'scalper: the player at 100': '508f57a718ae4f9c',
  'scalper: the player at 156': '72b1546af087fd4f',
  'scalper: the player at 160': '7a5274f9b925691d',
  'scalper: the player at 250': '2700106c2fdb9e48',
  'scalper: the player at 400': 'e3bb88af3fd4ffcc',
  'invisible-scalper: the player at 20': 'c576e25c1798f387',
  'invisible-scalper: the player at 100': 'c18af67f55434262',
  'invisible-scalper: the player at 156': 'e175cb9afb91cba6',
  'invisible-scalper: the player at 160': '004395859c806bcb',
  'invisible-scalper: the player at 250': 'e640417f601fc039',
  'invisible-scalper: the player at 400': '082742bfc5b3f381',
};

const PLAYS = {
  'motorcyclist: thrown off by a light blow': () => {
    const stage = startCast({ cast: [{ preset: 'motorcyclist', x: 300 }] });

    stage.update(40);
    stage.blow(ActorKind.Motorcyclist, Impact.Light);

    return play(stage, 40);
  },
  ...Object.fromEntries(
    ['scalper', 'invisible-scalper'].flatMap((preset) =>
      [20, 100, 156, 160, 250, 400].map((playerX) => [
        `${preset}: the player at ${playerX}`,
        () => {
          const stage = startCast({ cast: [{ preset }], playerX, random: seeded(playerX) });

          // The player walks to and fro, so the scalper meets him near, far and in the middle.
          return play(stage, 1200, (frame) => {
            stage.player.x = (playerX + 2 * Math.abs((frame % 240) - 120)) % 512;

            if (frame === 600 && !stage.present(preset)) {
              stage.game.spawner.spawn(stage.game.slots.at(1), stage.game.spawns[preset]);
            }
          });
        },
      ]),
    ),
  ),
};

for (const [name, run] of Object.entries(PLAYS)) {
  test(`the play is as it was: ${name}`, () => {
    assert.equal(run(), PINS[name]);
  });
}
