/** Artwork in assets/graphics/hud. The opaque background covers the panel and its spacer. */
export const hudPictureNames = [
  'background',
  'stamina-filled',
  'stamina-depleted',
  'stamina-end',
  'life',
  'lives-end',
] as const;

/** A picture that the HUD can request from its picture map. */
export type HudPictureName = (typeof hudPictureNames)[number];
