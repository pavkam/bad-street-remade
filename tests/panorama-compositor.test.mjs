import assert from 'node:assert/strict';
import { Panorama } from '../dist/game/rendering/scene/panorama.js';
import { TileGrid } from '../dist/game/rendering/video-format.js';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { rgb } from '../tools/artwork/png-image.mjs';
import { composedPixels } from './pins/street-composition/street-composition.mjs';
import { decodeVideoFrame } from '../dist/game/rendering/display.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { entryState } from './replays/scenarios.mjs';
import { PROFILES } from './graphics.mjs';

const originals = JSON.parse(
  readFileSync(new URL('../tools/artwork/street-one-observations.json', import.meta.url)),
);
// The street starts below the fourth tile row (line 32): a passive street never samples a tile there.
const PASSIVE_STREET_TILE_ROWS = 4;
const colorIndices = new Map(rgb.map((color, index) => [color, index]));

function selectEntry(name, game, level, checkpoint) {
  if (name === 'menu.ready') {
    game.keyboard.press('Digit4', '4');
  } else if (name === 'stage.setup') {
    assignPlayerState(game.components.session.active, entryState({ level, checkpoint }));
  }
}

for (const level of [1, 6]) {
  for (const checkpoint of [0, 1]) {
    for (const graphics of PROFILES) {
      test(`street ${level}/${checkpoint} ${graphics} matches every one-pixel DOS panorama presentation`, async () => {
        const original = originals[[graphics, level, checkpoint].join('-')];
        const sweep = createHash('sha256');
        const prefill = createHash('sha256');
        const indices = Buffer.alloc(320 * 200);
        let frames = 0;
        let held = 0;
        let rgba;
        let game;

        await runSession(graphics, (name, current) => {
          selectEntry(name, current, level, checkpoint);
          const { renderer, stage } = current.components;

          if (name === 'frame.after' && renderer.street) {
            frames++;
            rgba = decodeVideoFrame(current.buffers.video, renderer.profile, rgba).pixels;

            for (let i = 0; i < indices.length; i++) {
              const pixel = i * 4;
              const color = rgba[pixel] * 65536 + rgba[pixel + 1] * 256 + rgba[pixel + 2];

              indices[i] = colorIndices.get(color) ?? 255;
            }

            sweep.update(indices);

            if (frames <= 40) {
              prefill.update(indices);
            }

            if (stage.encounter.scrollGate === 'background-held') {
              held++;
            }

            if (frames === 40) {
              game = current;

              return true;
            }
          }

          return false;
        });

        // Continue the original artwork sweep from the last genuine prefill update.
        game.components.camera.stepUnits = 1;

        while (held < 2 && frames < original.frames) {
          game.components.background.holdAtStreetEnd();
          await game.waitWithSceneUpdates(0);
        }

        assert.equal(held, 2);
        assert.equal(frames, original.frames);
        assert.equal(prefill.digest('hex'), original.prefillDisplay);
        assert.equal(sweep.digest('hex'), original.sweepDisplay);
      });

      test(`street ${level}/${checkpoint} ${graphics} presents an edited street pixel and keeps the live HUD edge`, async () => {
        let frames = 0;
        let glyphReads = 0;
        let expected;

        await runSession(graphics, (boundary, game) => {
          const { renderer } = game.components;

          selectEntry(boundary, game, level, checkpoint);

          if (boundary === 'frame.before' && renderer.street && frames === 0) {
            const { panorama, firstColumn } = renderer.street;

            assert.equal(firstColumn, checkpoint * 40);
            const pixels = composedPixels(panorama);
            const start = firstColumn * 8;
            const ink = pixels[start] === 3 ? 0 : 3;

            pixels[start] = ink;
            // The original low/high sprite-ink runs at playable entry identify
            // (135, 94) as covered and its right neighbor as exposed, even when
            // the covered sprite and the checkpoint background are both black.
            const behindActor = (94 - 32) * panorama.width + start + 135;

            pixels.fill(5, behindActor, behindActor + 2);
            expected = ink === 3 ? [0, 170, 170, 255] : [0, 0, 0, 255];
            renderer.street = {
              firstColumn,
              panorama: new Panorama(panorama.width, panorama.height, pixels),
            };
            const read = renderer.readGlyphRow.bind(renderer);

            renderer.readGlyphRow = (glyph, row) => {
              assert.ok(
                renderer.cursor.tileRow < PASSIVE_STREET_TILE_ROWS * TileGrid.Columns,
                `passive street sampled tile row ${renderer.cursor.tileRow / TileGrid.Columns}`,
              );

              if (glyph === 255) {
                glyphReads++;
              }

              return read(glyph, row);
            };
          } else if (boundary === 'frame.after' && renderer.street) {
            frames++;

            if ([1, 20, 40].includes(frames)) {
              const { pixels } = decodeVideoFrame(game.buffers.video, renderer.profile);
              const x = 320 - frames * 8;
              const offset = (32 * 320 + x) * 4;

              assert.deepEqual(
                [...pixels.subarray(offset, offset + 4)],
                expected,
                `frame ${frames} x=${x}`,
              );

              if (frames === 40) {
                const edge = (94 * 320 + 135) * 4;

                assert.deepEqual(
                  [...pixels.subarray(edge, edge + 8)],
                  [0, 0, 0, 255, 170, 0, 170, 255],
                );
              }
            }
          }

          return boundary === 'stage.enter';
        });

        assert.equal(frames, 40);
        assert.ok(glyphReads > 0, 'the original glyph-255 edge remains live above the panorama');
      });
    }
  }
}
