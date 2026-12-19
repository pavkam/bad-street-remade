import { image } from '../dist/rendering/index.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { colorOf } from '../dist/rendering/color.js';
import { runSession } from './adapters/street-game-fixture.mjs';
import { assignPlayerState } from './adapters/session-probe.mjs';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';
import { TEN_STREETS } from './adapters/ten-streets.mjs';
import { tapeInputOf } from './replays/controller.mjs';

// Mark the first visible pixel column of each restart with a color outside the stand-in palette.
const EDGE = colorOf(0x1234c9);
const STREET = colorOf(0x1234c8);
const COLUMN = 8;
const PREFILL_FRAMES = 40;
const PLAYFIELD_TOP = 32;

for (const [streetIndex, street] of TEN_STREETS.entries()) {
  const level = streetIndex + 1;
  const { width, height } = street.panorama;

  for (const [checkpoint, start] of street.checkpoints.entries()) {
    test(`street ${level}/${checkpoint} comes in from the right, a column a frame, below the panel and behind the actors`, async () => {
      const { menuKeys, firstEntry } = await tapeInputOf({ level, checkpoint });
      const firstColumn = street.columnAt(start.at ?? 0);
      const pixels = new Uint32Array(width * height).fill(STREET);

      for (let y = 0; y < height; y++) {
        pixels[y * width + firstColumn * COLUMN] = EDGE;
      }

      const panoramas = new Map([[`street-${level}`, image({ width, height, pixels })]]);
      let frames = 0;

      await runSession(
        (boundary, game) => {
          const { screen, playfield } = game;

          if (boundary === 'menu.ready') {
            const code = menuKeys.shift();

            game.keyboard.press(code, code.replace('Digit', ''));
          } else if (boundary === 'stage.setup') {
            assignPlayerState(game.session.active, firstEntry);
          } else if (boundary === 'frame.after' && playfield.entry) {
            assert.equal(playfield.entry.firstColumn, firstColumn);
            frames++;

            const edge = screen.width - frames * COLUMN;

            assert.equal(
              screen.pixels[PLAYFIELD_TOP * screen.width + edge],
              EDGE,
              `frame ${frames}`,
            );

            let covered = 0;

            for (let index = 0; index < screen.pixels.length; index++) {
              const color = screen.pixels[index];
              const x = index % screen.width;
              const onStreet = index >= PLAYFIELD_TOP * screen.width && x >= edge;

              if (onStreet && color !== (x === edge ? EDGE : STREET)) {
                covered++;
              } else if (!onStreet && (color === STREET || color === EDGE)) {
                assert.fail(`frame ${frames}: street at ${x}`);
              }
            }

            if (frames === PREFILL_FRAMES) {
              assert.ok(covered > 0, 'the actors stand in front of the street');
            }

            // The actors cover a part of the street, not most of it.
            assert.ok(covered < (screen.width * screen.height) / 4, `frame ${frames}: ${covered}`);
          }

          return boundary === 'stage.enter';
        },
        { artwork: { ...STAND_IN_DISPLAY.artwork, panoramas } },
      );

      assert.equal(frames, PREFILL_FRAMES);
    });
  }
}
