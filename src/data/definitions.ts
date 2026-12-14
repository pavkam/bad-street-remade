import { SCORE_INSTRUMENTS, type ScoreInstruments } from './music.js';
import { type ActorSpawn, actorSpawns } from './spawns.js';
import { type PoseGeometry, poseGeometry } from './actor-poses.js';
import { ASSET_VARIANTS } from './artwork-layout.js';
import { ENTITY_ROLES } from './entity-roles.js';
import { INTERACTION_TABLE } from './hits.js';
import type {
  AssetVariantDefinition,
  EntityRoleDefinition,
  InteractionDefinition,
} from './types.js';

/** Immutable source definitions are shared; per-game state is never stored here. */
export interface GameDefinitions {
  readonly variants: readonly AssetVariantDefinition[];
  /** Spawn presets by preset number; a game may register presets beside the built-in ones. */
  readonly spawns: Readonly<Record<number, ActorSpawn>>;
  readonly roles: readonly EntityRoleDefinition[];
  readonly frames: readonly PoseGeometry[];
  readonly interactions: readonly InteractionDefinition[];
  readonly instruments: ScoreInstruments;
}
export const GAME_DEFINITIONS: GameDefinitions = {
  variants: ASSET_VARIANTS,
  spawns: actorSpawns,
  roles: ENTITY_ROLES,
  frames: poseGeometry,
  interactions: INTERACTION_TABLE,
  instruments: SCORE_INSTRUMENTS,
};
