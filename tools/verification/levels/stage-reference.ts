import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../game-rules.js';
import type { StageStep } from '../../data/stage-scripts.js';
import type { GameComponents } from '../components.js';

export interface StageScriptResult {
  yielded: boolean;
  cursor: StageStep | null;
  spawned: number;
}
/** Owns stage progression and follows typed spawn records directly. */
export class StageDirector {
  stageScriptCursor: StageStep | null = null;
  savedReturn: StageStep | null = null;
  blockingSpawn = 0;
  spawnPosition = 0;
  pendingDescriptor = 0;
  progressSnapshot = 0;
  streamMarker = 0;
  finished = 0;
  constructor(readonly game: GameComponents) {}
  /** Test-harness compatibility: keep the pre-migration initialization path selected. */
  initializeLevel(): boolean {
    return false;
  }
  interpretStageSpawnBytecode(): StageScriptResult {
    this.game.entities.advanceEntityTimeouts();
    let cursor = this.stageScriptCursor;
    let spawned = 0;
    const finish = (): StageScriptResult => {
      this.stageScriptCursor = cursor;

      return { yielded: true, cursor, spawned };
    };

    if (!(this.pendingDescriptor & BYTE_HIGH_BIT)) {
      const free = this.game.entities.checkSpawnCapacityAndFindSlot();

      if (free.available) {
        const result = this.game.entityAssets.initializeEntityFromDescriptor(
          free.slot,
          this.pendingDescriptor,
          0,
        );

        if (result.accepted) {
          this.pendingDescriptor = 255;

          if (result.initialized) {
            spawned++;
          }
        }
      }

      return finish();
    }

    for (;;) {
      if (!cursor) {
        throw new Error('Stage has no spawn continuation');
      }

      const instruction: StageStep = cursor;

      switch (instruction.kind) {
        case 'spawn': {
          const free = this.game.entities.checkSpawnCapacityAndFindSlot();
          let accepted = false;
          let entity = -1;

          if (free.available) {
            entity = free.slot;
            const result = this.game.entityAssets.initializeEntityFromDescriptor(
              entity,
              instruction.descriptor,
              this.spawnPosition,
            );

            accepted = result.accepted;

            if (result.initialized) {
              spawned++;
            }
          }

          if (accepted) {
            if (requiredAt(this.game.entities.items, entity).role === EntityRole.Player) {
              cursor = instruction.next;

              return finish();
            }
          } else if (this.blockingSpawn === 0) {
            return finish();
          }

          cursor = instruction.next;
          this.spawnPosition = 0;
          break;
        }

        case 'incrementDifficulty':
          this.game.session.active.difficulty =
            (this.game.session.active.difficulty + 1) & BYTE_MASK;
          cursor = instruction.next;
          break;
        case 'setSpawnPosition':
          this.spawnPosition = instruction.position;
          cursor = instruction.next;
          break;
        case 'snapshotProgress':
          this.progressSnapshot = this.game.background.worldColumn & BYTE_MASK;
          cursor = instruction.next;
          break;
        case 'relativeProgressBranch':
        case 'absoluteProgressBranch': {
          const threshold =
            (instruction.threshold +
              (instruction.kind === 'relativeProgressBranch' ? this.progressSnapshot : 0)) &
            BYTE_MASK;

          if (threshold >= (this.game.background.worldColumn & BYTE_MASK)) {
            this.blockingSpawn = 255;
            cursor = instruction.target;

            return finish();
          }

          this.blockingSpawn = 0;
          cursor = instruction.next;
          break;
        }

        case 'relativeProgressWait':
        case 'absoluteProgressWait': {
          const threshold =
            (instruction.threshold +
              (instruction.kind === 'relativeProgressWait' ? this.progressSnapshot : 0)) &
            BYTE_MASK;

          if (threshold >= (this.game.background.worldColumn & BYTE_MASK)) {
            return finish();
          }

          cursor = instruction.next;
          break;
        }

        case 'returnSavedStageStream':
          cursor = this.savedReturn;
          break;
        case 'callStageStream':
          this.savedReturn = instruction.next;
          cursor = instruction.target;
          break;
        case 'triggerEntityKind': {
          const kind = instruction.descriptor;

          for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
            const actor = requiredAt(this.game.entities.items, entity);

            if (
              isUnusedEntityRole(actor.role) ||
              actor.assetVariant === 9 ||
              entity === this.game.entities.playerEntitySlot
            ) {
              continue;
            }

            if (kind & BYTE_HIGH_BIT || kind === actor.descriptorKind) {
              actor.timeoutTrigger = 1;
            }
          }

          cursor = instruction.next;
          break;
        }

        case 'branchWhileEntitiesRemain': {
          const kind = instruction.descriptor;
          const counts = this.game.entities.countActiveEntitiesAndKindMatches(kind);
          const remaining = kind & BYTE_HIGH_BIT ? counts.active : counts.matching;

          if (remaining !== 0) {
            this.blockingSpawn = 255;
            cursor = instruction.target;

            return finish();
          }

          this.blockingSpawn = 0;
          cursor = instruction.next;
          break;
        }

        case 'setStageStreamMarker':
          this.streamMarker = instruction.marker;
          cursor = instruction.next;
          break;
        case 'finishSpawnStream':
          this.finished = 255;

          return finish();
      }
    }
  }
}
