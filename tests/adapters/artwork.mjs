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

export const MUGSHOT_ROLES = [
  'thug',
  'granny',
  'shorty',
  'bruiser',
  'dribbler',
  'biker',
  'black-belt',
  'gorilla',
  'bulldog',
  'businessman',
  'old-man',
  'cat',
  'cat-lady',
  'pimp',
  'street-girl',
];

// Exercise idle poses and a hit on both sides to discover the HUD's imported pictures.
export function hudPictures() {
  const panel = hud({
    font: {
      print() {
        throw new Error('HUD picture discovery should not print text');
      },
    },
  });
  const pictures = new Map();
  const opponent = { state: { health: 5 } };

  function capture() {
    for (const { picture } of drawnBy(panel)) {
      if (picture) {
        pictures.set(picture.name, picture);
      }
    }
  }

  panel.reset();
  panel.showPlayer({ lives: 1 });
  panel.showLeader({ name: 'ABC', score: 100 });
  panel.showStamina(5, opponent);

  for (let frame = 0; frame < 60; frame++) {
    panel.showTime(100, 'running');
    capture();
  }

  opponent.state.health--;
  panel.showStamina(4, opponent);

  // The loose teeth tumble through all their drawings.
  for (let frame = 0; frame < 14; frame++) {
    capture();
    panel.showTime(100, 'running');
  }

  // Every opponent brings a portrait of its own, at rest, in its gag and dazed.
  for (const role of MUGSHOT_ROLES) {
    const foe = { state: { role, health: 5 } };

    panel.showStamina(5, foe);

    for (let frame = 0; frame < 60; frame++) {
      panel.showTime(100, 'running');
      capture();
    }

    foe.state.health--;
    panel.showStamina(5, foe);
    capture();
  }

  return pictures;
}
