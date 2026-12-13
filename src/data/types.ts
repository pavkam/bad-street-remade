import type { Impact } from '../game/actors/action.js';
import type { EntityKind } from '../game/entities/kinds.js';

/** Immutable definitions; mutable session records belong to components. */
export interface AssetVariantDefinition {
  readonly storageMask: number;
  readonly firstCell: number;
  readonly rows: number;
  readonly columns: number;
  readonly cellStride: number;
  readonly width: number;
  readonly heightLane: number;
  readonly spawnLane: number;
  readonly linkedAnchorWidth: number;
}
export interface EntityRoleDefinition {
  readonly assetVariant: number;
  readonly defaultAction: number;
  readonly firstFrame: number;
}
export interface EntityDescriptorDefinition {
  readonly role: EntityKind;
  readonly health: number;
  readonly timeoutTicks: number;
  readonly startingX: number;
}
export interface FrameGeometryDefinition {
  readonly anchor: number;
  readonly collisionNear: number;
  readonly collisionFar: number;
  readonly collisionTop: number;
  readonly collisionBottom: number;
  readonly bearing: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
}
export interface InteractionDefinition {
  readonly height: number;
  readonly near: number;
  readonly far: number;
  readonly action: Impact;
}
export interface KeyMapping {
  readonly scan: number;
  readonly mask: number;
}
export interface DemoInput {
  readonly controls: number;
  readonly duration: number;
}
export interface InstrumentDefinition {
  readonly gate: number;
  readonly envelopeAttack: number;
  readonly envelopeDecay: number;
  readonly envelopePhase: number;
  readonly instrumentParameter4: number;
  readonly instrumentParameter5: number;
  readonly volume: number;
  readonly noise: number;
  readonly glideEnabled: number;
  readonly glideStep: number;
  readonly octaveOffset: number;
  readonly vibratoEnabled: number;
  readonly vibratoGated: number;
  readonly vibratoStep: number;
  readonly vibratoPeriod: number;
  readonly modulation: number;
  readonly masterVolume: number;
  readonly noiseControl: number;
  readonly envelopeReset: number;
  readonly modulationParameterA: number;
  readonly modulationParameterB: number;
}
