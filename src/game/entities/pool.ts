import { ArtworkVariant, type AssetVariantDefinition } from './artwork-rules.js';
import { EntityKind } from './kinds.js';
import { Interruption, LinkedState } from '../actors/action.js';
import { ActorDirection, BoundaryMode, Facing, type MotionUpdates } from './motion-rules.js';
import { ENTITY_CAPACITY, MAX_SHARED_ASSET_OWNERS } from './entity-slots.js';
import { requiredAt } from '../encoding.js';
import { GameParameters } from '../parameters.js';
import type { InteractionDefinition } from '../actors/interactions.js';
import { INITIAL_POSE, type Pose } from '../actors/sheets.js';

/**
 * What the player last saw of an entity: the values the last render step committed. They are written
 * together (the snapshot of the geometry and the projection of the positions) and read by the hits,
 * the placement and the drawing instead of the actor's fresh choice, so an actor that changes its
 * pose, facing or position during an update is judged by what was drawn until the next render step.
 * A launched entity has seen nothing yet, so it carries the last occupant of its slot.
 */
export interface Seen {
  /** `shownPose` as it was at the start of the update. */
  pose: Pose | undefined;
  /**
   * The facing the last render step committed, which hit tests and the mirror shift read. A script
   * (or the turn at a street edge) changes `facing` at once; this follows at the next render step.
   */
  facing: Facing;
  /**
   * Where the actor's origin lies for the rules, in world units on the rule grid (0 to 511): x cut
   * down to the grid, plus the mirror offset while it faces left.
   */
  projectedX: number;
  /** The row the actor stands on, as hits measure it: its row, less the player's moving offset. */
  groundRow: number;
  /**
   * `y` as it was at the last update that had a frame pending. The street prop's first band reads it
   * even in updates with none pending, so it can lag `y` (pinned by the geometry decision chains).
   */
  height: number;
}

/** The blow that last struck an actor and where its attacker stood. A record starts with no hit. */
export interface Blow {
  /** The hit that struck the actor; undefined until one has. */
  by: InteractionDefinition | undefined;
  /**
   * How far from the attacker's anchor the struck actor lines its own up (world units); undefined
   * when the hit asks for no alignment. A new record shifts by 0.
   */
  anchorShift: number | undefined;
  /** The attacker's place on its page when it struck, kept level with the street as it scrolls. */
  strikerAnchorX: number;
  /** The heading of the attacker that struck the actor (or, for the player, the side the opponent is on). */
  direction: ActorDirection;
}

/** An actor's horizontal motion: how long it goes on, how fast, and the part of a unit it has not yet moved. */
export interface Motion {
  /** How many more updates the actor keeps moving on its own, or `MotionUpdates.Continuous`; undefined holds it still. */
  updatesLeft: MotionUpdates;
  /**
   * The horizontal motion in progress, in 256ths of a world unit per update, negative to the left: the last speed
   * frame's speed turned to the direction presented, 0 at every selection, turned by a street-edge
   * turn. A launched actor copies it beside its creator's direction, so the two differ for such an
   * actor (a speech bubble).
   */
  speed: number;
  /** The fractional part of x, in 256ths of a world unit. */
  fraction: number;
}

/** The frame an actor shows: how long is left of it and whether it has had an update yet. */
export interface ShownFrame {
  /** Updates left of the shown frame. */
  updatesLeft: number;
  /**
   * Whether the shown frame is on its first update: set when a frame is presented, cleared by the
   * first countdown or a reset. Motion moves the actor by the whole frame's distance then.
   */
  justStarted: boolean;
}

/** An actor's timer. */
export interface Timeout {
  /**
   * Countdown steps left before the actor times out; undefined for an actor without a timer. A timer
   * that reaches 0 sets `passed` and is disabled one countdown step later.
   */
  stepsLeft: number | undefined;
  /** The actor has timed out (its timer ran down, or its encounter ended): it leaves when it can. */
  passed: boolean;
}

/** One band of the picture's height: the distance the prop's anchor and the first owner cell differ by. */
export const LANE_BAND_HEIGHT = 42;
/** The street line: the row an actor standing on the street has its feet on. */
export const STREET_LINE_ROW = 227;

