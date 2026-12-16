import type { AssetVariantDefinition } from '../entities/artwork-rules.js';
import type { ActorSpawn } from '../entities/entry.js';
import type { EntityKind } from '../entities/kinds.js';
import { actorPoses, type ActorSheets, SHIPPED_SHEETS } from './sheets.js';
import type { PoseSheet } from './shared/pose-sheet.js';
import type { FamilyCue } from '../audio/cue-book.js';
import type { ScoreInstruments } from '../audio/music.js';
import {
  type HitDefinition,
  type InteractionDefinition,
  type InteractionId,
  interactionTable,
} from './interactions.js';
import type { ActorClasses } from './registry.js';
import type { ActorFamily } from './families.js';

/** What the artwork and action code know about a kind: its artwork and where its sprites start. */
export interface EntityRoleDefinition {
  readonly artwork: AssetVariantDefinition;
  /** The kind whose pose sheet this role shows (its own kind unless it wears another's pictures). */
  readonly sheet: EntityKind;
}

/** The actor class of every entity kind of `families`, by kind. */
export function actorClassesOf(families: readonly ActorFamily[]): ActorClasses {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(([kind, { actor }]) => [kind, actor] as const),
    ),
  );
}

/** The cues and instruments every family brings, together. */
export function soundsOf(families: readonly ActorFamily[]): {
  readonly cues: Readonly<Record<string, FamilyCue>>;
  readonly instruments: ScoreInstruments;
} {
  return {
    cues: Object.assign({}, ...families.map(({ sounds }) => sounds?.cues)) as Record<
      string,
      FamilyCue
    >,
    instruments: Object.assign(
      {},
      ...families.map(({ sounds }) => sounds?.instruments),
    ) as ScoreInstruments,
  };
}

/**
 * The pose sheet of every kind of `families`, by kind, and which kind each pose belongs to: the
 * shipped sheets (the same objects as ever) and the sheets the families' kinds bring.
 */
export function sheetsOf(families: readonly ActorFamily[]): ActorSheets {
  const brought = families.flatMap(({ kinds }) =>
    Object.entries(kinds).flatMap(([kind, { poses }]) =>
      poses === undefined ? [] : [[kind, poses] as const],
    ),
  );

  if (brought.length === 0) {
    return SHIPPED_SHEETS;
  }

  const poses: Record<EntityKind, PoseSheet<string>> = {
    ...actorPoses,
    ...Object.fromEntries(brought),
  };

  return {
    poses,
    sheetOfPose: new Map(
      Object.entries(poses).flatMap(([kind, sheet]) =>
        Object.values(sheet.poses).map((pose) => [pose, kind] as const),
      ),
    ),
  };
}

/** The role of every kind of `families`, by kind. */
export function rolesOf(
  families: readonly ActorFamily[],
): Readonly<Record<EntityKind, EntityRoleDefinition>> {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(
        ([kind, { artwork, sheet }]) => [kind, { artwork, sheet: sheet ?? kind }] as const,
      ),
    ),
  );
}

/** Every spawn preset of `families`, by preset name. */
export function spawnsOf(families: readonly ActorFamily[]): Readonly<Record<string, ActorSpawn>> {
  return families.reduce<Record<string, ActorSpawn>>(
    (all, { spawns }) => Object.assign(all, spawns),
    {},
  );
}

/** Every hit of `families` as the geometry code reads it, by name. */
export function interactionsOf(
  families: readonly ActorFamily[],
): Readonly<Record<InteractionId, InteractionDefinition>> {
  return interactionTable(
    families.reduce<Record<InteractionId, HitDefinition>>(
      (all, { hits }) => Object.assign(all, hits),
      {},
    ),
  );
}
