import { getPanorama, panoramaColumns } from './panorama.js';
import {
  endColumnOf,
  restartAt,
  type StreetScenery,
  type UnlistedRestartPoint,
} from '../../streets/scenery.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { EntityMotion } from '../../entities/motion.js';
import type { SceneRenderer } from './renderer.js';
import type { PlayerSession } from '../../session/players.js';
import type { StreetRegistry } from '../../streets/registry.js';
import type { StageDirector } from '../../world/stage.js';

/** What the background reads of the game: the camera, the scrolling actors, the renderer's response counters and the stage. */
export interface BackgroundWorldContext {
  readonly camera: Pick<StreetCamera, 'advance' | 'worldColumn'>;
  readonly motion: Pick<EntityMotion, 'scrollActorsLeft'>;
  readonly renderer: Pick<SceneRenderer, 'street'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly stage: Pick<StageDirector, 'encounter'>;
  readonly streets: Pick<StreetRegistry, 'definition'>;
}

export class BackgroundWorld {
  private endColumn: number | undefined;

  constructor(private readonly game: BackgroundWorldContext) {}

  /** Enter the street at the active checkpoint; the column its first visible column is. */
  enterStreet(scenery: StreetScenery, unlistedRestartPoint?: UnlistedRestartPoint): number {
    const { streetId, checkpoint } = this.game.session.active;
    const restart = restartAt({ scenery, unlistedRestartPoint }, checkpoint);
    const panorama = restart && getPanorama(scenery.panorama, restart.index);
    const art = panoramaColumns(scenery.panorama);

    if (!panorama || !art) {
      throw new RangeError(
        `Missing panorama '${scenery.panorama}' for street ${String(streetId)} checkpoint ${String(checkpoint)}`,
      );
    }

    if (
      art.endColumn !== scenery.endColumn ||
      art.firstColumns[restart.index] !== restart.opens.firstColumn
    ) {
      throw new RangeError(
        `Street ${String(streetId)} and the manifest of '${scenery.panorama}' disagree on its columns`,
      );
    }

    this.endColumn = endColumnOf(scenery, restart.index);
    this.game.renderer.street = { panorama, firstColumn: restart.opens.firstColumn };

    return restart.opens.firstColumn;
  }

  /** The end gate: once the camera reaches the street's last column the background is held. */
  holdAtStreetEnd(): void {
    if (this.endColumn === undefined) {
      throw new Error('Street progress checked before entry');
    }

    if (this.game.camera.worldColumn >= this.endColumn) {
      this.game.stage.encounter.scrollGate = 'background-held';
    }
  }

  advanceCamera(): void {
    const distance = this.game.camera.advance(this.game.stage.encounter.scrollGate);

    if (distance > 0) {
      this.game.motion.scrollActorsLeft(distance);
    }
  }
}
