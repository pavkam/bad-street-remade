import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { getLevelDefinition, LEVEL_DEFINITIONS } from '../dist/game/levels/registry.js';
import { DEFAULT_LEVEL_PALETTE, GREEN_LEVEL_PALETTE } from '../dist/game/levels/appearance.js';
import { SceneColor } from '../dist/game/rendering/scene/colors.js';
import { CGA_RGB, ORIGINAL_EGA_PALETTE } from '../dist/game/rendering/video-format.js';

test('level lookup returns authored definitions and preserves startup metadata', () => {
  const game = new GameComponents();

  assert.equal('stages' in game.definitions, false);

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

// Time limits and successors were checked against the archived original stage table.
const timeLimits = [0, 160, 150, 150, 150, 150, 120, 130, 140, 150, 150];
const successors = [1, 2, 3, 4, 5, 6, 7, 9, 10, 8, 6];

test('level timers apply each checkpoint penalty and progression rolls the display to 10', () => {
  for (const [variant, seconds] of timeLimits.entries()) {
    assert.equal(getLevelDefinition(variant).timeLimitSeconds, seconds);

    for (const [difficulty, penalty] of [0, 30, 40, 60].entries()) {
      const game = new GameComponents();

      Object.assign(game.session.active, { variant, difficulty, stageTens: 48, stageOnes: 57 });
      const events = [];

      game.session.initializeStageTimerDigits(
        () => events.push('dirty'),
        () => events.push('draw'),
      );
      const remaining = seconds >= penalty ? seconds - penalty : 30;

      assert.deepEqual(game.session.timeDigits, [
        Math.floor(remaining / 100),
        Math.floor(remaining / 10) % 10,
        0,
      ]);
      assert.deepEqual(events, ['dirty', 'draw']);
      assert.deepEqual(game.session.advanceStageState(), {
        variant: successors[variant],
        displayedDigits: [49, 48],
      });
    }
  }
});
