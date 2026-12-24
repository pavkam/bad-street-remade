import { image } from '../dist/rendering/index.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { colorOf, SCREEN_COLORS } from '../dist/rendering/color.js';
import { surface } from '../dist/rendering/surface.js';
import { showPanorama } from './adapters/street-units.mjs';
import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

// A few colors by a digit, so that a picture reads as rows of digits; 0 is a hole, . the black it starts as.
const RGB = { 1: 0xaa0000, 2: 0x00aa00, 3: 0x0000aa, 7: 0xffff55 };
const pixelOf = (digit) => (digit === '0' ? SCREEN_COLORS.Transparent : colorOf(RGB[digit]));
const picture = (...rows) =>
  image({
    width: rows[0].length,
    height: rows.length,
    pixels: Uint32Array.from(rows.join(''), pixelOf),
  });
const rowsOf = ({ width, height, pixels }) => {
  const digits = Array.from(
    pixels,
    (pixel) => Object.keys(RGB).find((digit) => pixelOf(digit) === pixel) ?? '.',
  );

  return Array.from({ length: height }, (_, row) =>
    digits.slice(row * width, (row + 1) * width).join(''),
  );
};

// Map one drawing unit to one pixel.
function inPixels(width, height) {
  return surface({ width, height }).view({ left: 0, top: 0, width, height });
}

const sprite = picture('12', '03');

function drawn({ left = 0, top = 0, ...options }) {
  const screen = inPixels(4, 4);

  screen.draw(left, top, sprite, { height: 4, ...options });

  return rowsOf(screen);
}

test('a picture is as large as it is told, keeps its shape, and shows what is behind its holes', () => {
  assert.deepEqual(drawn({}), ['1122', '1122', '..33', '..33']);
  assert.deepEqual(drawn({ height: 2 }), ['12..', '.3..', '....', '....']);
  assert.deepEqual(drawn({ width: 4, height: 2 }), ['1122', '..33', '....', '....']);
  assert.deepEqual(drawn({ mirrored: true }), ['2211', '2211', '33..', '33..']);
});

test('images draw at the supplied coordinates at native pixel size by default', () => {
  const screen = surface({ width: 4, height: 3 });
  const bar = picture('12');

  screen.draw(0, 0, bar);
  screen.draw(50, 0, bar);
  screen.draw(0, 100 / 3, bar, { mirrored: true });
  assert.deepEqual(rowsOf(screen), ['1212', '21..', '....']);
});

test('one dimension preserves the image proportions even when the view scales each axis differently', () => {
  const screen = surface({ width: 8, height: 4 });
  const bar = picture('12');

  screen.draw(0, 0, bar, { width: 50 });
  screen.draw(50, 0, bar, { height: 50 });
  assert.deepEqual(rowsOf(screen), ['11221122', '11221122', '........', '........']);
});

test('what leaves the view is cut off', () => {
  assert.deepEqual(drawn({ left: -1, top: -1 }), ['122.', '.33.', '.33.', '....']);
  assert.deepEqual(drawn({ left: 3, top: 3 }), ['....', '....', '....', '...1']);
  assert.deepEqual(drawn({ left: 40 }), ['....', '....', '....', '....']);
});

test('every pixel shows the source pixel under it, enlarged, reduced, mirrored, clipped or inked', () => {
  let seed = 7;
  const random = (limit) => {
    seed = (seed * 48271) % 2147483647;

    return seed % limit;
  };

  for (let round = 0; round < 400; round++) {
    const width = 1 + random(9);
    const height = 1 + random(5);
    const holes = random(4);
    const source = image({
      width,
      height,
      pixels: Uint32Array.from({ length: width * height }, () =>
        random(4) < holes ? SCREEN_COLORS.Transparent : colorOf(1 + random(0xffffff)),
      ),
      solid: holes === 0,
    });
    const screen = { width: 160, height: 24 };
    const place = { left: random(180) - 40, top: random(40) - 12 };
    const size = { width: 1 + random(150), height: 1 + random(30) };
    const mirrored = random(2) === 1;
    const ink = random(3) === 0 ? RGB[2] : undefined;
    const view = inPixels(screen.width, screen.height);
    const expected = new Uint32Array(screen.width * screen.height).fill(colorOf(0));

    for (let y = Math.max(0, place.top); y < Math.min(24, place.top + size.height); y++) {
      for (let x = Math.max(0, place.left); x < Math.min(160, place.left + size.width); x++) {
        const along =
          mirrored && ink === undefined ? place.left + size.width - 1 - x : x - place.left;
        const pixel =
          source.pixels[
            Math.floor(((y - place.top) * height) / size.height) * width +
              Math.floor((along * width) / size.width)
          ];

        if (pixel !== SCREEN_COLORS.Transparent) {
          expected[y * screen.width + x] = ink === undefined ? pixel : colorOf(ink);
        }
      }
    }

    if (ink === undefined) {
      view.draw(place.left, place.top, source, { ...size, mirrored });
    } else {
      view.draw(place.left, place.top, { print: () => source }, 'A', { ...size, color: ink });
    }

    assert.deepEqual(view.pixels, expected, `round ${String(round)}`);
  }
});

