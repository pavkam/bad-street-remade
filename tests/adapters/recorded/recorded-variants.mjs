// Test adapter: the fixtures recorded an artwork variant as a number (0 to 9, 255 for a free slot);
// the game refers to the variant's definition, undefined for a free slot.
import { numberOfPose } from './pose-numbers.mjs';
import { actorPoses } from '../../../dist/game/actors/sheets.js';
import { ArtworkVariant, TILE_COLUMN_UNITS } from '../../../dist/game/entities/artwork-rules.js';

/**
 * The ten variants in the order the fixtures numbered them. Two of them no kind selected, so the game
 * no longer has them; the fixtures still index them (the entity-residue and artwork-layout pins), so
 * they are rebuilt here from the neighbours they were laid out like: the lower band is the upper band
 * one half-field down, the three-column variant is the full field one column narrower.
 */
const LOWER_BAND = {
  ...ArtworkVariant.UpperBand,
  region: { ...ArtworkVariant.UpperBand.region, row: 2 },
  heightLane: 3,
  spawnLane: 3,
};
const THREE_COLUMNS = {
  ...ArtworkVariant.FullField,
  region: { ...ArtworkVariant.FullField.region, columns: 3 },
  width: 3 * TILE_COLUMN_UNITS,
};

export const ASSET_VARIANTS = [
  ArtworkVariant.TallLeft,
  ArtworkVariant.TallRight,
  ArtworkVariant.UpperBand,
  LOWER_BAND,
  ArtworkVariant.LowerLeft,
  ArtworkVariant.LowerRight,
  THREE_COLUMNS,
  ArtworkVariant.FullField,
  ArtworkVariant.Player,
  ArtworkVariant.Prop,
];

const FREE_SLOT = 255;

/** The definition of a recorded variant number (undefined for the free-slot value). */
export function variantAt(number) {
  return number === FREE_SLOT ? undefined : ASSET_VARIANTS[number];
}

/** The recorded number of a variant definition (255 for none). */
export function variantNumber(variant) {
  if (variant === undefined) {
    return FREE_SLOT;
  }

  const number = ASSET_VARIANTS.indexOf(variant);

  // An artwork the table does not hold (a renamed or custom variant) has no recorded number.
  if (number < 0) {
    throw new RangeError('The artwork is not one of the recorded variants');
  }

  return number;
}

/** The variant table as it was recorded: one record of the five measures per variant. */
export function recordedVariantTable() {
  // A variant holds its width in world units; the original recorded it in pixels, and the linked
  // anchor's width (scene units) was that width in world units.
  return ASSET_VARIANTS.map(({ region, width, heightLane, spawnLane }) => ({
    region,
    width: width / 2,
    // The original's byte for "no lane" is 255.
    heightLane: heightLane ?? 255,
    spawnLane: spawnLane ?? 255,
    linkedAnchorWidth: width,
  }));
}

/** The roles as they were recorded: each named its artwork variant by number. */
export function recordedRoles(roles) {
  // A role's first frame is its sheet's first pose in the global image order.
  return roles.map(({ artwork, sheet }) => ({
    assetVariant: variantNumber(artwork),
    firstFrame: numberOfPose({ kind: sheet, name: Object.keys(actorPoses[sheet].poses)[0] }),
  }));
}

/** The value with every variant definition inside it replaced by its recorded number. */
export function recordedVariants(value) {
  const index = ASSET_VARIANTS.indexOf(value);

  if (index >= 0) {
    return index;
  }

  if (Array.isArray(value)) {
    return value.map(recordedVariants);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, recordedVariants(inner)]),
  );
}
