import { timeoutSteps } from './entry.js';
import type { ActorSpawn } from './entry.js';
import { SpawnBehavior } from '../actors/action.js';
import {
  ActorSize,
  bubbleGivesWayTo,
  isSize,
  maskCellsOf,
  ownerRecordSlot,
  type RoomRequest,
  SIZE_MEASURES,
  type Standing,
  StreetRoom,
  type WhenDenied,
} from './street-room.js';
import { ActorDirection, BoundaryMode, headingOf } from './motion-rules.js';
import { PLAYER_SLOT } from './entity-slots.js';

import { requiredAt, requiredNamed } from '../encoding.js';

import type { EntityRoleDefinition } from '../actors/family-tables.js';
import type { ActorRoster } from '../actors/registry.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { Entity, EntityPool } from './pool.js';
import { EntityKind } from './kinds.js';

/** The street's answer to a request for room: the standing granted, or none and what a denied spawn does. */
interface RoomOutcome {
  readonly standing: Standing | undefined;
  /** The holders in the way when there is no room. */
  readonly blockers: Entity[];
  /** Whether a denied spawn is dropped from the encounter's schedule or waits for room (see `SIZE_MEASURES`). */
  readonly whenDenied: WhenDenied;
}

/**
 * What a spawn did: 'spawned' an actor; 'dropped' the request (the slot already holds an actor, or the
 * size is one that is dropped when there is no room: the street's script goes on); or must 'retry'
 * (there is no room yet and the size waits for it: the script waits).
 */
type SpawnResult = 'spawned' | 'dropped' | 'retry';

/** Gives actors their size and place in the street's room, spawns actors into free slots and releases them. */
export class EntityAssets {
  /** Who holds what in the street: the room reads the actors' standings. */
  readonly room = new StreetRoom(() => this.entities.items);

  constructor(
    private readonly entities: EntityPool,
    private readonly actors: ActorRoster,
    private readonly roles: Readonly<Record<EntityKind, EntityRoleDefinition>>,
    private readonly spawns: Readonly<Record<string, ActorSpawn>>,
    private readonly renderer: Pick<SceneRenderer, 'ownerCells' | 'drawPropWithDoubledLines'>,
  ) {}

  /** Names the owner of the renderer's owner records for the cells a standing covers (the edge mask reads them). */
  assignOwnerRecords(standing: Standing, owner: number | undefined): void {
    for (const cell of maskCellsOf(standing)) {
      const slot = ownerRecordSlot(cell);

      if (slot !== undefined) {
        requiredAt(this.renderer.ownerCells, slot).owner = owner;
      }
    }
  }

  /** The actor leaves its place: the owner records of its cells are no longer its own. */
  leaveRoom(actor: Entity): void {
    const standing = actor.standing;

    if (standing === undefined) {
      throw new RangeError('The slot holds no standing');
    }

    this.assignOwnerRecords(standing, undefined);
  }

  /** Gives the actor the requested size, if there is room for it beside the other actors (itself aside). */
  changeSize(actor: Entity, request: RoomRequest | undefined): boolean {
    if (request === undefined) {
      throw new RangeError('No size was requested');
    }

    actor.previousStanding = actor.standing;
    const { standing } = this.askForRoom(request, actor);

    if (standing === undefined) {
      return false;
    }

    this.leaveRoom(actor);
    this.assignOwnerRecords(standing, actor.slot);
    actor.standing = standing;

    if (SIZE_MEASURES[standing.size].hangsAbove === undefined) {
      throw new Error('A size in the street hangs a set height above the street line');
    }

    actor.y = this.entities.groundRowOf(standing);
    actor.poseChanged = true;
    actor.onFloorLine = false;

    return true;
  }

  /**
   * A speech bubble gives way to anything that needs the top row. Only the first such bubble is
   * cleared, and it is cleared before anyone knows whether the request will succeed.
   */
  bubbleGivesWay(size: ActorSize): void {
    if (!bubbleGivesWayTo(size)) {
      return;
    }

    for (const entity of this.entities.inUse()) {
      if (!isSize(entity.standing, ActorSize.Bubble)) {
        continue;
      }

      this.leaveRoom(entity);
      this.entities.free(entity);
      break;
    }
  }

