import { panoramaOf, type Panoramas } from '../rendering/scene/panorama.js';
import { columnAt } from './encounter.js';
import { restartAt, type Street } from './street.js';
import type { StreetCamera } from '../world/street-camera.js';
import type { EntityMotion } from '../entities/motion.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { PlayerSession } from '../session/players.js';
import type { StageDirector } from '../world/stage.js';

/** What the run needs of the game: the camera, the actors' motion, where the street is shown, the player and the stage. */
interface StreetRunContext {
  /** The street pictures; a game without them can play but not show a street. */
  readonly panoramas: Panoramas | undefined;
  readonly camera: Pick<StreetCamera, 'advance' | 'worldColumn'>;
  readonly motion: Pick<EntityMotion, 'scrollActorsLeft' | 'update'>;
  readonly renderer: Pick<SceneRenderer, 'street'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly stage: Pick<StageDirector, 'encounter'>;
}

/** The run along a street: the player enters it, every frame moves it on, and it holds at its end. */
export class StreetRun {
  private endColumn: number | undefined;

  constructor(private readonly game: StreetRunContext) {}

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

    this.endColumn = columnAt(street, opens.gate ?? 100);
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

  /**
   * One frame's update, before the picture is drawn: the camera moves on, then the actors. It also runs
   * on frames that show no street (a card, the menu).
   */
  update(): void {
    this.advanceCamera();
    this.game.motion.update();
  }

  /** The camera follows as far as the encounter lets it; what it scrolls by carries the actors left. */
  advanceCamera(): void {
    const distance = this.game.camera.advance(this.game.stage.encounter.scrollGate);

    if (distance > 0) {
      this.game.motion.scrollActorsLeft(distance);
    }
  }
}