/** The floor row: where an actor whose artwork variant has no height lane stands and starts. */
export const FLOOR_ROW = 236;

/** The rows the vertical motion phase (0 to 3) moves an actor by. */
export const VERTICAL_MOTION_STEPS = [18, 14, 10, 6] as const;

/** The artwork an actor holds; an actor in a free slot has none and cannot be measured. */
export function heldArtwork(actor: Entity): AssetVariantDefinition {
  if (actor.artwork === undefined) {
    throw new RangeError('The actor holds no artwork');
  }

  return actor.artwork;
}

export type SlotSearch =
  | {
      found: true;
      slot: number;
    }
  | {
      found: false;
    };
type SpawnCapacity =
  | {
      available: true;
      slot: number;
      occupiedAssets: number;
    }
  | {
      available: false;
      occupiedAssets: number;
    };

/** Everything the game knows about one on-screen actor: the pool holds five of them. */
export interface Entity {
  /** The entity's place in the pool (its index in `items`). */
  readonly slot: number;
  /** The blow that last struck this actor, and where its attacker stood; see `Blow`. */
  blow: Blow;
  /** An EntityKind or a kind registered beside the built-in ones; a free slot has none. */
  role: EntityKind | undefined;
  /** The actor's timer and whether it has run out; see `Timeout`. */
  timeout: Timeout;
  health: number;
  /**
   * The actor's heading: +1 right, -1 left. It follows `facing` when an action is selected, but a
   * blow, a launch and the bomb's bounce set it without turning the picture, so it is its own value.
   */
  direction: ActorDirection;
  horizontalDelta: number;
  actionMode: Interruption;
  x: number;
  y: number;
  facing: Facing;
  /** The artwork the actor holds; undefined for a free slot. */
  artwork: AssetVariantDefinition | undefined;
  /**
   * Whether the player stands on the floor line. The original kept a height frame for every actor
   * (12 for the player on the floor line); only this is read (docs/removed-actor-routines.md).
   */
  onFloorLine: boolean;
  /** The preset the actor was spawned from; several presets share one kind (two mafiosos, two grannies). */
  spawnPreset: string | undefined;
  /** What the last render step left of this entity: what the hits and placement read. */
  seen: Seen;
  /**
   * The pose the entity draws now, resolved from `selectedPose` when its frame phase is pending, or
   * undefined while nothing is selected. The drawing compares it by identity: a pose is one object.
   * A new actor wears the pose its slot's last occupant showed until its own first pose is shown, so
   * the change mark cannot be replaced by always copying the selected pose.
   */
  shownPose: Pose | undefined;
  /**
   * The actor this one is linked to: its attacker, spawner or last broadcaster, or the player. Set
   * only through `Actor.linkedTo`, which a scalper overrides to keep its `hadEncounter` as the original did.
   */
  linked: Entity | undefined;
  /**
   * Whether a scalper has had an encounter with the player; undefined for every other actor. The
   * original counts them in the same byte as the link, so every link written into a scalper also
   * sets this (a slot above 0 reads as an encounter; see ScalperActor.linkedTo).
   */
  hadEncounter: boolean | undefined;
  linkedState: LinkedState;
  actionLockTicks: number;
  /**
   * The record of the slot this actor last struck, whoever occupies that slot now (a reference to the
   * slot: if the struck actor leaves and another takes the slot, this is the other).
   * Every record starts on the player's record and a spawned actor has none until it strikes;
   * reading it then is an error.
   */
  target: Entity | undefined;
  /** How the actor is kept in the playfield; every writer in the game sets one of the named modes. */
  boundaryMode: BoundaryMode;
  /** The side of the street the actor left through while off screen; undefined while it is on screen. */
  offscreenSide: OffscreenSide | undefined;
  /** The actor's horizontal motion; see `Motion`. */
  motion: Motion;
  /**
   * The pose the actor's script chose last; undefined for an actor that has chosen none. It stays
   * undefined (not the sheet's first pose) because the game plays on it: giving every new actor its
   * first pose at the spawn changed 154 touched tests, among them the actor lifecycle from update 0 and
   * the Level 6 karate replay, since the geometry the hits read comes from the shown pose, which a
   * new actor takes from its slot's last occupant (see `shownPose`).
   */
  selectedPose: Pose | undefined;
  /**
   * The selected pose changed since the shown one was taken. An update runs the actions, then shows
   * the selected pose of every changed actor and clears the marks (`EntityFrames.showSelectedPoses`),
   * then chooses the next actions: a pose an action chose shows in that same update, a mark set later
   * (when the next actions are prepared, or from the height frame) waits for the following one.
   * A new pose, a new facing and a height-lane artwork set it.
   */
  poseChanged: boolean;
  /** The frame the actor shows; see `ShownFrame`. */
  shownFrame: ShownFrame;
  /**
   * The artwork variant held before the last replacement; replaceAsset('previous') returns to it. It is
   * a field because actions that start after the borrowing one is gone read it, and after the fatty's
   * restore it names the held variant again (the original's quirk).
   */
  previousArtwork: AssetVariantDefinition | undefined;
  /** The artwork the actor had before a transformation, which it returns to when the transformation ends. */
  untransformedArtwork: AssetVariantDefinition | undefined;
}
/** A side of the street. */
export type OffscreenSide = 'left' | 'right';

