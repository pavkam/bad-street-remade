// The street definitions as they were recorded: the stage's enemy reach was a count of pixels, and
// is now a distance in world units.
const UNITS_PER_PIXEL = 2;

export function recordedStreet(definition) {
  return { ...definition, enemyReach: definition.enemyReach / UNITS_PER_PIXEL };
}
