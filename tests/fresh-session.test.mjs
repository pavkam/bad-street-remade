import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { AttractDemo } from '../dist/game/lobby/attract-demo.js';
import { TitleMenu } from '../dist/game/lobby/title-menu.js';
import { recordedStreetOf, scoreOf } from './adapters/session-probe.mjs';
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
    completion: byteOfCompletion(record.completion),
    checkpoint: record.checkpoint,
    score: scoreOf(record),
    stageNumber: record.stageNumber,
  };
}

test('a newly built game has the session state that the deleted reset left', () => {
  const { session, purse } = new GameComponents();

  assert.deepEqual(
    session.players.map((record) => player(record)),
    fresh.players,
  );
  assert.equal(session.activePlayerOrdinal, fresh.ordinal);
  assert.equal(session.clock.secondsRemaining, fresh.stageSecondsRemaining);
  assert.equal(session.clock.updatesToNextSecond, fresh.updatesToNextStageSecond);
  assert.equal(session.furthestStreetId, fresh.furthestStreetId);
  assert.deepEqual([{ ...purse.of(1) }, { ...purse.of(2) }], fresh.purse);
  // No game yet: the number of players was 0, which is the demo's mode.
  assert.equal(fresh.playerCount, 0);
  assert.deepEqual(session.mode, { kind: 'attract' });
});

test('the menu and the demo start with no idle polls and no demo polls left', () => {
  // These two were session cells (and the saved player count, which the menu's own choice replaces);
  // the title menu and the demo hold them now, built at zero like the reset left them.
  assert.equal(fresh.menuIdlePolls, 0);
  assert.equal(fresh.demoPollsLeft, 0);
  assert.equal(fresh.savedPlayerCount, 0);
  assert.equal(new TitleMenu({}).idlePolls, 0);
  assert.equal(new AttractDemo({}).pollsLeft, 0);
});

test('the one field the reset changed from its built value is the live stage number', () => {
  assert.deepEqual(resetLeftDifferent, [
    { field: 'session.players.0.stageNumber', afterReset: 37, fresh: 0 },
  ]);
});
