import { STREET_CUES } from '../../data/backgrounds.js';
import type { StreetDefinition } from './definition.js';

/** A place along a street, as a percentage of its length (0 is where the street starts, 100 its end gate). */
export interface StreetPosition {
  readonly percent: number;
}

export function percent(value: number): StreetPosition {
  return { percent: value };
}

/**
 * How many world columns a street scrolls before the end gate holds the picture: the `endColumn` of
 * its background layout, the same for every checkpoint entry. Streets five apart share a layout
 * and so a length.
 */
export function streetLengthColumns(street: StreetDefinition): number {
  const [firstEntry] = STREET_CUES[street.backgroundLayout] ?? [];

  if (!firstEntry) {
    throw new RangeError(`Street ${String(street.id)} has no background layout`);
  }

  return firstEntry.endColumn;
}

/**
 * The world column of a position. Percentages carry two decimals, so rounding to the nearest column
 * (`round(length * percent / 100)`) reproduces every original column: the error of a two-decimal
 * percentage is at most 0.005% of a street, about a hundredth of a column.
 */
export function columnAt(street: StreetDefinition, position: StreetPosition): number {
  return Math.round((streetLengthColumns(street) * position.percent) / 100);
}
