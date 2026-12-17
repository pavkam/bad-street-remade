import assert from 'node:assert/strict';
import test from 'node:test';
import { IMPACT_NOISE } from '../dist/audio/speaker.js';
import { TIMEOUT_STEP_FRAMES } from '../dist/actors/slots.js';
import { IDLE_FRAMES_BEFORE_DEMO } from '../dist/lobby/menu.js';
import { NAME_ENTRY_IDLE_POLLS } from '../dist/lobby/high-scores.js';
import { GameParameters } from '../dist/parameters.js';
import { SCREEN_COLOURS } from '../dist/rendering/drawing.js';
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
    player: { maxHealth: 10 },
    jump: {
      momentumCap: 255,
      momentumStep: 65,
      longJumpMomentum: 195,
      kickDrop: 32,
      momentumDecay: { normal: 2, fast: 3 },
    },
    clock: { framesPerSecond: 18, maxFramesBehind: 9 },
  });
});

// The values that moved to the code that uses them, where a test or a tool reads them.
test('the values that moved out of the parameters keep their original values', () => {
  assert.equal(TIMEOUT_STEP_FRAMES, 16);
  assert.equal(IDLE_FRAMES_BEFORE_DEMO, 160);
  assert.equal(NAME_ENTRY_IDLE_POLLS, 7968);
  assert.equal(START_MESSAGE_FRAMES, 25);
  assert.deepEqual(SCREEN_COLOURS, { ground: 0x0000aa, text: 0xffff55, highlight: 0xffffff });
  assert.deepEqual(IMPACT_NOISE, {
    milliseconds: 80,
    pulses: 75,
    shortestPulseMilliseconds: 0.05,
    longestPulseMilliseconds: 1.85,
  });
});