/** The actor an entity is linked to; every record has one from the pool's construction on. */
export function linkedOf(entity: Entity): Entity {
  if (entity.linked === undefined) {
    throw new Error('The entity is linked to no actor');
  }

  return entity.linked;
}

/** The five entity slots, the allocation and timeout rules over them, and the values actors share. */
export class EntityPool {
  constructor() {
    // Every record starts linked to, and targeting, the player's place: the first slot, where the
    // player always spawns in play (each stage resets the pool and spawns the player into it first).
    for (const entity of this.items) {
      entity.target = this.player;
      entity.linked = this.player;
    }
  }

  /**
   * The five records in their starting state, which is also the state a session starts in: the session's
   * reset ran once, on a pool just built, and left every field as it stands here (traced on #1037 over
   * 106 sessions); nothing read a record's role or artwork between the construction and that reset
   * or from it to the stage's first clearing of the slots.
   */
  items: Entity[] = Array.from({ length: ENTITY_CAPACITY }, (_, slot) => ({
    slot,
    blow: { by: undefined, anchorShift: 0, strikerAnchorX: 0, direction: ActorDirection.Right },
    role: EntityKind.Player,
    timeout: { stepsLeft: 0, passed: false },
    health: 0,
    direction: ActorDirection.Right,
    horizontalDelta: 0,
    actionMode: Interruption.ByAnything,
    x: 0,
    y: 0,
    facing: Facing.Right,
    artwork: ArtworkVariant.TallLeft,
    onFloorLine: false,
    spawnPreset: undefined,
    seen: { pose: INITIAL_POSE, facing: Facing.Right, projectedX: 0, groundRow: 0, height: 0 },
    // A new entity shows frame 0, the first pose, as the original's did.
    shownPose: INITIAL_POSE,
    // Set to the first slot's record in the constructor, once all five exist.
    linked: undefined,
    hadEncounter: undefined,
    linkedState: LinkedState.Released,
    actionLockTicks: 0,
    target: undefined,
    boundaryMode: BoundaryMode.None,
    offscreenSide: undefined,
    motion: { updatesLeft: 0, speed: 0, fraction: 0 },
    selectedPose: INITIAL_POSE,
    poseChanged: true,
    shownFrame: { updatesLeft: 0, justStarted: false },
    previousArtwork: ArtworkVariant.TallLeft,
    untransformedArtwork: ArtworkVariant.TallLeft,
  }));

  playerEntitySlot = 0;
  /** Updates left until the next timeout step (`GameParameters.entities.timeoutStepUpdates`). */
  timeoutPrescaler: number = GameParameters.entities.timeoutStepUpdates;

  /** The row an actor holding `artwork` stands on: the street line less what its picture hangs above it, or the floor line. */
  groundRowOf(artwork: AssetVariantDefinition): number {
    return artwork.hangsAbove === undefined ? FLOOR_ROW : STREET_LINE_ROW - artwork.hangsAbove;
  }

