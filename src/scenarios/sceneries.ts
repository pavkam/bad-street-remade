import type { StreetScenery } from '../game/streets/scenery.js';

/*
 * The five pictures of the original streets and the columns each shows. A street and the one five
 * places later share one (streets 1 and 6 draw the grey stoops, and so on); checkpoints are named as
 * the street's encounters name them.
 */

export const GREY_STOOPS = {
  panorama: 'grey-stoops',
  endColumn: 116,
  checkpoints: [
    { name: 'opening', firstColumn: 0 },
    { name: 'second-encounter', firstColumn: 40 },
  ],
} as const satisfies StreetScenery;

export const BRICK_ROWHOUSES = {
  panorama: 'brick-rowhouses',
  endColumn: 148,
  checkpoints: [
    { name: 'opening', firstColumn: 0 },
    { name: 'second-encounter', firstColumn: 62 },
  ],
} as const satisfies StreetScenery;

export const PARK_FENCE = {
  panorama: 'park-fence',
  endColumn: 174,
  checkpoints: [
    { name: 'opening', firstColumn: 0 },
    { name: 'second-encounter', firstColumn: 40 },
    { name: 'final-encounter', firstColumn: 100 },
  ],
} as const satisfies StreetScenery;

export const BRICK_SHOPFRONTS = {
  panorama: 'brick-shopfronts',
  endColumn: 236,
  checkpoints: [
    { name: 'opening', firstColumn: 0 },
    { name: 'second-encounter', firstColumn: 61 },
    { name: 'final-encounter', firstColumn: 154 },
  ],
} as const satisfies StreetScenery;

export const POSTER_WALLS = {
  panorama: 'poster-walls',
  endColumn: 233,
  checkpoints: [
    { name: 'opening', firstColumn: 0 },
    { name: 'second-encounter', firstColumn: 54 },
    // The last checkpoint's gate holds ten columns early.
    { name: 'final-encounter', firstColumn: 132, endColumn: 223 },
  ],
} as const satisfies StreetScenery;
