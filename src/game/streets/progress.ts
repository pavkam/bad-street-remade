import type { StreetDefinition } from './definition.js';

/** A place along a street, as a percentage of its length (0 is where the street starts, 100 its end gate). */
export interface StreetPosition {
  readonly percent: number;
}

export function percent(value: number): StreetPosition {
  return { percent: value };
}

/** How many world columns a street scrolls before the end gate holds the picture. */
export function streetLengthColumns(street: StreetDefinition): number {
  return street.scenery.endColumn;
}

/** A position's percent is of the street's whole length, which is this many percent. */
const WHOLE_STREET_PERCENT = 100;

/**
 * The world column of a position. Percentages carry two decimals, so rounding to the nearest column
 * (`round(length * percent / WHOLE_STREET_PERCENT)`) reproduces every authored column: the error of a two-decimal
 * percentage is at most 0.005% of a street, about a hundredth of a column.
 */
export function columnAt(street: StreetDefinition, position: StreetPosition): number {
  return Math.round((streetLengthColumns(street) * position.percent) / WHOLE_STREET_PERCENT);
}
