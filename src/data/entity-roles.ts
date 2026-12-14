import { EntityKind } from '../game/entities/kinds.js';
import { firstSpriteImage } from './actor-poses.js';
import { ArtworkVariant } from './artwork-rules.js';

/** What the artwork and action code know about a kind: its artwork and where its sprites start. */
export interface EntityRoleDefinition {
  readonly assetVariant: number;
  /** The global sprite image a pose number 0 of this role's sprite sheet shows. */
  readonly firstFrame: number;
}

/** How an entity kind is drawn. */
interface EntityRole {
  /** The artwork variant the kind's sprites occupy. */
  readonly artwork: number;
}

const ENTITY_ROLES_BY_KIND: Readonly<Record<EntityKind, EntityRole>> = {
  [EntityKind.Player]: { artwork: ArtworkVariant.Player },
  [EntityKind.Mafioso]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.BasketBaller]: { artwork: ArtworkVariant.TallLeft },
  [EntityKind.MafiosoBlade]: { artwork: ArtworkVariant.Prop },
  [EntityKind.Granny]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.Gorilla]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.Bulldog]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.KarateGuy]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.GorillaAttack]: { artwork: ArtworkVariant.Prop },
  [EntityKind.GrannyPurse]: { artwork: ArtworkVariant.Prop },
  [EntityKind.KarateHands]: { artwork: ArtworkVariant.Prop },
  [EntityKind.Basketball]: { artwork: ArtworkVariant.Prop },
  [EntityKind.Fatty]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.SpeechBubble]: { artwork: ArtworkVariant.UpperBand },
  [EntityKind.Motorcyclist]: { artwork: ArtworkVariant.FullField },
  [EntityKind.InvisibleScalper]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.FlyingHeart]: { artwork: ArtworkVariant.Prop },
  [EntityKind.InvisibleProjectile]: { artwork: ArtworkVariant.Prop },
  [EntityKind.Scalper]: { artwork: ArtworkVariant.LowerLeft },
  [EntityKind.Bomb]: { artwork: ArtworkVariant.Prop },
};

/** The roles in kind order, as the artwork and action code index them. */
export const ENTITY_ROLES: readonly EntityRoleDefinition[] = Object.values(EntityKind).map(
  (kind) => ({
    assetVariant: ENTITY_ROLES_BY_KIND[kind].artwork,
    firstFrame: firstSpriteImage(kind),
  }),
);
