/**
 * The status panel's bar pieces, as pictures (`assets/graphics/hud/<name>.png`, built into the game like
 * the sprites): a gauge's segment filled or depleted and its end cap, one life and the end cap of the
 * lives bar. Each is as large as a character.
 */
export const hudPictureNames = [
  'stamina-filled',
  'stamina-depleted',
  'stamina-end',
  'life',
  'lives-end',
] as const;

/** A bar piece that the HUD can request from its picture map. */
export type HudPictureName = (typeof hudPictureNames)[number];
