// What the game used to export for its own tables and tests, derived from the built-in families and
// streets: no part of the game reads these; tests do.
import { FAMILIES } from '../../dist/units/families.js';
import { cast } from '../../dist/playfield/cast.js';

const shipped = cast(FAMILIES);

/** Built-in definitions and presets by name. */
export const unitKinds = shipped.kinds;
export const unitSpawns = shipped.spawns;

/** The recorded role table predates the combined unit definition. */
export function rolesOf(families) {
  return Object.fromEntries(
    Object.entries(cast(families).kinds).map(([name, { attributes, appearance }]) => [
      name,
      { size: attributes.size, sheet: appearance, attributes },
    ]),
  );
}
