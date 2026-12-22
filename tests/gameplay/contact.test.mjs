import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../../dist/units/facing.js';
import { HIT_SEAM_X } from '../../dist/geometry.js';
import { hurtExtentOf } from '../../dist/playfield/combat.js';
import { SpawnBehavior } from '../../dist/units/action.js';
import { step } from '../../dist/units/shared/frames.js';
import { unitKinds } from '../adapters/shipped.mjs';
import { drawnRows, liveFight, visibleGap } from '../adapters/live-fight.mjs';

/** Clear space at which a blow may still land: a boot's width, less than a turn of an opponent's stride. */
const TOUCHING = 10;

// Most blows bring the victim to the fist (`contactAhead`), which closes a small gap. The flying kick leaves
// him where he stands, so the boot itself has to be there. So does kicked dirt, which flies to him.
test('only the flying kick and the kicked dirt leave their victim where he stands', () => {
  const still = Object.entries(unitKinds.player.hits)
    .filter(([, { contactAhead }]) => contactAhead === undefined)
    .map(([name]) => name);

  assert.deepEqual(still, ['jumpKick', 'dustKick']);
});

for (const [bearing, facing] of Object.entries({ right: Facing.Right, left: Facing.Left })) {
  test(`a flying kick to the ${bearing} lands where the boot reaches a standing thug`, async () => {
    const ahead = facing === Facing.Right ? 1 : -1;
    let contacts = 0;

    for (let distance = 10; distance <= 130; distance += 2) {
      const fight = await liveFight({
        streetIndex: 4,
        playerX: 160,
        facing,
        cast: [
          {
            preset: 'thug-from-right',
            x: 160 + ahead * distance,
            facing: facing === Facing.Right ? Facing.Left : Facing.Right,
            *move(unit) {
              for (;;) {
                yield unit.presentFrame(
                  step(unitKinds.thug.poses.poses.WalkFeetTogether, {
                    milliseconds: 2000,
                    stop: true,
                  }),
                );
              }
            },
          },
        ],
      });
      let first;

      for (let turn = 0; turn < 14 && !first; turn++) {
        for (const strike of await fight.turn(['up', 'attack'])) {
          first ??= strike.landed && strike.unit === fight.player ? strike : undefined;
        }
      }

      if (first) {
        contacts++;

        const gap = visibleGap(first.by, first.others[0]);

        assert.ok(gap <= TOUCHING, `${gap} units of clear space at a distance of ${distance}`);
      }
    }

    assert.ok(contacts > 15, `the kick still has a useful reach (${contacts} distances)`);
  });
}

const waits = () => [];
const stepsBack = (fight) => {
  const { player } = fight.field.units;
  const ahead = fight.others[0].state.seen.projectedX - player.seen.projectedX;

  return Math.abs(ahead) < 96 ? [ahead > 0 ? 'left' : 'right'] : [];
};

for (const [side, x] of Object.entries({ left: 60, right: 280 })) {
  for (const [stance, buttons] of Object.entries({ waits, 'steps back': stepsBack })) {
    test(`a thug on the ${side} cuts a player who ${stance} only with the blade on him`, async () => {
      let cuts = 0;

      for (const behavior of [SpawnBehavior.Default, SpawnBehavior.SlowApproach]) {
        for (const streetIndex of [0, 5]) {
          const fight = await liveFight({
            streetIndex,
            playerX: 170,
            facing: side === 'left' ? Facing.Left : Facing.Right,
            cast: [
              {
                preset: 'thug-from-right',
                x,
                facing: side === 'left' ? Facing.Right : Facing.Left,
                behavior,
              },
            ],
          });

          for (let turn = 0; turn < 60; turn++) {
            for (const strike of await fight.turn(buttons(fight))) {
              if (!strike.landed) {
                continue;
              }

              cuts++;

              const gap = visibleGap(strike.by, strike.player);

              assert.ok(
                gap <= TOUCHING,
                `${gap} units of clear space in ${behavior} on street ${streetIndex + 1}`,
              );
            }
          }
        }
      }

      if (stance === 'waits') {
        assert.ok(cuts > 0, 'he still cuts a player who stands there');
      }
    });
  }
}

