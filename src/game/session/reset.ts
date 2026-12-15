import type { ActorRoster } from '../actors/registry.js';
import type { GameTiming } from '../clock.js';
import type { EntityPool } from '../entities/pool.js';
import type { GameInput } from '../input/controls.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { StreetCamera } from '../world/street-camera.js';
import type { StageDirector } from '../world/stage.js';
import type { GameHud } from './hud.js';
import type { PlayerSession } from './players.js';

/** The owners of session state, each of which can return to its start-of-session values. */
export interface SessionOwners {
  readonly actors: Pick<ActorRoster, 'clear'>;
  readonly entities: Pick<EntityPool, 'resetForNewSession'>;
  readonly input: Pick<GameInput, 'resetForNewSession'>;
  readonly session: Pick<PlayerSession, 'resetForNewSession'>;
  readonly camera: Pick<StreetCamera, 'resetForNewSession'>;
  readonly renderer: Pick<SceneRenderer, 'resetForNewSession'>;
  readonly stage: Pick<StageDirector, 'resetForNewSession'>;
  readonly hud: Pick<GameHud, 'resetForNewSession'>;
  readonly timing: Pick<GameTiming, 'resetForNewSession'>;
}

/** Return every owner of session state to its start-of-session values. */
export function resetSessionWorkspace(game: SessionOwners): void {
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
