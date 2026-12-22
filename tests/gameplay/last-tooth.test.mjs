import assert from 'node:assert/strict';
import test from 'node:test';
import { Facing } from '../../dist/units/facing.js';
import { liveFight } from '../adapters/live-fight.mjs';

const FALLING = /^player\/knock(back|down)/;

/** Play on until the player's life is over. Gives the drawings shown and the strikes made once his stamina is gone. */
async function playOut(fight, buttons) {
  const drawings = [];
  const strikes = [];

  for (let turn = 0; turn < 120 && !fight.player.removed; turn++) {
    const made = await fight.turn(buttons);

    if (fight.player.state.health === 0 && !fight.player.removed) {
      drawings.push(fight.player.sprite()?.image);
      strikes.push(...made.filter(({ unit, landed }) => landed || unit === fight.player));
    }
  }

  return { drawings: drawings.filter(Boolean), strikes };
}

for (const buttons of [[], ['up', 'attack'], ['left', 'attack'], ['down', 'attack'], ['right']]) {
  test(`a player whose last tooth is cut out falls at once, holding ${buttons.join(' and ') || 'nothing'}`, async () => {
    const fight = await liveFight({
      playerX: 150,
      facing: Facing.Right,
      cast: [
        {
          preset: 'thug-from-right',
          x: 198,
          facing: Facing.Left,
          move: (thug) => thug.upperThrust(),
        },
      ],
    });

    fight.player.state.health = 1;

    // He asks for nothing until the blade is on him, or he would strike first.
    while (!(await fight.turn()).some(({ landed }) => landed)) {
      assert.equal(fight.player.state.health, 1);
    }

    const { drawings, strikes } = await playOut(fight, buttons);

    assert.ok(drawings.includes('player/knockdown-face-down'), 'he ends on the ground');
    assert.deepEqual(
      drawings.filter((image) => !FALLING.test(image)),
      [],
      'he neither stands up nor starts another move',
    );
    assert.deepEqual(strikes, [], 'nobody strikes him again and he strikes nobody');
  });
}

test('a player whose clock runs out his last tooth on the ground stays there', async () => {
  const fight = await liveFight({
    playerX: 150,
    facing: Facing.Right,
    cast: [{ preset: 'bruiser', x: 206, facing: Facing.Left, move: (bruiser) => bruiser.bump() }],
  });

  while (fight.player.sprite()?.image !== 'player/knockdown-face-down') {
    await fight.turn();
  }

  fight.others[0].state.x = 400;
  fight.player.state.health = 0;

  const { drawings } = await playOut(fight, ['up', 'attack']);

  assert.deepEqual(
    drawings.filter((image) => !FALLING.test(image)),
    [],
  );
});
