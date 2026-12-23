import assert from 'node:assert/strict';
import test from 'node:test';
import { streetShake } from '../dist/sounds/street-shake.js';
import { TIMEOUT_INTERVAL_MS } from '../dist/playfield/street-units.js';
import { DEMO_IDLE_MS } from '../dist/lobby/lobby.js';
import { GameParameters } from '../dist/parameters.js';
import { SCREEN_COLORS } from '../dist/rendering/color.js';
import { START_MESSAGE_MS } from '../dist/game/stage-play.js';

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
    street: { mostOthers: 4 },
    player: {
      maxHealth: 10,
      knockdownStamina: 5,
      lieDownMilliseconds: 2667,
      deathHoldMilliseconds: 2444,
    },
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
    clock: { musicRate: 112 / 135, maxLagMilliseconds: 500 },
  });
});

// The values that moved to the code that uses them, where a test or a tool reads them.
test('the values that moved out of the parameters keep their original values', () => {
  assert.equal(TIMEOUT_INTERVAL_MS, 889);
  assert.equal(DEMO_IDLE_MS, 9_000);
  assert.equal(START_MESSAGE_MS, 1389);
  assert.deepEqual(SCREEN_COLORS, {
    ground: 0x0000aa,
    text: 0xffff55,
    highlight: 0xffffff,
    cyan: 0x55ffff,
    coral: 0xff5555,
    ink: 0x000000,
    Transparent: 0,
  });
  assert.deepEqual(streetShake, {
    milliseconds: 80,
    pulses: 75,
    shortestPulseMilliseconds: 0.05,
    longestPulseMilliseconds: 1.85,
    cue: { name: 'street-shake', priority: 2, duckDb: 4.5 },
  });
});
