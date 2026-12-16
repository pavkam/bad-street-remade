// The recordings held the first artwork cell's owner x as a byte and a flag for the second page of
// the world; the renderer holds the one x of 0 to 511.

/** The byte and the flag of the recordings for the renderer's first band x. */
export function recordedFirstBand(worldX) {
  return { firstBandX: worldX & 0xff, firstBandPastPage: worldX >= 256 };
}
