import type { Picture } from '../rendering/index.js';
import { STREET_HEIGHT } from './camera.js';

/** The picture's filename without the extension identifies its replacement in a replay. */
export interface PanoramaPicture extends Picture {
  readonly name: string;
}

/** How long the street a picture shows is, in world units: the picture is as tall as the street. */
export function panoramaUnits({ width, height }: PanoramaPicture): number {
  return (width * STREET_HEIGHT) / height;
}
