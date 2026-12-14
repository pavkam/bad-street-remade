/** Extracted from the verified original. Regenerate explicitly with npm run extract:data. */
import { Impact } from '../game/actors/action.js';
import { ArtworkVariant } from './artwork-variant.js';
import type {
  AssetVariantDefinition,
  EntityRoleDefinition,
  InteractionDefinition,
} from './types.js';

export const ASSET_VARIANTS = [
  {
    firstCell: 10,
    rows: 4,
    columns: 2,
    cellStride: 4,
    width: 24,
    heightLane: 3,
    spawnLane: 3,
    linkedAnchorWidth: 48,
  },
  {
    firstCell: 12,
    rows: 4,
    columns: 2,
    cellStride: 4,
    width: 24,
    heightLane: 3,
    spawnLane: 3,
    linkedAnchorWidth: 48,
  },
  {
    firstCell: 10,
    rows: 2,
    columns: 4,
    cellStride: 4,
    width: 48,
    heightLane: 1,
    spawnLane: 1,
    linkedAnchorWidth: 96,
  },
  {
    firstCell: 18,
    rows: 2,
    columns: 4,
    cellStride: 4,
    width: 48,
    heightLane: 3,
    spawnLane: 3,
    linkedAnchorWidth: 96,
  },
  {
    firstCell: 18,
    rows: 2,
    columns: 2,
    cellStride: 4,
    width: 24,
    heightLane: 3,
    spawnLane: 3,
    linkedAnchorWidth: 48,
  },
  {
    firstCell: 20,
    rows: 2,
    columns: 2,
    cellStride: 4,
    width: 24,
    heightLane: 3,
    spawnLane: 3,
    linkedAnchorWidth: 48,
  },
  {
    firstCell: 10,
    rows: 4,
    columns: 3,
    cellStride: 4,
    width: 36,
    heightLane: 3,
    spawnLane: 3,
    linkedAnchorWidth: 72,
  },
  {
    firstCell: 10,
    rows: 4,
    columns: 4,
    cellStride: 4,
    width: 48,
    heightLane: 3,
    spawnLane: 3,
    linkedAnchorWidth: 96,
  },
  {
    firstCell: 1,
    rows: 3,
    columns: 3,
    cellStride: 3,
    width: 36,
    heightLane: 255,
    spawnLane: 255,
    linkedAnchorWidth: 72,
  },
  {
    firstCell: 0,
    rows: 1,
    columns: 1,
    cellStride: 1,
    width: 12,
    heightLane: 255,
    spawnLane: 255,
    linkedAnchorWidth: 24,
  },
] as const satisfies readonly AssetVariantDefinition[];
export const ENTITY_ROLES = [
  { assetVariant: ArtworkVariant.Player, defaultAction: 7 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 1 },
  { assetVariant: ArtworkVariant.TallLeft, defaultAction: 9 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 1 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 2 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 9 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 8 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 1 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 9 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 2 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 1 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 9 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 6 },
  { assetVariant: ArtworkVariant.UpperBand, defaultAction: 1 },
  { assetVariant: ArtworkVariant.FullField, defaultAction: 1 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 6 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 1 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 9 },
  { assetVariant: ArtworkVariant.LowerLeft, defaultAction: 9 },
  { assetVariant: ArtworkVariant.Prop, defaultAction: 7 },
] as const satisfies readonly EntityRoleDefinition[];
export const INTERACTIONS = [
  { height: 228, near: 24, far: 44, action: Impact.Knockdown },
  { height: 225, near: 25, far: 45, action: Impact.Linked },
  { height: 225, near: 25, far: 45, action: Impact.Airborne },
  { height: 225, near: 25, far: 45, action: Impact.Lift },
  { height: 225, near: 25, far: 45, action: Impact.Combination },
  { height: 221, near: 15, far: 50, action: Impact.Light },
  { height: 228, near: 24, far: 44, action: Impact.Stagger },
  { height: 243, near: 15, far: 40, action: Impact.Knockback },
  { height: 228, near: 23, far: 43, action: Impact.Forward },
  { height: 232, near: 23, far: 43, action: Impact.Upper },
  { height: 225, near: 25, far: 45, action: Impact.HeldStrike },
  { height: 229, near: 16, far: 30, action: Impact.Low },
  { height: 241, near: 13, far: 33, action: Impact.Guard },
  { height: 225, near: 25, far: 45, action: Impact.Transform },
  { height: 236, near: 246, far: 15, action: Impact.Combination },
  { height: 240, near: 246, far: 15, action: Impact.Combination },
  { height: 213, near: 15, far: 30, action: Impact.Combination },
  { height: 240, near: 0, far: 12, action: Impact.Combination },
  { height: 240, near: 5, far: 20, action: Impact.Combination },
  { height: 241, near: 5, far: 20, action: Impact.Lift },
  { height: 240, near: 0, far: 16, action: Impact.Combination },
  { height: 240, near: 0, far: 16, action: Impact.Combination },
  { height: 241, near: 0, far: 16, action: Impact.Combination },
  { height: 243, near: 7, far: 20, action: Impact.Combination },
  { height: 241, near: 0, far: 17, action: Impact.Combination },
  { height: 241, near: 0, far: 16, action: Impact.Combination },
  { height: 246, near: 0, far: 16, action: Impact.Airborne },
  { height: 236, near: 12, far: 25, action: Impact.Linked },
  { height: 240, near: 30, far: 58, action: Impact.Knockdown },
] as const satisfies readonly InteractionDefinition[];
/**
 * Index into {@link INTERACTIONS}, named by the impact the hit delivers. Entries 0–13 are the
 * player's hits (one per impact); later entries belong to one attacker each and are named as traced.
 */
export const InteractionId = {
  Knockdown: 0,
  Linked: 1,
  Airborne: 2,
  Lift: 3,
  Combination: 4,
  Light: 5,
  Stagger: 6,
  Knockback: 7,
  Forward: 8,
  Upper: 9,
  HeldStrike: 10,
  Low: 11,
  Guard: 12,
  Transform: 13,
  /** Hit by the mafioso's first and fourth strikes; no other attacker uses it. */
  MafiosoOuterStrike: 16,
  /** Hit by the thrown banana (the gorilla's attack effect, spinBanana). */
  GorillaBanana: 17,
  /** Hit by the gorilla's swinging arms (swingGorillaArms). */
  GorillaArms: 24,
  /** Bumped by the karate fighter's rolling walk (karateGuyWalk). */
  KarateRoll: 19,
  /** Struck by the karate fighter's first (diagonal) hand-blast. */
  KarateDiagonalBlast: 20,
  /** Struck by the karate fighter's second (horizontal) hand-blast. */
  KarateHorizontalBlast: 21,
  /** Struck by the fatty's belly bump (fattyStrike). */
  FattyBelly: 27,
  /** Hit by the thrown basketball (throwBasketball). */
  Basketball: 22,
  /** Bitten by the leaping bulldog (bulldogLinkedAttack). */
  BulldogBite: 23,
  /** The mafioso blade's horizontal (upper) cut. */
  BladeUpperCut: 14,
  /** The mafioso blade's diagonal (lower) cut. */
  BladeLowerCut: 15,
  /** Hit by a thrown object in flight (travelingImpact: the granny's purse, a heart or a bomb). */
  ThrownObjectHit: 18,
  /** Collected by the player (the bonus heart, collectableApproach). */
  Pickup: 26,
  /** Struck by the motorcyclist as he rides through (fallingRecovery); the hit is anchored at 40. */
  RidingMotorcyclist: 28,
} as const;
