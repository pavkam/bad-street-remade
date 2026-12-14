import type { Impact } from '../game/actors/action.js';

/** Immutable definitions; mutable session records belong to components. */
/** A grid of sprite tiles that variants claim rectangles of. */
export interface SpriteBudget {
  readonly name: 'shared' | 'player' | 'prop';
  /** The tile cell of the grid's top-left tile. */
  readonly firstCell: number;
  readonly tilesPerRow: number;
}
/** The rectangle of a budget's tiles that a variant claims. */
export interface SpriteRegion {
  readonly budget: SpriteBudget;
  readonly row: number;
  readonly column: number;
  readonly rows: number;
  readonly columns: number;
}
export interface AssetVariantDefinition {
  readonly region: SpriteRegion;
  /** Sprite width in pixels. */
  readonly width: number;
  readonly heightLane: number;
  readonly spawnLane: number;
  /** Twice the width: linked anchors are measured in scene units. */
  readonly linkedAnchorWidth: number;
}
export interface EntityRoleDefinition {
  readonly assetVariant: number;
  /** The global sprite image a pose number 0 of this role's sprite sheet shows. */
  readonly firstFrame: number;
}
export interface InteractionDefinition {
  readonly height: number;
  readonly near: number;
  readonly far: number;
  readonly action: Impact;
  /** Health the hit costs the player. */
  readonly damage: number;
}
