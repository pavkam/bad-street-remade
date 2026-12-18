import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';
import { colorOf, SCREEN_COLORS } from '../dist/rendering/color.js';
import { compositor } from '../dist/rendering/compositor.js';
import { SHIPPED_PICTURES } from './adapters/shipped-panoramas.mjs';
import { STAND_IN_DISPLAY } from './adapters/stand-in-artwork.mjs';

// A few colors by a digit, so that a picture reads as rows of digits; 0 is a hole, . the black it starts as.
const RGB = { 1: 0xaa0000, 2: 0x00aa00, 3: 0x0000aa, 7: 0xffff55 };
const pixelOf = (digit) => (digit === '0' ? SCREEN_COLORS.Transparent : colorOf(RGB[digit]));
const picture = (...rows) => ({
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

/** What layers look like on a screen of so many pixels. */
const composed = ([width, height], ...layers) =>
  rowsOf(compositor({ width, height }, layers).compose());

// A world as large as the screen has pixels, so that a place is the pixel it falls on.
const inPixels = (width, height, draw) => ({ view: { left: 0, top: 0, width, height }, draw });

const sprite = picture('12', '03');
const drawn = (place) =>
  composed(
    [4, 4],
    inPixels(4, 4, (surface) => surface.picture(sprite, { left: 0, top: 0, height: 4, ...place })),
  );

test('a picture is as large as it is told, keeps its shape, and shows what is behind its holes', () => {
  assert.deepEqual(drawn({}), ['1122', '1122', '..33', '..33']);
  assert.deepEqual(drawn({ height: 2 }), ['12..', '.3..', '....', '....']);
  assert.deepEqual(drawn({ width: 4, height: 2 }), ['1122', '..33', '....', '....']);
  assert.deepEqual(drawn({ mirrored: true }), ['2211', '2211', '33..', '33..']);
});

test('what leaves the view is cut off', () => {
  assert.deepEqual(drawn({ left: -1, top: -1 }), ['122.', '.33.', '.33.', '....']);
  assert.deepEqual(drawn({ left: 3, top: 3 }), ['....', '....', '....', '...1']);
  assert.deepEqual(drawn({ left: 40 }), ['....', '....', '....', '....']);
});

test('later layers cover earlier ones, each inside its own part of the screen', () => {
  const back = { draw: (surface) => surface.fill(RGB[1]) };
  const front = {
    frame: { left: 50, top: 50, width: 50, height: 50 },
    draw: (surface) => surface.fill(RGB[2]),
  };

  assert.deepEqual(composed([4, 2], back, front), ['1111', '1122']);
  assert.deepEqual(composed([4, 2], front, back), ['1111', '1111']);
});

test('moving the view scrolls the layer, and drawing again gives the same picture', () => {
  const view = { left: 0, top: 0, width: 4, height: 1 };
  const layer = {
    view,
    draw(surface) {
      surface.fill(RGB[3]);
      surface.picture(picture('12'), { left: 2, top: 0, height: 1 });
    },
  };
  const screen = compositor({ width: 4, height: 1 }, [layer]);

  assert.deepEqual(rowsOf(screen.compose()), ['3312']);
  assert.deepEqual(rowsOf(screen.compose()), ['3312']);
  layer.view = { ...view, left: 1 };
  assert.deepEqual(rowsOf(screen.compose()), ['3123']);
});

const font = {
  print: (text) => (text === '0 0' ? picture('100010', '010001') : picture('10', '01')),
};
const written = (text, style) =>
  composed(
    [6, 2],
    inPixels(6, 2, (surface) =>
      surface.text(text, font, { x: 0, top: 0, height: 2, color: RGB[7], ...style }),
    ),
  );

test('text begins at its place, is centred on it or ends at it, over its background if it has one', () => {
  assert.deepEqual(written('0 0'), ['7...7.', '.7...7']);
  assert.deepEqual(written('0 0', { background: RGB[3] }), ['733373', '373337']);
  assert.deepEqual(written('0', { x: 6, align: 'right' }), ['....7.', '.....7']);
  assert.deepEqual(written('0', { x: 3, align: 'centre' }), ['..7...', '...7..']);
  assert.deepEqual(written(''), ['......', '......']);
});

test('past its end a street shows the scenery 230 columns earlier', () => {
  const COLUMN = 8;
  const columns = 240;
  const colorAt = (column) => colorOf(0x000100 + column);
  const game = createGame(STAND_IN_DISPLAY);
  const { camera, scenery, screen } = game;

  scenery.enter(SHIPPED_PICTURES.get('street-1'), 0);
  scenery.entry = {
    firstColumn: 0,
    panorama: {
      width: columns * COLUMN,
      height: 168,
      pixels: Uint32Array.from({ length: columns * COLUMN * 168 }, (_, at) =>
        colorAt(Math.floor((at % (columns * COLUMN)) / COLUMN)),
      ),
    },
  };
  camera.worldColumn = columns + 1;

  const { pixels, width } = screen.compose();
  const line = pixels.subarray(100 * width, 101 * width);

  // The camera's column is the one past the right edge: the last column on the screen is column 240.
  assert.equal(line[width - COLUMN - 1], colorAt(columns - 1));
  assert.equal(line[width - COLUMN], colorAt(10));
  assert.equal(line[width - 1], colorAt(10));
});

test('the game is the same picture at twice the pixels: nothing that is drawn knows how many there are', async () => {
  const game = createGame(STAND_IN_DISPLAY);

  game.hud.reset();
  game.startSession(game.newGame(2));
  game.scenery.enter(SHIPPED_PICTURES.get('street-1'), 0);
  game.camera.worldColumn = 52;
  game.camera.shaken = true;
  game.screenText.show([{ x: 50, top: 40, text: 'STAGE 1', align: 'centre' }]);
  Object.assign(game.slots.player, { x: 100, y: 180, role: 'player' });

  const { picture: small, layers } = game.screen;

  game.screen.compose();
  const large = compositor({ width: small.width * 2, height: small.height * 2 }, layers).compose();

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

test('the compositor reuses its picture and reads the frame and view at each draw', () => {
  const layer = {
    frame: { left: 0, top: 0, width: 50, height: 100 },
    draw: (surface) => surface.fill(RGB[1]),
  };
  const { picture: output, compose } = compositor({ width: 4, height: 1 }, [
    { draw: (surface) => surface.fill(RGB[2]) },
    layer,
  ]);

  assert.equal(compose(), output);
  assert.deepEqual(rowsOf(output), ['1122']);
  layer.frame.left = 50;
  assert.equal(compose(), output);
  assert.deepEqual(rowsOf(output), ['2211']);
});

test('a frame outside the screen clips its fill and mirrored sprite without spilling onto another row', () => {
  const layer = {
    frame: { left: -25, top: 0, width: 100, height: 50 },
    draw(surface) {
      surface.fill(RGB[7]);
      surface.picture(picture('1230'), {
        left: 0,
        top: 0,
        width: 100,
        height: 100,
        mirrored: true,
      });
    },
  };

  assert.deepEqual(composed([4, 2], layer), ['321.', '....']);
  layer.frame.left = 50;
  assert.deepEqual(composed([4, 2], layer), ['..73', '....']);
});

test('invalid screen dimensions and truncated picture buffers fail before drawing', () => {
  for (const width of [0, -1, 0.5, NaN, Infinity]) {
    assert.throws(() => compositor({ width, height: 1 }, []), RangeError);
  }

  const truncated = { ...picture('12'), width: 3 };

  assert.throws(
    () =>
      composed([3, 1], {
        draw: (surface) => surface.picture(truncated, { left: 0, top: 0, height: 100 }),
      }),
    /dimensions/,
  );
});

test('ordinary street frames draw the panorama once and shakes also fill the exposed strip', () => {
  const { camera, scenery } = createGame(STAND_IN_DISPLAY);
  const pictures = [];
  const surface = { fill() {}, picture: (_, place) => pictures.push(place.top) };

  scenery.enter(SHIPPED_PICTURES.get('street-1'), 0);
  camera.worldColumn = 52;
  scenery.draw(surface);
  assert.deepEqual(pictures, [0]);
  pictures.length = 0;
  camera.shaken = true;
  scenery.draw(surface);
  assert.deepEqual(pictures, [camera.view.top, 0]);
});

test('layers need a draw method and a valid view each time they are drawn', () => {
  const size = { width: 3, height: 2 };

  assert.throws(() => compositor(size, {}), TypeError);
  assert.throws(() => compositor(size, [{}]), /draw/);
  const layer = inPixels(3, 2, (surface) => surface.fill(RGB[1]));
  const screen = compositor(size, [layer]);

  screen.compose();
  layer.view.width = 0;
  assert.throws(screen.compose, /positive/);
  layer.view.width = 3;
  layer.frame = { ...layer.view, top: Infinity };
  assert.throws(screen.compose, /finite/);
});

test('invalid surface inputs fail before drawing ink or a background', () => {
  const style = { x: 0, top: 0, height: 2, color: RGB[1], background: RGB[2] };
  const layer = inPixels(4, 2, (surface) => {
    const place = { left: 0, top: 0, height: 2 };

    assert.throws(() => surface.fill(RGB[1], { ...place, width: -1 }), RangeError);
    assert.throws(() => surface.picture(sprite, { ...place, left: '0' }), TypeError);
    assert.throws(() => surface.picture(sprite, { ...place, mirrored: 1 }), TypeError);
    assert.throws(() => surface.picture(sprite, { ...place, width: NaN }), RangeError);
    assert.throws(() => surface.text(42, font, style), TypeError);
    assert.throws(() => surface.text('A', null, style), TypeError);
    assert.throws(() => surface.text('A', font, { ...style, align: 'constructor' }), RangeError);
    assert.throws(() => surface.text('A', font, { ...style, color: -1 }), RangeError);
    assert.throws(() => surface.text('A', font, { ...style, width: 0 }), RangeError);
    assert.throws(
      () => surface.text('A', { print: () => ({ ...sprite, width: 9 }) }, style),
      /pixels/,
    );

    // Empty fills are valid when a scrolling street reaches the edge.
    surface.fill(RGB[1], { ...place, width: 0 });
  });

  assert.deepEqual(composed([4, 2], layer), ['....', '....']);
});
