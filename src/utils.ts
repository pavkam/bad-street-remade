/** Assert an internal invariant and narrow the checked value for TypeScript. */
export function ok(condition: unknown, message = 'Assertion failed'): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

/** An alternative name for `ok` when stating an expectation. */
export { ok as expect };

/** Reject null, arrays and primitive values before reading an options object. */
export function validateObject(value: unknown, name: string): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${name} must be an object`);
  }
}

/** Require the named methods before using a caller-supplied service. */
export function validateMethods<T extends object>(
  value: T,
  name: string,
  ...methods: (keyof T)[]
): void {
  validateObject(value, name);

  for (const method of methods) {
    if (typeof value[method] !== 'function') {
      throw new TypeError(`${name} must implement ${String(method)}()`);
    }
  }
}

/** Check an array supplied by a caller without losing the element type of a readonly array. */
export function validateArray(value: unknown, name: string): void {
  if (!Array.isArray(value)) {
    throw new TypeError(`${name} must be an array`);
  }
}

/** Reject truthy and falsy substitutes for a boolean flag. */
export function validateBoolean(value: unknown, name: string): asserts value is boolean {
  if (typeof value !== 'boolean') {
    throw new TypeError(`${name} must be a boolean`);
  }
}

/** Check numeric arguments before arithmetic can coerce strings or propagate NaN. */
export function validateNumber(value: number, name: string): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${name} must be a number`);
  }

  if (!Number.isFinite(value)) {
    throw new RangeError(`${name} must be finite`);
  }
}

/** Check a whole number against its inclusive bounds. */
export function validateInteger(
  value: number,
  name: string,
  minimum = 0,
  maximum = Number.MAX_SAFE_INTEGER,
): void {
  validateNumber(value, name);

  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(
      `${name} must be an integer between ${String(minimum)} and ${String(maximum)}`,
    );
  }
}

const MAX_NUMBER_PLACES = String(Number.MAX_SAFE_INTEGER).length;

/** Right-align a nonnegative integer in a fixed width, keeping the last digits on overflow. */
export function formatCounter(value: number, places: number): string {
  validateInteger(value, 'value');
  validateInteger(places, 'places', 1, MAX_NUMBER_PLACES);

  return String(value % 10 ** places).padStart(places, ' ');
}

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

/** A 32-bit linear congruential generator. */
const MULTIPLIER = 1664525;
const INCREMENT = 1013904223;
const WORD_BITS = 32;
const STATES = 2 ** WORD_BITS;

/** Repeatable random numbers for what only shows, such as small talk, so that it never draws from the game's. */
export function cosmeticRandom(start: number): RandomInteger {
  let value = start >>> 0;

  return (limit) => {
    value = (Math.imul(value, MULTIPLIER) + INCREMENT) >>> 0;

    return Math.floor((value / STATES) * limit);
  };
}

/** The page's element a selector names, which must be there and of this type. */
export function requiredElement<T extends Element>(selector: string, elementType: new () => T): T {
  const element = document.querySelector(selector);

  if (!(element instanceof elementType)) {
    throw new Error(`Missing game element: ${selector}`);
  }

  return element;
}

/** Give each initializer one lazily created object for the lifetime of this owner. */
export function sharedValues(): <T extends object>(initialize: () => T) => T {
  const values = new Map<() => object, object>();

  return function shared<T extends object>(initialize: () => T): T {
    if (typeof initialize !== 'function') {
      throw new TypeError('initialize must be a function');
    }

    const existing = values.get(initialize);

    if (existing) {
      // Only this initializer ever stores a value under its own key.
      return existing as T;
    }

    const value = initialize();

    validateObject(value, 'value');
    values.set(initialize, value);

    return value;
  };
}
