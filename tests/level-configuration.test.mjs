import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { getLevelDefinition, LEVEL_DEFINITIONS } from '../dist/game/levels/registry.js';
import { DEFAULT_LEVEL_PALETTE, GREEN_LEVEL_PALETTE } from '../dist/game/levels/appearance.js';
import { SceneColor } from '../dist/game/rendering/scene/colors.js';
import { CGA_RGB, ORIGINAL_EGA_PALETTE } from '../dist/game/rendering/video-format.js';
import { STAGES } from '../.analysis/test-data-codecs/data-stages.js';
import { StageConfigurationReference } from '../.analysis/test-data-codecs/level-configuration-reference.js';
import { installReferenceLevelConfiguration } from './level-configuration-reference.mjs';

test('level lookup returns authored definitions and preserves startup metadata', () => {
  const game = new GameComponents();

  assert.equal('stages' in game.definitions, false);
  const baseline = { components: new GameComponents() };

  installReferenceLevelConfiguration(baseline);

  for (const configuration of baseline.components.definitions.stages) {
    assert.equal('spawnStream' in configuration, false);
    assert.equal('spawnDifficultyBase' in configuration, false);
  }

  for (const definition of LEVEL_DEFINITIONS) {
    assert.equal(getLevelDefinition(definition.id), definition);
    assert.equal(
      definition.colors,
      [3, 8].includes(definition.id) ? GREEN_LEVEL_PALETTE : DEFAULT_LEVEL_PALETTE,
    );
    assert.equal(definition.backgroundLayout, (definition.id - 1) % 5);
  }

  assert.deepEqual(getLevelDefinition(0), {
    id: 0,
    nextId: 1,
    timeLimitSeconds: 0,
    backgroundLayout: 0,
    colors: { primary: 4, secondary: 12, backdrop: 15 },
  });

  for (const variant of [-1, 11, 255, NaN]) {
    assert.throws(() => getLevelDefinition(variant), /Unknown level variant/);
  }
});

test('named scene colors match the actual game palette rather than standard BIOS slots', () => {
  const colors = [
    [SceneColor.Magenta, 0xaa00aa],
    [SceneColor.Green, 0x00aa00],
    [SceneColor.DarkGray, 0x555555],
    [SceneColor.LightGray, 0xaaaaaa],
    [SceneColor.BrightCyan, 0x55ffff],
  ];

  for (const [slot, rgb] of colors) {
    const entry = ORIGINAL_EGA_PALETTE[slot];
    const color = (entry & 7) | ((entry >>> 1) & 8);

    assert.equal(CGA_RGB[color], rgb);
  }
});

test('authored configuration preserves every original startup and level value', () => {
  for (let variant = 0; variant <= 10; variant++) {
    const definition = getLevelDefinition(variant);
    const original = STAGES[variant];

    assert.equal(definition.nextId, original.nextVariant);
    assert.equal(definition.timeLimitSeconds, original.timeTens * 100 + original.timeOnes * 10);
    assert.equal(definition.backgroundLayout, original.backgroundColor);
    assert.deepEqual(definition.colors, {
      primary: original.foregroundColorA,
      secondary: original.foregroundColorB,
      backdrop: original.backdrop,
    });
  }
});

test('direct progression and timer initialization match frozen readers for every variant and penalty', () => {
  for (let variant = 0; variant <= 10; variant++) {
    for (let difficulty = 0; difficulty <= 3; difficulty++) {
      const current = new GameComponents();
      const previous = new GameComponents();

      previous.definitions = { ...previous.definitions, stages: STAGES };

      for (const game of [current, previous]) {
        game.session.active.variant = variant;
        game.session.active.difficulty = difficulty;
        game.session.active.stageTens = 48;
        game.session.active.stageOnes = 57;
        game.session.furthestVariant = 3;
      }

      const currentEvents = [];
      const previousEvents = [];

      current.session.initializeStageTimerDigits(
        () => currentEvents.push('dirty'),
        () => currentEvents.push('draw'),
      );
      StageConfigurationReference.prototype.initializeStageTimerDigits.call(
        previous.session,
        () => previousEvents.push('dirty'),
        () => previousEvents.push('draw'),
      );
      assert.deepEqual(current.session.timeDigits, previous.session.timeDigits);
      assert.deepEqual(currentEvents, previousEvents);
      assert.deepEqual(
        current.session.advanceStageState(),
        StageConfigurationReference.prototype.advanceStageState.call(previous.session),
      );
      assert.deepEqual(current.session.active, previous.session.active);
      assert.equal(current.session.furthestVariant, previous.session.furthestVariant);
    }
  }
});
