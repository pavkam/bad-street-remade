import {
  ASSET_VARIANTS,
  ENTITY_DESCRIPTORS,
  ENTITY_ROLES,
  FRAME_GEOMETRY,
  INTERACTIONS,
} from './entities.js';
import { INSTRUMENTS } from './instruments.js';
import type {
  AssetVariantDefinition,
  EntityDescriptorDefinition,
  EntityRoleDefinition,
  FrameGeometryDefinition,
  InstrumentDefinition,
  InteractionDefinition,
} from './types.js';

/** Immutable source definitions are shared; per-game state is never stored here. */
export interface GameDefinitions {
  readonly variants: readonly AssetVariantDefinition[];
  readonly descriptors: readonly EntityDescriptorDefinition[];
  readonly roles: readonly EntityRoleDefinition[];
  readonly frames: readonly FrameGeometryDefinition[];
  readonly interactions: readonly InteractionDefinition[];
  readonly instruments: readonly InstrumentDefinition[];
}
export const GAME_DEFINITIONS: GameDefinitions = {
  variants: ASSET_VARIANTS,
  descriptors: ENTITY_DESCRIPTORS,
  roles: ENTITY_ROLES,
  frames: FRAME_GEOMETRY,
  interactions: INTERACTIONS,
  instruments: INSTRUMENTS,
};
