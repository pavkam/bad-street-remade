// The street definitions as they were recorded: the stage's enemy reach was a count of pixels, and
// is now a distance in world units; the street picked its background by the number of a layout,
// which is now the street's scenery naming its picture. The player's strikes were a table in the
// player by street number; they are now the street's own and were not part of the record.
const UNITS_PER_PIXEL = 2;
const LAYOUT_PICTURES = [
  'grey-stoops',
  'brick-rowhouses',
  'park-fence',
  'brick-shopfronts',
  'poster-walls',
];

export function recordedStreet({ scenery, ...definition }) {
  delete definition.strikes;

  return {
    ...definition,
    enemyReach: definition.enemyReach / UNITS_PER_PIXEL,
    backgroundLayout: LAYOUT_PICTURES.indexOf(scenery.panorama),
  };
}
