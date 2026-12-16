import { Panorama } from '../../dist/game/rendering/panorama.js';
import { BUNDLED_ARTWORK } from '../../dist/resources.js';

// Artwork for the tests of the drawing: every shipped picture's name and size, with pixels made up here.
// A repaint of the game's pictures therefore leaves those tests alone. Neighbouring pixels differ, so a
// picture drawn one pixel off, mirrored, behind another or cut elsewhere changes what is shown.
const TRANSPARENT = 255;

/** Numbers from 0 to 254 that depend only on `name`, one after another. */
function colours(name) {
  let state = 0x81_1c9dc5;

  for (const character of name) {
    state = Math.imul(state ^ character.codePointAt(0), 0x0100_0193) >>> 0;
  }

  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;

    return (state >>> 16) % TRANSPARENT;
  };
}

function standIn(name, { width, height }, pixelOf = (colour) => colour) {
  const next = colours(name);

  return {
    width,
    height,
    pixels: Uint8Array.from({ length: width * height }, () => pixelOf(next())),
  };
}

const standIns = (family, pictures, pixelOf) =>
  new Map(
    [...pictures].map(([name, picture]) => [name, standIn(`${family}/${name}`, picture, pixelOf)]),
  );

function panoramaStandIns([name, { opening, patched }]) {
  const { width, height, pixels } = standIn(`street/${name}`, opening);

  return [
    name,
    {
      opening: new Panorama(width, height, pixels),
      patched: new Map(
        [...patched].map(([entry, { patch }]) => [
          entry,
          new Panorama(width, height, pixels, {
            x: patch.x,
            y: patch.y,
            ...standIn(`street/${name}/${entry}`, patch),
          }),
        ]),
      ),
    },
  ];
}

export const STAND_IN_ARTWORK = {
  // A glyph's pixel is set or not.
  glyphs: BUNDLED_ARTWORK.glyphs.map((glyph, code) =>
    standIn(`glyph/${code}`, glyph, (colour) => colour % 2),
  ),
  splash: standIn('splash', BUNDLED_ARTWORK.splash),
  title: standIn('title', BUNDLED_ARTWORK.title),
  // About a quarter of a sprite shows what is behind it.
  sprites: standIns('sprite', BUNDLED_ARTWORK.sprites, (colour) =>
    colour % 4 === 0 ? TRANSPARENT : colour,
  ),
  hud: standIns('hud', BUNDLED_ARTWORK.hud),
  panoramas: new Map([...BUNDLED_ARTWORK.panoramas].map(panoramaStandIns)),
};
