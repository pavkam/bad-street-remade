import { nameOfSound } from './adapters/recorded/cue-numbers.mjs';
import { withRecordedSound } from './adapters/recorded/recorded-sound.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { startCast } from './adapters/play-stage.mjs';
import { UnitSignal } from '../dist/combat/signal.js';
import { Impact } from '../dist/combat/impact.js';
import { SpawnBehavior } from '../dist/units/action.js';
import { UnitKind } from '../dist/units/kinds.js';
import { holdButtons, maskOf } from './adapters/buttons.mjs';

// What the lifecycles and the recordings do not reach of an enemy, played frame by frame: the rider thrown off
// his motorcycle, the scalper's rounds, pauses, encounters and drops, the
// mafioso's ways of entering, the bubbles, a straight throw a bomb the player grabs, and the
// player's own moves on each street, against a light, a heavy and a gentle opponent. The pins were
// taken from the builds whose moves were tables (e2a7e777, add4fcda, c5065ccb), so each number of those
// moves stands behind one of them.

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

  withRecordedSound(stage.game);

  for (let frame = 0; frame < frames; frame++) {
    beforeFrame(frame);
    stage.update();
    rows.push([
      stage.game.session.active.score,
      // The recorded rows name it.
      nameOfSound(stage.game.audio.playing) ?? 'silence',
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
  'player, street 1: every move against mafioso-from-right': 'b6600d9d4a7ba624',
  'player, street 1: every move against fatty': '067dd8c4e23d7c68',
  'player, street 1: every move against bulldog': '4537f7d5aa685a5a',
  'player, street 2: every move against mafioso-from-right': '549b735f75911008',
  'player, street 2: every move against fatty': '9e6547e6e520d65b',
  'player, street 2: every move against bulldog': '0fcac94966a7267a',
  'player, street 3: every move against mafioso-from-right': 'c9be7f4629ef121d',
  'player, street 3: every move against fatty': '082d98244bee3910',
  'player, street 3: every move against bulldog': '9ac7ed2548469caf',
  'player, street 4: every move against mafioso-from-right': '4222833142566fbb',
  'player, street 4: every move against fatty': '6059ffd6173ac906',
  'player, street 4: every move against bulldog': '0c07f684cd0862ae',
  'player, street 5: every move against mafioso-from-right': 'eb84372885f8a103',
  'player, street 5: every move against fatty': 'a8b4fb82ead2c596',
  'player, street 5: every move against bulldog': '953158199b03a493',
  'player: struck by Knockdown with 10 stamina left': 'add1679a4d69d75e',
  'player: struck by Knockdown with 3 stamina left': '8fd1b94a816ae998',
  'player: struck by Linked with 10 stamina left': '21fb10de6216fc8f',
  'player: struck by Linked with 3 stamina left': '3d139b20c2c46ad8',
  'player: struck by Lift with 10 stamina left': 'bc4524077fc279e5',
  'player: struck by Combination with 10 stamina left': '02ad297e59fe0214',
  'player: struck by Combination with 0 stamina left': 'd3ce5eb33a7a2466',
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
  'mafioso, Patrol: the player at 60': '9c43aa0637ee2e72',
  'mafioso, Patrol: the player at 200': 'b76257e0b63e049c',
  'mafioso, MarginApproach: the player at 60': 'd893846b0910480f',
  'mafioso, MarginApproach: the player at 200': 'fd13afb0ee636e6e',
  'mafioso, SlowApproach: the player at 60': '7d5382c5aab5aee1',
  'mafioso, SlowApproach: the player at 200': '0a8af84ce20e44e0',
  'mafioso, RepeatedApproach: the player at 60': '8f67c1381e0ea581',
  'mafioso, RepeatedApproach: the player at 200': 'e5a7ba95f04b5a71',
  'speech-bubble, Default: alone with the player': 'e8a04c0aeafd221a',
  'speech-bubble, NiceDogBubble: alone with the player': 'b090d3f1b8be0c45',
  'speech-bubble, ExclamationBubble: alone with the player': '8d1560f357848157',
  'invisible-projectile, Default: alone with the player': '47e149827a2dd669',
  'bomb, Bomb: alone with the player': '84727055e6dead17',
};

/** Every way to hold the buttons that asks for a move. */
const HELD = ['up', 'down', 'left', 'right', 'up right', 'up left']
  .flatMap((directions) => [directions, `${directions} attack`])
  .map((names) => maskOf(names.split(' ')));
/** The frame at which a scene of the player's moves lets go of the buttons. */
const LET_GO_AT = 50;

const PLAYS = {
  ...Object.fromEntries(
    [1, 2, 3, 4, 5].flatMap((streetId) =>
      ['mafioso-from-right', 'fatty', 'bulldog'].map((preset) => [
        `player, street ${streetId}: every move against ${preset}`,
        () => {
          const rounds = HELD.flatMap((held) =>
            [40, 60, 90].map((distance) => {
              const stage = startCast({
                cast: [{ preset, x: 200 + distance }],
                playerX: 200,
                streetId,
                random: seeded(streetId),
              });

              return play(stage, 70, (frame) => {
                holdButtons(stage.game, frame < LET_GO_AT ? held : 0);
              });
            }),
          );

          return createHash('sha256').update(rounds.join()).digest('hex').slice(0, 16);
        },
      ]),
    ),
  ),
  ...Object.fromEntries(
    [
      [10, 'Knockdown'],
      [3, 'Knockdown'],
      [10, 'Linked'],
      [3, 'Linked'],
      [10, 'Lift'],
      [10, 'Combination'],
      [0, 'Combination'],
    ].map(([health, impact]) => [
      `player: struck by ${impact} with ${health} stamina left`,
      () => {
        const stage = startCast({ cast: [{ preset: 'mafioso-from-right', x: 200 }] });

        stage.update(5);
        stage.player.health = health;
        stage.player.blow.by = { damage: 2 };
        stage.blow(UnitKind.Player, Impact[impact]);

        return play(stage, 90);
      },
    ]),
  ),
  'motorcyclist: thrown off by a light blow': () => {
    const stage = startCast({ cast: [{ preset: 'motorcyclist', x: 300 }] });

    stage.update(40);
    stage.blow(UnitKind.Motorcyclist, Impact.Light);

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
              stage.game.playfield.spawner.spawn(
                stage.game.slots.at(1),
                stage.game.cast.spawns[preset],
              );
            }
          });
        },
      ]),
    ),
  ),
  ...Object.fromEntries(
    ['Patrol', 'MarginApproach', 'SlowApproach', 'RepeatedApproach'].flatMap((behavior) =>
      [60, 200].map((playerX) => [
        `mafioso, ${behavior}: the player at ${playerX}`,
        () => {
          const stage = startCast({ cast: [], playerX, random: seeded(playerX) });
          const { slots, units } = stage.game;
          const { spawner } = stage.game.playfield;
          const { spawns } = stage.game.cast;

          return play(stage, 2400, (frame) => {
            stage.player.x = (playerX + 2 * Math.abs((frame % 240) - 120)) % 512;
            stage.player.health = 10;

            if (!stage.present(UnitKind.Mafioso)) {
              spawner.spawn(slots.at(1), spawns['mafioso-from-right'], SpawnBehavior[behavior]);
            }

            if (frame % 97 === 96) {
              units.get(1)?.requestSignal(UnitSignal.Jump);
            }
          });
        },
      ]),
    ),
  ),
  ...Object.fromEntries(
    [
      ['speech-bubble', 'Default'],
      ['speech-bubble', 'NiceDogBubble'],
      ['speech-bubble', 'ExclamationBubble'],
      ['invisible-projectile', 'Default'],
      ['bomb', 'Bomb'],
    ].map(([preset, behavior]) => [
      `${preset}, ${behavior}: alone with the player`,
      () => {
        const stage = startCast({ cast: [], playerX: 120, random: seeded(1) });
        const { slots } = stage.game;
        const { spawner } = stage.game.playfield;
        const { spawns } = stage.game.cast;

        spawner.spawn(slots.at(1), spawns[preset], SpawnBehavior[behavior]);
        slots.at(1).x = 200;

        if (preset === 'bomb') {
          stage.update(5);
          stage.blow(UnitKind.Bomb, Impact.Knockback);
        }

        return play(stage, 60);
      },
    ]),
  ),
};

for (const [name, run] of Object.entries(PLAYS)) {
  test(`the play is as it was: ${name}`, () => {
    assert.equal(run(), PINS[name]);
  });
}
