import type { GameComponents } from '../components.js';

/** Return every owner of session state to its start-of-session values. */
export function resetSessionWorkspace(game: GameComponents): void {
  game.actors.clear();
  game.entities.resetForNewSession();
  game.input.resetForNewSession();
  game.session.resetForNewSession();
  game.camera.resetForNewSession();
  game.renderer.resetForNewSession();
  game.stage.resetForNewSession();
  game.hud.resetForNewSession();
  game.timing.resetForNewSession();
}
