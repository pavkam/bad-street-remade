import {
  ASSET_VARIANTS,
  ENTITY_DESCRIPTORS,
  ENTITY_ROLES,
  FRAME_GEOMETRY,
  INTERACTIONS,
} from './entities.js';
import { DEMO_INPUTS } from './input.js';
import { INSTRUMENTS } from './instruments.js';
import type {
  AssetVariantDefinition,
  DemoInput,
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
  readonly demoInputs: readonly DemoInput[];
  readonly instruments: readonly InstrumentDefinition[];
}
export const GAME_DEFINITIONS: GameDefinitions = {
  variants: ASSET_VARIANTS,
  descriptors: ENTITY_DESCRIPTORS,
  roles: ENTITY_ROLES,
  frames: FRAME_GEOMETRY,
  interactions: INTERACTIONS,
  demoInputs: DEMO_INPUTS,
  instruments: INSTRUMENTS,
};
