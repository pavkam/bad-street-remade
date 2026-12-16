import { RECORDED_STREETS, recordedStreet } from './adapters/recorded/recorded-streets.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { scoreOf } from './adapters/session-probe.mjs';
import { street as authored, streetById } from '../dist/game/streets/street.js';
import { Ink } from '../dist/game/rendering/palette.js';
import { ORIGINAL_EGA_PALETTE, RGBI_RGB } from './adapters/ega-registers.mjs';

test('street lookup returns authored definitions and preserves startup metadata', () => {
  const game = new GameComponents();

  assert.equal('stages' in game, false);

  for (const definition of ORIGINAL_STREETS) {
    assert.equal(streetById(ORIGINAL_STREETS, definition.id), definition);
    assert.equal(recordedStreet(definition).backgroundLayout, (definition.id - 1) % 5);
  }

  assert.deepEqual(recordedStreet(streetById(RECORDED_STREETS, 0)), {
    id: 0,
    nextId: 1,
    timeLimitSeconds: 0,
    enemyReach: 0,
    fastMomentum: false,
    backgroundLayout: 0,
  });

  // The reach was the original per-variant timer table and the fast momentum began at variant 6.
  assert.deepEqual(
    ORIGINAL_STREETS.map((definition) => [
      recordedStreet(definition).enemyReach,
      definition.fastMomentum ?? false,
    ]),
    [27, 30, 30, 32, 32, 32, 32, 32, 32, 32].map((reach, index) => [reach, index >= 5]),
  );

  for (const variant of [-1, 11, 255, NaN]) {
    assert.throws(() => streetById(ORIGINAL_STREETS, variant), /Unknown street/);
  }
});

test('named scene colors match the actual game palette rather than standard BIOS slots', () => {
  const colors = [
    [Ink.magenta, 0xaa00aa],
    [Ink.green, 0x00aa00],
    [Ink.darkGrey, 0x555555],
    [Ink.lightGrey, 0xaaaaaa],
    [Ink.lightCyan, 0x55ffff],
  ];

  for (const [slot, rgb] of colors) {
    const entry = ORIGINAL_EGA_PALETTE[slot];
    const color = (entry & 7) | ((entry >>> 1) & 8);

    assert.equal(RGBI_RGB[color], rgb);
  }
});

// Time limits and successors were checked against the archived original stage table.
const timeLimits = [0, 160, 150, 150, 150, 150, 120, 130, 140, 150, 150];
const successors = [1, 2, 3, 4, 5, 6, 7, 9, 10, 8, 6];

test('a street refuses a time limit the clock cannot count or the panel cannot show', () => {
  const withLimit = (timeLimitSeconds) => () =>
    authored({ ...ORIGINAL_STREETS[0], timeLimitSeconds });

  for (const limit of [1, 95, 90, 999]) {
    assert.doesNotThrow(withLimit(limit), String(limit));
  }

  for (const limit of [0, -10, 90.5, 1000, Number.NaN]) {
    assert.throws(withLimit(limit), RangeError, String(limit));
  }
});

test('a street of 95 seconds counts, takes its restart penalty and pays its bonus from whole seconds', () => {
  const [first] = ORIGINAL_STREETS;
  const streets = [{ ...first, timeLimitSeconds: 95 }];
  const { checkpoints } = first;

  assert.equal(checkpoints[1].timePenaltySeconds, 30);

  for (const [checkpoint, seconds] of [
    [0, 95],
    [1, 65],
  ]) {
    const game = new GameComponents(undefined, { streets });

    Object.assign(game.session.active, { streetId: first.id, checkpoint });
    game.session.startStageClock();

    assert.equal(game.session.clock.secondsRemaining, seconds);

    const plain = new GameComponents();

    plain.score.awardTimeBonus(seconds, () => undefined);
    game.score.awardTimeBonus(game.session.clock.secondsRemaining, () => undefined);

    assert.notDeepEqual(scoreOf(game.session.active), scoreOf(new GameComponents().session.active));
    assert.deepEqual(scoreOf(game.session.active), scoreOf(plain.session.active), String(seconds));
  }
});

test('street timers apply each checkpoint penalty and progression rolls the display to 10', () => {
  for (const [variant, seconds] of timeLimits.entries()) {
    assert.equal(streetById(RECORDED_STREETS, variant).timeLimitSeconds, seconds);

    const restartPoints = streetById(RECORDED_STREETS, variant).checkpoints;

    // The restart points state the penalties the original's table gave by order: 0, 30 and 40.
    assert.deepEqual(
      restartPoints.map(({ timePenaltySeconds }) => timePenaltySeconds ?? 0),
      [0, 30, 40].slice(0, restartPoints.length),
    );

    for (const [checkpoint, { timePenaltySeconds: penalty = 0 }] of restartPoints.entries()) {
      const game = new GameComponents(undefined, { streets: RECORDED_STREETS });

      Object.assign(game.session.active, { streetId: variant, checkpoint, stageNumber: 9 });

      game.session.startStageClock();
      const remaining = seconds >= penalty ? seconds - penalty : 30;

      assert.equal(game.session.clock.secondsRemaining, remaining);
      assert.deepEqual(game.session.advanceStageState(), { streetId: successors[variant] });
      assert.equal(game.session.active.stageNumber, 10);
    }

    // A restart point the street does not have is an error, not another street's penalty; street 6
    // alone is entered at a third one, after street 5 or 10 (tests/clear-delay-death.test.mjs).
    const game = new GameComponents(undefined, { streets: RECORDED_STREETS });

    Object.assign(game.session.active, { streetId: variant, checkpoint: restartPoints.length });

    if (variant === 6) {
      game.session.startStageClock();
      assert.equal(game.session.clock.secondsRemaining, seconds - 40);
    } else {
      assert.throws(() => game.session.startStageClock(), RangeError);
    }
  }
});
