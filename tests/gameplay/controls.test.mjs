import assert from 'node:assert/strict';
import test from 'node:test';
import artwork from '../../dist/compiled-artwork.js';
import { game as createGame } from '../../dist/game/game.js';
import { testHost } from '../../dist/testing/test-host.js';
import { STEP_MS } from '../../dist/timing.js';
import { font } from '../adapters/node-font.mjs';

const ENTER_TURN = 20;

/**
 * Play the first street from the menu with keys at exact milliseconds after it opens, and return the
 * name of the player's pose at every turn. Street One's forward attack opens with GrabArmsExtended.
 */
async function posesWith(events, turns = 60) {
  const ended = Symbol('enough turns');
  const poses = [];
  const queue = events.toSorted((a, b) => a.at - b.at);
  let opened;

  const host = testHost({
    onWait: (tick) => {
      if (opened === undefined) {
        return;
      }

      const elapsed = tick * STEP_MS - opened;

      while (queue[0]?.at <= elapsed) {
        const { down, code } = queue.shift();

        game.keyboard[down ? 'press' : 'release'](code);
      }

      poses.push(names.get(game.playfield.units.player.shownPose));

      if (poses.length === turns) {
        throw ended;
      }
    },
    onBoundary: (name) => {
      if (name === 'menu.ready') {
        game.keyboard.press('Digit3', '3');
        game.keyboard.release('Digit3');
      } else if (name === 'stage.enter') {
        opened ??= host.clock.readMilliseconds();
      }
    },
  });
  const game = createGame({ artwork, font, ...host });
  const names = new Map(
    Object.entries(game.cast.kinds.player.poses.poses).map(([name, pose]) => [pose, name]),
  );

  await assert.rejects(game.run(), (error) => error === ended);

  return poses;
}

const press = (code, at, milliseconds) => [
  { at, code, down: true },
  { at: at + milliseconds, code, down: false },
];

/** How many separate times the forward attack begins. */
const attacksIn = (poses) =>
  poses.filter((pose, i) => pose === 'GrabArmsExtended' && poses[i - 1] !== pose).length;

for (const milliseconds of [30, 60, 100]) {
  test(`a ${milliseconds} ms tap of attack always attacks, at any point of the stride`, async () => {
    // A stride asks for orders every third turn. Try each turn and the middle of each.
    for (let phase = 0; phase < 6; phase += 0.5) {
      const at = (ENTER_TURN + phase) * STEP_MS + 1;
      const poses = await posesWith([
        { at: 0, code: 'ArrowRight', down: true },
        ...press('Enter', at, milliseconds),
      ]);

      assert.equal(attacksIn(poses), 1, `tapped ${phase} turns into the stride`);
    }
  });
}

test('a quick tap of up jumps in the middle of a stride', async () => {
  for (let phase = 0; phase < 3; phase += 0.5) {
    const poses = await posesWith([
      { at: 0, code: 'ArrowRight', down: true },
      ...press('ArrowUp', (ENTER_TURN + phase) * STEP_MS + 1, 60),
    ]);

    assert.ok(poses.includes('JumpKneesTucked'), `tapped ${phase} turns into the stride`);
  }
});

test('a held attack button strikes once, and each new press strikes again', async () => {
  const right = { at: 0, code: 'ArrowRight', down: true };
  const at = ENTER_TURN * STEP_MS;

  assert.equal(attacksIn(await posesWith([right, ...press('Enter', at, 1500)])), 1);

  // Let go for less than a turn, so no turn sees the button up.
  const again = [0, 500, 1000].flatMap((later) => press('Enter', at + later + 2, 470));

  assert.equal(attacksIn(await posesWith([right, ...again])), 3);
});

test('a press near the end of a move starts the next one, and an early one is forgotten', async () => {
  // The spinning kick plays for ten turns before he is back in his stance.
  const kick = (turn) => [
    ...press('ArrowLeft', (ENTER_TURN + turn) * STEP_MS + 1, 60),
    ...press('Enter', (ENTER_TURN + turn) * STEP_MS + 1, 60),
  ];
  const kicksIn = (poses) =>
    poses.filter((pose, i) => pose === 'SpinKickWindup' && poses[i - 1] !== pose).length;

  assert.equal(kicksIn(await posesWith([...kick(0), ...kick(3)], 45)), 1, 'three turns in');
  assert.equal(kicksIn(await posesWith([...kick(0), ...kick(8)], 45)), 2, 'eight turns in');
});
