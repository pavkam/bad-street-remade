// No owner's reset reads another owner's state (traced on #743), so the resets can run in any order:
// a game with dirty values in every owner ends in the same state after four different orders. The one
// order that is kept anyway: the roster clears its actors before the entity records go (inside its reset).
import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { actorFixture } from './adapters/actor-native-fixture.mjs';

const RESETS = {
  actors: (game) => game.actors.resetForNewSession(),
  cast: (game) => game.cast.resetForNewSession(),
  input: (game) => game.input.resetForNewSession(),
  session: (game) => game.match.resetForNewSession(),
  camera: (game) => game.camera.resetForNewSession(),
  renderer: (game) => game.renderer.resetForNewSession(),
  stage: (game) => game.stage.resetForNewSession(),
};

/** The state as plain data; links between records and back references to the game are left out. */
function snapshot(value) {
  const path = new Set();
  const walk = (item, depth) => {
    if (typeof item === 'function') {
      return undefined;
    }

    if (typeof item !== 'object' || item === null) {
      return item;
    }

    if (path.has(item) || depth > 6) {
      return '[cycle]';
    }

    path.add(item);
    const copy = Array.isArray(item)
      ? item.map((inner) => walk(inner, depth + 1))
      : Object.fromEntries(
          Object.entries(item)
            .filter(([key]) => !['game', 'linked', 'target'].includes(key))
            .map(([key, inner]) => [key, walk(inner, depth + 1)]),
        );

    path.delete(item);

    return copy;
  };

  return JSON.stringify(walk(value, 0));
}

function dirtyGame() {
  const { game } = actorFixture(SpawnPreset.MafiosoFromRight);

  game.entities.items[1].health = 5;
  game.cast.sharedByKind.player.jumpMomentum = 7;
  game.session.playerCount = 2;
  game.session.active.score = 1234;
  game.session.alternate.lives = 3;
  game.session.furthestStreetId = 4;
  game.session.demoPollsLeft = 9;
  game.session.menuIdlePolls = 7;
  game.purse.grow();
  game.camera.worldColumn = 40;
  game.camera.requestedUnitsPerUpdate = 2;
  game.renderer.backgroundColor = 3;
  game.renderer.foregroundColorA = 2;
  game.renderer.response.shakeRequested = true;
  game.input.inputDevice = 'joystick';
  game.hud.opponentSlot = 2;
  game.hud.opponentPanel = 'blank';
  game.stage.encounter.scrollGate = 'background-held';
  game.stage.encounter.finished = true;

  return game;
}

const state = (game) =>
  snapshot({
    entities: game.entities.items.map((entity) => ({ ...entity, artwork: String(entity.artwork) })),
    jumpMomentum: game.cast.sharedByKind.player.jumpMomentum,
    session: game.session,
    purse: game.purse,
    camera: game.camera,
    renderer: {
      background: game.renderer.backgroundColor,
      a: game.renderer.foregroundColorA,
      b: game.renderer.foregroundColorB,
      response: game.renderer.response,
    },
    input: game.input,
    hud: { slot: game.hud.opponentSlot, panel: game.hud.opponentPanel },
    stage: game.stage.encounter,
    actors: [0, 1, 2, 3, 4].map((slot) => Boolean(game.actors.get(slot))),
  });

test('the owners reset to the same state in any order', () => {
  const names = Object.keys(RESETS);
  const orders = [
    names,
    [...names].reverse(),
    ['stage', 'renderer', 'cast', 'session', 'input', 'camera', 'actors'],
    ['actors', 'session', 'camera', 'stage', 'cast', 'renderer', 'input'],
  ];
  const results = orders.map((order) => {
    const game = dirtyGame();
    const before = state(game);

    for (const name of order) {
      RESETS[name](game);
    }

    return { before, after: state(game) };
  });

  assert.notEqual(results[0].before, results[0].after, 'the reset changes the dirty game');

  for (const result of results) {
    assert.equal(result.after, results[0].after);
  }
});
