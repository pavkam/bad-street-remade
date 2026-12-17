/** The colours the game paints itself, as 0xRRGGBB; pictures bring their own. */
export const SCREEN_COLOURS = {
  /** Blue, behind the status panel, the text and every screen without a street. */
  ground: 0x0000aa,
  /** Yellow, the words on the panel and the screens. */
  text: 0xffff55,
  /** White, the panel's figures and the menu's title. */
  highlight: 0xffffff,
} as const;
