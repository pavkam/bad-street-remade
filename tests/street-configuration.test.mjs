import { recordedStreet } from './adapters/recorded/recorded-streets.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { ORIGINAL_SCENARIOS, ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { scoreOf } from './adapters/session-probe.mjs';
import { StreetRegistry } from '../dist/game/streets/registry.js';
import { STREET_DEFINITIONS } from './adapters/shipped.mjs';
import { DEFAULT_STREET_PALETTE, GREEN_STREET_PALETTE } from '../dist/game/streets/appearance.js';
import { Ink } from '../dist/game/rendering/palette.js';
import { ORIGINAL_EGA_PALETTE, RGBI_RGB } from './adapters/ega-registers.mjs';

test('street lookup returns authored definitions and preserves startup metadata', () => {
  const game = new GameComponents();

  assert.equal('stages' in game, false);

  for (const definition of STREET_DEFINITIONS) {
    assert.equal(ORIGINAL_STREETS.definition(definition.id), definition);
    assert.equal(
      definition.colors,
      [3, 8].includes(definition.id) ? GREEN_STREET_PALETTE : DEFAULT_STREET_PALETTE,
    );
    assert.equal(recordedStreet(definition).backgroundLayout, (definition.id - 1) % 5);
  }

  assert.deepEqual(recordedStreet(ORIGINAL_STREETS.definition(0)), {
    id: 0,
    nextId: 1,
    timeLimitSeconds: 0,
    enemyReach: 0,
    fastMomentum: false,
    backgroundLayout: 0,
    colors: { primary: 4, secondary: 12, backdrop: 15 },
  });

  // The reach was the original per-variant timer table and the fast momentum began at variant 6.
  assert.deepEqual(
    STREET_DEFINITIONS.map((definition) => [
      recordedStreet(definition).enemyReach,
      definition.fastMomentum,
    ]),
    [27, 30, 30, 32, 32, 32, 32, 32, 32, 32].map((reach, index) => [reach, index >= 5]),
  );

  for (const variant of [-1, 11, 255, NaN]) {
    assert.throws(() => ORIGINAL_STREETS.definition(variant), /Unknown street/);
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

test('the registry refuses a time limit the clock cannot count or the panel cannot show', () => {
  const scenario = ORIGINAL_SCENARIOS[0];
  const withLimit = (timeLimitSeconds) => [
    { ...scenario, definition: { ...scenario.definition, timeLimitSeconds } },
  ];

  for (const limit of [1, 95, 90, 999]) {
    assert.doesNotThrow(() => new StreetRegistry(withLimit(limit)), String(limit));
  }

  for (const limit of [0, -10, 90.5, 1000, Number.NaN]) {
    assert.throws(() => new StreetRegistry(withLimit(limit)), RangeError, String(limit));
  }
});

test('a street of 95 seconds counts, takes its restart penalty and pays its bonus from whole seconds', () => {
  const scenario = ORIGINAL_SCENARIOS[0];
  const streets = new StreetRegistry([
    { ...scenario, definition: { ...scenario.definition, timeLimitSeconds: 95 } },
  ]);
  const { checkpoints } = scenario.definition.scenery;

  assert.equal(checkpoints[1].timePenaltySeconds, 30);

  for (const [checkpoint, seconds] of [
    [0, 95],
    [1, 65],
  ]) {
    const game = new GameComponents(undefined, { streets });

    Object.assign(game.session.active, { streetId: scenario.definition.id, checkpoint });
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
    assert.equal(ORIGINAL_STREETS.definition(variant).timeLimitSeconds, seconds);

    const restartPoints = ORIGINAL_STREETS.definition(variant).scenery.checkpoints;

    // The restart points state the penalties the original's table gave by order: 0, 30 and 40.
    assert.deepEqual(
      restartPoints.map(({ timePenaltySeconds }) => timePenaltySeconds),
      [0, 30, 40].slice(0, restartPoints.length),
    );

    for (const [checkpoint, { timePenaltySeconds: penalty }] of restartPoints.entries()) {
      const game = new GameComponents();

      Object.assign(game.session.active, { streetId: variant, checkpoint, stageNumber: 9 });

      game.session.startStageClock();
      const remaining = seconds >= penalty ? seconds - penalty : 30;

      assert.equal(game.session.clock.secondsRemaining, remaining);
      assert.deepEqual(game.session.advanceStageState(), { streetId: successors[variant] });
      assert.equal(game.session.active.stageNumber, 10);
    }

    // A restart point the street does not have is an error, not another street's penalty; street 6
    // alone is entered at a third one, after street 5 or 10 (tests/clear-delay-death.test.mjs).
    const game = new GameComponents();

    Object.assign(game.session.active, { streetId: variant, checkpoint: restartPoints.length });

    if (variant === 6) {
      game.session.startStageClock();
      assert.equal(game.session.clock.secondsRemaining, seconds - 40);
    } else {
      assert.throws(() => game.session.startStageClock(), RangeError);
    }
  }
});
