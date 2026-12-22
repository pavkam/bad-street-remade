import assert from 'node:assert/strict';
import test from 'node:test';
import { STEP_MS } from '../../dist/timing.js';
import { Facing } from '../../dist/units/facing.js';
import { liveFight } from '../adapters/live-fight.mjs';
import { unitKinds } from '../adapters/shipped.mjs';

/** When the two woofs of the recorded bark begin, in milliseconds. */
const WOOFS = [0, 210];

test('the bulldog opens his mouth for both woofs of every bark', async (t) => {
  const { poses } = unitKinds.bulldog.poses;
  const fight = await liveFight({
    playerX: 60,
    facing: Facing.Right,
    cast: [
      { preset: 'bulldog', x: 200, facing: Facing.Left, move: (bulldog) => bulldog.soundAttack() },
    ],
  });
  const [{ state }] = fight.others;
  const play = t.mock.method(fight.game.audio, 'play');
  const shown = [];
  const barks = [];

  for (let turn = 0; turn < 32; turn++) {
    const before = play.mock.callCount();

    await fight.turn();

    if (play.mock.callCount() > before) {
      barks.push(turn);
    }

    shown.push(state.shownPose === poses.BarkMouthOpen);
  }

  assert.ok(barks.length >= 4, `${barks.length} barks`);

  for (const bark of barks) {
    for (const woof of WOOFS) {
      assert.ok(
        shown[bark + Math.floor(woof / STEP_MS)],
        `${woof} ms into the bark of turn ${bark}`,
      );
    }

    // He shuts it in between, so that two woofs are seen.
    assert.ok(shown.slice(bark, bark + 4).includes(false));
  }
});
