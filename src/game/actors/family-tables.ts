import type { ActorSize } from '../playfield/actor-size.js';
import type { ActorSpawn } from './entry.js';
import type { ActorKind } from './kinds.js';
import type { Pose, PoseSheet } from './shared/pose-sheet.js';
import type { FamilyCue } from '../audio/cue-book.js';
import type { ScoreInstruments } from '../audio/score.js';
import {
  type HitDefinition,
  type InteractionDefinition,
  type InteractionId,
  interactionTable,
} from './interactions.js';
import type { ActorClasses } from './registry.js';
import type { ActorFamily } from './families.js';

/** What the room and action code know about a kind: its size and where its sprites start. */
export interface RoleDefinition {
  readonly size: ActorSize;
  /** The kind whose pose sheet this role shows (its own kind unless it wears another's pictures). */
  readonly sheet: ActorKind;
}

/** The actor class of every actor kind of `families`, by kind. */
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

/** The pose sheet of every kind a game has, and which kind each pose belongs to. */
export interface ActorSheets {
  readonly poses: Readonly<Record<ActorKind, PoseSheet<string>>>;
  readonly sheetOfPose: ReadonlyMap<Pose, ActorKind>;
}

/** The sheets the kinds of `families` bring, by kind. */
export function sheetsOf(families: readonly ActorFamily[]): ActorSheets {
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
  families: readonly ActorFamily[],
): Readonly<Record<ActorKind, RoleDefinition>> {
  return Object.fromEntries(
    families.flatMap(({ kinds }) =>
      Object.entries(kinds).map(
        ([kind, { size, sheet }]) => [kind, { size, sheet: sheet ?? kind }] as const,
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
