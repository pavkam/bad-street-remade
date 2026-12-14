import { ArtworkVariant } from '../../data/artwork-rules.js';
import { FACING_RELATIVE_OFFSETS, VARIANT_TIMERS } from '../../data/entity-rules.js';
import { EntityKind } from '../entities/kinds.js';
import type { SpawnPreset } from '../entities/spawn_presets.js';
import { BYTE_MASK, isNegativeByte, requiredAt, signedByte, toByte } from '../encoding.js';
import {
  ActionMode,
  ActorDirection,
  BoundaryMode,
  Facing,
  isUnusedEntityRole,
  SoundSequence,
} from '../game-rules.js';
import { additionForPoints } from '../session/score-value.js';
import {
  type ActionIdentity,
  type ActorControl,
  type ActorSignal,
  createActorControl,
  sameIdentity,
  type SpawnBehavior,
} from './action.js';
import { Actor } from './actor.js';
import { sceneCoordinate, worldCoordinate } from '../entities/coordinates.js';
import { ACTOR_RULES } from './rule-values.js';

export const RULES = {
  coordinatePeriod: 256,
  worldWidth: 512,
  randomRange: 200,
  maximumBonus: 27,
  interactionBonus: 3,
  lockNewActor: 2,
} as const;

/** What a linked actor's state byte says about the attack that holds it. */
export const LinkedState = {
  /** The attacker has let go of its target; recovery treats it as ready. */
  Released: 0,
  /** Nothing in progress. */
  Idle: 1,
  /** An attack has begun and no target has been chosen. */
  Active: 254,
  /** The attack has chosen its target; the byte reads as negative. */
  Selected: 255,
} as const;
/** A struck actor's anchor shift of 128 means its hit did not set one (the shift is a signed byte). */
/** Linked bearings are compared in a page whose wrap point sits at this x (see `face`). */
const PAGE_COMPARISON_ORIGIN = 195;

/** An actor's health is a signed byte: zero and negative values both mean it has no stamina left. */
export function isDepleted(health: number): boolean {
  return health === 0 || isNegativeByte(toByte(health));
}

