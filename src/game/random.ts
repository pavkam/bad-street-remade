/** A replaceable sample function keeps simulations repeatable without owning RNG state. */
export type RandomInteger = (exclusiveMaximum: number) => number;

/** Return an integer in [0, exclusiveMaximum) using JavaScript's random source. */
export function randomInteger(exclusiveMaximum: number): number {
  if (!Number.isSafeInteger(exclusiveMaximum) || exclusiveMaximum <= 0) {
    throw new RangeError('Random bounds must be positive safe integers');
  }

  return Math.floor(Math.random() * exclusiveMaximum);
}
