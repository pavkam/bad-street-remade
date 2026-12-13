import type { ScoreInstrument } from './music.js';
import type { SpawnPreset } from '../game/entities/spawn_presets.js';
import { type ActorSpawn, actorSpawns } from './spawns.js';
import { ASSET_VARIANTS, ENTITY_ROLES, FRAME_GEOMETRY, INTERACTIONS } from './entities.js';
import { INSTRUMENTS } from './instruments.js';
import type {
  AssetVariantDefinition,
  EntityRoleDefinition,
  FrameGeometryDefinition,
  InteractionDefinition,
} from './types.js';

/** Immutable source definitions are shared; per-game state is never stored here. */
export interface GameDefinitions {
  readonly variants: readonly AssetVariantDefinition[];
  readonly spawns: Readonly<Record<SpawnPreset, ActorSpawn>>;
  readonly roles: readonly EntityRoleDefinition[];
  readonly frames: readonly FrameGeometryDefinition[];
  readonly interactions: readonly InteractionDefinition[];
  readonly instruments: readonly ScoreInstrument[];
}
export const GAME_DEFINITIONS: GameDefinitions = {
  variants: ASSET_VARIANTS,
  spawns: actorSpawns,
  roles: ENTITY_ROLES,
  frames: FRAME_GEOMETRY,
  interactions: INTERACTIONS,
  instruments: INSTRUMENTS,
};
