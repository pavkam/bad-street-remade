// The game's artwork as it ships, and picture files as the game holds them.
import { image } from '../../dist/rendering/index.js';
import { readFileSync } from 'node:fs';
import { hud } from '../../dist/hud/hud.js';
import { drawnBy } from './recording-surface.mjs';
import { colorOf, SCREEN_COLORS } from '../../dist/rendering/color.js';
import artwork from '../../dist/compiled-artwork.js';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

/** The game's artwork, as it ships. */
export function loadRuntimeArtwork() {
  return artwork;
}

/** A picture file under assets/graphics: a sprite as the game holds it, another picture as the build decodes it. */
export function bitmapFile(file) {
  const path = `assets/graphics/${file.replace(/\.png$/, '')}.png`;

  return file.startsWith('sprites/')
    ? fileBitmap(path)
    : decodeIndexedPng(readFileSync(path), file);
}

/** Compute the expected pixels from the file independently of the build adapter. */
export function fileBitmap(path) {
  const { width, height, pixels, palette, transparent } = decodeIndexedPng(
    readFileSync(path),
    path,
  );

  return image({
    width,
    height,
    pixels: Uint32Array.from(pixels, (index) =>
      index === transparent ? SCREEN_COLORS.Transparent : colorOf(palette[index]),
    ),
  });
}

/** One life and a partly depleted bar exercise every picture the HUD imports. */
export function hudPictures() {
  const panel = hud({
    font: {
      print() {
        throw new Error('HUD picture discovery should not print text');
      },
    },
  });

  panel.showPlayer('first', { lives: 1 });
  panel.showStamina(5, { state: { health: 5 } });

  return new Map(
    drawnBy(panel)
      .filter(({ picture }) => picture)
      .map(({ picture }) => [picture.name, picture]),
  );
}
