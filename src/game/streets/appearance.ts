import { Ink, type SceneColor } from '../rendering/raster/sprite-colours.js';

export interface StreetPalette {
  readonly primary: SceneColor;
  readonly secondary: SceneColor;
  readonly backdrop: SceneColor;
}

/** Shared by eight streets; individual city columns retain their own tile colors. */
export const DEFAULT_STREET_PALETTE = {
  primary: Ink.lightGrey,
  secondary: Ink.lightCyan,
  backdrop: Ink.darkGrey,
} as const satisfies StreetPalette;

/** Streets three and eight change only the primary foreground slot. */
export const GREEN_STREET_PALETTE = {
  ...DEFAULT_STREET_PALETTE,
  primary: Ink.green,
} as const satisfies StreetPalette;
