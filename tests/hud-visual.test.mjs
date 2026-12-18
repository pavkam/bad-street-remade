import assert from 'node:assert/strict';
import test from 'node:test';
import { hud } from '../dist/hud/index.js';
import { colourOf, SCREEN_COLOURS } from '../dist/rendering/colour.js';
import { Compositor } from '../dist/rendering/compositor.js';
import { PICTURE_SIZE } from '../dist/rendering/index.js';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

const { font, artwork } = STAND_IN_DISPLAY;
const ground = colourOf(SCREEN_COLOURS.ground);

// Keep drawing into the same picture so an uncleared label or bar survives into the next assertion.
function display() {
  const panel = hud({ font, pictures: artwork.hud });
  const screen = new Compositor(PICTURE_SIZE, [panel]);

  panel.reset();

  return { panel, screen };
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

test('the clock disappears for three frames, stays held during entry and leaves the rest of the picture alone', () => {
  const { panel, screen } = display();
  const { clock } = panel;

  clock.show(9);
  const lit = screen.compose().pixels.slice();
  const dark = lit.slice();

  for (let y = 0; y < 8; y++) {
    const start = y * PICTURE_SIZE.width + 152;

    dark.fill(ground, start, start + 24);
  }

  assert.ok(
    lit.some((pixel, index) => pixel !== dark[index]),
    'the digits were visible',
  );

  for (let frame = 0; frame < 7; frame++) {
    clock.blinkLowTimeWarning();
    const expected = frame >= 3 && frame < 6 ? lit : dark;

    assert.deepEqual(screen.compose().pixels, expected, `warning frame ${frame}`);
  }

  clock.hold();
  clock.resetFlash();
  clock.show(120);
  assert.deepEqual(screen.compose().pixels, dark);
  clock.release();
  const digits = strip(screen.compose(), 152, 0, 24);

  assert.deepEqual(
    digits,
    Uint32Array.from(font('120').pixels, (pixel) =>
      pixel ? colourOf(SCREEN_COLOURS.highlight) : ground,
    ),
  );
});

test('both stamina bars show each segment in order and clear the whole enemy line on departure', () => {
  const { panel, screen } = display();

  panel.startStamina();

  for (let health = 0; health <= 10; health++) {
    panel.updateStamina(health, 10 - health);
    const picture = screen.compose();

    for (const [row, filled] of [
      [8, health],
      [16, 10 - health],
    ]) {
      for (let i = 0; i <= 10; i++) {
        const name = i === 10 ? 'stamina-end' : i < filled ? 'stamina-filled' : 'stamina-depleted';

        assert.deepEqual(
          strip(picture, 152 + i * 8, row, 8),
          artwork.hud.get(name).pixels,
          `row ${row}, health ${filled}, segment ${i}`,
        );
      }
    }
  }

  const before = screen.picture.pixels.slice();

  assert.ok(
    strip(screen.picture, 96, 16, 48).some((pixel) => pixel !== ground),
    'ENEMY is visible',
  );
  panel.updateStamina(10);
  const after = screen.compose();

  assert.deepEqual(strip(after, 96, 16, 144), new Uint32Array(144 * 8).fill(ground));
  assert.deepEqual(
    after.pixels.subarray(0, 16 * after.width),
    before.subarray(0, 16 * after.width),
  );
});

test('reset erases both player panels, including the spacer above the street, without touching the street', () => {
  const { panel, screen } = display();
  const { width } = screen.picture;
  const edge = width * 32;
  const blank = screen.compose().pixels.slice(0, edge);

  panel.showTurn('second', true);
  panel.showStage('second', 42);
  panel.showScore('first', 123456);
  panel.showLives('second', 5);
  panel.startStamina();
  panel.updateStamina(3, 5);
  screen.compose();
  screen.picture.pixels.fill(0, width * 24);
  panel.reset();
  const { pixels } = screen.compose();

  assert.deepEqual(pixels.subarray(0, edge), blank);
  assert.ok(pixels.subarray(width * 24, edge).every((pixel) => pixel === ground));
  assert.ok(pixels.subarray(edge).every((pixel) => pixel === 0));
});

test('the entire HUD scales independently on each axis, including right-aligned labels and bar ends', () => {
  const { panel, screen } = display();

  panel.showTurn('second', true);
  panel.showStage('second', 42);
  panel.showScore('first', 123456);
  panel.showScore('second', 789);
  panel.showLives('first', 5);
  panel.showLives('second', 3);
  panel.clock.show(120);
  panel.startStamina();
  panel.updateStamina(7, 4);
  const original = screen.compose();

  for (const [across, down] of [
    [2, 1],
    [1, 2],
    [3, 2],
  ]) {
    const size = { width: original.width * across, height: original.height * down };
    const scaled = new Compositor(size, [panel]).compose();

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
  const colours = [0x102030, 0x445566, 0x778899, 0xaabbcc].map(colourOf);
  const background = { width: 2, height: 2, pixels: Uint32Array.from(colours) };
  const panel = hud({ font, pictures: new Map([['background', background]]) });

  // Keep the panel bare so all four corners of the stretched artwork are visible.
  panel.clock.show(9);
  panel.clock.blinkLowTimeWarning();

  for (const [width, height] of [
    [853, 479],
    [401, 301],
  ]) {
    const screen = new Compositor({ width, height }, [panel]);
    const edge = Math.round(height * 0.16);

    screen.picture.pixels.fill(0);
    const { pixels } = screen.compose();

    for (let y = 0; y < edge; y++) {
      const row = y < edge / 2 ? 0 : 2;
      const start = y * width;
      const middle = start + Math.ceil(width / 2);

      assert.ok(
        pixels.subarray(start, middle).every((pixel) => pixel === colours[row]),
        `left side of row ${y}`,
      );
      assert.ok(
        pixels.subarray(middle, start + width).every((pixel) => pixel === colours[row + 1]),
        `right side of row ${y}`,
      );
    }

    assert.ok(pixels.subarray(edge * width).every((pixel) => pixel === 0));
  }
});