  /**
   * Where the street has room for the requested size beside the actors now (`StreetRoom.ask`), after a
   * speech bubble has given way. A spawn that finds no room is dropped when its size is a walker (an
   * ordinary or tall enemy: the encounter goes on without it) and waits for room when it is not (the
   * motorcyclist, a prop, a bubble); `SIZE_MEASURES` says which, with the reason. Measured on the 88 recorded
   * plays: 36 spawns are dropped, every one while the motorcyclist holds the street (28 ordinary, 8 tall).
   */
  askForRoom(request: RoomRequest, replacing?: Entity): RoomOutcome {
    this.bubbleGivesWay(request.size);
    const { standing, blockers } = this.room.ask(request, replacing);

    return { standing, blockers, whenDenied: SIZE_MEASURES[request.size].whenDenied };
  }

  resetEntityPool(): void {
    this.actors.clear();

    for (const record of this.renderer.ownerCells) {
      record.savedOwner = undefined;
      record.owner = undefined;
    }

    for (const entity of this.entities.allSlots()) {
      this.entities.free(entity);
      entity.motion.updatesLeft = undefined;
      entity.motion.fraction = 0;
      entity.x = 0;
    }
  }

  initializeEntityActionState(actor: Entity, behavior: SpawnBehavior): void {
    this.actors.release(actor.slot);

    actor.direction = ActorDirection.Right;
    actor.timeout.passed = false;
    actor.shownFrame.updatesLeft = 0;
    actor.shownFrame.justStarted = false;
    actor.selectedPose = undefined;
    actor.poseChanged = false;
    const created = this.actors.of(actor);

    // A new actor starts linked to the player.
    created.linkedTo(this.entities.player);
    created.initializeBehavior(behavior);
  }

  initializeEntityFromDescriptor(
    actor: Entity,
    preset: string,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const definition = this.spawns[preset];

    if (definition === undefined) {
      throw new RangeError(`Missing spawn preset ${preset}`);
    }

    const role = definition.role;

    actor.health = definition.health;

    if (actor.standing !== undefined) {
      return 'dropped';
    }

    // The player only ever stands in the first slot (PLAYER_SLOT). Another actor may take that slot
    // while no player lives, so the reverse is not checked.
    if (role === EntityKind.Player && actor.slot !== PLAYER_SLOT) {
      throw new RangeError(
        `The player spawns into the first slot (slot ${String(PLAYER_SLOT)}) only, not slot ${String(actor.slot)}: ${preset}.`,
      );
    }

    const { standing, whenDenied } = this.askForRoom({
      size: requiredNamed(this.roles, role).size,
    });

    if (standing === undefined) {
      return whenDenied === 'waits' ? 'retry' : 'dropped';
    }

    this.assignOwnerRecords(standing, actor.slot);
    actor.spawnPreset = preset;
    actor.role = role;

    actor.standing = standing;
    actor.previousStanding = standing;

    if (standing.size === ActorSize.Prop) {
      this.renderer.drawPropWithDoubledLines();
    }

    this.resetMotionAndFrames(actor, standing);
    this.initializeEntityActionState(actor, behavior);
    this.placeAtEntry(actor, definition, standing);

    return 'spawned';
  }

  /** A new actor starts still, undrawn and without a target; props and bubbles act at once. */
  private resetMotionAndFrames(actor: Entity, standing: Standing): void {
    actor.onFloorLine = false;
    actor.horizontalDelta = 0;
    actor.offscreenSide = undefined;
    actor.boundaryMode = BoundaryMode.Offscreen;
    actor.poseChanged = false;
    actor.selectedPose = undefined;
    actor.motion.updatesLeft = undefined;
    actor.target = undefined;
    actor.actionLockTicks = isSize(standing, ActorSize.Prop, ActorSize.Bubble) ? 1 : 0;
  }

  /** Puts the actor at its entry point, facing the way it walks in, on the row of its lane. */
  private placeAtEntry(actor: Entity, definition: ActorSpawn, standing: Standing): void {
    const { x, facing } = definition.entry;
    const row = this.entities.groundRowOf(standing);

    actor.timeout.stepsLeft =
      definition.timeoutSeconds === undefined ? undefined : timeoutSteps(definition.timeoutSeconds);
    actor.x = x;
    actor.facing = facing;
    actor.seen.facing = facing;
    actor.direction = headingOf(facing);
    actor.y = row;
    actor.seen.groundRow = row;
  }
}
