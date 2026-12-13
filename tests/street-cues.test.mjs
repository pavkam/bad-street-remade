import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { getLevelDefinition } from '../dist/game/levels/registry.js';

const original = JSON.parse(
  readFileSync(new URL('./fixtures/street-hit-cues.json', import.meta.url)),
);

for (let level = 1; level <= 10; level++) {
  const layout = getLevelDefinition(level).backgroundLayout;

  for (const [checkpoint, expected] of original[layout].entries()) {
    test(`street ${level}/${checkpoint} samples the DOS hit draws at every column and repeated stop`, () => {
      let draws = 0;
      const game = new GameComponents(undefined, (bound) => {
        assert.equal(bound, 100);
        draws++;

        return draws % bound;
      });

      Object.assign(game.session.active, { variant: level, difficulty: checkpoint });
      game.background.stageLayoutSelector = layout;
      game.background.resetBackgroundColumnSlots();
      const origin = game.background.initializeBackgroundColumnStream();

      game.camera.resetViewport();
      game.camera.beginPrefill(origin);
      const samples = [];
      let held = 0;

      for (let frame = 0; held < 3 && frame < 550; frame++) {
        draws = 0;
        game.renderer.rendererResponseCount = 3;
        const column = game.camera.worldColumn;

        game.background.interpretBackgroundColumnStream();
        game.renderer.rendererResponseCount = 255;
        const end = game.stage.encounter.scrollGate === 'background-held';

        assert.equal(draws % 4, 0);
        samples.push([column, draws / 4, end]);

        if (end) {
          held++;
        }

        if (frame >= 40) {
          game.camera.stepPixels = frame % 2 ? 8 : 0;
        }

        game.background.advanceSceneScrollAndTileCache();
      }

      assert.equal(held, 3);
      assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'), expected);
    });
  }
}
