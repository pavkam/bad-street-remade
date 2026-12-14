import { SCORE_INSTRUMENTS, type ScoreInstruments } from './music.js';
import type { SpawnPreset } from '../game/entities/spawn_presets.js';
import { type ActorSpawn, actorSpawns } from './spawns.js';
import { type PoseGeometry, poseGeometry } from './actor-poses.js';
import { ASSET_VARIANTS, ENTITY_ROLES, INTERACTIONS } from './entities.js';
import type {
  AssetVariantDefinition,
  EntityRoleDefinition,
  InteractionDefinition,
} from './types.js';

/** Immutable source definitions are shared; per-game state is never stored here. */
export interface GameDefinitions {
  readonly variants: readonly AssetVariantDefinition[];
  readonly spawns: Readonly<Record<SpawnPreset, ActorSpawn>>;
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
  interactions: INTERACTIONS,
  instruments: SCORE_INSTRUMENTS,
};