  /**
   * Whether actors moved since the last picture: set where the actions advance, cleared when the
   * picture's entity positions are prepared. A pending step is taken only while it is set.
   */
  actorsMovedSincePicture = false;
  /**
   * The player's anchor correction as the last snapshot of the pictures' geometry left it: 0 while
   * the player's record faces right, the street's left edge while it faces left. It is the
   * original's own, set only by the snapshot, so it is stale between the player's spawn (which
   * sets the record's facing too) and the next snapshot; the street-edge check reads it as it is.
   */
  playerAnchorAtSnapshot = 0;

  slot(index: number): Entity {
    return requiredAt(this.items, index);
  }

  /** The player's entity. */
  get player(): Entity {
    return this.slot(this.playerEntitySlot);
  }

  /**
   * Every slot, free or not, in the original's order: the highest slot first. The one place that
   * states the order; every walk over the slots goes through it. A slot is looked at when the loop
   * reaches it, so one that a body of the loop frees or fills further down is seen as it then is.
   */
  *allSlots(): Generator<{ slot: number; entity: Entity }> {
    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      yield { slot, entity: this.slot(slot) };
    }
  }

  /** The slots that hold an entity, in the same order. */
  *inUse(): Generator<{ slot: number; entity: Entity }> {
    for (const occupied of this.allSlots()) {
      if (occupied.entity.role !== undefined) {
        yield occupied;
      }
    }
  }

  /** The entities in use that are not the player, in the same order. */
  *enemies(): Generator<{ slot: number; entity: Entity }> {
    for (const occupied of this.inUse()) {
      if (occupied.slot !== this.playerEntitySlot) {
        yield occupied;
      }
    }
  }

  /**
   * Frees a slot: a free slot has no role and no artwork. The shared artwork it held is given back
   * by the caller first (`releaseEntityAssetStorage`), where the original did so.
   */
  free(slot: number): void {
    const entity = this.slot(slot);

    entity.role = undefined;
    entity.artwork = undefined;
  }

  /** An unused role marks a free slot. The original search includes slot zero. */
  findFreeEntitySlot(): SlotSearch {
    for (const { slot, entity } of this.allSlots()) {
      if (entity.role === undefined) {
        return { found: true, slot };
      }
    }

    return { found: false };
  }

  /** Decrement inactive-opponent timeouts every `timeoutStepUpdates`th pass; a null timer is disabled. */
  advanceEntityTimeouts(): void {
    this.timeoutPrescaler--;

    if (this.timeoutPrescaler !== 0) {
      return;
    }

    this.timeoutPrescaler = GameParameters.entities.timeoutStepUpdates;

    for (const { entity } of this.enemies()) {
      const stepsLeft = entity.timeout.stepsLeft;

      if (stepsLeft === undefined) {
        continue;
      }

      // A timer that has already run out counts down once more and from then on is disabled.
      const remaining = stepsLeft === 0 ? undefined : stepsLeft - 1;

      entity.timeout.stepsLeft = remaining;

      if (remaining === 0) {
        entity.timeout.passed = true;
      }
    }
  }

  countActiveNonplayerEntities(): number {
    return [...this.enemies()].length;
  }

  countActiveEntitiesAndPresetMatches(preset: string): {
    active: number;
    matching: number;
  } {
    let active = 0;
    let matching = 0;

    for (const { entity } of this.enemies()) {
      active++;

      if (entity.spawnPreset === preset) {
        matching++;
      }
    }

    return { active, matching };
  }

  /**
   * A new actor needs a free slot, and at most MAX_SHARED_ASSET_OWNERS actors may hold shared
   * artwork at once. Slots are counted from the last and the free slot is the first, so spawned
   * actors fill the pool from the front while artwork conflicts are scanned from the back.
   */
  checkSpawnCapacityAndFindSlot(): SpawnCapacity {
    let occupiedAssets = 0;

    for (const { entity } of this.allSlots()) {
      if (entity.artwork?.shared === true) {
        occupiedAssets++;
      }
    }

    if (occupiedAssets >= MAX_SHARED_ASSET_OWNERS) {
      return { available: false, occupiedAssets };
    }

    for (let slot = 0; slot < ENTITY_CAPACITY; slot++) {
      if (this.slot(slot).role === undefined) {
        return { available: true, slot, occupiedAssets };
      }
    }

    return { available: false, occupiedAssets };
  }
}