/** What one throw costs the player. `rate` picks how fast it falls. */
async function throwAt({
  thrower,
  thrown,
  move,
  streetIndex,
  side,
  distance,
  rate,
  buttons = () => [],
}) {
  const playerX = side === 'left' ? 230 : 90;
  const fight = await liveFight({
    streetIndex,
    playerX,
    facing: side === 'left' ? Facing.Left : Facing.Right,
    randomInteger: (limit) => rate % limit,
    cast: [
      {
        preset: thrower,
        x: playerX + (side === 'left' ? -distance : distance),
        facing: side === 'left' ? Facing.Right : Facing.Left,
        move,
      },
    ],
  });
  const { health } = fight.player.state;
  const inFlight = () => fight.field.units.present().some(({ state }) => state.role === thrown);

  for (let turn = 0; turn < 40 && !inFlight(); turn++) {
    await fight.turn(buttons(fight));
  }

  assert.ok(inFlight(), `the ${thrower} throws`);

  while (inFlight()) {
    await fight.turn(buttons(fight));
  }

  // The teeth go with the first drawing of his reaction.
  await fight.turn();
  await fight.turn();

  return health - fight.player.state.health;
}

// A ball and a banana strike over the height they are drawn at, not at one line through them.
for (const [side, distance, rate] of [
  ['right', 100, 3],
  ['right', 120, 3],
  ['left', 80, 3],
  ['left', 100, 3],
]) {
  test(`a ball thrown from ${distance} on the ${side} does not fly through a ducking player's head`, async () => {
    const cost = await throwAt({
      thrower: 'dribbler',
      thrown: 'basketball',
      streetIndex: 9,
      side,
      distance,
      rate,
      buttons: () => ['down'],
    });

    assert.equal(cost, 4);
  });
}

for (const [side, distance, rate] of [
  ['right', 200, 3],
  ['left', 100, 0],
  ['left', 160, 3],
]) {
  test(`a banana thrown from ${distance} on the ${side} does not sink through a standing player's legs`, async () => {
    const cost = await throwAt({
      thrower: 'gorilla',
      thrown: 'banana',
      move: (gorilla) => gorilla.jumpAttack(),
      streetIndex: 6,
      side,
      distance,
      rate,
    });

    assert.equal(cost, 2);
  });
}

test('a player who jumps as the ball comes still clears it at every rate it falls', async () => {
  const jumps = ({ field, player }) =>
    field.units
      .present()
      .some(({ state }) => state.role === 'basketball' && Math.abs(state.x - player.state.x) < 110)
      ? ['up']
      : [];

  for (const side of ['left', 'right']) {
    for (const rate of [0, 1, 2, 3]) {
      const cost = await throwAt({
        thrower: 'dribbler',
        thrown: 'basketball',
        streetIndex: 9,
        side,
        distance: 100,
        rate,
        buttons: jumps,
      });

      assert.equal(cost, 0, `from the ${side} at rate ${rate}`);
    }
  }
});

/** The poses a fighter takes on his own. In a reaction he is thrown about and is not struck again. */
function ownPoses(kind) {
  return Object.entries(unitKinds[kind].poses.poses).filter(
    ([name, { image, hurt }]) =>
      image &&
      hurt?.ceiling > hurt?.floor &&
      // Only drawn: the rules show the granny with her purse in its place.
      !/^(Knock|Recoil|Slam|Flinch|Lifted)|EmptyHanded$/.test(name),
  );
}

// A blow from the front is measured to the near edge of the box, so a box ahead of the body is struck in the air.
for (const preset of [
  'thug-from-right',
  'granny-from-right',
  'gorilla',
  'black-belt',
  'bruiser',
  'bulldog',
  'dribbler',
]) {
  test(`${preset} is struck on the body in every pose of his own`, async () => {
    const poses = ownPoses(preset.replace(/-from.*/, ''));

    assert.ok(poses.length > 0);

    for (const [name, pose] of poses) {
      for (const facing of [Facing.Left, Facing.Right]) {
        const fight = await liveFight({
          playerX: 60,
          facing: Facing.Right,
          cast: [
            {
              preset,
              x: 200,
              facing,
              *move(poser) {
                for (;;) {
                  yield poser.presentFrame(step(pose, { milliseconds: 2000, stop: true }));
                }
              },
            },
          ],
        });

        await fight.turn();
        await fight.turn();

        const [unit] = fight.others;
        const { state } = unit;
        const ground = state.seen.groundRow;
        const body = [...drawnRows(unit)]
          .filter(([row]) => ground - row >= pose.hurt.floor && ground - row <= pose.hurt.ceiling)
          .map(([, edges]) => edges);
        const { low, high } = hurtExtentOf(state.seen);
        const toPicture = (edge) =>
          (((edge - (state.seen.projectedX - HIT_SEAM_X - state.x)) % 512) + 512) % 512;
        const ahead =
          facing === Facing.Left
            ? Math.min(...body.map(([left]) => left)) - toPicture(low)
            : toPicture(high) - Math.max(...body.map(([, right]) => right));

        assert.ok(ahead <= 0, `the box of ${name} is ${ahead} units ahead of the body`);
      }
    }
  });
}
