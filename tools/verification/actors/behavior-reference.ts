import {
  INTERACTION_CALLBACK_OPERANDS,
  REWARD_OPERANDS,
  VARIANT_TIMERS,
  VERTICAL_MOTION_STEPS,
} from '../../data/entity-rules.js';
import { ACTION_CONTINUATIONS } from '../../data/action-scripts.js';
import { Facing, SoundSequence } from '../game-rules.js';

import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

const RECOVERY_START_TICKS = 31;
const RECOVERY_RETRY_TICKS = 11;

/** EntityCallbacks owns this subsystem's values and operations. */
export class EntityCallbacks {
  constructor(readonly game: GameComponents) {}
  compareEntityHeightWithSeventy(entity: number): {
    above: boolean;
    equal: boolean;
  } {
    const height = requiredAt(this.game.entities.items, entity).y;

    return { above: height > 70, equal: height === 70 };
  }

  setEntityHeightToOneHundredFortyThree(entity: number): void {
    requiredAt(this.game.entities.items, entity).y = 143;
  }

  increaseEntityHeightByThirtyTwo(entity: number): {
    height: number;
    withinRange: boolean;
  } {
    const total = requiredAt(this.game.entities.items, entity).y + 32;
    const height = total & BYTE_MASK;

    requiredAt(this.game.entities.items, entity).y = height & 255;

    return { height, withinRange: total <= 255 };
  }

  decreaseEntityHeightByThirtyTwo(entity: number): {
    height: number;
    belowRange: boolean;
  } {
    const oldHeight = requiredAt(this.game.entities.items, entity).y;
    const height = (oldHeight - 32) & BYTE_MASK;

    requiredAt(this.game.entities.items, entity).y = height & 255;

    return { height, belowRange: oldHeight < 32 };
  }

  compareEntityHeightWithTwenty(entity: number): {
    below: boolean;
    equal: boolean;
  } {
    const height = requiredAt(this.game.entities.items, entity).y;

    return { below: height < 20, equal: height === 20 };
  }

