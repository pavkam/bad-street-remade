import type { CallbackName } from '../../data/action-scripts.js';
import type { GameComponents } from '../components.js';
import type { ActionCallback } from './action-script.js';

/** CallbackBindings owns this subsystem's values and operations. */
export class CallbackBindings {
  constructor(readonly game: GameComponents) {}
  /** Resolve identifiers encoded in original scripts once, into ordinary callable functions. */
  createActionCallbacks(
    readCommand: (entity: number) => number,
  ): ReadonlyMap<CallbackName, ActionCallback> {
    const preserve =
      (method: (entity: number) => unknown): ActionCallback =>
      (entity, operandWrapped) => {
        method(entity);

        return { branch: operandWrapped };
      };

    const decision =
      (method: (entity: number) => boolean): ActionCallback =>
      (entity) => ({ branch: method(entity) });

    return new Map<CallbackName, ActionCallback>([
      [
        'setPlayerSideFromEntityProjectedX',
        decision((entity) => {
          this.game.callbacks.setPlayerSideFromEntityProjectedX(entity);

          return false;
        }),
      ],
      [
        'copyPlayerMotionDirection',
        preserve(this.game.callbacks.copyPlayerMotionDirection.bind(this.game.callbacks)),
      ],
      [
        'restorePlayerStaminaToTen',
        preserve(this.game.callbacks.restorePlayerStaminaToTen.bind(this.game.callbacks)),
      ],
      [
        'setRendererControlToNegativeTwo',
        preserve(this.game.callbacks.setRendererControlToNegativeTwo.bind(this.game.callbacks)),
      ],
      [
        'compareEntityHeightWithSeventy',
        decision((entity) => this.game.callbacks.compareEntityHeightWithSeventy(entity).above),
      ],
      [
        'setEntityHeightToOneHundredFortyThree',
        preserve(
          this.game.callbacks.setEntityHeightToOneHundredFortyThree.bind(this.game.callbacks),
        ),
      ],
      [
        'placeEntityTwentyFourXUnitsAfterPlayer',
        decision(
          (entity) =>
            this.game.callbacks.placeEntityTwentyFourXUnitsAfterPlayer(entity).withinRange,
        ),
      ],
      [
        'triggerEntityTimeoutAction',
        preserve(this.game.callbacks.triggerEntityTimeoutAction.bind(this.game.callbacks)),
      ],
      [
        'comparePlayerTargetRoleWithSix',
        decision(() => !this.game.callbacks.comparePlayerTargetRoleWithSix().matches),
      ],
      ['targetRoleIsTwelve', decision((entity) => this.game.callbacks.targetRoleIsTwelve(entity))],
      [
        'currentRoleIsTwelve',
        decision((entity) => this.game.callbacks.currentRoleIsTwelve(entity)),
      ],
      [
        'entityStaminaIsNonpositive',
        decision((entity) => this.game.callbacks.entityStaminaIsNonpositive(entity).nonpositive),
      ],
      [
        'compareLinkedEntityCommand',
        decision((entity) => !this.game.callbacks.compareLinkedEntityCommand(entity).matches),
      ],
      [
        'restoreMusicAfterSequenceTwenty',
        decision(() => this.game.callbacks.restoreMusicAfterSequenceTwenty().beforeTwenty),
      ],
      [
        'selectCallbackOperandFromEntityLookup',
        preserve(
          this.game.callbacks.selectCallbackOperandFromEntityLookup.bind(this.game.callbacks),
        ),
      ],
      [
        'increaseEntityHeightByThirtyTwo',
        decision(
          (entity) => this.game.callbacks.increaseEntityHeightByThirtyTwo(entity).withinRange,
        ),
      ],
      [
        'decreaseEntityHeightByThirtyTwo',
        decision(
          (entity) => this.game.callbacks.decreaseEntityHeightByThirtyTwo(entity).belowRange,
        ),
      ],
      [
        'advanceCallbackProgressCounter',
        decision(() => {
          this.game.callbacks.advanceCallbackProgressCounter();

          return false;
        }),
      ],
      [
        'compareCallbackProgressWithThreeSteps',
        decision(() => this.game.callbacks.compareCallbackProgressWithThreeSteps().below),
      ],
      [
        'compareCallbackProgressWithSaturatedValue',
        decision(() => this.game.callbacks.compareCallbackProgressWithSaturatedValue().below),
      ],
      [
        'compareFacingAdjustedPlayerCommand',
        decision(
          (entity) => !this.game.callbacks.compareFacingAdjustedPlayerCommand(entity, readCommand),
        ),
      ],
      [
        'replaceScriptWhenLinkedStateIsActive',
        decision(
          (entity) =>
            this.game.callbacks.replaceScriptWhenLinkedStateIsActive(entity).belowThreshold,
        ),
      ],
      [
        'replaceScriptWhenLinkedStateIsOne',
        decision(
          (entity) => this.game.callbacks.replaceScriptWhenLinkedStateIsOne(entity).belowThreshold,
        ),
      ],
      [
        'saveEntityInterruptedAssetVariant',
        preserve(this.game.callbacks.saveEntityInterruptedAssetVariant.bind(this.game.callbacks)),
      ],
      [
        'restoreEntityInterruptedAssetVariant',
        preserve(
          this.game.callbacks.restoreEntityInterruptedAssetVariant.bind(this.game.callbacks),
        ),
      ],
      [
        'selectEntityAssetActionAndComparePlayerFacing',
        decision(
          (entity) =>
            this.game.callbacks.selectEntityAssetActionAndComparePlayerFacing(
              entity,
              (variant, mode) => {
                this.game.assetActions.configureEntityAssetAndActions(variant, mode);
              },
            ).below,
        ),
      ],
      [
        'clearSceneCallbackFlag',
        preserve(this.game.callbacks.clearSceneCallbackFlag.bind(this.game.callbacks)),
      ],
      [
        'setSceneCallbackFlag',
        preserve(this.game.callbacks.setSceneCallbackFlag.bind(this.game.callbacks)),
      ],
      [
        'setEntityCallbackModeOne',
        preserve(this.game.callbacks.setEntityCallbackModeOne.bind(this.game.callbacks)),
      ],
      [
        'setEntityCallbackModeTwo',
        preserve(this.game.callbacks.setEntityCallbackModeTwo.bind(this.game.callbacks)),
      ],
      [
        'enableLinkedCommandBypass',
        preserve(this.game.callbacks.enableLinkedCommandBypass.bind(this.game.callbacks)),
      ],
      [
        'disableLinkedCommandBypass',
        preserve(this.game.callbacks.disableLinkedCommandBypass.bind(this.game.callbacks)),
      ],
      [
        'compareLinkedCommandUnlessBypassed',
        decision((entity) => !this.game.callbacks.compareLinkedCommandUnlessBypassed(entity)),
      ],
      [
        'setRendererResponseToFive',
        preserve(this.game.callbacks.setRendererResponseToFive.bind(this.game.callbacks)),
      ],
      [
        'comparePlayerHorizontalDistanceWithFortyFive',
        decision(
          (entity) => this.game.callbacks.comparePlayerHorizontalDistanceWithFortyFive(entity).near,
        ),
      ],
      [
        'comparePlayerHorizontalDistanceWithThirtyThree',
        decision(
          (entity) =>
            this.game.callbacks.comparePlayerHorizontalDistanceWithThirtyThree(entity).near,
        ),
      ],
      [
        'copyLinkedFacingIntoPackedMotion',
        decision((entity) => {
          this.game.callbacks.copyLinkedFacingIntoPackedMotion(entity);

          return false;
        }),
      ],
      [
        'chooseRandomCallbackOffsetIndex',
        decision(() => {
          this.game.callbacks.chooseRandomCallbackOffsetIndex();

          return true;
        }),
      ],
      [
        'applyRandomHeightOffsetAndResetMotionPhase',
        decision(
          (entity) =>
            this.game.callbacks.applyRandomHeightOffsetAndResetMotionPhase(entity).wrapped,
        ),
      ],
      [
        'compareEntityHeightWithTwenty',
        decision((entity) => this.game.callbacks.compareEntityHeightWithTwenty(entity).below),
      ],
      [
        'selectEntityAssetActionWithRendererFlag',
        decision((entity) =>
          this.game.callbacks.selectEntityAssetActionWithRendererFlag(entity, (variant, mode) =>
            this.game.assetActions.configureEntityAssetAndActions(variant, mode),
          ),
        ),
      ],
      [
        'saveCurrentEntityScript',
        decision((entity) => {
          this.game.callbacks.saveCurrentEntityScript(entity);

          return true;
        }),
      ],
      [
        'compareLinkSlotWithOneThenClearIt',
        decision((entity) => this.game.callbacks.compareLinkSlotWithOneThenClearIt(entity).below),
      ],
      [
        'advanceLinkForNearPlayerOutsideCenterBand',
        decision(
          (entity) =>
            this.game.callbacks.advanceLinkForNearPlayerOutsideCenterBand(entity).accepted,
        ),
      ],
      [
        'testEntityEventThroughComplement',
        decision((entity) => this.game.callbacks.testEntityEventThroughComplement(entity).pending),
      ],
      [
        'clearLinkAndConditionallyPlaceEntityOnRight',
        decision((entity) =>
          this.game.callbacks.clearLinkAndConditionallyPlaceEntityOnRight(entity),
        ),
      ],
      [
        'compareEntityCallbackLatchWithOne',
        decision((entity) => this.game.callbacks.compareEntityCallbackLatchWithOne(entity).below),
      ],
      [
        'selectCallbackOperandFromQuarterPlayerState',
        decision(
          () => this.game.callbacks.selectCallbackOperandFromQuarterPlayerState().secondBitSet,
        ),
      ],
      [
        'compareAndSnapshotPlayerCallbackState',
        decision(() => this.game.callbacks.compareAndSnapshotPlayerCallbackState().increased),
      ],
      [
        'decreasePlayerCallbackStateByTwoSaturating',
        decision(() => this.game.callbacks.decreasePlayerCallbackStateByTwoSaturating().clamped),
      ],
      [
        'compareLinkedPreviousCommandWithTwo',
        decision((entity) => !this.game.callbacks.compareLinkedPreviousCommandWithTwo(entity)),
      ],
      [
        'testLinkedCommandFireOrLowBit',
        decision((entity) => this.game.callbacks.testLinkedCommandFireOrLowBit(entity)),
      ],
      [
        'comparePlayerHorizontalDistanceWithStageMargin',
        decision(
          (entity) =>
            this.game.callbacks.comparePlayerHorizontalDistanceWithStageMargin(entity).near,
        ),
      ],
      [
        'saveScriptWhenEntityFacingChanges',
        decision((entity) => this.game.callbacks.saveScriptWhenEntityFacingChanges(entity)),
      ],
      [
        'snapshotFacingAndResetEntityCallbackMode',
        decision((entity) => {
          this.game.callbacks.snapshotFacingAndResetEntityCallbackMode(entity);

          return true;
        }),
      ],
      [
        'saveFixedRecoveryScript',
        preserve(this.game.callbacks.saveFixedRecoveryScript.bind(this.game.callbacks)),
      ],
      ['beginRecovery', preserve(this.game.callbacks.beginRecovery.bind(this.game.callbacks))],
      [
        'restartRecoveryCountdown',
        preserve(this.game.callbacks.restartRecoveryCountdown.bind(this.game.callbacks)),
      ],
      [
        'advanceRecovery',
        decision((entity) => this.game.callbacks.advanceRecovery(entity).finished),
      ],
      [
        'testEntityStaminaAtLeastOne',
        decision((entity) => this.game.callbacks.testEntityStaminaAtLeastOne(entity).depleted),
      ],
      [
        'comparePlayerHorizontalDistanceWithStageThreshold',
        decision(
          (entity) =>
            this.game.callbacks.comparePlayerHorizontalDistanceWithStageThreshold(entity).near,
        ),
      ],
      [
        'clearCallbackModeAndCompareHorizontalBand',
        decision((entity) => this.game.callbacks.clearCallbackModeAndCompareHorizontalBand(entity)),
      ],
      [
        'compareEntityXWithWrapDependentLimit',
        decision(
          (entity) => this.game.callbacks.compareEntityXWithWrapDependentLimit(entity).below,
        ),
      ],
    ]);
  }
}
