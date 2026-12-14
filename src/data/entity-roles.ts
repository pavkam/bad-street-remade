import { EntityKind } from '../game/entities/kinds.js';
import { ArtworkVariant } from './artwork-variant.js';
import type { EntityRoleDefinition } from './types.js';

/** How an entity kind is drawn. */
interface EntityRole {
  /** The artwork variant the kind's sprites occupy. */
  readonly artwork: number;
  /**
   * Number of the renderer drawing action the kind's sprite regions start with. Kinds that share a
   * number are drawn alike; the renderer gives each number its meaning.
   */
  readonly drawAction: number;
}

export const ENTITY_ROLES_BY_KIND: Readonly<Record<EntityKind, EntityRole>> = {
  [EntityKind.Player]: { artwork: ArtworkVariant.Player, drawAction: 7 },
  [EntityKind.Mafioso]: { artwork: ArtworkVariant.LowerLeft, drawAction: 1 },
  [EntityKind.BasketBaller]: { artwork: ArtworkVariant.TallLeft, drawAction: 9 },
  [EntityKind.MafiosoBlade]: { artwork: ArtworkVariant.Prop, drawAction: 1 },
  [EntityKind.Granny]: { artwork: ArtworkVariant.LowerLeft, drawAction: 2 },
  [EntityKind.Gorilla]: { artwork: ArtworkVariant.LowerLeft, drawAction: 9 },
  [EntityKind.Bulldog]: { artwork: ArtworkVariant.LowerLeft, drawAction: 8 },
  [EntityKind.KarateGuy]: { artwork: ArtworkVariant.LowerLeft, drawAction: 1 },
  [EntityKind.GorillaAttack]: { artwork: ArtworkVariant.Prop, drawAction: 9 },
  [EntityKind.GrannyPurse]: { artwork: ArtworkVariant.Prop, drawAction: 2 },
  [EntityKind.KarateHands]: { artwork: ArtworkVariant.Prop, drawAction: 1 },
  [EntityKind.Basketball]: { artwork: ArtworkVariant.Prop, drawAction: 9 },
  [EntityKind.Fatty]: { artwork: ArtworkVariant.LowerLeft, drawAction: 6 },
  [EntityKind.SpeechBubble]: { artwork: ArtworkVariant.UpperBand, drawAction: 1 },
  [EntityKind.Motorcyclist]: { artwork: ArtworkVariant.FullField, drawAction: 1 },
  [EntityKind.InvisibleScalper]: { artwork: ArtworkVariant.LowerLeft, drawAction: 6 },
  [EntityKind.FlyingHeart]: { artwork: ArtworkVariant.Prop, drawAction: 1 },
  [EntityKind.InvisibleProjectile]: { artwork: ArtworkVariant.Prop, drawAction: 9 },
  [EntityKind.Scalper]: { artwork: ArtworkVariant.LowerLeft, drawAction: 9 },
  [EntityKind.Bomb]: { artwork: ArtworkVariant.Prop, drawAction: 7 },
};

/** The roles in kind order, as the artwork and action code index them. */
export const ENTITY_ROLES: readonly EntityRoleDefinition[] = Object.values(EntityKind).map(
  (kind) => ({
    assetVariant: ENTITY_ROLES_BY_KIND[kind].artwork,
    defaultAction: ENTITY_ROLES_BY_KIND[kind].drawAction,
  }),
);
