/** Which player's turn it is on the panels: none before a game starts, then player one or two. */
export const PlayerOrdinal = { None: 0, First: 1, Second: 2 } as const;
export type PlayerOrdinal = (typeof PlayerOrdinal)[keyof typeof PlayerOrdinal];

/** The turn passes between the two players. */
export function otherPlayerOrdinal(ordinal: PlayerOrdinal): PlayerOrdinal {
  return ordinal === PlayerOrdinal.First ? PlayerOrdinal.Second : PlayerOrdinal.First;
}
