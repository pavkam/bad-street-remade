import { type BackgroundLayoutId, STREET_CUES, type StreetCues } from '../../data/backgrounds.js';
import { getStreetPicture } from '../../data/street-pictures.js';
import { BYTE_HIGH_BIT, requiredAt } from '../encoding.js';
import { VideoMode } from '../rendering/video-format.js';
import type { GameComponents } from '../components.js';

export class BackgroundWorld {
  stageLayoutSelector: BackgroundLayoutId = 0;
  private entry: StreetCues | undefined;
  private lastCheckedColumn: number | undefined;

  constructor(readonly game: GameComponents) {}

  enterStreet(layout: BackgroundLayoutId): number {
    const { variant, difficulty } = this.game.session.active;
    const profile = this.game.renderer.videoMode === VideoMode.Ega ? 'ega' : 'cga';
    const picture = getStreetPicture(
      this.game.levels.definition(variant).artVariant ?? variant,
      difficulty,
      profile,
    );
    const entry = requiredAt(requiredAt(STREET_CUES, layout), difficulty);

    if (!picture) {
      throw new RangeError(
        `Missing street picture for level ${String(variant)} checkpoint ${String(difficulty)}`,
      );
    }

    this.stageLayoutSelector = layout;
    this.entry = entry;
    this.lastCheckedColumn = undefined;
    this.game.renderer.street = { picture, firstColumn: entry.firstColumn };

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
        this.game.camera.sampleHitOffsets(this.game.randomInteger);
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
      this.game.renderer.rendererResponseCount = response === 0 ? 255 : response - 1;
      const offset = this.game.camera.hitOffsetPixels(response);

      this.game.renderer.rendererResponsePhase = offset;
      this.game.renderer.rendererCombinedPhase = this.game.camera.phaseDuringHit(offset);
    }
  }
}
