// The built-in kinds and spawns by name, for the tests and their tables.
import { FAMILIES } from '../../dist/units/families.js';
import { cast } from '../../dist/playfield/cast.js';

const shipped = cast(FAMILIES);

/** Built-in definitions and presets by name. */
export const unitKinds = shipped.kinds;
export const unitSpawns = shipped.spawns;

/** All that the status panel reads of a unit: its health, and the portrait of its kind if it has one. */
export function fighter(role, health = 5) {
  return { state: { role, health }, definition: unitKinds[role] ?? {} };
}

/** What each kind of these families is: its attributes and the sheet it is drawn from. */
export function rolesOf(families) {
  return Object.fromEntries(
    Object.entries(cast(families).kinds).map(([name, { attributes, appearance }]) => [
      name,
      { sheet: appearance, attributes },
    ]),
  );
}
