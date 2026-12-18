import assert from 'node:assert/strict';
import test from 'node:test';
import { impact } from '../dist/sounds/impact.js';
import { TIMEOUT_STEP_FRAMES } from '../dist/streets/playfield/street-units.js';
import { IDLE_FRAMES_BEFORE_DEMO } from '../dist/lobby/menu.js';
import { NAME_ENTRY_IDLE_POLLS } from '../dist/lobby/high-score-screen.js';
import { GameParameters } from '../dist/parameters.js';
import { SCREEN_COLOURS } from '../dist/rendering/colour.js';
import { START_MESSAGE_FRAMES } from '../dist/streets/stage-play.js';

// The tunables as the game had them before they were gathered in one place.
test('the game parameters keep their original values', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(GameParameters)), {
    session: {
      startingLives: 5,
      maxLives: 5,
      extraLifeBands: [
        { first: 50_000, last: 59_999 },
        { first: 100_000, last: 109_999 },
      ],
      extraLifePoints: 5000,
    },
    player: { maxHealth: 10, knockdownStamina: 5, lieDownRounds: 12, deathHoldRounds: 22 },
    blows: {
      low: { stamina: 2, score: 175 },
      upper: { stamina: 2, score: 150 },
      airborne: { stamina: 2, score: 220 },
      linked: { stamina: 1, score: 225 },
      forward: { stamina: 2, score: 350 },
      stopped: { stamina: 2, score: 150 },
      small: { stamina: 1, score: 25 },
      heldStrike: { stamina: 1, score: 25 },
      heldStrikeEnd: { stamina: 3, score: 550 },
      slam: { stamina: 2, score: 425 },
      combination: { stamina: 1, score: 25 },
      cloudRound: { stamina: 1, score: 20 },
    },
    jump: {
      momentumCap: 255,
      momentumStep: 65,
      longJumpMomentum: 195,
      kickDrop: 32,
      momentumDecay: { normal: 2, fast: 3 },
    },
    // The original had room for the player and four others.
    street: { mostOthers: 4 },
    clock: { framesPerSecond: 18, maxFramesBehind: 9 },
  });
});

// The values that moved to the code that uses them, where a test or a tool reads them.
test('the values that moved out of the parameters keep their original values', () => {
  assert.equal(TIMEOUT_STEP_FRAMES, 16);
  assert.equal(IDLE_FRAMES_BEFORE_DEMO, 160);
  assert.equal(NAME_ENTRY_IDLE_POLLS, 7968);
  assert.equal(START_MESSAGE_FRAMES, 25);
  assert.deepEqual(SCREEN_COLOURS, {
    ground: 0x0000aa,
    text: 0xffff55,
    highlight: 0xffffff,
    Transparent: 0,
  });
  assert.deepEqual(impact, {
    milliseconds: 80,
    pulses: 75,
    shortestPulseMilliseconds: 0.05,
    longestPulseMilliseconds: 1.85,
  });
});
