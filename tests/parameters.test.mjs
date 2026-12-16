import assert from 'node:assert/strict';
import test from 'node:test';
import { GameParameters } from '../dist/game/parameters.js';

// The tunables as the game had them before they were gathered in one place.
test('the game parameters keep their original values', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(GameParameters)), {
    player: {
      maxLives: 5,
      startingLives: 5,
      maxHealth: 10,
      extraLifeBands: [
        { first: 50_000, last: 59_999 },
        { first: 100_000, last: 109_999 },
      ],
    },
    stage: {
      minimumPenalizedSeconds: 30,
      updatesPerClockSecond: 50,
      startMessageUpdates: 75,
      completeBannerUpdates: 150,
      clearDelayUpdates: 25,
    },
    jump: {
      momentumCap: 255,
      momentumStep: 65,
      longJumpMomentum: 195,
      kickDrop: 32,
      momentumDecay: { normal: 2, fast: 3 },
    },
    reactions: {
      heavyKnockdown: { healthCost: 5 },
      timeoutKnockback: { healthCost: 3, scoreAward: 50 },
      lowHit: { healthCost: 2, scoreAward: 175 },
      upperHit: { healthCost: 2, scoreAward: 150 },
      heldLift: { healthCost: 2, scoreAward: 425 },
      heldCombo: { healthCost: 1, scoreAward: 25 },
      airborneHit: { healthCost: 2, scoreAward: 220 },
      linkedHit: { healthCost: 1, scoreAward: 225 },
      forwardHit: { healthCost: 2, scoreAward: 350 },
      stagger: { healthCost: 2, scoreAward: 150 },
      stoppedHit: { healthCost: 2, scoreAward: 150 },
      smallHit: { healthCost: 1, scoreAward: 25 },
      heldStrike: { healthCost: 1, scoreAward: 25 },
      finishHeldStrike: { healthCost: 3, scoreAward: 550 },
      transformedHit: { healthCost: 1, scoreAward: 20 },
      skid: { launchShift: 67, glideShift: 25, stopShift: 7 },
      knockback: { backShift: -2, awayShift: 6 },
      fall: { backRise: [16, 8, 5], seatedArc: [3, 1, 0, -1, -3, -5, -8, -16] },
    },
    enemies: {
      mafioso: {
        nearAttack: { declinePercent: 45 },
        patrol: {
          keepHeadingPercent: 75,
          attackPercent: 55,
          skipSecondStrikePercent: 20,
          patrolLaps: 9,
        },
        slowAttack: { skipRepeatsPercent: 75 },
        briefInterruption: { skipFlinchPercent: 25 },
      },
      scalper: { nearRange: 60, playerEncounter: { skipBombPercent: 25 } },
      gorilla: { projectileRange: 66, leapRange: 90, boundaryApproach: { jumpAgainPercent: 50 } },
      karate: { nearAttack: { rollInsteadPercent: 5 } },
      bulldog: { nearAttack: { skipBarkPercent: 75 } },
      granny: { patrol: { patrolLaps: 6 }, rewardCheck: { showOffPercent: 1 } },
      basketBaller: { patrol: { throwAtOncePercent: 90 } },
    },
    effects: {
      motionUpdatesAfterStep: 20,
      recoveryWaitSteps: 31,
      recoveryRestartWaitSteps: 11,
      speechBubbleDriftSteps: 9,
      speechBubbleStartHeight: 84,
      speechBubbleOffsetUnits: 24,
      ceilingRow: 20,
      pickupTurnHeight: 157,
    },
    entities: { timeoutStepUpdates: 16 },
    timeBonus: { rounds: 10, extraLifePoints: 5000 },
    hud: { lowTimeSeconds: 10, lowTimeFlashUpdates: 3, opponentSearchDelayUpdates: 9 },
    menu: { pollUpdates: 3, idlePollsBeforeDemo: 160 },
    highScores: {
      nameEntryIdlePolls: 7968,
      rankedScoreWaits: 89,
      unrankedScoreWaits: 70,
      waitUpdates: 3,
    },
    colours: { ground: 6, stageGround: 11, text: 7, highlight: 1 },
    startup: { splashSeconds: 3, titleSeconds: 3 },
    attractDemo: {
      durationPolls: 160,
      repeatDurationPolls: 255,
      exitWaits: 100,
      gestures: {
        walkRight: { polls: 7, weight: 3 },
        walkLeft: { polls: 6, weight: 1 },
        jump: { weight: 1 },
        jumpForward: { weight: 1 },
        duck: { polls: 6, weight: 1 },
        upAttack: { weight: 4 },
        forwardAttack: { weight: 2 },
        backAttack: { weight: 3 },
      },
    },
    clock: { maxContiguousTickGap: 9, frameBacklogReset: 18 },
    audio: {
      outputVolume: 0.1,
      highPassHertz: 80,
      impact: {
        milliseconds: 80,
        pulses: 75,
        shortestPulseMilliseconds: 0.05,
        longestPulseMilliseconds: 1.85,
      },
    },
  });
});
