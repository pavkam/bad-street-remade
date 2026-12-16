/**
 * What every gorilla and every flying arm of a game share. One gorilla's signal reaches every arm:
 * while a gorilla has the bypass on, no arm in play gives way to a changed command of its linked actor,
 * whichever gorilla threw it (as in the original, which held one flag).
 */
export interface GorillaShared {
  linkedCommandBypass: boolean;
}

/** The gorillas' shared values at the start of a game. */
export function newGorillaShared(): GorillaShared {
  return { linkedCommandBypass: false };
}
