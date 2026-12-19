import { DEFAULT_ATTRIBUTES } from '../units/enemies/index.js';
import { Facing } from '../units/facing.js';
import type { SharedValues, UnitDefinition } from '../units/index.js';
import type { UnitSpawn } from '../units/entry.js';
import type { UnitFamily } from '../units/families.js';
import type { UnitKind } from '../units/kinds.js';
import { fightCloudSheet } from '../units/shared/fight-cloud.js';
import type { Pose } from '../units/shared/pose-sheet.js';
import { validateArray, validateObject } from '../utils.js';

/** One game's unit definitions, entrances and mutable values shared across arrivals. */
export interface Cast {
  readonly kinds: Readonly<Record<UnitKind, UnitDefinition>>;
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  readonly shared: SharedValues;
}

/** Resolve each kind's artwork once, including pictures borrowed from another family. */
export function cast(families: readonly UnitFamily[]): Cast {
  validateArray(families, 'families');

  const entries = families.flatMap(({ kinds }) => Object.entries(kinds));
  const declarations = Object.fromEntries(entries);
  const owners = new Map<Pose, UnitKind>();

  for (const [kind, { poses }] of entries) {
    for (const pose of Object.values<Pose>(poses?.poses ?? {})) {
      owners.set(pose, kind);
    }
  }

  const kinds: Record<UnitKind, UnitDefinition> = Object.create(null) as Record<
    UnitKind,
    UnitDefinition
  >;

  for (const [kind, { unit, attributes, size, hits = {}, sheet }] of entries) {
    if (typeof unit !== 'function') {
      throw new TypeError('unit must be a factory');
    }

    const appearance = sheet ?? kind;
    const poses = declarations[appearance]?.poses;

    kinds[kind] = {
      unit,
      attributes: { ...DEFAULT_ATTRIBUTES, ...attributes, size },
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
    spawns: Object.fromEntries(families.flatMap(({ spawns }) => Object.entries(spawns))),
    shared: {
      armsKeepSwinging: false,
      throwChancePercent: 0,
      facingSnapshot: Facing.Right,
      recovery: { x: 0, ticksRemaining: 0 },
    },
  };
}

const sharedPoses: ReadonlySet<Pose> = new Set(Object.values(fightCloudSheet.poses));
