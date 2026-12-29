import { image } from '../../dist/rendering/index.js';
import { hudPictures } from './artwork.mjs';
import { SHIPPED_PICTURES } from './shipped-panoramas.mjs';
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
 * The color of a made-up number: numbers 0 to 15 are the colors the game itself paints with, the
 * others and the second light red (8) one color each that nothing else has.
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

/** The made-up numbers of a picture drawn with stand-ins (255 is transparent). */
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

/** Text as made-up ink: each character has a pattern of its own in a cell of eight by eight. */
function standInFont(text) {
  const width = text.length * 8;
  const pixels = new Uint32Array(width * 8);

  for (const [column, character] of [...text].entries()) {
    const ink = standIn(`glyph/${character}`, { width: 8, height: 8 }, (color) =>
      color % 2 === 0 ? TRANSPARENT : 1,
    );

    for (let row = 0; row < 8; row++) {
      pixels.set(ink.pixels.subarray(row * 8, row * 8 + 8), row * width + column * 8);
    }
  }

  return image({ width, height: 8, pixels });
}

const hud = standIns('hud', hudPictures());

// The panel's ground is one plain color, so the tests can tell what stands on it.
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
  keys: standIn('keys', shippedArtwork.keys),
  scores: standIn('scores', shippedArtwork.scores),
  won: standIn('won', shippedArtwork.won),
  // About a quarter of a sprite shows what is behind it.
  sprites: standIns('sprite', shippedArtwork.sprites, (color) =>
    color % 4 === 0 ? TRANSPARENT : color,
  ),
  hud,
  panoramas: standIns('street', SHIPPED_PICTURES),
};

export const STAND_IN_DISPLAY = { artwork, font: { print: standInFont } };
