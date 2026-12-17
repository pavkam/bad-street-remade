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
      framesPerClockSecond: 17,
      startMessageFrames: 25,
      completeBannerFrames: 50,
      clearDelayFrames: 25,
    },
    jump: {
      momentumCap: 255,
      momentumStep: 65,
      longJumpMomentum: 195,
      kickDrop: 32,
      momentumDecay: { normal: 2, fast: 3 },
    },
    enemies: { timeoutStepFrames: 16 },
    timeBonus: { rounds: 10, extraLifePoints: 5000 },
    hud: { lowTimeSeconds: 10, lowTimeFlashFrames: 3, opponentSearchDelayFrames: 9 },
    menu: { idleFramesBeforeDemo: 160 },
    highScores: {
      nameEntryIdlePolls: 7968,
      rankedScoreFrames: 89,
      unrankedScoreFrames: 70,
    },
    colours: { ground: 0x0000aa, text: 0xffff55, highlight: 0xffffff },
    startup: { splashSeconds: 3, titleSeconds: 3 },
    demo: {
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
    clock: { framesPerSecond: 18, maxFramesBehind: 9 },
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
