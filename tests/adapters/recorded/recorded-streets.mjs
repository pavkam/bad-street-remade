import { originalPictureOf } from '../original-artwork.mjs';
import { SHIPPED_PICTURES } from '../shipped-panoramas.mjs';

// The street definitions as they were recorded: the stage's enemy reach was a count of pixels, and
// is now a distance in world units; the street picked its background by the number of a layout,
// which is now the street naming its picture. The player's attacks were a table in the
// player by street number; they are now the street's own and were not part of the record.
const UNITS_PER_PIXEL = 2;
const LAYOUT_PICTURES = [
  'grey-stoops',
  'brick-rowhouses',
  'park-fence',
  'brick-shopfronts',
  'poster-walls',
];

import { SHIPPED_STREETS } from '../../../dist/streets/shipped-streets.js';
import { Street } from '../../../dist/streets/street.js';

/**
 * The street the original started a game on: street zero, before the first one played, which is won
 * and left at the first stage entry. The game starts on the first street now and has no such street;
 * the pins that start a game, or walk the streets, from the recorded state name it through this list.
 */
// It has no time to play (the constructor refuses a limit of 0), so it is a Street made without it.
export const STARTUP_STREET = Object.assign(Object.create(Street.prototype), {
  id: 0,
  nextId: 1,
  timeLimitSeconds: 0,
  enemyReach: 0,
  fastMomentum: false,
  attacks: undefined,
  panorama: SHIPPED_PICTURES.get('street-1'),
  checkpoints: [{ *play() {} }],
});

export const RECORDED_STREETS = [STARTUP_STREET, ...SHIPPED_STREETS];

export function recordedStreet({ panorama, ...definition }) {
  delete definition.attacks;
  delete definition.checkpoints;

  return {
    ...definition,
    enemyReach: definition.enemyReach / UNITS_PER_PIXEL,
    // Streets 6 to 10 show the dusk repaint of the picture the original gave them.
    backgroundLayout: LAYOUT_PICTURES.indexOf(originalPictureOf(panorama.name)),
  };
}
