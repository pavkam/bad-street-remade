import { SCORE_INSTRUMENTS, type ScoreInstruments } from '../game/audio/music.js';
import { type ActorSpawn, actorSpawns } from './spawns.js';
import { type Pose, spritePoses } from './actor-poses.js';
import { ASSET_VARIANTS, type AssetVariantDefinition } from './artwork-rules.js';
import { ENTITY_ROLES, type EntityRoleDefinition } from './entity-roles.js';
import type { InteractionDefinition } from '../game/actors/interactions.js';
import { INTERACTION_TABLE } from '../game/actors/families.js';

/** Immutable source definitions are shared; per-game state is never stored here. */
export interface GameDefinitions {
  readonly variants: readonly AssetVariantDefinition[];
  /** Spawn presets by preset number; a game may register presets beside the built-in ones. */
  readonly spawns: Readonly<Record<number, ActorSpawn>>;
  readonly roles: readonly EntityRoleDefinition[];
  readonly frames: readonly Pose[];
  readonly interactions: readonly InteractionDefinition[];
  readonly instruments: ScoreInstruments;
}
export const GAME_DEFINITIONS: GameDefinitions = {
  variants: ASSET_VARIANTS,
  spawns: actorSpawns,
  roles: ENTITY_ROLES,
  frames: spritePoses,
  interactions: INTERACTION_TABLE,
  instruments: SCORE_INSTRUMENTS,
};
