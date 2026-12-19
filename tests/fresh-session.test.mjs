import { purseProgress } from '../dist/units/enemies/granny.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { STEP_MS } from '../dist/timing.js';
import { testHost } from '../dist/testing/test-host.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { ordinalOfTurn, recordedStreetOf, scoreOf } from './adapters/session-probe.mjs';
import { byteOfCompletion } from './adapters/stage-completion.mjs';

// The session used to be reset once, before the title menu, on the state the controller had just
// built. That reset is gone: a newly built game holds what it left, field by field. The record was
// made on 556056e, before the reset was deleted, from a freshly built game and from a game made dirty
// in every field and then reset; the two agreed in every field but one, the stage number of the live
// player (37 after the reset, 0 when built). Nothing shows it: the stage number is read only by the
// stage card, after the title menu has set it for both players (docs/evidence/removed-actor-routines.md).
const { fresh, resetLeftDifferent } = JSON.parse(
  readFileSync(new URL('./fixtures/fresh-session.json', import.meta.url), 'utf8'),
);

function player(record) {
  return {
    lives: record.lives,
    streetId: recordedStreetOf(record),
    passedStage: record.earnsTimeBonus,
    completion: byteOfCompletion(record),
    checkpoint: record.checkpoint,
    score: scoreOf(record),
    stageNumber: record.stageNumber,
  };
}

test('a newly built game has the session state that the deleted reset left', () => {
  const { session } = createGame();

  assert.deepEqual(
    session.players.map((record) => player(record)),
    fresh.players,
  );
  assert.equal(ordinalOfTurn(session.turn), fresh.ordinal);
  assert.equal(session.secondsRemaining, fresh.stageSecondsRemaining);
  assert.equal(
    Math.round(session.millisecondsToNextSecond / STEP_MS),
    Math.ceil(fresh.updatesToNextStageSecond / 3),
  );
  assert.deepEqual(
    session.players.map((record) => record.unitProgress(purseProgress)),
    fresh.purse,
  );
  // No game yet: the number of players was 0, which is the demo's mode.
  assert.equal(fresh.playerCount, 0);
  assert.equal(session.isDemo, true);
});

test('the menu starts with no idle frames and the first streets, and a demo with its own length', async () => {
  // These were session cells (and the saved player count, which the menu's own choice replaces). The menu
  // holds its own now; it is built with the first three streets and a demo with its
  // starting poll count.
  assert.equal(fresh.menuIdlePolls, 0);
  assert.equal(fresh.demoPollsLeft, 0);
  assert.equal(fresh.savedPlayerCount, 0);
  assert.equal(fresh.furthestStreetId, 0);
  const host = testHost();
  const { renderer } = host;
  const game = createGame({ ...STAND_IN_DISPLAY, ...host });

  assert.equal(game.lobby.furthestStreetIndex, 2);
  const demo = await game.lobby.choose();

  // The first wait displays the menu. The idle clock starts there.
  assert.equal((host.clock.tick - 1) * STEP_MS, 9_000);
  assert.equal(renderer.presented, 1);
  assert.equal(demo.isDemo, true);
  assert.equal(demo.demoMillisecondsLeft, 8889);
});

test('the one field the reset changed from its built value is the live stage number', () => {
  assert.deepEqual(resetLeftDifferent, [
    { field: 'session.players.0.stageNumber', afterReset: 37, fresh: 0 },
  ]);
});
