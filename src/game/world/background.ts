import { type BackgroundLayoutId, STREET_CUES, type StreetCues } from './street-cues.js';
import { getPanorama } from '../rendering/scene/panorama.js';
import { BYTE_HIGH_BIT, requiredAt } from '../encoding.js';
import { RESPONSE_IDLE } from '../rendering/scene/view.js';
import type { StreetCamera } from './street-camera.js';
import type { EntityMotion } from '../entities/motion.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { PlayerSession } from '../session/players.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { StageDirector } from './stage.js';
import type { RandomInteger } from '../random.js';

/** What the background reads of the game: the camera, the scrolling actors, the renderer's response counters and the stage. */
export interface BackgroundWorldContext {
  readonly camera: Pick<StreetCamera, 'advance' | 'consumeHitOffsetDraws' | 'worldColumn'>;
  readonly motion: Pick<EntityMotion, 'scrollActorsLeft'>;
  readonly randomInteger: RandomInteger;
  readonly renderer: Pick<SceneRenderer, 'profile' | 'rendererResponseCount' | 'street'>;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly stage: Pick<StageDirector, 'encounter'>;
  readonly streets: Pick<StreetRegistry, 'definition'>;
}

export class BackgroundWorld {
  stageLayoutSelector: BackgroundLayoutId = 0;
  private entry: StreetCues | undefined;
  private lastCheckedColumn: number | undefined;

  constructor(private readonly game: BackgroundWorldContext) {}

  enterStreet(layout: BackgroundLayoutId): number {
    const { streetId, checkpoint } = this.game.session.active;
    const profile = this.game.renderer.profile === 'ega' ? 'ega' : 'cga';
    const panorama = getPanorama(
      this.game.streets.definition(streetId).artVariant ?? streetId,
      checkpoint,
      profile,
    );
    const entry = requiredAt(requiredAt(STREET_CUES, layout), checkpoint);

    if (!panorama) {
      throw new RangeError(
        `Missing panorama for street ${String(streetId)} checkpoint ${String(checkpoint)}`,
      );
    }

    this.stageLayoutSelector = layout;
    this.entry = entry;
    this.lastCheckedColumn = undefined;
    this.game.renderer.street = { panorama, firstColumn: entry.firstColumn };

    return entry.firstColumn;
  }

  updateStreetCues(): void {
    const entry = this.entry;

    if (!entry) {
      throw new Error('Street progress checked before entry');
    }

    const column = this.game.camera.worldColumn;

    if (!(this.game.renderer.rendererResponseCount & BYTE_HIGH_BIT)) {
      // Even a repeated stop or an end hold samples once. Additional samples
      // occur only on the first check of a column, including the entry itself.
      let groups = 1;

      if (this.lastCheckedColumn === undefined) {
        groups += entry.extraHitGroupsOnEntry;
      } else if (column !== this.lastCheckedColumn) {
        groups += entry.extraHitGroupsByColumn[column] ?? 0;
      }

      for (let i = 0; i < groups; i++) {
        this.game.camera.consumeHitOffsetDraws(this.game.randomInteger);
      }
    }

    this.lastCheckedColumn = column;

    if (column >= entry.endColumn) {
      this.game.stage.encounter.scrollGate = 'background-held';
    }
  }

  advanceCamera(): void {
    const distance = this.game.camera.advance(this.game.stage.encounter.scrollGate);

    if (distance > 0) {
      this.game.motion.scrollActorsLeft(distance);
    }

    const response = this.game.renderer.rendererResponseCount;

    if (!(response & BYTE_HIGH_BIT)) {
      this.game.renderer.rendererResponseCount = response === 0 ? RESPONSE_IDLE : response - 1;
    }
  }
}
