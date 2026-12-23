import { DEFAULT_ATTRIBUTES } from '../units/enemies/index.js';
import type { UnitContext, UnitDefinition } from '../units/index.js';
import type { UnitSpawn } from '../units/entry.js';
import { FAMILIES, spritesWithPictures, type UnitFamily } from '../units/families.js';
import { checkDrawable, checkFamilies } from '../units/family-checks.js';
import type { Image } from '../rendering/index.js';
import type { Street } from '../streets/engine/index.js';
import { fightCloudSheet } from '../units/shared/fight-cloud.js';
import type { Pose } from '../units/shared/pose-sheet.js';
import { sharedValues, validateArray, validateObject } from '../utils.js';

/** One game's unit definitions, entrances and mutable values shared across arrivals. */
export interface Cast {
  readonly pictures: ReadonlyMap<string, Image>;
  readonly kinds: Readonly<Record<string, UnitDefinition>>;
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  readonly shared: UnitContext['shared'];
}

/**
 * Collect each street's units once per game. Sharing a definition is fine. Different
 * definitions with the same name conflict, even if they enter on different streets.
 */
export function cast(
  shared: readonly UnitFamily[] = FAMILIES,
  streets: readonly Street[] = [],
  sprites?: ReadonlyMap<string, Image>,
): Cast {
  validateArray(shared, 'shared');
  validateArray(streets, 'streets');

  const families = familiesOf([...shared, ...streets.flatMap((street) => street.units)]);

  checkFamilies(families);

  if (sprites) {
    checkDrawable(families);
  }

  const entries = families.flatMap(({ kinds }) => Object.entries(kinds));
  const declarations = Object.fromEntries(entries);
  const owners = new Map<Pose, string>();

  for (const [kind, { poses }] of entries) {
    for (const pose of Object.values<Pose>(poses?.poses ?? {})) {
      owners.set(pose, kind);
    }
  }

  const kinds: Record<string, UnitDefinition> = Object.create(null) as Record<
    string,
    UnitDefinition
  >;

  for (const [kind, { unit, attributes, size, lines, portrait, hits = {}, sheet }] of entries) {
    if (typeof unit !== 'function') {
      throw new TypeError('unit must be a factory');
    }

    const appearance = sheet ?? kind;
    const poses = declarations[appearance]?.poses;

    kinds[kind] = {
      unit,
      attributes: { ...DEFAULT_ATTRIBUTES, ...attributes, size },
      lines,
      portrait,
      hits,
      appearance,
      poses,
      pose(ref) {
        if (typeof ref === 'string') {
          const found = poses?.reactions[ref];

          if (!found) {
            throw new RangeError(`Kind ${appearance} has no ${ref} pose`);
          }

          return found;
        }

        validateObject(ref, 'ref');
        const owner = owners.get(ref);

        if (owner !== appearance && !sharedPoses.has(ref)) {
          throw new RangeError(
            `Kind ${appearance} cannot show a pose of kind ${String(owner)}: the move needs a reaction role`,
          );
        }

        return ref;
      },
    };
  }

  return {
    kinds,
    pictures: spritesWithPictures(sprites ?? new Map(), families),
    spawns: Object.fromEntries(families.flatMap(({ spawns }) => Object.entries(spawns))),
    shared: sharedValues(),
  };
}

const sharedPoses: ReadonlySet<Pose> = new Set(Object.values(fightCloudSheet.poses));

/** Collect all reachable units once. Two owners can reference the same companion. */
function familiesOf(units: readonly UnitFamily[]): readonly UnitFamily[] {
  validateArray(units, 'units');

  const families = new Set(units);

  // Iterating the set also visits companions added by a companion.
  for (const family of families) {
    validateObject(family, 'family');
    const { companions = [] } = family;

    validateArray(companions, 'companions');

    for (const companion of companions) {
      families.add(companion);
    }
  }

  return [...families];
}