test('a solid picture is the same picture at every size and place it is drawn again', () => {
  const plain = picture('1237', '7123', '3712');
  const solid = image({ ...plain, solid: true });
  const kept = inPixels(64, 12);

  for (let round = 0; round < 60; round++) {
    const fresh = inPixels(64, 12);
    const size = { width: 60 + ((round * 7) % 53), height: 1 + ((round * 5) % 17) };

    for (const [screen, source] of [
      [kept, solid],
      [fresh, plain],
    ]) {
      screen.fill(RGB[2]);
      screen.draw((round % 9) - 8, (round % 5) - 2, source, size);
      screen.draw(20, 0, source, { width: 23, height: 9 });
    }

    assert.deepEqual(kept.pixels, fresh.pixels, `round ${String(round)}`);
  }
});

test('a picture with holes cannot call itself solid', () => {
  const { width, height, pixels } = sprite;

  assert.throws(() => image({ width, height, pixels, solid: true }), /transparent/);
});

test('a picture whose pixels change between draws shows its new holes', () => {
  const screen = inPixels(4, 2);
  const live = picture('12');

  screen.draw(0, 0, live, { width: 4, height: 2 });
  assert.deepEqual(rowsOf(screen), ['1122', '1122']);
  live.pixels[0] = SCREEN_COLORS.Transparent;
  screen.fill(RGB[3]);
  screen.draw(0, 0, live, { width: 4, height: 2 });
  assert.deepEqual(rowsOf(screen), ['3322', '3322']);
});

test('a clipped view and its parent share one image and draw in call order', () => {
  const screen = surface({ width: 4, height: 2 });
  const front = screen.view(
    { left: 0, top: 0, width: 1, height: 1 },
    { left: 50, top: 50, width: 50, height: 50 },
  );

  assert.equal(front.pixels, screen.pixels);
  assert.equal(front.width, screen.width);
  assert.equal(front.height, screen.height);
  screen.fill(RGB[1]);
  front.fill(RGB[2]);
  assert.deepEqual(rowsOf(screen), ['1111', '1122']);
  screen.fill(RGB[1]);
  assert.deepEqual(rowsOf(front), ['1111', '1111']);
});

test('the screen and its views expose the same live RGBA bytes', () => {
  const screen = surface({ width: 2, height: 1 });
  const right = screen.view(
    { left: 0, top: 0, width: 1, height: 1 },
    { left: 50, top: 0, width: 50, height: 100 },
  );
  const bytes = right.rgbaBytes();

  assert.equal(bytes.buffer, screen.pixels.buffer);
  right.fill(0x123456);
  assert.deepEqual([...bytes], [0, 0, 0, 255, 18, 52, 86, 255]);
});

test('a surface can draw its own image across overlapping pixels', () => {
  const screen = inPixels(4, 1);

  screen.draw(0, 0, picture('1237'));
  screen.draw(1, 0, screen);
  assert.deepEqual(rowsOf(screen), ['1123']);
});

test('moving the view scrolls the image and drawing again gives the same pixels', () => {
  const screen = surface({ width: 4, height: 1 });

  function draw(left) {
    const view = screen.view({ left, top: 0, width: 4, height: 1 });

    view.fill(RGB[3]);
    view.draw(2, 0, picture('12'), { height: 1 });

    return rowsOf(screen);
  }

  assert.deepEqual(draw(0), ['3312']);
  assert.deepEqual(draw(0), ['3312']);
  assert.deepEqual(draw(1), ['3123']);
});

const font = {
  print: (text) => (text === '0 0' ? picture('100010', '010001') : picture('10', '01')),
};

function written(text, { x = 0, ...style } = {}) {
  const screen = inPixels(6, 2);

  screen.draw(x, 0, font, text, style);

  return rowsOf(screen);
}

test('text draws at the supplied coordinates and leaves the existing background visible by default', () => {
  const screen = surface({ width: 4, height: 3 });

  screen.fill(RGB[3]);
  screen.draw(0, 0, font, 'A');
  assert.deepEqual(rowsOf(screen), ['7333', '3733', '3333']);
  screen.draw(50, 0, font, 'A', { color: RGB[1] });
  assert.deepEqual(rowsOf(screen), ['7313', '3731', '3333']);
});

