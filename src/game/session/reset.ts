/** Something that holds session state and can return to its start-of-session values. */
export interface SessionOwner {
  resetForNewSession(): void;
}

/** The owners of session state; the order they are reset in is in `resetSessionWorkspace`. */
export interface SessionOwners {
  readonly actors: SessionOwner;
  readonly cast: SessionOwner;
  readonly input: SessionOwner;
  readonly match: SessionOwner;
  readonly camera: SessionOwner;
  readonly renderer: SessionOwner;
  readonly stage: SessionOwner;
}

/**
 * Return every owner of session state to its start-of-session values. No reset reads another owner's
 * state (traced on #743, and shown by running them in four orders), so the order does not matter. The
 * one order inside an owner: the actors clear before the entity records go (`ActorRoster`).
 */
export function resetSessionWorkspace(game: SessionOwners): void {
  game.actors.resetForNewSession();
  game.cast.resetForNewSession();
  game.input.resetForNewSession();
  game.match.resetForNewSession();
  game.camera.resetForNewSession();
  game.renderer.resetForNewSession();
  game.stage.resetForNewSession();
}
