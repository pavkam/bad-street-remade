import { SceneColor } from '../rendering/scene/colors.js';

export interface LevelPalette {
  readonly primary: SceneColor;
  readonly secondary: SceneColor;
  readonly backdrop: SceneColor;
}

/** Shared by eight streets; individual city columns retain their own tile colors. */
export const DEFAULT_LEVEL_PALETTE = {
  primary: SceneColor.LightGray,
  secondary: SceneColor.BrightCyan,
  backdrop: SceneColor.DarkGray,
} as const satisfies LevelPalette;

/** Streets three and eight change only the primary foreground slot. */
export const GREEN_LEVEL_PALETTE = {
  ...DEFAULT_LEVEL_PALETTE,
  primary: SceneColor.Green,
} as const satisfies LevelPalette;
