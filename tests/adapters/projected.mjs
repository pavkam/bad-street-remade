/**
 * The pins and recordings hold an actor's projected x in the original's units: whole screen pixels in
 * a byte. The game holds it in world units (two per pixel, on the rule grid), so a test that sets or
 * records it goes through these.
 */
const UNITS_PER_RECORDED_PIXEL = 2;

/** The game's projected x for a recorded pixel position. */
export const projectedFromPixels = (pixels) => pixels * UNITS_PER_RECORDED_PIXEL;

/** The recorded pixel position of a projected x (every position of the shipped game is even). */
export const pixelsFromProjected = (units) => units / UNITS_PER_RECORDED_PIXEL;

/** The interaction fields (the extent edge or the facing comparison) as recorded, a pixel byte; -1 marks "not set". */
export const recordedInteraction = (units) =>
  units < 0 ? units : units / UNITS_PER_RECORDED_PIXEL;