export const NO_LINKED_ANCHOR = 128;
/** A sound selection with this bit set is ignored while the same sound is already playing. */
export const SOUND_NO_RESTART_FLAG = 128;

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
    this.state.horizontalDelta = sceneCoordinate(
      this.state.horizontalDelta + (this.state.direction === ActorDirection.Right ? delta : -delta),
    );
    this.state.framePhase = 0;
  }

  face(mode: ActorFacing): void {
    if (mode === 'attacker-direction' || mode === 'attacker') {
      this.state.direction = isNegativeByte(this.state.side)
        ? ActorDirection.Left
        : ActorDirection.Right;

      if (mode === 'attacker') {
        this.state.facing = isNegativeByte(this.state.side) ? Facing.Right : Facing.Left;
      }
    } else if (mode === 'forward' || mode === 'backward') {
      const forward = this.state.direction === ActorDirection.Right ? Facing.Right : Facing.Left;

      this.state.facing =
        mode === 'forward' ? forward : forward === Facing.Right ? Facing.Left : Facing.Right;
    } else if (mode === 'left' || mode === 'reverse') {
      this.state.facing =
        mode === 'left' || this.state.direction === ActorDirection.Right
          ? Facing.Left
          : Facing.Right;
      this.state.direction =
        this.state.facing === Facing.Right ? ActorDirection.Right : ActorDirection.Left;
    } else {
      const linked = requiredAt(this.game.entities.items, this.state.linkedSlot);
      // Both positions are measured from this point of the page before they are compared, so the
      // comparison turns at the page's wrap point at x = 195 rather than at 0.
      const origin = PAGE_COMPARISON_ORIGIN;
      const targetX =
        mode === 'linked-bearing'
          ? sceneCoordinate(linked.projectedX + requiredAt(FACING_RELATIVE_OFFSETS, linked.facing))
          : linked.projectedX;

      this.game.entities.interactionFar = sceneCoordinate(targetX - origin);
      this.state.facing =
        sceneCoordinate(this.state.projectedX - origin) >= sceneCoordinate(targetX - origin)
          ? Facing.Left
          : Facing.Right;
      this.state.direction =
        this.state.facing === Facing.Left ? ActorDirection.Left : ActorDirection.Right;
    }

    this.state.framePhase = 0;
  }

  broadcast(signal: ActorSignal): void {
    for (let slot = this.game.entities.items.length - 1; slot >= 0; slot--) {
      const other = requiredAt(this.game.entities.items, slot);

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

    const created = requiredAt(this.game.entities.items, free.slot);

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

    const linked = requiredAt(this.game.entities.items, found.slot);

    if (found.slot !== this.game.entities.playerEntitySlot) {
      this.game.hud.opponentSlot = found.slot;
    }

    if (linked.role === EntityKind.Granny) {
      this.game.session.active.bonusCounter = Math.min(
        this.game.session.active.bonusCounter + RULES.interactionBonus,
        RULES.maximumBonus,
      );
    }

    linked.side = this.state.direction === ActorDirection.Left ? BYTE_MASK : 0;
    linked.linkedAnchorDelta = interaction.anchor ?? NO_LINKED_ANCHOR;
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
    if (this.state.linkedAnchorDelta === NO_LINKED_ANCHOR) {
      return;
    }

    const linked = requiredAt(this.game.entities.items, this.state.linkedSlot);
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

    this.state.horizontalDelta = sceneCoordinate(this.state.horizontalDelta + correction);
  }

  /**
   * Original 0000:5609 (an action-script callback; its carry flag is the script's decision).
   * It adds 0x41 to the momentum byte at 0x759f, saturating at 0xff, and every path reaches the
   * single `CLC; RET` at 5615 (the only jump into 5612 is the `JNC` at 560e, and nothing jumps
   * to 5615), so its decision is always "clear": the decision the tucked jump arc once hung on
   * can never be taken.
   */
  increaseJumpMomentum(): number {
    const total = this.game.entities.jumpMomentum + ACTOR_RULES.jumpMomentumStep;
    const progress = Math.min(total, BYTE_MASK);

    this.game.entities.jumpMomentum = toByte(progress);

    return progress;
  }

  setPlayerSideFromEntityProjectedX(): void {
    const player = this.game.entities.playerEntitySlot;

    requiredAt(this.game.entities.items, player).side =
      this.state.projectedX < requiredAt(this.game.entities.items, player).projectedX
        ? 0
        : BYTE_MASK;
    this.game.renderer.rendererResponseCount = ACTOR_RULES.impactResponseFrames;
  }

  compareLinkedEntityCommand(): {
    matches: boolean;
    command: ActionIdentity | null;
  } {
    const command = this.control.linkedIdentity;

    return {
      command,
      matches: sameIdentity(
        command ?? { kind: 'input', buttons: 0 },
        this.game.actors.get(this.state.linkedSlot)?.control.lastSelection?.identity,
      ),
    };
  }

  restoreEntityInterruptedAssetVariant(): void {
    this.state.previousAssetVariant = toByte(this.state.retainedAssetVariant);
  }

  horizontalPlayerDistance(): number {
    return Math.abs(
      this.state.projectedX -
        requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).projectedX,
    );
  }

  /**
   * Original 0000:5a52 (script callback): copies whether the linked entity faces left. Its last
   * flag-setting instruction is `OR AL,AL` at 5a5c, which clears carry, and the `MOV`s after it
   * leave flags alone, so the decision it hands the script is always "clear" (the only jump into
   * its tail is the `JZ` at 5a5e; nothing jumps to its `RET`).
   */
  copyLinkedMovementFacing(): boolean {
    const linked = requiredAt(this.game.entities.items, this.state.linkedSlot);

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
    const index = this.game.randomInteger(ACTOR_RULES.heightPhaseChoices);

    this.game.entities.verticalPhase = toByte(index);

    return index;
  }

  snapshotFacingAndSuppressBoundaryMode(): void {
    this.game.entities.facingSnapshot = this.state.facing;
    this.state.boundaryMode = BoundaryMode.None;
  }

  /** Whether the player is closer than the stage's reach, which is its timer value (VARIANT_TIMERS). */
  isPlayerWithinStageReach(): boolean {
    return (
      this.horizontalPlayerDistance() < requiredAt(VARIANT_TIMERS, this.game.session.active.variant)
    );
  }

  clearBoundaryModeAndCheckExitBand(): boolean {
    this.state.boundaryMode = BoundaryMode.None;
    const x = this.state.projectedX;

    return x > ACTOR_RULES.despawnBandStart && x < ACTOR_RULES.despawnBandEnd;
  }

  playerFacingBelowLeft(): {
    below: boolean;
    equal: boolean;
  } {
    const facing = requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).facing;

    return { below: facing < Facing.Left, equal: facing === Facing.Left };
  }
}
