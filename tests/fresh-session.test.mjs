import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { scoreOf } from './adapters/session-probe.mjs';
import { byteOfCompletion } from './adapters/stage-completion.mjs';

// The session used to be reset once, before the title menu, on the state the controller had just
// built. That reset is gone: a newly built game holds what it left, field by field. The record was
// made on 556056e, before the reset was deleted, from a freshly built game and from a game made dirty
// in every field and then reset; the two agreed in every field but one, the stage number of the live
// player (37 after the reset, 0 when built). Nothing shows it: the stage number is read only by the
// stage card, after the title menu has set it for both players (docs/removed-actor-routines.md).
const { fresh, resetLeftDifferent } = JSON.parse(
  readFileSync(new URL('./fixtures/fresh-session.json', import.meta.url), 'utf8'),
);

function player(record) {
  return {
    lives: record.lives,
    streetId: record.streetId,
    passedStage: record.hasPassedStage,
    completion: byteOfCompletion(record.completion),
    checkpoint: record.checkpoint,
    score: scoreOf(record),
    stageNumber: record.stageNumber,
  };
}

test('a newly built game has the session state that the deleted reset left', () => {
  const { session, purse } = new GameComponents();

  assert.deepEqual(session.players.map(player), fresh.players);
  assert.equal(session.activePlayerOrdinal, fresh.ordinal);
  assert.equal(session.stageSecondsRemaining, fresh.stageSecondsRemaining);
  assert.equal(session.updatesToNextStageSecond, fresh.updatesToNextStageSecond);
  assert.equal(session.furthestStreetId, fresh.furthestStreetId);
  assert.deepEqual([{ ...purse.of(1) }, { ...purse.of(2) }], fresh.purse);
  assert.equal(session.savedPlayerCountBeforeDemo, fresh.savedPlayerCount);
  assert.equal(session.menuIdlePolls, fresh.menuIdlePolls);
  assert.equal(session.demoPollsLeft, fresh.demoPollsLeft);
  assert.equal(session.playerCount, fresh.playerCount);
});

test('the one field the reset changed from its built value is the live stage number', () => {
  assert.deepEqual(resetLeftDifferent, [
    { field: 'session.players.0.stageNumber', afterReset: 37, fresh: 0 },
  ]);
});
