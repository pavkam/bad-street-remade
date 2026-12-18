import { image } from '../dist/rendering/index.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { colorOf } from '../dist/rendering/color.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { entryState } from './replays/scenarios.mjs';

// Colors no shipped picture uses: the street's first pixel column, and the rest of it.
const EDGE = colorOf(0x1234c9);
const STREET = colorOf(0x1234c8);
const COLUMN = 8;
const PREFILL_FRAMES = 40;
const PLAYFIELD_TOP = 32;

for (const level of [1, 6]) {
  for (const checkpoint of [0, 1]) {
    test(`street ${level}/${checkpoint} comes in from the right, a column a frame, below the panel and behind the actors`, async () => {
      let frames = 0;

      await runSession((boundary, game) => {
        const { scenery, screen } = game;

        if (boundary === 'menu.ready') {
          game.keyboard.press('Digit3', '3');
        } else if (boundary === 'stage.setup') {
          assignPlayerState(game.session.active, entryState({ level, checkpoint }));
        } else if (boundary === 'frame.before' && scenery.entry && frames === 0) {
          const { panorama, firstColumn } = scenery.entry;
          const { width, height } = panorama;

          assert.equal(firstColumn, checkpoint * PREFILL_FRAMES);
          const pixels = Uint32Array.from({ length: width * height }, (_, index) =>
            index % width === firstColumn * COLUMN ? EDGE : STREET,
          );

          scenery.entry = { firstColumn, panorama: image({ width, height, pixels }) };
        } else if (boundary === 'frame.after' && scenery.entry) {
          frames++;

          const edge = screen.width - frames * COLUMN;
          let covered = 0;

          for (const [index, color] of screen.pixels.entries()) {
            const x = index % screen.width;
            const onStreet = index >= PLAYFIELD_TOP * screen.width && x >= edge;

            if (onStreet && color !== (x === edge ? EDGE : STREET)) {
              covered++;
            } else if (!onStreet) {
              assert.ok(color !== STREET && color !== EDGE, `frame ${frames}: street at ${x}`);
            }
          }

          if (frames === PREFILL_FRAMES) {
            assert.ok(covered > 0, 'the actors stand in front of the street');
          }

          // The actors cover a part of the street, not most of it.
          assert.ok(covered < (screen.width * screen.height) / 4, `frame ${frames}: ${covered}`);
        }

        return boundary === 'stage.enter';
      });

      assert.equal(frames, PREFILL_FRAMES);
    });
  }
}
