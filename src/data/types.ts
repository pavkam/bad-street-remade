import type { Impact } from '../game/actors/action.js';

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
