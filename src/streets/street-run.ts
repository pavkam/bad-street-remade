import type { Street } from './street.js';
import type { StreetCamera } from './street-camera.js';
import type { SlotMotion } from '../actors/motion.js';
import type { StreetScenery } from '../rendering/panorama.js';
import type { GameSession } from '../game-session.js';
import type { StageDirector } from './stage.js';
import type { Screen } from '../rendering/screen.js';

/** What the run needs of the game: the camera, the actors' motion, where the street is shown, the player and the stage. */
interface StreetRunContext {
  readonly camera: Pick<StreetCamera, 'advance' | 'worldColumn'>;
  readonly motion: Pick<SlotMotion, 'scrollActorsLeft' | 'update'>;
  readonly scenery: Pick<StreetScenery, 'enter' | 'followCamera'>;
  readonly screen: Pick<Screen, 'picture'>;
  readonly session: Pick<GameSession, 'active'>;
  readonly stage: Pick<StageDirector, 'encounter'>;
}

/** The run along a street: the player enters it, every frame moves it on, and it holds at its end. */
export class StreetRun {
  private endColumn: number | undefined;

  constructor(private readonly game: StreetRunContext) {}

  /** Enter the street at the active checkpoint; the column its first visible column is. */
  enterStreet(street: Street): number {
    const { streetId, checkpoint } = this.game.session.active;
    const restart = street.restartAt(checkpoint);

    if (!restart) {
      throw new RangeError(`Street ${String(streetId)} has no restart point ${String(checkpoint)}`);
    }

    const { opens } = restart;
    const firstColumn = street.columnAt(opens.at ?? 0);

    this.endColumn = street.columnAt(opens.gate ?? 100);
    this.game.scenery.enter(
      opens.panorama ?? street.panorama,
      firstColumn,
      this.game.screen.picture,
    );

    return firstColumn;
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
    this.game.scenery.followCamera();
  }

  /** The camera follows as far as the encounter lets it; what it scrolls by carries the actors left. */
  advanceCamera(): void {
    const distance = this.game.camera.advance(this.game.stage.encounter.scrollGate);

    if (distance > 0) {
      this.game.motion.scrollActorsLeft(distance);
    }
  }
}
