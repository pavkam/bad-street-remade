import type { NamedImage } from '../rendering/index.js';
import { STREET_HEIGHT } from './camera.js';

/** How long the street a picture shows is, in world units: the picture is as tall as the street. */
export function panoramaUnits({ width, height }: NamedImage): number {
  return (width * STREET_HEIGHT) / height;
}
