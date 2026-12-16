/**

 * What every gorilla and every flying arm of a game share. One gorilla's signal reaches every arm:
 * while a gorilla is throwing, every arm in the air keeps swinging, whichever gorilla threw it;
 * otherwise an arm ends when its gorilla is no longer doing the action it was linked to (as in the
 * original, which held one flag).
 */
export interface GorillaShared {
  armsKeepSwinging: boolean;
}

/** The gorillas' shared values at the start of a game. */
export function newGorillaShared(): GorillaShared {
  return { armsKeepSwinging: false };
}
