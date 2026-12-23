import assert from 'node:assert/strict';
import test from 'node:test';
import { demoPlayer } from '../dist/game/demo-player.js';
import { game as createGame } from '../dist/game/game.js';
import { SHIPPED_ROUTE } from '../dist/streets/shipped-streets.js';
import { firstStreet } from '../dist/streets/street-one.js';
import { Facing } from '../dist/units/facing.js';
import { newUnitState } from '../dist/units/state.js';
import { menuChoices } from './adapters/recording-surface.mjs';
import { runSession } from './adapters/street-game-fixture.mjs';

/** The same draws every run from each seed, spread over the whole range. */
function draws(seed) {
  let state = seed;

  return (limit) => {
    state = (Math.imul(state ^ (state >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;

    return Math.floor((state / 2 ** 32) * limit);
  };
}

/** Leave the menu alone and look at each game that starts by itself; `look` returns true at the end. */
function watch(seed, look) {
  return runSession(look, {
    randomInteger: draws(seed),
    presentationBudget: Number.MAX_SAFE_INTEGER,
  });
}

test('each demo shows the next street of the route', async () => {
  const shown = [];

  await watch(1, (name, { session }) => {
    if (name === 'stage.enter') {
      shown.push([session.active.streetIndex, session.active.stageNumber]);
      // One look is enough.
      session.demoMillisecondsLeft = 1;
    }

    return shown.length > SHIPPED_ROUTE.length;
  });

  assert.deepEqual(shown, [
    ...SHIPPED_ROUTE.map((street, stop) => [street, stop + 1]),
    [SHIPPED_ROUTE[0], 1],
  ]);
});

test('the demo fights: more than one move, never an impossible pair of arrows, and points for it', async () => {
  const moves = new Set();
  let presses = 0;
  let score = 0;
  let demos = 0;

  await watch(1, (name, { session }) => {
    demos += Number(name === 'stage.enter');

    if (name === 'stage.frame.after') {
      const { buttons, attackPresses } = session.demo;

      assert.ok(!(buttons.has('left') && buttons.has('right')));
      assert.ok(!(buttons.has('up') && buttons.has('down')));
      score = session.active.score;

      if (attackPresses > presses) {
        presses = attackPresses;
        moves.add([...buttons].sort().join('+'));
      }
    }

    return demos === 1 && name === 'menu.ready';
  });

  assert.ok(moves.size > 1, [...moves].join(', '));
  assert.ok(presses > 5, 'he keeps at it');
  assert.ok(score > 0);
});

test('the demo unlocks nothing and leaves no score behind', async () => {
  let demos = 0;

  await watch(2, (name, game) => {
    if (name === 'stage.enter') {
      demos++;
      game.session.active.score = 4200;
      game.session.demoMillisecondsLeft = 1;
    }

    if (name !== 'menu.ready' || demos < 5) {
      return false;
    }

    assert.deepEqual(menuChoices(game), { street: 1, furthest: 3 });
    assert.equal(game.session.active.score, 0);

    return true;
  });
});

/** A street with the player at 100 and one more, standing in front of him within reach. */
function streetWith(name) {
  const { cast } = createGame({ randomInteger: () => 0 });
  const standing = (role, x, facing) => {
    const definition = cast.kinds[role];
    const pose = definition.poses.reactions.stance ?? Object.values(definition.poses.poses)[0];
    const state = newUnitState(pose);

    Object.assign(state, { role, health: 3, facing, x });
    Object.assign(state.seen, { facing, projectedX: x });
    state.standing = { size: definition.attributes.size, place: 0 };

    return { state, definition };
  };

  const player = standing('player', 100, Facing.Right);

  return {
    street: firstStreet,
    units: {
      player: player.state,
      *enemies() {
        yield standing(name, 150, Facing.Left);
      },
    },
  };
}

test('he strikes whoever fights and leaves alone whoever does not', () => {
  for (const [name, strikes] of [
    ['thug', true],
    ['bruiser', true],
    ['granny', false],
    ['old-man', false],
    ['cat-lady', false],
  ]) {
    const hands = demoPlayer(() => 0);

    assert.equal(hands.buttons.size, 0, 'he holds nothing before he has looked');
    hands.look(streetWith(name));
    assert.equal(hands.buttons.has('attack'), strikes, name);
    assert.equal(hands.attackPresses, Number(strikes), name);
  }
});

test('he grabs a dog, which his fists would miss', () => {
  const hands = demoPlayer(() => 0);

  hands.look(streetWith('bulldog'));
  assert.deepEqual(hands.buttons, new Set(['attack', 'down']));
});