test('text and images use the same sizing rules for partial options', () => {
  for (const options of [{}, { width: 50 }, { height: 50 }, { width: 75, height: 25 }]) {
    const screen = surface({ width: 8, height: 4 });
    const expected = surface(screen);

    screen.draw(0, 25, font, 'A', { color: RGB[1], ...options });
    expected.draw(0, 25, font.print('A'), options);
    assert.deepEqual(screen.pixels, expected.pixels);
  }
});

test('text begins at its place, is centred on it or ends at it, over its background if it has one', () => {
  assert.deepEqual(written('0 0'), ['7...7.', '.7...7']);
  assert.deepEqual(written('0 0', { background: RGB[3] }), ['733373', '373337']);
  assert.deepEqual(written('0', { x: 6, align: 'right' }), ['....7.', '.....7']);
  assert.deepEqual(written('0', { x: 3, align: 'centre' }), ['..7...', '...7..']);
  assert.deepEqual(written(''), ['......', '......']);
});

test('the game is the same picture at twice the pixels: nothing that is drawn knows how many there are', async () => {
  const game = createGame(STAND_IN_DISPLAY);

  game.hud.reset();
  game.startSession(game.newGame());
  showPanorama(game, SHIPPED_PICTURES.get('pizza-block'));
  game.playfield.camera.worldColumn = 52;
  game.playfield.camera.requestShake();
  await game.playfield.camera.shake(async () => {
    Object.assign(game.playfield.units.player, { x: 100, y: 180, role: 'player' });

    const small = game.drawFrame();
    const large = surface({ width: small.width * 2, height: small.height * 2 });

    assert.equal(small, game.screen);
    assert.equal(game.drawFrame(large), large);
    assert.ok(new Set(small.pixels).size > 50, 'there is something to see');
    assert.deepEqual(
      Uint32Array.from(
        small.pixels,
        (_, at) =>
          large.pixels[Math.floor(at / small.width) * 2 * large.width + (at % small.width) * 2],
      ),
      small.pixels,
    );
  });
});

test('a viewport change reprojects the same world into a new buffer without moving the camera', () => {
  const renderer = { resolution: { width: 320, height: 200 }, render() {} };
  const game = createGame({ ...STAND_IN_DISPLAY, renderer });
  const { camera } = game.playfield;

  showPanorama(game, SHIPPED_PICTURES.get('pizza-block'));
  camera.worldColumn = 52;
  const before = game.drawFrame();
  const original = before.pixels.slice();

  renderer.resolution = { width: 640, height: 600 };
  assert.equal(game.screen, before);
  const after = game.drawFrame();

  assert.equal(after, game.screen);
  assert.equal(camera.worldColumn, 52);
  assert.equal(after.width, 640);
  assert.equal(after.height, 600);
  assert.deepEqual(before.pixels, original);
  assert.deepEqual(
    original.map(
      (_, at) =>
        after.pixels[Math.floor(at / before.width) * 3 * after.width + (at % before.width) * 2],
    ),
    original,
  );
  assert.equal(game.drawFrame(), after);
  renderer.resolution = { width: -1, height: 1 };
  assert.throws(() => game.drawFrame(), RangeError);
  assert.equal(game.screen, after);
});

test('views can move between draws without reallocating the screen', () => {
  const screen = surface({ width: 4, height: 1 });
  const pixels = screen.pixels;
  const area = { left: 0, top: 0, width: 100, height: 100 };
  const frame = { left: 0, top: 0, width: 50, height: 100 };

  for (const [left, expected] of [
    [0, '1122'],
    [50, '2211'],
  ]) {
    screen.fill(RGB[2]);
    frame.left = left;
    screen.view(area, frame).fill(RGB[1]);
    assert.equal(screen.pixels, pixels);
    assert.deepEqual(rowsOf(screen), [expected]);
  }
});

test('a frame outside the screen clips its fill and mirrored sprite without spilling onto another row', () => {
  function draw(left) {
    const screen = surface({ width: 4, height: 2 });
    const area = { left: 0, top: 0, width: 100, height: 100 };
    const view = screen.view(area, { left, top: 0, width: 100, height: 50 });

    view.fill(RGB[7]);
    view.draw(0, 0, picture('1230'), { width: 100, height: 100, mirrored: true });

    return rowsOf(screen);
  }

  assert.deepEqual(draw(-25), ['321.', '....']);
  assert.deepEqual(draw(50), ['..73', '....']);
});

test('invalid screen dimensions and truncated picture buffers fail before drawing', () => {
  for (const width of [0, -1, 0.5, NaN, Infinity]) {
    assert.throws(() => surface({ width, height: 1 }), RangeError);
  }

  const truncated = { ...picture('12'), width: 3 };

  const screen = surface({ width: 3, height: 1 });

  assert.throws(() => screen.draw(0, 0, truncated, { height: 100 }), /dimensions/);
});

