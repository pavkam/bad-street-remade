import { bitmapOf } from '../artwork/pictures.js';
import type { Picture } from '../rendering/index.js';
import { STREET_HEIGHT } from './camera.js';

/**
 * A street picture as its file is imported (`import streetPicture from '.../street-1.png'`): its name
 * (the file's), size, the number of each pixel row by row and the colour (0xRRGGBB) of each number.
 */
export interface PanoramaPicture {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8Array;
  readonly colours: readonly number[];
}

const drawn = new WeakMap<PanoramaPicture, Picture>();

/** A street's scenery as one wide picture, shared by every street that draws it. */
export function panoramaOf(picture: PanoramaPicture): Picture {
  let panorama = drawn.get(picture);

  if (!panorama) {
    const { width, height, pixels, colours } = picture;

    panorama = bitmapOf(width, height, pixels, colours);
    drawn.set(picture, panorama);
  }

  return panorama;
}

/** How long the street a picture shows is, in world units: the picture is as tall as the street. */
export function panoramaUnits({ width, height }: PanoramaPicture): number {
  return (width * STREET_HEIGHT) / height;
}
