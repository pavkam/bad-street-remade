import { recordedPicture } from './recorded/sprites.mjs';
import { image } from '../../dist/rendering/index.js';
import { hudPictures } from './artwork.mjs';
import { layoutPictures, withDuskNames } from './street-layouts.mjs';
import { colorOf, SCREEN_COLORS } from '../../dist/rendering/color.js';
import { PALETTE } from './palette-numbers.mjs';
import shippedArtwork from '../../dist/compiled-artwork.js';

// Artwork for the tests of the drawing: every shipped picture's name and size, with pixels made up here.
// A repaint of the game's pictures therefore leaves those tests alone. Neighbouring pixels differ, so a
// picture drawn one pixel off, mirrored, behind another or cut elsewhere changes what is shown.
const TRANSPARENT = 255;

/** Numbers from 0 to 254 that depend only on `name`, one after another. */
function colors(name) {
  let state = 0x81_1c9dc5;

  for (const character of name) {
    state = Math.imul(state ^ character.codePointAt(0), 0x0100_0193) >>> 0;
  }

  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;

    return (state >>> 16) % TRANSPARENT;
  };
}

/**
 * The color of a made-up number: numbers 0 to 15 are the game's colors, as the numbers the game's
 * code paints with were before pictures held colors (so blue 6 meets the panel's ground as it did),
 * the others and the second light red (8) one color each that nothing else has.
 */
const SECOND_LIGHT_RED = 8;
const OWN_COLORS_FROM = 0x00_01_00;
const standInRgb = (number) =>
  number < PALETTE.length && number !== SECOND_LIGHT_RED
    ? PALETTE[number]
    : OWN_COLORS_FROM + number;
const NUMBER_OF = new Map(
  Array.from({ length: TRANSPARENT }, (_, number) => [colorOf(standInRgb(number)), number]),
);

/** The made-up numbers of a picture drawn with stand-ins (255 is transparent), as the pins hold them. */
export function standInNumbers(pixels) {
  return Uint8Array.from(pixels, (color) => {
    const number = color === SCREEN_COLORS.Transparent ? TRANSPARENT : NUMBER_OF.get(color);

    if (number === undefined) {
      throw new RangeError(`The color ${color.toString(16)} is no stand-in's`);
    }

    return number;
  });
}

function standIn(name, { width, height }, pixelOf = (color) => color) {
  const next = colors(name);

  return image({
    width,
    height,
    pixels: Uint32Array.from({ length: width * height }, () => {
      const number = pixelOf(next());

      return number === TRANSPARENT ? SCREEN_COLORS.Transparent : colorOf(standInRgb(number));
    }),
  });
}

const standIns = (family, pictures, pixelOf) =>
  new Map(
    [...pictures].map(([name, picture]) => [name, standIn(`${family}/${name}`, picture, pixelOf)]),
  );

/**
 * The street pictures, made up: each street's opening, and each restart point that looks different
 * as that opening with a made-up patch over the rectangle its layout redraws (so these pictures stay
 * what the pinned frames were taken with). `PanoramaClass` is the class an older build draws them with;
 * today a street's picture is a picture like any other.
 */
export function panoramaStandIns(PanoramaClass) {
  const panorama = (width, height, pixels) =>
    PanoramaClass ? new PanoramaClass(width, height, pixels) : image({ width, height, pixels });

  return withDuskNames(
    new Map(
      layoutPictures().flatMap(({ name, opening, patches }) => {
        const { width, height, pixels } = standIn(`street/${name}`, opening);

        return [
          [name, panorama(width, height, pixels)],
          ...patches.map(({ entry, x, y, width: w, height: h }) => {
            const patch = standIn(`street/${name}/${entry}`, { width: w, height: h });
            const composed = Uint32Array.from(pixels);

            for (let row = 0; row < h; row++) {
              composed.set(patch.pixels.subarray(row * w, (row + 1) * w), (y + row) * width + x);
            }

            return [`${name}-${entry}`, panorama(width, height, composed)];
          }),
        ];
      }),
    ),
  );
}

/**
 * The shipped sprites have twice the layout's pixels across and down (artScale 2): a stand-in is
 * made at the layout size, as the pins were taken, and doubled as the shipped pictures were.
 */
const halved = ({ width, height }) => ({ width: width / 2, height: height / 2 });

function doubled({ width, height, pixels }) {
  return image({
    width: width * 2,
    height: height * 2,
    pixels: Uint32Array.from(
      { length: width * height * 4 },
      (_, at) => pixels[Math.floor(at / (width * 4)) * width + Math.floor((at % (width * 2)) / 2)],
    ),
  });
}

// The drawing pins predate Canvas text. Use their original seeds for the fake ink.
function standInFont(text) {
  const width = text.length * 8;
  const pixels = new Uint32Array(width * 8);

  for (let column = 0; column < text.length; column++) {
    const character = text[column];
    const marks = {
      ' ': text[column - 1] === '©' ? 45 : 0,
      '×': 15,
      '?': 16,
      _: 17,
      '©': 44,
      '»': 46,
    };
    const seed = marks[character] ?? character.charCodeAt(0) - 47;
    const ink = standIn(`glyph/${seed}`, { width: 8, height: 8 }, (color) =>
      color % 2 === 0 ? TRANSPARENT : 1,
    );

    for (let row = 0; row < 8; row++) {
      pixels.set(ink.pixels.subarray(row * 8, row * 8 + 8), row * width + column * 8);
    }
  }

  return image({ width, height: 8, pixels });
}

const hud = standIns('hud', hudPictures());

// The recorded frames used a solid blue panel. Keep that test backdrop independent of repaints.
hud.set(
  'background',
  image({
    width: 1,
    height: 1,
    pixels: Uint32Array.of(colorOf(SCREEN_COLORS.ground)),
  }),
);

const artwork = {
  splash: standIn('splash', shippedArtwork.splash),
  title: standIn('title', shippedArtwork.title),
  menu: standIn('menu', shippedArtwork.menu),
  pause: standIn('pause', shippedArtwork.pause),
  scores: standIn('scores', shippedArtwork.scores),
  won: standIn('won', shippedArtwork.won),
  // About a quarter of a sprite shows what is behind it.
  sprites: new Map(
    [...shippedArtwork.sprites].map(([name, picture]) => [
      name,
      doubled(
        standIn(`sprite/${recordedPicture(name)}`, halved(picture), (color) =>
          color % 4 === 0 ? TRANSPARENT : color,
        ),
      ),
    ]),
  ),
  hud,
  panoramas: panoramaStandIns(),
};

export const STAND_IN_DISPLAY = { artwork, font: { print: standInFont } };
