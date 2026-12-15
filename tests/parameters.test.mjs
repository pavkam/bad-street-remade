import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../dist/game/parameters.js';

// The tunables as the game had them before they were gathered in one place.
test('the game parameters keep their original values', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(GameParameters)), {
    player: { maxLives: 5, startingLives: 5 },
    stage: {
      checkpointTimePenaltySeconds: [0, 30, 40, 60],
      minimumPenalizedSeconds: 30,
      updatesPerClockSecond: 50,
      startMessageUpdates: 90,
      completeBannerUpdates: 150,
      clearDelayUpdates: 25,
    },
    jump: { momentumCap: 255 },
    entities: { timeoutStepUpdates: 16 },
    timeBonus: { rounds: 10 },
    hud: { lowTimeSeconds: 10, lowTimeFlashUpdates: 3, opponentSearchDelayUpdates: 9 },
    menu: { pollUpdates: 3, idlePollsBeforeDemo: 160 },
    highScores: {
      nameEntryIdlePolls: 7968,
      rankedScoreWaits: 89,
      unrankedScoreWaits: 70,
      waitUpdates: 3,
    },
    startup: { splashSeconds: 3, titleSeconds: 3 },
    attractDemo: { durationPolls: 160, repeatDurationPolls: 255, exitWaits: 100 },
  });
});
