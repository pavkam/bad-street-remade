import { image } from '../dist/rendering/index.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { hud } from '../dist/hud/hud.js';
import { colorOf, SCREEN_COLORS } from '../dist/rendering/color.js';
import { surface } from '../dist/rendering/surface.js';
import { DefaultResolution } from '../dist/geometry.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

const { font, artwork } = STAND_IN_DISPLAY;
const ground = colorOf(SCREEN_COLORS.ground);

// Keep drawing into the same picture so an uncleared label or bar survives into the next assertion.
function display() {
  const panel = hud({ font, pictures: artwork.hud });
  const screen = surface(DefaultResolution);

  panel.reset();

  return { panel, screen };
}

function draw(panel, screen) {
  panel.draw(screen);

  return screen;
}

// Read the actual pixels independently of the percentage layout in src/hud.
function strip({ width, pixels }, x, y, length) {
  const result = new Uint32Array(length * 8);

  for (let row = 0; row < 8; row++) {
    const start = (y + row) * width + x;

    result.set(pixels.subarray(start, start + length), row * length);
  }

  return result;
}

test('the clock flashes every three play frames and stays still between updates', () => {
  const { panel, screen } = display();

  panel.showTime(9);
  const lit = draw(panel, screen).pixels.slice();
  const dark = lit.slice();
  const spark = artwork.hud.get('pow');

  for (let y = 0; y < 8; y++) {
    const start = (y + 2) * DefaultResolution.width + 152;

    dark.fill(ground, start, start + 24);
    dark.set(spark.pixels.subarray(y * 8, y * 8 + 8), start + 64);
  }

  assert.ok(
    lit.some((pixel, index) => pixel !== dark[index]),
    'the digits were visible',
  );

  for (let frame = 0; frame < 7; frame++) {
    panel.showTime(9, 'running');
    const expected = frame >= 3 && frame < 6 ? lit : dark;

    const picture = draw(panel, screen);

    // The dog's tongue moves independently at the far right.
    for (let y = 0; y < 32; y++) {
      const left = y * picture.width;

      assert.deepEqual(
        picture.pixels.subarray(left, left + 292),
        expected.subarray(left, left + 292),
        `warning frame ${frame}`,
      );
    }
  }

  assert.deepEqual(strip(draw(panel, screen), 152, 2, 24), new Uint32Array(24 * 8).fill(ground));
  panel.showTime(9);
  assert.deepEqual(draw(panel, screen).pixels, lit);
  panel.showTime(120);
  const digits = strip(draw(panel, screen), 152, 2, 24);

  assert.deepEqual(
    digits,
    Uint32Array.from(font.print('120').pixels, (pixel) =>
      pixel ? colorOf(SCREEN_COLORS.highlight) : ground,
    ),
  );
});

test('both stamina bars show each segment in order and clear the whole enemy line on departure', () => {
  const { panel, screen } = display();

  for (let health = 0; health <= 10; health++) {
    panel.showStamina(health, { state: { health: 10 - health } });
    const picture = draw(panel, screen);

    for (const [row, filled, segment] of [
      [12, health, 'stamina-filled'],
      [22, 10 - health, 'stamina-enemy'],
    ]) {
      for (let i = 0; i < 10; i++) {
        const name = i < filled ? segment : 'stamina-depleted';

        assert.deepEqual(
          strip(picture, 152 + i * 8, row, 8),
          artwork.hud.get(name).pixels,
          `row ${row}, health ${filled}, segment ${i}`,
        );
      }

      const lip = artwork.hud.get('stamina-end');

      assert.deepEqual(strip(picture, 232, row, 4), lip.pixels);
      const mirrored = Uint32Array.from(lip.pixels, (_, i) => lip.pixels[i ^ 3]);

      assert.deepEqual(strip(picture, 148, row, 4), mirrored);
    }
  }

  const before = screen.pixels.slice();

  assert.ok(
    strip(screen, 96, 22, 48).some((pixel) => pixel !== ground),
    'ENEMY is visible',
  );
  panel.showStamina(10);
  const after = draw(panel, screen);

  assert.deepEqual(strip(after, 96, 22, 144), new Uint32Array(144 * 8).fill(ground));
  assert.deepEqual(
    after.pixels.subarray(0, 22 * after.width),
    before.subarray(0, 22 * after.width),
  );
});

test('reset erases player data and restores the idle faces without touching the street', () => {
  const { panel, screen } = display();
  const { width } = screen;
  const edge = width * 32;
  const blank = draw(panel, screen).pixels.slice(0, edge);

  panel.showTurn('second', true);
  panel.showPlayer('second', { stage: 42 });
  panel.showPlayer('first', { score: 123456 });
  panel.showPlayer('second', { lives: 5 });
  panel.showStamina(3, { state: { health: 5 } });
  draw(panel, screen);
  screen.pixels.fill(0, width * 30);
  panel.reset();
  const { pixels } = draw(panel, screen);

  assert.deepEqual(pixels.subarray(0, edge), blank);
  assert.ok(pixels.subarray(edge).every((pixel) => pixel === 0));
});

test('the entire HUD scales independently on each axis, including right-aligned labels and bar ends', () => {
  const { panel, screen } = display();

  panel.showTurn('second', true);
  panel.showPlayer('first', { score: 123456, lives: 5 });
  panel.showPlayer('second', { score: 789, lives: 3, stage: 42 });
  panel.showTime(120);
  panel.showStamina(7, { state: { health: 4 } });
  const original = draw(panel, screen);

  for (const [across, down] of [
    [2, 1],
    [1, 2],
    [3, 2],
  ]) {
    const size = { width: original.width * across, height: original.height * down };
    const scaled = draw(panel, surface(size));

    for (let y = 0; y < 32 * down; y++) {
      const row = Math.floor(y / down) * original.width;

      for (let x = 0; x < size.width; x++) {
        const expected = original.pixels[row + Math.floor(x / across)];

        if (scaled.pixels[y * size.width + x] !== expected) {
          assert.fail(`HUD differs at (${x}, ${y}) for ${size.width} × ${size.height}`);
        }
      }
    }
  }
});

test('a replacement background covers the panel at fractional scales and stops at the street', () => {
  const colors = [0x102030, 0x445566, 0x778899, 0xaabbcc].map(colorOf);
  const background = image({ width: 2, height: 2, pixels: Uint32Array.from(colors) });
  const panel = hud({ font, pictures: new Map([['background', background]]) });

  // Keep the panel bare so all four corners of the stretched artwork are visible.
  panel.showTime(9);
  panel.showTime(9, 'running');

  for (const [width, height] of [
    [853, 479],
    [401, 301],
  ]) {
    const screen = surface({ width, height });
    const edge = Math.round(height * 0.16);

    screen.pixels.fill(0);
    const { pixels } = draw(panel, screen);

    for (let y = 0; y < edge; y++) {
      const row = y < edge / 2 ? 0 : 2;
      const start = y * width;
      const middle = start + Math.ceil(width / 2);

      assert.ok(
        pixels.subarray(start, middle).every((pixel) => pixel === colors[row]),
        `left side of row ${y}`,
      );
      assert.ok(
        pixels.subarray(middle, start + width).every((pixel) => pixel === colors[row + 1]),
        `right side of row ${y}`,
      );
    }

    assert.ok(pixels.subarray(edge * width).every((pixel) => pixel === 0));
  }
});
