/**
 * The status panel's bar pieces, as pictures (`assets/graphics/hud/<name>.png`, built into the game
 * like the sprites): a gauge's segment filled or depleted and its end cap, one life and the end cap
 * of the lives bar. Each is one glyph cell in the scene's own colours, so the panel copies them
 * where its values say; none of the colour arithmetic of the original's four-colour cells is left.
 */
export const HudPicture = {
  staminaFilled: 'stamina-filled',
  staminaDepleted: 'stamina-depleted',
  staminaEnd: 'stamina-end',
  life: 'life',
  livesEnd: 'lives-end',
} as const;

export type HudPictureName = (typeof HudPicture)[keyof typeof HudPicture];

/** Every name the build expects a picture for, one file each in assets/graphics/hud. */
export const hudPictureNames: readonly HudPictureName[] = Object.values(HudPicture);

/** The key a panel picture has among the pictures a frame is composed with. */
export function hudPictureKey(name: string): string {
  return `hud/${name}`;
}
