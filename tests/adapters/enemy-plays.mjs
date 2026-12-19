import { recordedName } from './recorded/names.mjs';
import { recordedPicture } from './recorded/sprites.mjs';
import { nameOfSound } from './recorded/cue-numbers.mjs';
import { withRecordedSound } from './recorded/recorded-sound.mjs';
import { createHash } from 'node:crypto';
import { startCast } from './play-stage.mjs';
import { UnitSignal } from '../../dist/units/signal.js';
import { Impact } from '../../dist/units/impact.js';
import { SpawnBehavior } from '../../dist/units/action.js';
import { UnitKind } from './recorded/kinds.mjs';
import { holdButtons, maskOf } from './buttons.mjs';
import { bringIn } from './street-units.mjs';

// What the lifecycles and the recordings do not reach of an enemy, played frame by frame: the rider thrown off
// his motorcycle, Shorty's rounds, pauses, encounters and drops, the
// thug's ways of entering, the bubbles, a straight throw a bomb the player grabs, and the
// player's own moves on each street, against a light, a heavy and a gentle opponent.

/** Random numbers that repeat from run to run. */
function seeded(seed) {
  let state = seed;

  return (limit) => {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;

    return (state >>> 8) % limit;
  };
}

/** Everyone in the street after each frame, in the order they came in: what it is, where it stands, what it shows. */
function play(stage, frames, beforeFrame = () => undefined) {
  const rows = [];

  withRecordedSound(stage.game);

  for (let frame = 0; frame < frames; frame++) {
    beforeFrame(frame);
    stage.update();
    rows.push([
      stage.game.session.active.score,
      // The recorded rows name it.
      recordedName(nameOfSound(stage.game.audio.playing)) ?? 'silence',
      ...stage.states.map((unit) => [
        recordedName(unit.role),
        unit.x,
        unit.y,
        unit.facing,
        unit.health,
        recordedPicture(unit.shownPose?.image),
        unit.motion.speed,
      ]),
    ]);
  }

  return createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0, 16);
}

/** Every way to hold the buttons that asks for a move. */
const HELD = ['up', 'down', 'left', 'right', 'up right', 'up left']
  .flatMap((directions) => [directions, `${directions} attack`])
  .map((names) => maskOf(names.split(' ')));
/** The frame at which a scene of the player's moves lets go of the buttons. */
const LET_GO_AT = 50;

export const PLAYS = {
  ...Object.fromEntries(
    [1, 2, 3, 4, 5].flatMap((streetNumber) =>
      ['thug-from-right', 'bruiser', 'bulldog'].map((preset) => [
        `player, street ${streetNumber}: every move against ${preset}`,
        () => {
          const rounds = HELD.flatMap((held) =>
            [40, 60, 90].map((distance) => {
              const stage = startCast({
                cast: [{ preset, x: 200 + distance }],
                playerX: 200,
                streetIndex: streetNumber - 1,
                random: seeded(streetNumber),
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
        const stage = startCast({ cast: [{ preset: 'thug-from-right', x: 200 }] });

        stage.update(5);
        stage.player.health = health;
        stage.player.blow.by = { damage: 2 };
        stage.blow(UnitKind.Player, Impact[impact]);

        return play(stage, 90);
      },
    ]),
  ),
  'biker: thrown off by a light blow': () => {
    const stage = startCast({ cast: [{ preset: 'biker', x: 300 }] });

    stage.update(40);
    stage.blow(UnitKind.Biker, Impact.Light);

    return play(stage, 40);
  },
  ...Object.fromEntries(
    ['shorty', 'invisible-shorty'].flatMap((preset) =>
      [20, 100, 156, 160, 250, 400].map((playerX) => [
        `${preset}: the player at ${playerX}`,
        () => {
          const stage = startCast({ cast: [{ preset }], playerX, random: seeded(playerX) });

          // The player walks to and fro, so Shorty meets him near, far and in the middle.
          return play(stage, 1200, (frame) => {
            stage.player.x = (playerX + 2 * Math.abs((frame % 240) - 120)) % 512;

            if (frame === 600 && !stage.present(preset)) {
              stage.game.playfield.spawn(stage.game.cast.spawns[preset]);
            }
          });
        },
      ]),
    ),
  ),
  ...Object.fromEntries(
    ['Patrol', 'MarginApproach', 'SlowApproach', 'RepeatedApproach'].flatMap((behavior) =>
      [60, 200].map((playerX) => [
        `thug, ${behavior}: the player at ${playerX}`,
        () => {
          const stage = startCast({ cast: [], playerX, random: seeded(playerX) });
          const { units } = stage.game.playfield;
          const { playfield } = stage.game;
          const { spawns } = stage.game.cast;

          return play(stage, 2400, (frame) => {
            stage.player.x = (playerX + 2 * Math.abs((frame % 240) - 120)) % 512;
            stage.player.health = 10;

            if (!stage.present(UnitKind.Thug)) {
              playfield.spawn(spawns['thug-from-right'], SpawnBehavior[behavior]);
            }

            if (frame % 97 === 96) {
              const [thug] = stage.withKind(UnitKind.Thug);

              if (thug !== undefined) {
                units.unitOf(thug).requestSignal(UnitSignal.Jump);
              }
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

        bringIn(stage.game, preset, { behavior: SpawnBehavior[behavior], at: 200 });

        if (preset === 'bomb') {
          stage.update(5);
          stage.blow(UnitKind.Bomb, Impact.Knockback);
        }

        return play(stage, 60);
      },
    ]),
  ),
};

export function captureEnemyPlays() {
  return Object.fromEntries(Object.entries(PLAYS).map(([name, run]) => [name, run()]));
}
