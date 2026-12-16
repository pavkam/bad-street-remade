import assert from 'node:assert/strict';
import test from 'node:test';
import { Panorama } from '../dist/game/rendering/panorama.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { entryState } from './replays/scenarios.mjs';

// Colours no shipped picture uses: the street's first pixel column, and the rest of it.
const EDGE = 201;
const STREET = 200;
const COLUMN = 8;
const PREFILL_FRAMES = 40;
const PLAYFIELD_TOP = 32;

for (const level of [1, 6]) {
  for (const checkpoint of [0, 1]) {
    test(`street ${level}/${checkpoint} comes in from the right, a column a frame, below the panel and behind the actors`, async () => {
      let frames = 0;

      await runSession((boundary, game) => {
        const { scenery, renderer } = game.components;

        if (boundary === 'menu.ready') {
          game.keyboard.press('Digit3', '3');
        } else if (boundary === 'stage.setup') {
          assignPlayerState(game.components.session.active, entryState({ level, checkpoint }));
        } else if (boundary === 'frame.before' && scenery.entry && frames === 0) {
          const { panorama, firstColumn } = scenery.entry;
          const { width, height } = panorama;

          assert.equal(firstColumn, checkpoint * PREFILL_FRAMES);
          const pixels = Uint8Array.from({ length: width * height }, (_, index) =>
            index % width === firstColumn * COLUMN ? EDGE : STREET,
          );

          scenery.entry = { firstColumn, panorama: new Panorama(width, height, pixels) };
        } else if (boundary === 'frame.after' && scenery.entry) {
          frames++;

          const { picture } = renderer;
          const edge = picture.width - frames * COLUMN;
          let covered = 0;

          for (const [index, colour] of picture.pixels.entries()) {
            const x = index % picture.width;
            const onStreet = index >= PLAYFIELD_TOP * picture.width && x >= edge;

            if (onStreet && colour !== (x === edge ? EDGE : STREET)) {
              covered++;
            } else if (!onStreet) {
              assert.ok(colour !== STREET && colour !== EDGE, `frame ${frames}: street at ${x}`);
            }
          }

          if (frames === PREFILL_FRAMES) {
            assert.ok(covered > 0, 'the actors stand in front of the street');
          }

          // The actors cover a part of the street, not most of it.
          assert.ok(covered < (picture.width * picture.height) / 4, `frame ${frames}: ${covered}`);
        }

        return boundary === 'stage.enter';
      });

      assert.equal(frames, PREFILL_FRAMES);
    });
  }
}
