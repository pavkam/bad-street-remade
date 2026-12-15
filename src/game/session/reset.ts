import type { Cast } from '../actors/cast.js';
import type { GameInput } from '../input/controls.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { StreetCamera } from '../world/street-camera.js';
import type { StageDirector } from '../world/stage.js';
import type { GameSession } from './game-session.js';

/** The owners of session state, each of which can return to its start-of-session values. */
export interface SessionOwners {
  readonly cast: Pick<Cast, 'resetForNewSession'>;
  readonly input: Pick<GameInput, 'resetForNewSession'>;
  readonly gameSession: Pick<GameSession, 'resetForNewSession'>;
  readonly camera: Pick<StreetCamera, 'resetForNewSession'>;
  readonly renderer: Pick<SceneRenderer, 'resetForNewSession'>;
  readonly stage: Pick<StageDirector, 'resetForNewSession'>;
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
  game.gameSession.resetForNewSession();
  game.camera.resetForNewSession();
  game.renderer.resetForNewSession();
  game.stage.resetForNewSession();
}
