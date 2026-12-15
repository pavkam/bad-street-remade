import { STREET_CUES, type StreetCues } from './street-cues.js';
import { getPanorama, panoramaColumns } from '../rendering/scene/panorama.js';
import { endColumnOf, type StreetScenery } from '../streets/scenery.js';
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
  readonly renderer: Pick<
    SceneRenderer,
    'profile' | 'responsePending' | 'advanceResponse' | 'street'
  >;
  readonly session: Pick<PlayerSession, 'active'>;
  readonly stage: Pick<StageDirector, 'encounter'>;
  readonly streets: Pick<StreetRegistry, 'definition'>;
}

/** A picture without a row of scenery checks draws only the base group. */
const NO_CUES: StreetCues = { extraHitGroupsOnEntry: 0, extraHitGroupsByColumn: {} };

export class BackgroundWorld {
  private entry: { readonly cues: StreetCues; readonly endColumn: number } | undefined;
  private lastCheckedColumn: number | undefined;

  constructor(private readonly game: BackgroundWorldContext) {}

  /** Enter the street at the active checkpoint; the column its first visible column is. */
  enterStreet(scenery: StreetScenery): number {
    const { streetId, checkpoint } = this.game.session.active;
    const profile = this.game.renderer.profile === 'ega' ? 'ega' : 'cga';
    const panorama = getPanorama(scenery.panorama, checkpoint, profile);
    const opens = scenery.checkpoints[checkpoint];
    const art = panoramaColumns(scenery.panorama);

    if (!panorama || !opens || !art) {
      throw new RangeError(
        `Missing panorama '${scenery.panorama}' for street ${String(streetId)} checkpoint ${String(checkpoint)}`,
      );
    }

    if (art.endColumn !== scenery.endColumn || art.firstColumns[checkpoint] !== opens.firstColumn) {
      throw new RangeError(
        `Street ${String(streetId)} and the manifest of '${scenery.panorama}' disagree on its columns`,
      );
    }

    this.entry = {
      cues: STREET_CUES[scenery.panorama]?.[checkpoint] ?? NO_CUES,
      endColumn: endColumnOf(scenery, checkpoint),
    };
    this.lastCheckedColumn = undefined;
    this.game.renderer.street = { panorama, firstColumn: opens.firstColumn };

    return opens.firstColumn;
  }

  updateStreetCues(): void {
    const entry = this.entry;

    if (!entry) {
      throw new Error('Street progress checked before entry');
    }

    const column = this.game.camera.worldColumn;

    if (this.game.renderer.responsePending) {
      // Even a repeated stop or an end hold samples once. Additional samples
      // occur only on the first check of a column, including the entry itself.
      let groups = 1;

      if (this.lastCheckedColumn === undefined) {
        groups += entry.cues.extraHitGroupsOnEntry;
      } else if (column !== this.lastCheckedColumn) {
        groups += entry.cues.extraHitGroupsByColumn[column] ?? 0;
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

    this.game.renderer.advanceResponse();
  }
}
