import type { EntityPool } from './pool.js';

/** Shows each entity the pose its actor selected. */
export class EntityFrames {
  constructor(private readonly entities: EntityPool) {}

  /**
   * Shows the selected pose of every actor in use whose pose changed (the browser renders its
   * bitmap's pixels directly), then clears the change marks of every slot.
   */
  showSelectedPoses(): void {
    for (const { entity } of this.entities.inUse()) {
      if (entity.poseChanged) {
        entity.shownPose = entity.selectedPose;
      }
    }

    for (const { entity } of this.entities.allSlots()) {
      entity.poseChanged = false;
    }
  }
}
