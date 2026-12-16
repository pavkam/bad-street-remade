import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { otherPlayerOrdinal, PlayerOrdinal } from '../dist/game/session/player-ordinal.js';

test('the turn passes between the two players', () => {
  assert.equal(otherPlayerOrdinal(PlayerOrdinal.First), PlayerOrdinal.Second);
  assert.equal(otherPlayerOrdinal(PlayerOrdinal.Second), PlayerOrdinal.First);
});

// The original swapped the ordinals with an exclusive-or of 3, which also turned 0 into 3. That
// state cannot reach the swap: the ordinal is None only before a game starts, when
// neither player has lives (the swap needs the alternate player to have some), and starting a game
// always leaves it at player one.
test('a game that has not started cannot swap players, and starting one fixes the ordinal', () => {
  for (const players of [0, 1, 2]) {
    const game = new GameComponents();
    const { session } = game;

    session.mode = players === 0 ? { kind: 'attract' } : { kind: 'players', count: players };

    assert.equal(session.activePlayerOrdinal, PlayerOrdinal.None);
    assert.equal(session.switchPlayerState(), false);
    assert.equal(session.activePlayerOrdinal, PlayerOrdinal.None);

    if (players > 0) {
      game.hud.initializePlayerSessionState(() => {});

      assert.equal(session.activePlayerOrdinal, PlayerOrdinal.First);
    }
  }
});
