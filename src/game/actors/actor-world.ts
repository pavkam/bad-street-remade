import { ArtworkVariant } from '../../data/artwork-rules.js';
import { LINKED_BEARING_DISTANCE, VERTICAL_MOTION_STEPS } from '../../data/entity-rules.js';
import { EntityKind } from '../entities/kinds.js';
import type { SpawnPreset } from '../entities/spawn-presets.js';
import { BYTE_MASK, isNegativeByte, requiredAt, signedByte, toByte } from '../encoding.js';
import {
  ActionMode,
  type ActorControl,
  type ActorSignal,
  createActorControl,
  LinkedState,
  sameIdentity,
  type SpawnBehavior,
} from './action.js';
import { ActorDirection, BoundaryMode, Facing, FramePhase } from '../entities/motion-rules.js';
import { isUnusedEntityRole } from '../entities/entity-slots.js';
import { SoundSequence } from '../../data/sound-cues.js';
import { additionForPoints } from '../session/score-value.js';
import { Actor } from './actor.js';
import { wrapStep } from '../entities/coordinates.js';
import { sceneCoordinate, worldCoordinate } from '../world/projection.js';

/** What each jump-momentum increase adds (the total saturates at a byte). */
const JUMP_MOMENTUM_STEP = 65;
/** The renderer's response count after the player's attacker heading is set from an actor. */
const SIDE_RESPONSE_RENDERER_COUNT = 20;
/** Pixels of the screen an actor must be strictly between to count as in its exit band. */
const EXIT_BAND_START = 169;
const EXIT_BAND_END = 221;

export const RULES = {
  coordinatePeriod: 256,
  worldWidth: 512,
  randomRange: 200,
  maximumBonus: 27,
  interactionBonus: 3,
  lockNewActor: 2,
} as const;

/** A struck actor's anchor shift of 128 means its hit did not set one (the shift is a signed byte). */
/** Linked bearings are compared in a page whose wrap point sits at this x (see `face`). */
const PAGE_COMPARISON_ORIGIN = 195;

/** An actor's health is a signed byte: zero and negative values both mean it has no stamina left. */
export function isDepleted(health: number): boolean {
  return health === 0 || isNegativeByte(toByte(health));
}

/** A sound selection with this bit set is ignored while the same sound is already playing. */
const SOUND_NO_RESTART_FLAG = 128;

export interface LinkedSpawn {
  readonly preset: SpawnPreset;
  readonly behavior: SpawnBehavior;
  readonly xOffset: number;
  readonly yOffset: number;
  readonly inheritFacing: boolean;
}
export interface ActorInteraction {
  readonly definition: number;
  readonly anchor: number | null;
}
export type ActorFacing =
  | 'forward'
  | 'backward'
  | 'linked'
  | 'linked-bearing'
  | 'attacker-direction'
  | 'attacker'
  | 'reverse'
  | 'left';

/**
 * What an actor does to the world around it: sounds, score, damage, facing, spawning linked
 * actors, striking others and measuring against the player. The action machinery that decides
 * when these happen lives in GameActor.
 */
export abstract class ActorWorld extends Actor<string> {
  readonly control: ActorControl = createActorControl();

  sound(selection: number): void {
    const selected = selection % SOUND_NO_RESTART_FLAG;
    const current = this.game.audio.soundSequence;
    const oldPriority = requiredAt(this.game.audio.sequencePriorities, current);

    if (
      !(selection >= SOUND_NO_RESTART_FLAG && selected === current) &&
      requiredAt(this.game.audio.sequencePriorities, selected) > oldPriority
    ) {
      this.game.audio.soundSequence = selected;
      this.game.audio.initializedSoundSequence = SoundSequence.None;
    }
  }

  award(points: number): void {
    this.game.score.award(additionForPoints(points), () => this.services.redrawLives());
  }

  hurt(damage: number): void {
    this.state.health = Math.max(0, this.state.health - damage);
  }

  replaceAsset(variant: number | 'previous'): boolean {
    return this.game.entityAssets.replaceEntityAssetVariant(
      this.slot,
      variant === 'previous' ? this.state.previousAssetVariant : variant,
    );
  }

  nudge(delta: number): void {
    this.state.horizontalDelta = wrapStep(
      this.state.horizontalDelta + (this.state.direction === ActorDirection.Right ? delta : -delta),
    );
    this.state.framePhase = FramePhase.Pending;
  }

  face(mode: ActorFacing): void {
    if (mode === 'attacker-direction' || mode === 'attacker') {
      this.faceAsAttacker(mode === 'attacker');
    } else if (mode === 'forward' || mode === 'backward') {
      this.faceAlongHeading(mode === 'backward');
    } else if (mode === 'left' || mode === 'reverse') {
      this.faceLeftOrReverse(mode === 'left');
    } else {
      this.faceLinkedActor(mode === 'linked-bearing');
    }

    this.state.framePhase = FramePhase.Pending;
  }

