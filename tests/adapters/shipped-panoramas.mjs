// The street pictures the shipped streets draw (the streets import them), as the game draws them, by name.
import { SHIPPED_STREETS } from '../../dist/streets/shipped-streets.js';
import { panoramaOf } from '../../dist/rendering/panorama.js';

const pictures = SHIPPED_STREETS.flatMap((street) => [
  street.panorama,
  ...street.checkpoints.flatMap(({ panorama }) => (panorama ? [panorama] : [])),
]);

/** The street pictures the shipped streets import, by name. */
export const SHIPPED_PICTURES = new Map(pictures.map((picture) => [picture.name, picture]));

export const SHIPPED_PANORAMAS = new Map(
  [...SHIPPED_PICTURES].map(([name, picture]) => [name, panoramaOf(picture)]),
);