  restorePlayerStaminaToTen(): void {
    requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).health = 10;
  }

  clearSceneCallbackFlag(): void {
    this.game.renderer.sceneCallbackFlag = 0;
  }

  setSceneCallbackFlag(): void {
    this.game.renderer.sceneCallbackFlag = 1;
  }

  setEntityCallbackModeOne(entity: number): void {
    requiredAt(this.game.entities.items, entity).callbackMode = 1;
  }

  setEntityCallbackModeTwo(entity: number): void {
    requiredAt(this.game.entities.items, entity).callbackMode = 2;
  }

  enableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = 1;
  }

  disableLinkedCommandBypass(): void {
    this.game.entities.linkedCommandBypass = 0;
  }

  setRendererResponseToFive(): void {
    this.game.renderer.rendererResponseCount = 5;
  }

  setRendererControlToNegativeTwo(): void {
    this.game.renderer.rendererControl = 254;
  }

  testEntityStaminaAtLeastOne(entity: number): {
    stamina: number;
    depleted: boolean;
  } {
    const stamina = requiredAt(this.game.entities.items, entity).health;

    return { stamina, depleted: stamina === 0 || Boolean(stamina & BYTE_HIGH_BIT) };
  }

  entityStaminaIsNonpositive(entity: number): {
    stamina: number;
    nonpositive: boolean;
  } {
    const stamina = requiredAt(this.game.entities.items, entity).health;

    return { stamina, nonpositive: stamina === 0 || Boolean(stamina & BYTE_HIGH_BIT) };
  }

  copyPlayerMotionDirection(entity: number): void {
    requiredAt(this.game.entities.items, entity).direction =
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).direction & 255;
  }

  advanceCallbackProgressCounter(): number {
    const total = this.game.entities.callbackProgressCounter + 65;
    const progress = total > 255 ? 255 : total;

    this.game.entities.callbackProgressCounter = progress & 255;

    return progress;
  }

  compareCallbackProgressWithThreeSteps(): {
    below: boolean;
    equal: boolean;
  } {
    const value = this.game.entities.callbackProgressCounter;

    return { below: value < 195, equal: value === 195 };
  }

  compareCallbackProgressWithSaturatedValue(): {
    below: boolean;
    saturated: boolean;
  } {
    const value = this.game.entities.callbackProgressCounter;

    return { below: value < 255, saturated: value === 255 };
  }

  compareLinkSlotWithOneThenClearIt(entity: number): {
    below: boolean;
    linkedToOne: boolean;
  } {
    const previous = requiredAt(this.game.entities.items, entity).linkedSlot;

    requiredAt(this.game.entities.items, entity).linkedSlot = 0;

    return { below: previous < 1, linkedToOne: previous === 1 };
  }

  targetRoleIsTwelve(entity: number): boolean {
    return (
      requiredAt(this.game.entities.items, requiredAt(this.game.entities.items, entity).targetSlot)
        .role === 12
    );
  }

  comparePlayerTargetRoleWithSix(): {
    role: number;
    matches: boolean;
  } {
    const role = requiredAt(
      this.game.entities.items,
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).targetSlot,
    ).role;

    return { role, matches: role === 6 };
  }

  setPlayerSideFromEntityProjectedX(entity: number): void {
    const player = this.game.entities.playerEntitySlot;

    requiredAt(this.game.entities.items, player).side =
      (requiredAt(this.game.entities.items, entity).projectedX <
      requiredAt(this.game.entities.items, player).projectedX
        ? 0
        : 255) & 255;
    this.game.renderer.rendererResponseCount = 20;
  }

  placeEntityTwentyFourXUnitsAfterPlayer(entity: number): {
    x: number;
    withinRange: boolean;
  } {
    const player = this.game.entities.playerEntitySlot;
    const low = (requiredAt(this.game.entities.items, player).x & 255) + 24;
    const high = (requiredAt(this.game.entities.items, player).x >>> 8) + Number(low > 255);

    const actor = requiredAt(this.game.entities.items, entity);

    actor.x = (low & 255) | ((high & 255) << 8);

    return {
      x: ((actor.x >>> 8) << 8) | (actor.x & 255),
      withinRange: high <= 255,
    };
  }

  triggerEntityTimeoutAction(entity: number): void {
    requiredAt(this.game.entities.items, entity).timeoutTrigger = 1;
  }

  currentRoleIsTwelve(entity: number): boolean {
    return requiredAt(this.game.entities.items, entity).role === 12;
  }

  compareLinkedEntityCommand(entity: number): {
    matches: boolean;
    command: number;
  } {
    const command = requiredAt(this.game.entities.items, entity).storedLinkedCommand;

    return {
      command,
      matches:
        command ===
        requiredAt(
          this.game.entities.items,
          requiredAt(this.game.entities.items, entity).linkedSlot,
        ).previousCommand,
    };
  }

  restoreMusicAfterSequenceTwenty(): {
    restored: boolean;
    beforeTwenty: boolean;
  } {
    const old = this.game.audio.soundSequence;

    if (old === 20) {
      this.game.audio.soundSequence = SoundSequence.Music;
    }

    return { restored: old === 20, beforeTwenty: old < 20 };
  }

  selectCallbackOperandFromEntityLookup(entity: number): number {
    const value = requiredAt(
      INTERACTION_CALLBACK_OPERANDS,
      requiredAt(this.game.entities.items, entity).interactionDescriptor,
    );

    this.game.entities.interactionDamage = value & 255;

    return value;
  }

  compareFacingAdjustedPlayerCommand(
    entity: number,
    readCommand: (entity: number) => number,
  ): boolean {
    const actor = requiredAt(this.game.entities.items, entity);

    let expected = actor.previousCommand;

    if (expected >= 16) {
      const direction = actor.direction;
      const facing = actor.facing;
      const reversed =
        direction & BYTE_HIGH_BIT
          ? facing === Facing.Right
          : direction !== (facing === Facing.Right ? 0 : 1);

      if (reversed && expected & 12) {
        expected ^= 12;
      }
    }

    this.game.entities.facingAdjustedCommand = expected & 255;

    return readCommand(entity) === expected;
  }

  replaceScriptWhenLinkedStateIsActive(entity: number): {
    changed: boolean;
    belowThreshold: boolean;
  } {
    const linked = requiredAt(
      this.game.entities.items,
      requiredAt(this.game.entities.items, entity).linkedSlot,
    ).linkedState;
    const changed = linked === 1 || linked === 254;

    if (changed) {
      requiredAt(this.game.entities.callbackBanks, 5 + entity).replacement =
        ACTION_CONTINUATIONS.nearPlayer;
    }

    return { changed, belowThreshold: changed || linked < 254 };
  }

  replaceScriptWhenLinkedStateIsOne(entity: number): {
    changed: boolean;
    belowThreshold: boolean;
  } {
    const linked = requiredAt(
      this.game.entities.items,
      requiredAt(this.game.entities.items, entity).linkedSlot,
    ).linkedState;
    const changed = linked === 1;

    if (changed) {
      requiredAt(this.game.entities.callbackBanks, 5 + entity).replacement =
        ACTION_CONTINUATIONS.farPlayer;
    }

    return { changed, belowThreshold: changed || linked < 1 };
  }

  saveEntityInterruptedAssetVariant(entity: number): void {
    requiredAt(this.game.entities.items, entity).retainedAssetVariant =
      requiredAt(this.game.entities.items, entity).previousAssetVariant & 255;
  }

  restoreEntityInterruptedAssetVariant(entity: number): void {
    requiredAt(this.game.entities.items, entity).previousAssetVariant =
      requiredAt(this.game.entities.items, entity).retainedAssetVariant & 255;
  }

  compareLinkedCommandUnlessBypassed(entity: number): boolean {
    return (
      this.game.entities.linkedCommandBypass >= 1 || this.compareLinkedEntityCommand(entity).matches
    );
  }

  horizontalPlayerDistance(entity: number): number {
    return Math.abs(
      requiredAt(this.game.entities.items, entity).projectedX -
        requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).projectedX,
    );
  }

  comparePlayerHorizontalDistanceWithFortyFive(entity: number): {
    distance: number;
    near: boolean;
    equal: boolean;
  } {
    const distance = this.horizontalPlayerDistance(entity);

    return { distance, near: distance < 45, equal: distance === 45 };
  }

  comparePlayerHorizontalDistanceWithThirtyThree(entity: number): {
    distance: number;
    near: boolean;
    equal: boolean;
  } {
    const distance = this.horizontalPlayerDistance(entity);

    return { distance, near: distance < 33, equal: distance === 33 };
  }

  copyLinkedFacingIntoPackedMotion(entity: number): number {
    const motion =
      requiredAt(this.game.entities.items, requiredAt(this.game.entities.items, entity).linkedSlot)
        .facing === Facing.Right
        ? 0
        : 255;

    requiredAt(this.game.entities.items, entity).motionPacked = motion & 255;

    return motion;
  }

  chooseRandomCallbackOffsetIndex(): number {
    const index = this.game.randomInteger(4);

    this.game.entities.verticalPhase = index & 255;

    return index;
  }

  applyRandomHeightOffsetAndResetMotionPhase(entity: number): {
    height: number;
    wrapped: boolean;
  } {
    const actor = requiredAt(this.game.entities.items, entity);

    const total = requiredAt(VERTICAL_MOTION_STEPS, this.game.entities.verticalPhase) + actor.y;

    actor.y = total & 255;
    actor.motionPhase = 20;

    return { height: total & BYTE_MASK, wrapped: total > 255 };
  }

  saveCurrentEntityScript(entity: number): void {
    requiredAt(this.game.entities.items, entity).interruptedScript = this.game.entities.scriptBase;
  }

  testEntityEventThroughComplement(entity: number): {
    pending: boolean;
    encoded: number;
  } {
    const event = requiredAt(this.game.entities.items, entity).timeoutTrigger;

    return { pending: event !== 0, encoded: event ^ BYTE_MASK };
  }

  advanceLinkForNearPlayerOutsideCenterBand(entity: number): {
    advanced: boolean;
    accepted: boolean;
  } {
    if (this.testEntityEventThroughComplement(entity).pending) {
      return { advanced: false, accepted: true };
    }

    const actor = requiredAt(this.game.entities.items, entity);

    const x = actor.projectedX;

    if (x >= 40 && x < 121) {
      return { advanced: false, accepted: true };
    }

    const near = this.horizontalPlayerDistance(entity) < 30;

    if (near) {
      actor.linkedSlot = (actor.linkedSlot + 1) & 255;
    }

    return { advanced: near, accepted: near };
  }

  clearLinkAndConditionallyPlaceEntityOnRight(entity: number): boolean {
    requiredAt(this.game.entities.items, entity).linkedSlot = 0;
    const leftOfCenter =
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).projectedX < 79;

    if (!leftOfCenter) {
      requiredAt(this.game.entities.items, entity).x = 223 | (1 << 8);
    }

    return leftOfCenter;
  }

  compareEntityCallbackLatchWithOne(entity: number): {
    below: boolean;
    equal: boolean;
  } {
    const value = requiredAt(this.game.entities.items, entity).baseCommand;

    return { below: value < 1, equal: value === 1 };
  }

  selectCallbackOperandFromQuarterPlayerState(): {
    operand: number;
    secondBitSet: boolean;
  } {
    const value = this.game.session.active.bonusCounter;
    const operand = requiredAt(REWARD_OPERANDS, value >>> 2);

    this.game.entities.rewardThreshold = operand & 255;

    return { operand, secondBitSet: Boolean(value & 2) };
  }

  compareAndSnapshotPlayerCallbackState(): {
    previous: number;
    current: number;
    increased: boolean;
    equal: boolean;
  } {
    const previous = this.game.session.active.rewardCounter;
    const current = this.game.session.active.bonusCounter;

    this.game.session.active.rewardCounter = current & 255;

    return { previous, current, increased: previous < current, equal: previous === current };
  }

  decreasePlayerCallbackStateByTwoSaturating(): {
    value: number;
    clamped: boolean;
  } {
    const previous = this.game.session.active.bonusCounter;
    const value = Math.max(0, previous - 2);

    this.game.session.active.bonusCounter = value & 255;

    return { value, clamped: previous < 2 };
  }

  compareLinkedPreviousCommandWithTwo(entity: number): boolean {
    return (
      requiredAt(this.game.entities.items, requiredAt(this.game.entities.items, entity).linkedSlot)
        .previousCommand === 2
    );
  }

  testLinkedCommandFireOrLowBit(entity: number): boolean {
    const command = requiredAt(
      this.game.entities.items,
      requiredAt(this.game.entities.items, entity).linkedSlot,
    ).previousCommand;

    return command >= 16 || Boolean(command & 1);
  }

  comparePlayerHorizontalDistanceWithStageMargin(entity: number): {
    distance: number;
    near: boolean;
    threshold: number;
  } {
    const threshold =
      (requiredAt(VARIANT_TIMERS, this.game.session.active.variant) + 8) & BYTE_MASK;
    const distance = this.horizontalPlayerDistance(entity);

    this.game.renderer.workspace.tileCursor =
      (this.game.renderer.workspace.tileCursor & 65280) | (threshold & 255);

    return { distance, near: distance < threshold, threshold };
  }

  snapshotFacingAndResetEntityCallbackMode(entity: number): void {
    this.game.entities.facingSnapshot = requiredAt(this.game.entities.items, entity).facing;
    requiredAt(this.game.entities.items, entity).callbackMode = 0;
  }

  saveScriptWhenEntityFacingChanges(entity: number): boolean {
    const changed =
      requiredAt(this.game.entities.items, entity).facing !== this.game.entities.facingSnapshot;

    if (changed) {
      this.saveCurrentEntityScript(entity);
      this.snapshotFacingAndResetEntityCallbackMode(entity);
    }

    return changed;
  }

  saveFixedRecoveryScript(entity: number): void {
    requiredAt(this.game.entities.items, entity).interruptedScript = ACTION_CONTINUATIONS.recovery;
  }

  beginRecovery(entity: number): void {
    this.game.entities.recovery = {
      x: requiredAt(this.game.entities.items, entity).x,
      ticksRemaining: RECOVERY_START_TICKS,
    };
  }

  restartRecoveryCountdown(): void {
    this.game.entities.recovery.ticksRemaining = RECOVERY_RETRY_TICKS;
  }

  advanceRecovery(entity: number): { ticksRemaining: number; finished: boolean } {
    const recovery = this.game.entities.recovery;

    requiredAt(this.game.entities.items, entity).x = recovery.x;
    recovery.ticksRemaining = Math.max(0, recovery.ticksRemaining - 1);

    return { ticksRemaining: recovery.ticksRemaining, finished: recovery.ticksRemaining === 0 };
  }

  comparePlayerHorizontalDistanceWithStageThreshold(entity: number): {
    distance: number;
    near: boolean;
    threshold: number;
  } {
    const distance = this.horizontalPlayerDistance(entity);
    const threshold = requiredAt(VARIANT_TIMERS, this.game.session.active.variant);

    return { distance, near: distance < threshold, threshold };
  }

  clearCallbackModeAndCompareHorizontalBand(entity: number): boolean {
    requiredAt(this.game.entities.items, entity).callbackMode = 0;
    const x = requiredAt(this.game.entities.items, entity).projectedX;

    return x > 169 && x < 221;
  }

  compareEntityXWithWrapDependentLimit(entity: number): {
    below: boolean;
    equal: boolean;
  } {
    const x = requiredAt(this.game.entities.items, entity).x & 255;

    if (requiredAt(this.game.entities.items, entity).x >>> 8 !== 0) {
      return { below: 37 < x, equal: x === 37 };
    }

    return { below: x < 24, equal: x === 24 };
  }

  selectEntityAssetActionAndComparePlayerFacing(
    entity: number,
    assign: (variant: number, action: number) => void,
  ): {
    below: boolean;
    equal: boolean;
  } {
    assign(requiredAt(this.game.entities.items, entity).assetVariant, 129);
    const facing = requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).facing;

    return { below: facing < Facing.Left, equal: facing === Facing.Left };
  }

  selectEntityAssetActionWithRendererFlag(
    entity: number,
    assign: (
      variant: number,
      action: number,
    ) => {
      shortBank: boolean;
    },
  ): boolean {
    this.game.renderer.rendererControl = 254;

    return assign(requiredAt(this.game.entities.items, entity).assetVariant, 135).shortBank;
  }
}