test('the camera moves on a shake and draws the full panorama once in both positions', async () => {
  const game = createGame(STAND_IN_DISPLAY);
  const { camera } = game.playfield;
  const pictures = [];
  const surface = {
    view({ top }) {
      return {
        fill() {},
        draw: (x, y, _source, { height }) => pictures.push({ top, x, y, height }),
      };
    },
  };

  showPanorama(game, SHIPPED_PICTURES.get('pizza-block'));
  camera.worldColumn = 52;
  game.playfield.draw(surface);
  assert.deepEqual(pictures, [{ top: 0, x: 0, y: 0, height: 200 }]);
  pictures.length = 0;
  camera.requestShake();
  await camera.shake(async () => {
    game.playfield.draw(surface);
    assert.deepEqual(pictures, [{ top: -4, x: 0, y: 0, height: 200 }]);
  });
});

test('the surface checks view and frame coordinates before drawing', () => {
  const screen = surface({ width: 3, height: 2 });
  const area = { left: 0, top: 0, width: 3, height: 2 };

  assert.throws(() => screen.view({ ...area, width: 0 }), /positive/);
  assert.throws(() => screen.view(area, { ...area, top: Infinity }), /finite/);
  assert.throws(() => screen.view(area, { ...area, width: -1 }), /positive/);
});

test('a frame rounded to zero pixels leaves the screen unchanged', () => {
  const screen = surface({ width: 2, height: 1 });
  const area = { left: 0, top: 0, width: 1, height: 1 };
  const view = screen.view(area, area);

  view.fill(RGB[1]);
  view.draw(0, 0, sprite);
  view.draw(0, 0, font, 'A', { height: 1, color: RGB[1] });
  assert.deepEqual(rowsOf(screen), ['..']);
});

test('draw requires two finite coordinates followed by an image or a font and text', () => {
  const screen = inPixels(4, 2);

  assert.throws(() => screen.draw(sprite), TypeError);
  assert.throws(() => screen.draw(0, sprite), TypeError);
  assert.throws(() => screen.draw(undefined, 0, font, 'A'), TypeError);
  assert.throws(() => screen.draw(0, undefined, sprite), TypeError);
  assert.throws(() => screen.draw(NaN, 0, sprite), RangeError);
  assert.throws(() => screen.draw(0, Infinity, font, 'A'), RangeError);
  assert.throws(() => screen.draw(0, 0, 'A', font), TypeError);
  assert.throws(() => screen.draw(0, 0, font), TypeError);
  assert.throws(() => screen.draw(0, 0, sprite, 'A'), TypeError);
  assert.throws(() => screen.draw(0, 0, sprite, null), TypeError);
  assert.throws(() => screen.draw(0, 0, font, 'A', []), TypeError);
  assert.throws(() => screen.draw(0, 0, font, 'A', 1), TypeError);
  assert.deepEqual(rowsOf(screen), ['....', '....']);
});

test('invalid surface inputs fail before drawing ink or a background', () => {
  const style = { height: 2, color: RGB[1], background: RGB[2] };
  const surface = inPixels(4, 2);
  const place = { left: 0, top: 0, height: 2 };

  assert.throws(() => surface.fill(RGB[1], { ...place, width: -1 }), RangeError);
  assert.throws(() => surface.draw(0, 0, { ...sprite, rgbaBytes: null }), /rgbaBytes/);
  assert.throws(() => surface.draw('0', 0, sprite), TypeError);
  assert.throws(() => surface.draw(0, 0, sprite, { mirrored: 1 }), TypeError);
  assert.throws(() => surface.draw(0, 0, sprite, { width: NaN }), RangeError);
  assert.throws(() => surface.draw(0, 0, sprite, { width: 0 }), RangeError);
  assert.throws(() => surface.draw(0, 0, sprite, { height: -1 }), RangeError);
  assert.throws(() => surface.draw(0, 0, font, 42, style), TypeError);
  assert.throws(() => surface.draw(0, 0, null, 'A', style), TypeError);
  assert.throws(
    () => surface.draw(0, 0, font, 'A', { ...style, align: 'constructor' }),
    RangeError,
  );
  assert.throws(() => surface.draw(0, 0, font, 'A', { ...style, color: -1 }), RangeError);
  assert.throws(() => surface.draw(0, 0, font, 'A', { ...style, width: 0 }), RangeError);
  assert.throws(
    () => surface.draw(0, 0, { print: () => ({ ...sprite, width: 9 }) }, 'A', style),
    /pixels/,
  );

  // Empty fills are valid when a scrolling street reaches the edge.
  surface.fill(RGB[1], { ...place, width: 0 });

  assert.deepEqual(rowsOf(surface), ['....', '....']);
});
