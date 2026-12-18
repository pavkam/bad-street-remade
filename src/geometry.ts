/** Size of a composed game frame in pixels, before the page scales it. */
export const GameResolution = { width: 320, height: 200 } as const;

/** Display proportions shared by game frames and stills, regardless of their pixel dimensions. */
export const DisplayAspectRatio = { width: 4, height: 3 } as const;

/** World units in one column of a panorama. */
export const StreetColumnUnits = 8;

/** Height of the visible street below the status panel in world units. */
export const StreetHeight = 168;
