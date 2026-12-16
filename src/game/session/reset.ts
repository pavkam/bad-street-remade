/** Something that holds session state and can return to its start-of-session values. */
export interface SessionOwner {
  resetForNewSession(): void;
}

/** The owners of session state; the order they are reset in is in `resetSessionWorkspace`. */
export interface SessionOwners {
  readonly cast: SessionOwner;
  readonly input: SessionOwner;
  readonly match: SessionOwner;
  readonly camera: SessionOwner;
  readonly renderer: SessionOwner;
  readonly stage: SessionOwner;
}

/**
 * Return every owner of session state to its start-of-session values. No reset reads another owner's
 * state (traced on #743, and shown by running them in four orders), so the order does not matter,
 * except that the cast clears its actors before the entity records go: an actor with cleanup code
 * would read its own record while it is cancelled.
 */
export function resetSessionWorkspace(game: SessionOwners): void {
  game.cast.resetForNewSession();
  game.input.resetForNewSession();
  game.match.resetForNewSession();
  game.camera.resetForNewSession();
  game.renderer.resetForNewSession();
  game.stage.resetForNewSession();
}
