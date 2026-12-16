/**
 * What every granny of a game shares: one chance for all of them. The latest granny to start her
 * patrol sets it and every granny rolls against it, so a second granny's patrol can change the odds
 * the first is still rolling (as in the original, which held one value).
 */
export interface GrannyShared {
  /** The chance in percent that a granny throws her purse each time she looks; none until one sets it. */
  throwChancePercent: number;
}

/** The grannies' shared values at the start of a game. */
export function newGrannyShared(): GrannyShared {
  return { throwChancePercent: 0 };
}
