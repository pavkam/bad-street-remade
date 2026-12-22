// The route as it is played: every stretch of every street can be lost and taken up again where its
// guard stood, and every opponent a street sends can be beaten with the blows that street gives.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { watchCards } from '../adapters/recording-surface.mjs';
import { font } from '../adapters/node-font.mjs';
import { loadRuntimeArtwork } from '../adapters/artwork.mjs';
import { enterAuthoredStreet } from '../adapters/street-game-fixture.mjs';
import { game as createGame } from '../../dist/game/game.js';
import { LONG_STREETS } from '../../dist/streets/long-streets.js';
import { SHIPPED_ROUTE } from '../../dist/streets/shipped-streets.js';
import { StopRun } from '../../dist/testing/stop-run.js';
import { testHost } from '../../dist/testing/test-host.js';
import { Facing } from '../../dist/units/facing.js';
import { step } from '../../dist/units/shared/frames.js';
import { startCast } from '../adapters/play-stage.mjs';
import { unitKinds, unitSpawns } from '../adapters/shipped.mjs';

const artwork = loadRuntimeArtwork();
/** More turns than any stretch takes to walk with nobody in the way. */
const MOST_TURNS = 40000;

/**
 * Walk a street from its opening, with every opponent sent home as it comes, until `stretches`
 * of it are behind; lose a life there, and say where the next life begins.
 */
async function loseALifeAfter(streetIndex, stretches) {
  const seen = { entries: [] };
  let setups = 0;
  let turns = 0;
  const host = testHost({
    onBoundary(name, game) {
      const { session, playfield } = game;
      const { units } = playfield;

      if (name === 'stage.setup') {
        setups++;
      }

      if (setups <= 1) {
        enterAuthoredStreet(name, game, { streetIndex });
      }

      if (name === 'stage.enter' && setups === 2) {
        Object.assign(seen, {
          street: session.active.streetIndex,
          restartPoint: session.active.checkpoint,
          firstColumn: playfield.entry.firstColumn,
          clock: session.secondsRemaining,
        });

        return true;
      }

      if (name === 'stage.frame.after' && setups === 1) {
        turns++;

        if (turns > MOST_TURNS) {
          seen.stuckAt = session.active.checkpoint;

          return true;
        }

        if (session.active.checkpoint >= stretches) {
          units.player.health = 0;
        } else {
          game.keyboard.heldButtons = () => new Set(['right']);

          for (const { state } of [...units.enemies()]) {
            seen.entries.push(state.role);
            units.leave(state);
          }
        }
      }

      return false;
    },
  });
  const game = watchCards(createGame({ artwork, font, streets: LONG_STREETS, ...host }));

  try {
    await game.run();
  } catch (error) {
    if (!(error instanceof StopRun)) {
      throw error;
    }
  }

  return seen;
}

for (const [stop, streetIndex] of SHIPPED_ROUTE.entries()) {
  const street = LONG_STREETS[streetIndex];

  for (const stretches of [1, 2]) {
    test(`stop ${stop + 1}: a life lost after ${stretches} of its stretches begins again behind that guard`, async () => {
      const seen = await loseALifeAfter(streetIndex, stretches);
      const restart = street.checkpoints[stretches];

      assert.equal(seen.stuckAt, undefined, 'the walk reaches the restart point');
      assert.equal(seen.street, streetIndex, 'the same street');
      assert.equal(seen.restartPoint, stretches);
      assert.equal(
        seen.firstColumn,
        street.columnAt(restart.at),
        'where the camera stood for the fight',
      );
      assert.equal(seen.clock, street.timeLimitSeconds - restart.timePenaltySeconds);
    });
  }
}

/** A pose each kind is hit in. The Black Belt is struck standing; rolling, he is under most blows. */
const STANCES = {
  bulldog: 'HopCrouched',
  'black-belt': 'GuardFistsRaised',
  biker: 'RideLeaningForward',
  dribbler: 'DribbleBallByKnee',
  gorilla: 'WalkKnucklesDown',
};
/** Nobody to beat: Shorty cannot be, and the others are to be left alone or caught. */
const NOT_TO_BEAT = ['shorty', 'old-man', 'cat-lady', 'cat'];
const ORDERS = {
  up: ['attack', 'up'],
  forward: ['attack', 'right'],
  back: ['attack', 'left'],
  down: ['attack', 'down'],
  upForward: ['attack', 'up', 'right'],
};
const CLOSE = 48;
const PLAYER_X = 96;

/** What one order costs a fighter standing close in front of the player on a street, and the player. */
function tryOrder(streetIndex, kind, keys) {
  const preset = Object.keys(unitSpawns).find((key) => unitSpawns[key].role === kind);
  const x = PLAYER_X + CLOSE;
  const stage = startCast({
    streets: LONG_STREETS,
    cast: [{ preset, x }],
    playerX: PLAYER_X,
    streetIndex,
  });
  const [, target] = stage.game.playfield.units.present();
  const poses = unitKinds[kind].poses.poses;
  const pose = poses[STANCES[kind] ?? 'WalkLongStride'];

  assert.ok(pose, kind);
  target.appearAt({ x, y: target.state.y, facing: Facing.Left });
  target.beginBehavior({
    *create() {
      for (;;) {
        yield target.presentFrame(step(pose, { stop: true }));
      }
    },
  });
  stage.update(3);
  const health = target.state.health;
  const teeth = stage.player.health;

  // Once struck he is his own man again and may strike back: the cost is counted up to the blow.
  let cost = 0;

  for (let turn = 0; turn < 40; turn++) {
    stage.game.keyboard.heldButtons = () => new Set(turn < 4 ? keys : []);
    stage.update();

    if (target.state.health === health) {
      cost = teeth - stage.player.health;
    }
  }

  return { lost: health - target.state.health, cost };
}

for (const [stop, streetIndex] of SHIPPED_ROUTE.entries()) {
  const street = LONG_STREETS[streetIndex];

  test(`stop ${stop + 1}: each opponent of the street loses stamina to one of its blows at least`, () => {
    for (const { name: kind } of street.units) {
      if (NOT_TO_BEAT.includes(kind)) {
        continue;
      }

      const works = Object.entries(ORDERS).filter(
        ([, keys]) => tryOrder(streetIndex, kind, keys).lost > 0,
      );

      assert.ok(works.length > 0, `nothing on this street hurts the ${kind}`);
    }
  });
}

test('the Bruiser is first met where no blow of the street turns against the player', () => {
  const debut = SHIPPED_ROUTE.find((index) =>
    LONG_STREETS[index].units.some(({ name }) => name === 'bruiser'),
  );

  for (const keys of [ORDERS.up, ORDERS.forward, ORDERS.back]) {
    const { lost, cost } = tryOrder(debut, 'bruiser', keys);

    assert.ok(lost > 0, keys.join('+'));
    assert.equal(cost, 0, keys.join('+'));
  }
});
