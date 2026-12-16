import assert from 'node:assert/strict';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { hitResponseOf } from './adapters/recorded/dos-hit-response.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { recordedStreet } from './adapters/recorded/recorded-streets.mjs';
import { withSceneryDraws } from './adapters/recorded/dos-scenery-draws.mjs';

const original = JSON.parse(
  readFileSync(new URL('./fixtures/street-hit-cues.json', import.meta.url)),
);

for (let level = 1; level <= 10; level++) {
  const street = ORIGINAL_STREETS[level - 1];
  const layout = recordedStreet(street).backgroundLayout;

  for (const [checkpoint, expected] of original[layout].entries()) {
    test(`street ${level}/${checkpoint} samples the DOS hit draws at every column and repeated stop`, () => {
      let draws = 0;
      const game = withSceneryDraws(
        new GameComponents({
          randomInteger: (bound) => {
            assert.equal(bound, 100);
            draws++;

            return draws % bound;
          },
          panoramas: BUNDLED_ARTWORK.panoramas,
        }),
      );

      Object.assign(game.session.active, { streetId: level, checkpoint });
      const origin = game.background.enterStreet(street);

      game.camera.resetViewport();
      game.camera.beginPrefill(origin);
      const samples = [];
      let held = 0;

      for (let frame = 0; held < 3 && frame < 550; frame++) {
        draws = 0;
        hitResponseOf(game.renderer).request(3);
        const column = game.camera.worldColumn;

        game.background.holdAtStreetEnd();
        game.renderer.response.clear();
        const end = game.stage.encounter.scrollGate === 'background-held';

        assert.equal(draws % 4, 0);
        samples.push([column, draws / 4, end]);

        if (end) {
          held++;
        }

        if (frame >= 40) {
          game.camera.stepUnits = frame % 2 ? 8 : 0;
        }

        game.background.advanceCamera();
      }

      assert.equal(held, 3);
      assert.equal(createHash('sha256').update(JSON.stringify(samples)).digest('hex'), expected);
    });
  }
}