  /** Takes the heading of the attacker, and with `turn` also faces it. */
  private faceAsAttacker(turn: boolean): void {
    this.state.direction = this.state.attackerHeading;

    if (turn) {
      this.state.facing =
        this.state.attackerHeading === ActorDirection.Left ? Facing.Right : Facing.Left;
    }
  }

  /** Faces along the heading, or against it. */
  private faceAlongHeading(against: boolean): void {
    const forward = this.state.direction === ActorDirection.Right ? Facing.Right : Facing.Left;

    this.state.facing = against ? (forward === Facing.Right ? Facing.Left : Facing.Right) : forward;
  }

  /** Faces left, or (reversing) against the current heading, and takes that facing as the heading. */
  private faceLeftOrReverse(left: boolean): void {
    this.state.facing =
      left || this.state.direction === ActorDirection.Right ? Facing.Left : Facing.Right;
    this.state.direction =
      this.state.facing === Facing.Right ? ActorDirection.Right : ActorDirection.Left;
  }

  /** Faces the linked actor, or the point a fixed distance ahead of it (its bearing). */
  private faceLinkedActor(bearing: boolean): void {
    const linked = this.game.entities.slot(this.state.linkedSlot);
    // Both positions are measured from this point of the page before they are compared, so the
    // comparison turns at the page's wrap point at x = 195 rather than at 0.
    const origin = PAGE_COMPARISON_ORIGIN;
    const targetX = bearing
      ? sceneCoordinate(
          linked.projectedX +
            (linked.facing === Facing.Right ? LINKED_BEARING_DISTANCE : -LINKED_BEARING_DISTANCE),
        )
      : linked.projectedX;

    this.game.entities.interactionFar = sceneCoordinate(targetX - origin);
    this.state.facing =
      sceneCoordinate(this.state.projectedX - origin) >= sceneCoordinate(targetX - origin)
        ? Facing.Left
        : Facing.Right;
    this.state.direction =
      this.state.facing === Facing.Left ? ActorDirection.Left : ActorDirection.Right;
  }

  broadcast(signal: ActorSignal): void {
    for (let slot = this.game.entities.items.length - 1; slot >= 0; slot--) {
      const other = this.game.entities.slot(slot);

      if (
        slot === this.slot ||
        isUnusedEntityRole(other.role) ||
        other.assetVariant === ArtworkVariant.Prop
      ) {
        continue;
      }

      this.game.actors.create(slot).requestSignal(signal);
      other.linkedSlot = this.slot;
    }

    this.state.linkedState = LinkedState.Active;
  }

