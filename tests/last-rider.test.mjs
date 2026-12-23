// A biker takes up the whole street, and a walker who finds no room is dropped. So the fight after a wave
// of riders waits until the last of them has left: a player who lets him ride still meets everybody.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runSession } from './adapters/street-game-fixture.mjs';

const GYM = 9;
const PLAZA = 13;
const MAX_FRAMES = 2500;

/** Walk right, never go down and beat everybody but the riders. Returns who came once there had been a rider. */
async function walkPastTheRiders(streetIndex, checkpoint, meets) {
  const met = new Set();
  const afterTheRiders = new Set();
  let frames = 0;

  await runSession((name, game) => {
    const { units } = game.playfield ?? {};

    if (name === 'menu.ready') {
      game.keyboard.press('Digit3', '3');
    }

    if (name === 'stage.setup' && frames === 0) {
      Object.assign(game.session.active, { streetIndex, checkpoint });
    }

    if (name === 'stage.enter') {
      game.keyboard.press('ArrowRight');
    }

    if (name === 'game.won') {
      return true;
    }

    if (name !== 'stage.frame.after') {
      return;
    }

    units.player.health = 10;
    const others = units.present().filter(({ state }) => state !== units.player);
    const roles = others.map(({ state }) => state.role);

    if (met.has('biker')) {
      roles.forEach((role) => afterTheRiders.add(role));
    }

    roles.forEach((role) => met.add(role));

    for (const { state } of others) {
      if (state.role !== 'biker') {
        units.leave(state);
      }
    }

    return meets.every((role) => afterTheRiders.has(role)) || ++frames > MAX_FRAMES;
  });

  return afterTheRiders;
}

for (const [street, streetIndex, checkpoint, meets] of [
  ['ten', GYM, 1, ['thug', 'dribbler']],
  ['ten', GYM, 2, ['dribbler', 'bruiser', 'thug']],
  ['the Plaza', PLAZA, 1, ['black-belt']],
  ['the Plaza', PLAZA, 2, ['bruiser', 'businessman']],
]) {
  test(`the last rider keeps nobody out of the fight after him: street ${street} from checkpoint ${checkpoint}`, async () => {
    const came = await walkPastTheRiders(streetIndex, checkpoint, meets);

    assert.deepEqual(
      meets.filter((role) => !came.has(role)),
      [],
    );
  });
}
