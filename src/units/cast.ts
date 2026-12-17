import { type Attributes, DEFAULT_ATTRIBUTES } from './enemies/index.js';
import type { UnitSize } from './unit-size.js';
import { Facing } from './facing.js';
import type { UnitContext, SharedValues } from './context.js';
import type { UnitSpawn } from '../streets/entry.js';
import type { UnitFamily } from './families.js';
import {
  type HitDefinition,
  type InteractionDefinition,
  type InteractionId,
  interactionTable,
} from '../combat/hits.js';
import type { UnitKind } from './kinds.js';
import type { UnitClasses } from './unit.js';
import type { Pose, PoseSheet } from './shared/pose-sheet.js';

/**
 * The tables a list of unit families makes: the unit kinds and their classes, the sprite sheets,
 * the hits, the spawn presets, and the values all units of a kind share. It is the only place a
 * family list is read; the roster, the artwork and the scheduler that use the tables are built from
 * them by the game (Game).
 */
export class Cast {
  /** The spawn presets of the game's families, by preset. */
  readonly spawns: Readonly<Record<string, UnitSpawn>>;
  readonly unitClasses: UnitClasses;
  readonly roles: UnitContext['roles'];
  readonly sheets: UnitContext['sheets'];
  /** What every hit reaches and does, by name. */
  readonly interactions: Readonly<Record<InteractionId, InteractionDefinition>>;
  /** The values that units of one kind share, as a game starts. */
  readonly shared: SharedValues = {
    armsKeepSwinging: false,
    throwChancePercent: 0,
    facingSnapshot: Facing.Right,
    recovery: { x: 0, ticksRemaining: 0 },
  };

  constructor(families: readonly UnitFamily[]) {
    this.roles = rolesOf(families);
    this.sheets = sheetsOf(families);
    this.interactions = interactionsOf(families);
    this.unitClasses = unitClassesOf(families);
    this.spawns = spawnsOf(families);
  }
}

/** What the room and action code know about a kind: its size and where its sprites start. */
export interface RoleDefinition {
  readonly size: UnitSize;
  /** The kind whose pose sheet this role shows (its own kind unless it wears another's pictures). */
  readonly sheet: UnitKind;
  /** What its kind is like, the defaults filled in. */
  readonly attributes: Attributes;
}

/** The unit class of every unit kind of `families`, by kind. */
export function unitClassesOf(families: readonly UnitFamily[]): UnitClasses {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(([kind, { unit }]) => [kind, unit] as const),
    ),
  );
}

/** The pose sheet of every kind a game has, and which kind each pose belongs to. */
export interface UnitSheets {
  readonly poses: Readonly<Record<UnitKind, PoseSheet<string>>>;
  readonly sheetOfPose: ReadonlyMap<Pose, UnitKind>;
}

/** The sheets the kinds of `families` bring, by kind. */
export function sheetsOf(families: readonly UnitFamily[]): UnitSheets {
  const sheets = families.flatMap(({ kinds }) =>
    Object.entries(kinds).flatMap(([kind, { poses }]) =>
      poses === undefined ? [] : [[kind, poses] as const],
    ),
  );

  return {
    poses: Object.fromEntries(sheets),
    sheetOfPose: new Map(
      sheets.flatMap(([kind, sheet]) =>
        Object.values<Pose>(sheet.poses).map((pose) => [pose, kind] as const),
      ),
    ),
  };
}

/** The role of every kind of `families`, by kind. */
export function rolesOf(
  families: readonly UnitFamily[],
): Readonly<Record<UnitKind, RoleDefinition>> {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(
        ([kind, { size, sheet, attributes }]) =>
          [
            kind,
            {
              size,
              sheet: sheet ?? kind,
              attributes: { ...DEFAULT_ATTRIBUTES, ...attributes, size },
            },
          ] as const,
      ),
    ),
  );
}

/** Every spawn preset of `families`, by preset name. */
export function spawnsOf(families: readonly UnitFamily[]): Readonly<Record<string, UnitSpawn>> {
  return families.reduce<Record<string, UnitSpawn>>(
    (all, { spawns }) => Object.assign(all, spawns),
    {},
  );
}

/** Every hit of `families` as the geometry code reads it, by name. */
export function interactionsOf(
  families: readonly UnitFamily[],
): Readonly<Record<InteractionId, InteractionDefinition>> {
  return interactionTable(
    families.reduce<Record<InteractionId, HitDefinition>>(
      (all, { hits }) => Object.assign(all, hits),
      {},
    ),
  );
}
