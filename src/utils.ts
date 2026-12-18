/** Assert an internal invariant and narrow the checked value for TypeScript. */
export function ok(condition: unknown, message = 'Assertion failed'): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

/** An alternative name for `ok` when stating an expectation. */
export { ok as expect };

/** The value a table holds under a name; a name the table lacks is a bug in what registered it. */
export function requiredNamed<T>(values: Readonly<Record<string, T>>, name: string): T {
  const value = values[name];

  if (value === undefined) {
    throw new RangeError(`Missing data named ${name}`);
  }

  return value;
}

/** Read an element that must exist, which `noUncheckedIndexedAccess` otherwise makes optional. */
export function requiredAt<T>(values: ArrayLike<T>, index: number): T {
  const value = values[index];

  if (value === undefined) {
    throw new RangeError(`Missing data at index ${String(index)}`);
  }

  return value;
}

/** A source of random numbers: an integer from 0 up to, not including, `exclusiveMaximum`. */
export type RandomInteger = (exclusiveMaximum: number) => number;

/** The browser's random numbers: what a game draws from unless it is given a source. */
export function randomInteger(exclusiveMaximum: number): number {
  if (!Number.isSafeInteger(exclusiveMaximum) || exclusiveMaximum <= 0) {
    throw new RangeError('Random bounds must be positive safe integers');
  }

  return Math.floor(Math.random() * exclusiveMaximum);
}

/** The page's element a selector names, which must be there and of this type. */
export function requiredElement<T extends Element>(selector: string, elementType: new () => T): T {
  const element = document.querySelector(selector);

  if (!(element instanceof elementType)) {
    throw new Error(`Missing game element: ${selector}`);
  }

  return element;
}