  spawn(spawn: LinkedSpawn): boolean {
    const free = this.game.entities.findFreeEntitySlot();

    if (
      !free.found ||
      !this.game.entityAssets.initializeEntityFromDescriptor(
        free.slot,
        spawn.preset,
        spawn.behavior,
      ).accepted
    ) {
      return false;
    }

    const created = this.game.entities.slot(free.slot);

    created.actionMode = ActionMode.Locked;
    created.actionLockTicks = RULES.lockNewActor;
    created.direction = this.state.direction;
    created.linkedSlot = this.slot;
    created.motionPhase = this.state.motionPhase;
    created.motionRate = this.state.motionRate;
    created.movingLeft = this.state.movingLeft;
    const facing = spawn.inheritFacing ? this.state.facing : Facing.Right;

    created.facing = facing;
    created.geometryFacing = facing;
    const offset =
      facing === Facing.Right
        ? spawn.xOffset
        : sceneCoordinate(
            requiredAt(this.game.definitions.variants, this.state.assetVariant).linkedAnchorWidth -
              spawn.xOffset -
              requiredAt(this.game.definitions.variants, created.assetVariant).linkedAnchorWidth,
          );
    const signed = signedByte(offset);

    created.x = worldCoordinate(this.state.x + signed);
    created.y = sceneCoordinate(this.state.y + spawn.yOffset);
    this.game.actors.create(free.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  interact(interaction: ActorInteraction): boolean {
    const definition = requiredAt(this.game.definitions.interactions, interaction.definition);

    const found = this.game.geometry.findEntityForDescriptor(
      this.slot,
      interaction.definition,
      definition.action,
    );

    if (!found.found) {
      return false;
    }

    const linked = this.game.entities.slot(found.slot);

    if (found.slot !== this.game.entities.playerEntitySlot) {
      this.game.hud.opponentSlot = found.slot;
    }

    if (linked.role === EntityKind.Granny) {
      this.game.session.active.bonusCounter = Math.min(
        this.game.session.active.bonusCounter + RULES.interactionBonus,
        RULES.maximumBonus,
      );
    }

    linked.attackerHeading = this.state.direction;
    linked.linkedAnchorDelta = interaction.anchor;
    linked.linkedAnchorX = sceneCoordinate(this.state.x);
    this.game.actors.create(found.slot).requestImpact(definition.action);
    linked.interactionDescriptor = interaction.definition;
    linked.linkedSlot = this.slot;
    this.state.linkedState = LinkedState.Selected;
    this.state.targetSlot = found.slot;
    this.game.actors.create(found.slot).control.linkedIdentity =
      this.control.lastSelection?.identity ?? null;

    return true;
  }

  alignLinkedAnchor(frame: number): void {
    if (this.state.linkedAnchorDelta === null) {
      return;
    }

    const linked = this.game.entities.slot(this.state.linkedSlot);
    const ownX = sceneCoordinate(this.state.x);
    const correction =
      linked.geometryFacing === Facing.Right
        ? this.state.linkedAnchorX +
          this.state.linkedAnchorDelta -
          this.game.geometry.measureNearAnchor(this.slot, frame) -
          ownX
        : this.state.linkedAnchorX +
          requiredAt(this.game.definitions.variants, linked.assetVariant).linkedAnchorWidth -
          this.state.linkedAnchorDelta -
          this.game.geometry.measureFarAnchor(this.slot, frame) -
          ownX;

    this.state.horizontalDelta = wrapStep(this.state.horizontalDelta + correction);
  }

  /**
   * Original 0000:5609 (an action-script callback; its carry flag is the script's decision).
   * It adds 0x41 to the momentum byte at 0x759f, saturating at 0xff, and every path reaches the
   * single `CLC; RET` at 5615 (the only jump into 5612 is the `JNC` at 560e, and nothing jumps
   * to 5615), so its decision is always "clear": the decision the tucked jump arc once hung on
   * can never be taken.
   */
  increaseJumpMomentum(): number {
    const total = this.game.entities.jumpMomentum + JUMP_MOMENTUM_STEP;
    // Saturating, so the stored momentum is already 0 to 255: its writers are this, the scheduler's
    // decay (floored at 0) and the pool's reset to 0.
    const progress = Math.min(total, BYTE_MASK);

    this.game.entities.jumpMomentum = progress;

    return progress;
  }

  setPlayerAttackerHeading(): void {
    const player = this.game.entities.playerEntitySlot;

    this.game.entities.slot(player).attackerHeading =
      this.state.projectedX < this.game.entities.slot(player).projectedX
        ? ActorDirection.Right
        : ActorDirection.Left;
    this.game.renderer.rendererResponseCount = SIDE_RESPONSE_RENDERER_COUNT;
  }

  /** Whether the linked actor is still doing the action this one was linked to (no input counts as none). */
  linkedCommandMatches(): boolean {
    return sameIdentity(
      this.control.linkedIdentity ?? { kind: 'input', buttons: 0 },
      this.game.actors.get(this.state.linkedSlot)?.control.lastSelection?.identity,
    );
  }

  /**
   * A transformation keeps the artwork the actor had before it (`previousAssetVariant`) so the
   * actor can return to it once the interruption ends; see restoreAssetVariant.
   */
  saveAssetVariant(): void {
    this.state.savedAssetVariant = this.state.previousAssetVariant;
  }

  restoreAssetVariant(): void {
    // Every writer of an artwork variant stores a byte (a variant constant, NO_ARTWORK_VARIANT
    // or an allocation result), so the copy between the two records needs no wrap.
    this.state.previousAssetVariant = this.state.savedAssetVariant;
  }

  horizontalPlayerDistance(): number {
    return Math.abs(this.state.projectedX - this.game.entities.player.projectedX);
  }

  /**
   * Original 0000:5a52 (script callback): copies whether the linked entity faces left. Its last
   * flag-setting instruction is `OR AL,AL` at 5a5c, which clears carry, and the `MOV`s after it
   * leave flags alone, so the decision it hands the script is always "clear" (the only jump into
   * its tail is the `JZ` at 5a5e; nothing jumps to its `RET`).
   */
  copyLinkedMovementFacing(): boolean {
    const linked = this.game.entities.slot(this.state.linkedSlot);

    this.state.movingLeft = linked.facing === Facing.Left;

    return this.state.movingLeft;
  }

  /**
   * Original 0000:5a67 (script callback): stores a random 0 to 3 as the vertical phase. The random
   * routine at 0061 can only return by falling through its `JNC 0061` at 0080, which means carry is
   * set, and the stores after the call leave flags alone, so the decision it hands the script is
   * always "set".
   */
  chooseRandomHeightPhase(): number {
    const index = this.game.randomInteger(VERTICAL_MOTION_STEPS.length);

    this.game.entities.verticalPhase = index;

    return index;
  }

  snapshotFacingAndSuppressBoundaryMode(): void {
    this.game.entities.facingSnapshot = this.state.facing;
    this.state.boundaryMode = BoundaryMode.None;
  }

  /** Whether the player is closer than the stage's reach, which is its timer value (`enemyReach`). */
  isPlayerWithinStageReach(): boolean {
    return (
      this.horizontalPlayerDistance() <
      this.game.streets.definition(this.game.session.active.streetId).enemyReach
    );
  }

  clearBoundaryModeAndCheckExitBand(): boolean {
    this.state.boundaryMode = BoundaryMode.None;
    const x = this.state.projectedX;

    return x > EXIT_BAND_START && x < EXIT_BAND_END;
  }

  /** Whether the player faces right. */
  playerFacesRight(): boolean {
    return this.game.entities.player.facing < Facing.Left;
  }
}
