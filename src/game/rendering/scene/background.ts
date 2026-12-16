import { panoramaOf, type Panoramas } from './panorama.js';
import { columnAt, WHOLE_STREET_PERCENT } from '../../streets/encounter.js';
import { restartAt, type Street } from '../../streets/street.js';
import type { StreetCamera } from '../../world/street-camera.js';
import type { EntityMotion } from '../../entities/motion.js';
import type { SceneRenderer } from './renderer.js';
import type { PlayerSession } from '../../session/players.js';
import type { StageDirector } from '../../world/stage.js';

/** What the background reads of the game: the camera, the scrolling actors, the renderer's response counters and the stage. */
interface BackgroundWorldContext {
  /** The street pictures; a game without them can play but not show a street. */
  readonly panoramas: Panoramas | undefined;
  readonly camera: Pick<StreetCamera, 'advance' | 'worldColumn'>;
  readonly motion: Pick<EntityMotion, 'scrollActorsLeft'>;
  readonly renderer: Pick<SceneRenderer, 'street'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly stage: Pick<StageDirector, 'encounter'>;
}

export class BackgroundWorld {
  private endColumn: number | undefined;

  constructor(private readonly game: BackgroundWorldContext) {}

  /** Enter the street at the active checkpoint; the column its first visible column is. */
  enterStreet(street: Street): number {
    const { streetId, checkpoint } = this.game.session.active;
    const restart = restartAt(street, checkpoint);

    if (!restart) {
      throw new RangeError(`Street ${String(streetId)} has no restart point ${String(checkpoint)}`);
    }

    const { opens } = restart;
    const panorama = panoramaOf(this.panoramas(), street.panorama, opens.patch);
    const firstColumn = columnAt(street, opens.at ?? 0);

    this.endColumn = columnAt(street, opens.gate ?? WHOLE_STREET_PERCENT);
    this.game.renderer.street = { panorama, firstColumn };

    return firstColumn;
  }

  private panoramas(): Panoramas {
    if (!this.game.panoramas) {
      throw new RangeError('This game was built without street pictures');
    }

    return this.game.panoramas;
  }

  /** The end gate: once the camera reaches the street's last column the background is held. */
  holdAtStreetEnd(): void {
    if (this.endColumn === undefined) {
      throw new Error('Street progress checked before entry');
    }

    if (this.game.camera.worldColumn >= this.endColumn) {
      this.game.stage.encounter.holdAtEnd();
    }
  }

  advanceCamera(): void {
    const distance = this.game.camera.advance(this.game.stage.encounter.scrollGate);

    if (distance > 0) {
      this.game.motion.scrollActorsLeft(distance);
    }
  }
}
