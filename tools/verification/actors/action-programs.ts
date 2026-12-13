/** Typed actor commands. Branches and continuations reference records directly. */
export type CallbackName =
  | 'setPlayerSideFromEntityProjectedX'
  | 'copyPlayerMotionDirection'
  | 'restorePlayerStaminaToTen'
  | 'setRendererControlToNegativeTwo'
  | 'compareEntityHeightWithSeventy'
  | 'setEntityHeightToOneHundredFortyThree'
  | 'placeEntityTwentyFourXUnitsAfterPlayer'
  | 'triggerEntityTimeoutAction'
  | 'comparePlayerTargetRoleWithSix'
  | 'targetRoleIsTwelve'
  | 'currentRoleIsTwelve'
  | 'entityStaminaIsNonpositive'
  | 'compareLinkedEntityCommand'
  | 'restoreMusicAfterSequenceTwenty'
  | 'selectCallbackOperandFromEntityLookup'
  | 'increaseEntityHeightByThirtyTwo'
  | 'decreaseEntityHeightByThirtyTwo'
  | 'advanceCallbackProgressCounter'
  | 'compareCallbackProgressWithThreeSteps'
  | 'compareCallbackProgressWithSaturatedValue'
  | 'compareFacingAdjustedPlayerCommand'
  | 'replaceScriptWhenLinkedStateIsActive'
  | 'replaceScriptWhenLinkedStateIsOne'
  | 'saveEntityInterruptedAssetVariant'
  | 'restoreEntityInterruptedAssetVariant'
  | 'selectEntityAssetActionAndComparePlayerFacing'
  | 'clearSceneCallbackFlag'
  | 'setSceneCallbackFlag'
  | 'setEntityCallbackModeOne'
  | 'setEntityCallbackModeTwo'
  | 'enableLinkedCommandBypass'
  | 'disableLinkedCommandBypass'
  | 'compareLinkedCommandUnlessBypassed'
  | 'setRendererResponseToFive'
  | 'comparePlayerHorizontalDistanceWithFortyFive'
  | 'comparePlayerHorizontalDistanceWithThirtyThree'
  | 'copyLinkedFacingIntoPackedMotion'
  | 'chooseRandomCallbackOffsetIndex'
  | 'applyRandomHeightOffsetAndResetMotionPhase'
  | 'compareEntityHeightWithTwenty'
  | 'selectEntityAssetActionWithRendererFlag'
  | 'saveCurrentEntityScript'
  | 'compareLinkSlotWithOneThenClearIt'
  | 'advanceLinkForNearPlayerOutsideCenterBand'
  | 'testEntityEventThroughComplement'
  | 'clearLinkAndConditionallyPlaceEntityOnRight'
  | 'compareEntityCallbackLatchWithOne'
  | 'selectCallbackOperandFromQuarterPlayerState'
  | 'compareAndSnapshotPlayerCallbackState'
  | 'decreasePlayerCallbackStateByTwoSaturating'
  | 'compareLinkedPreviousCommandWithTwo'
  | 'testLinkedCommandFireOrLowBit'
  | 'comparePlayerHorizontalDistanceWithStageMargin'
  | 'saveScriptWhenEntityFacingChanges'
  | 'snapshotFacingAndResetEntityCallbackMode'
  | 'saveFixedRecoveryScript'
  | 'beginRecovery'
  | 'restartRecoveryCountdown'
  | 'advanceRecovery'
  | 'testEntityStaminaAtLeastOne'
  | 'comparePlayerHorizontalDistanceWithStageThreshold'
  | 'clearCallbackModeAndCompareHorizontalBand'
  | 'compareEntityXWithWrapDependentLimit';
export type ActionInstruction = { readonly motion?: number } & (
  | {
      readonly kind: 'frame';
      readonly frame: number;
      readonly duration: number;
      readonly verticalDisplacement: number;
    }
  | { readonly kind: 'selectSoundPriority'; readonly selection: number }
  | {
      readonly kind: 'randomBranch';
      readonly threshold: number | 'reward';
      readonly target: ActionStep;
    }
  | {
      readonly kind: 'installCallbackB';
      readonly callback: CallbackName;
      readonly replacement: ActionStep;
    }
  | { readonly kind: 'adjustLinkedGeometry' }
  | { readonly kind: 'addBcdScore'; readonly scoreLow: number; readonly scoreMiddle: number }
  | { readonly kind: 'subtractHealth'; readonly damage: number | 'interaction' }
  | { readonly kind: 'removeEntity' }
  | { readonly kind: 'replaceAssetOrBranch'; readonly variant: number; readonly target: ActionStep }
  | { readonly kind: 'restoreInterruptedScript' }
  | { readonly kind: 'callScriptSingleReturn'; readonly target: ActionStep }
  | { readonly kind: 'returnScriptSingleReturn' }
  | {
      readonly kind: 'installCallbackA';
      readonly callback: CallbackName;
      readonly replacement: ActionStep;
    }
  | { readonly kind: 'disableCallbackBank'; readonly bank: number }
  | { readonly kind: 'branchOnSavedCallbackDecision'; readonly target: ActionStep }
  | {
      readonly kind: 'callCallbackAndBranch';
      readonly callback: CallbackName;
      readonly target: ActionStep;
    }
  | { readonly kind: 'callCallback'; readonly callback: CallbackName }
  | { readonly kind: 'clearLinkState' }
  | { readonly kind: 'branchOnLinkedState'; readonly target: ActionStep }
  | { readonly kind: 'broadcastLinkCommand'; readonly command: number }
  | { readonly kind: 'setActionMode'; readonly mode: number }
  | {
      readonly kind: 'spawnLinkedEntity';
      readonly descriptor: number;
      readonly variant: number;
      readonly horizontal: number;
      readonly vertical: number;
      readonly target: ActionStep;
    }
  | {
      readonly kind: 'linkSelectedEntity';
      readonly descriptor: number;
      readonly anchorDelta: number;
      readonly target: ActionStep;
    }
  | { readonly kind: 'branchIfCommandEqual'; readonly target: ActionStep }
  | { readonly kind: 'addFacingRelativeHorizontalDelta'; readonly delta: number }
  | { readonly kind: 'setFacingMode'; readonly facing: number }
  | {
      readonly kind: 'countedBranchWhileCommandEqual';
      readonly count: number;
      readonly target: ActionStep;
    }
  | { readonly kind: 'countedBranch'; readonly count: number; readonly target: ActionStep }
  | { readonly kind: 'jumpScript'; readonly target: ActionStep }
  | { readonly kind: 'continueIfCommandEqual' }
  | { readonly kind: 'branchIfFire'; readonly target: ActionStep }
  | { readonly kind: 'refreshCommandAction' }
);

export type ActionStep = ActionInstruction & { readonly next: ActionStep | null };
const actionStep0: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1;
  },
};
const actionStep1: ActionStep = {
  kind: 'callCallback',
  callback: 'setRendererControlToNegativeTwo',
  get next(): ActionStep | null {
    return actionStep2;
  },
};
const actionStep2: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep47;
  },
  get next(): ActionStep | null {
    return actionStep3;
  },
};
const actionStep3: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 21,
  get next(): ActionStep | null {
    return actionStep4;
  },
};
const actionStep4: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep5;
  },
};
const actionStep5: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep6;
  },
};
const actionStep6: ActionStep = {
  kind: 'countedBranch',
  count: 25,
  get target(): ActionStep {
    return actionStep4;
  },
  get next(): ActionStep | null {
    return actionStep7;
  },
};
const actionStep7: ActionStep = {
  kind: 'callCallback',
  callback: 'setPlayerSideFromEntityProjectedX',
  get next(): ActionStep | null {
    return actionStep8;
  },
};
const actionStep8: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 21,
  get next(): ActionStep | null {
    return actionStep9;
  },
};
const actionStep9: ActionStep = {
  kind: 'broadcastLinkCommand',
  command: 11,
  get next(): ActionStep | null {
    return actionStep10;
  },
};
const actionStep10: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep11;
  },
};
const actionStep11: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep12;
  },
};
const actionStep12: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep13;
  },
};
const actionStep13: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep14;
  },
};
const actionStep14: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep15: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep16;
  },
};
const actionStep16: ActionStep = {
  kind: 'callCallback',
  callback: 'copyPlayerMotionDirection',
  get next(): ActionStep | null {
    return actionStep17;
  },
};
const actionStep17: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 0,
  scoreMiddle: 5,
  get next(): ActionStep | null {
    return actionStep18;
  },
};
const actionStep18: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return actionStep19;
  },
};
const actionStep19: ActionStep = {
  motion: 3,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 48,
  get next(): ActionStep | null {
    return actionStep20;
  },
};
const actionStep20: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 41,
  get next(): ActionStep | null {
    return actionStep21;
  },
};
const actionStep21: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 36,
  get next(): ActionStep | null {
    return actionStep22;
  },
};
const actionStep22: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep23;
  },
};
const actionStep23: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep24;
  },
};
const actionStep24: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep25;
  },
};
const actionStep25: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep26;
  },
};
const actionStep26: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep27;
  },
};
const actionStep27: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep28;
  },
};
const actionStep28: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 4,
  get next(): ActionStep | null {
    return actionStep29;
  },
};
const actionStep29: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 9,
  get next(): ActionStep | null {
    return actionStep30;
  },
};
const actionStep30: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 16,
  get next(): ActionStep | null {
    return actionStep31;
  },
};
const actionStep31: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep19;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep32: ActionStep = {
  kind: 'callCallback',
  callback: 'setRendererControlToNegativeTwo',
  get next(): ActionStep | null {
    return actionStep33;
  },
};
const actionStep33: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep34;
  },
};
const actionStep34: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep47;
  },
  get next(): ActionStep | null {
    return actionStep35;
  },
};
const actionStep35: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep36;
  },
};
const actionStep36: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 26,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep38;
  },
  get next(): ActionStep | null {
    return actionStep37;
  },
};
const actionStep37: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep48;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep38: ActionStep = {
  kind: 'countedBranch',
  count: 5,
  get target(): ActionStep {
    return actionStep35;
  },
  get next(): ActionStep | null {
    return actionStep39;
  },
};
const actionStep39: ActionStep = {
  motion: 64,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep40;
  },
};
const actionStep40: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 26,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep42;
  },
  get next(): ActionStep | null {
    return actionStep41;
  },
};
const actionStep41: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep48;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep42: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 35,
  get next(): ActionStep | null {
    return actionStep43;
  },
};
const actionStep43: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 26,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep45;
  },
  get next(): ActionStep | null {
    return actionStep44;
  },
};
const actionStep44: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep48;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep45: ActionStep = {
  kind: 'countedBranch',
  count: 6,
  get target(): ActionStep {
    return actionStep39;
  },
  get next(): ActionStep | null {
    return actionStep46;
  },
};
const actionStep46: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityHeightWithSeventy',
  get target(): ActionStep {
    return actionStep35;
  },
  get next(): ActionStep | null {
    return actionStep47;
  },
};
const actionStep47: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep48: ActionStep = {
  kind: 'callCallback',
  callback: 'restorePlayerStaminaToTen',
  get next(): ActionStep | null {
    return actionStep49;
  },
};
const actionStep49: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 0,
  scoreMiddle: 16,
  get next(): ActionStep | null {
    return actionStep50;
  },
};
const actionStep50: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 4,
  get next(): ActionStep | null {
    return actionStep51;
  },
};
const actionStep51: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep52: ActionStep = {
  kind: 'callCallback',
  callback: 'setEntityHeightToOneHundredFortyThree',
  get next(): ActionStep | null {
    return actionStep53;
  },
};
const actionStep53: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep54;
  },
};
const actionStep54: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep55;
  },
};
const actionStep55: ActionStep = {
  kind: 'countedBranch',
  count: 7,
  get target(): ActionStep {
    return actionStep53;
  },
  get next(): ActionStep | null {
    return actionStep56;
  },
};
const actionStep56: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep57: ActionStep = {
  kind: 'callCallback',
  callback: 'setEntityHeightToOneHundredFortyThree',
  get next(): ActionStep | null {
    return actionStep58;
  },
};
const actionStep58: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep59;
  },
};
const actionStep59: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep60;
  },
};
const actionStep60: ActionStep = {
  kind: 'countedBranch',
  count: 7,
  get target(): ActionStep {
    return actionStep58;
  },
  get next(): ActionStep | null {
    return actionStep61;
  },
};
const actionStep61: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep62: ActionStep = {
  kind: 'callCallback',
  callback: 'setEntityHeightToOneHundredFortyThree',
  get next(): ActionStep | null {
    return actionStep63;
  },
};
const actionStep63: ActionStep = {
  kind: 'callCallback',
  callback: 'placeEntityTwentyFourXUnitsAfterPlayer',
  get next(): ActionStep | null {
    return actionStep64;
  },
};
const actionStep64: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep65;
  },
};
const actionStep65: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 4,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep66;
  },
};
const actionStep66: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep67: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep68;
  },
};
const actionStep68: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithStageThreshold',
  get replacement(): ActionStep {
    return actionStep71;
  },
  get next(): ActionStep | null {
    return actionStep69;
  },
};
const actionStep69: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep82;
  },
  get next(): ActionStep | null {
    return actionStep70;
  },
};
const actionStep70: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep69;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep71: ActionStep = {
  motion: 2,
  kind: 'frame',
  frame: 4,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep72;
  },
};
const actionStep72: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep73;
  },
};
const actionStep73: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep74;
  },
};
const actionStep74: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 27,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep75;
  },
  get next(): ActionStep | null {
    return actionStep75;
  },
};
const actionStep75: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep73;
  },
  get next(): ActionStep | null {
    return actionStep76;
  },
};
const actionStep76: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep77;
  },
};
const actionStep77: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep78;
  },
};
const actionStep78: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep79;
  },
};
const actionStep79: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep82;
  },
  get next(): ActionStep | null {
    return actionStep80;
  },
};
const actionStep80: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep82;
  },
  get next(): ActionStep | null {
    return actionStep81;
  },
};
const actionStep81: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep82: ActionStep = {
  motion: 65,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep83;
  },
};
const actionStep83: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep84;
  },
};
const actionStep84: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep85;
  },
};
const actionStep85: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep86;
  },
};
const actionStep86: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep87: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep88;
  },
};
const actionStep88: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep89;
  },
};
const actionStep89: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep90;
  },
};
const actionStep90: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep82;
  },
  get next(): ActionStep | null {
    return actionStep91;
  },
};
const actionStep91: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep92;
  },
};
const actionStep92: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep93: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep94;
  },
};
const actionStep94: ActionStep = {
  kind: 'setFacingMode',
  facing: 251,
  get next(): ActionStep | null {
    return actionStep95;
  },
};
const actionStep95: ActionStep = {
  kind: 'subtractHealth',
  damage: 5,
  get next(): ActionStep | null {
    return actionStep96;
  },
};
const actionStep96: ActionStep = {
  motion: 65,
  kind: 'frame',
  frame: 19,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep97;
  },
};
const actionStep97: ActionStep = {
  kind: 'frame',
  frame: 19,
  duration: 1,
  verticalDisplacement: 48,
  get next(): ActionStep | null {
    return actionStep98;
  },
};
const actionStep98: ActionStep = {
  kind: 'frame',
  frame: 19,
  duration: 1,
  verticalDisplacement: 40,
  get next(): ActionStep | null {
    return actionStep99;
  },
};
const actionStep99: ActionStep = {
  kind: 'frame',
  frame: 19,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep100;
  },
};
const actionStep100: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 35,
  get next(): ActionStep | null {
    return actionStep101;
  },
};
const actionStep101: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep102;
  },
};
const actionStep102: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep103;
  },
};
const actionStep103: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep104;
  },
};
const actionStep104: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 3,
  get next(): ActionStep | null {
    return actionStep105;
  },
};
const actionStep105: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep106;
  },
};
const actionStep106: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 8,
  get next(): ActionStep | null {
    return actionStep107;
  },
};
const actionStep107: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 16,
  get next(): ActionStep | null {
    return actionStep108;
  },
};
const actionStep108: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'testEntityStaminaAtLeastOne',
  get target(): ActionStep {
    return actionStep416;
  },
  get next(): ActionStep | null {
    return actionStep109;
  },
};
const actionStep109: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep110;
  },
};
const actionStep110: ActionStep = {
  kind: 'countedBranch',
  count: 10,
  get target(): ActionStep {
    return actionStep109;
  },
  get next(): ActionStep | null {
    return actionStep111;
  },
};
const actionStep111: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep112: ActionStep = {
  kind: 'callCallback',
  callback: 'triggerEntityTimeoutAction',
  get next(): ActionStep | null {
    return actionStep113;
  },
};
const actionStep113: ActionStep = {
  kind: 'subtractHealth',
  damage: 3,
  get next(): ActionStep | null {
    return actionStep114;
  },
};
const actionStep114: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 80,
  scoreMiddle: 0,
  get next(): ActionStep | null {
    return actionStep115;
  },
};
const actionStep115: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep116;
  },
};
const actionStep116: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep117;
  },
};
const actionStep117: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 254,
  get next(): ActionStep | null {
    return actionStep118;
  },
};
const actionStep118: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep119;
  },
};
const actionStep119: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep120;
  },
};
const actionStep120: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 17,
  get next(): ActionStep | null {
    return actionStep121;
  },
};
const actionStep121: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 6,
  get next(): ActionStep | null {
    return actionStep122;
  },
};
const actionStep122: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep123;
  },
};
const actionStep123: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep124;
  },
};
const actionStep124: ActionStep = {
  kind: 'branchOnLinkedState',
  get target(): ActionStep {
    return actionStep123;
  },
  get next(): ActionStep | null {
    return actionStep125;
  },
};
const actionStep125: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep126;
  },
};
const actionStep126: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep127: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep128;
  },
};
const actionStep128: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 6,
  get next(): ActionStep | null {
    return actionStep129;
  },
};
const actionStep129: ActionStep = {
  kind: 'frame',
  frame: 26,
  duration: 1,
  verticalDisplacement: 48,
  get next(): ActionStep | null {
    return actionStep130;
  },
};
const actionStep130: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 11,
  anchorDelta: 34,
  get target(): ActionStep {
    return actionStep131;
  },
  get next(): ActionStep | null {
    return actionStep131;
  },
};
const actionStep131: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 6,
  get next(): ActionStep | null {
    return actionStep132;
  },
};
const actionStep132: ActionStep = {
  kind: 'frame',
  frame: 26,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep133;
  },
};
const actionStep133: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 11,
  anchorDelta: 34,
  get target(): ActionStep {
    return actionStep134;
  },
  get next(): ActionStep | null {
    return actionStep134;
  },
};
const actionStep134: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep135;
  },
};
const actionStep135: ActionStep = {
  kind: 'frame',
  frame: 26,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep136;
  },
};
const actionStep136: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 11,
  anchorDelta: 34,
  get target(): ActionStep {
    return actionStep137;
  },
  get next(): ActionStep | null {
    return actionStep137;
  },
};
const actionStep137: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep138;
  },
};
const actionStep138: ActionStep = {
  kind: 'frame',
  frame: 26,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep139;
  },
};
const actionStep139: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 11,
  anchorDelta: 34,
  get target(): ActionStep {
    return actionStep140;
  },
  get next(): ActionStep | null {
    return actionStep140;
  },
};
const actionStep140: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep141;
  },
};
const actionStep141: ActionStep = {
  kind: 'frame',
  frame: 26,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep142;
  },
};
const actionStep142: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 11,
  anchorDelta: 34,
  get target(): ActionStep {
    return actionStep143;
  },
  get next(): ActionStep | null {
    return actionStep143;
  },
};
const actionStep143: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep144;
  },
};
const actionStep144: ActionStep = {
  kind: 'frame',
  frame: 26,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep145;
  },
};
const actionStep145: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 11,
  anchorDelta: 34,
  get target(): ActionStep {
    return actionStep146;
  },
  get next(): ActionStep | null {
    return actionStep146;
  },
};
const actionStep146: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep147;
  },
};
const actionStep147: ActionStep = {
  kind: 'frame',
  frame: 26,
  duration: 1,
  verticalDisplacement: 16,
  get next(): ActionStep | null {
    return actionStep148;
  },
};
const actionStep148: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 11,
  anchorDelta: 34,
  get target(): ActionStep {
    return actionStep149;
  },
  get next(): ActionStep | null {
    return actionStep149;
  },
};
const actionStep149: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep150: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep151;
  },
};
const actionStep151: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep152;
  },
};
const actionStep152: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 8,
  get next(): ActionStep | null {
    return actionStep153;
  },
};
const actionStep153: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep154;
  },
};
const actionStep154: ActionStep = {
  kind: 'subtractHealth',
  damage: 2,
  get next(): ActionStep | null {
    return actionStep155;
  },
};
const actionStep155: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 117,
  scoreMiddle: 1,
  get next(): ActionStep | null {
    return actionStep156;
  },
};
const actionStep156: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep157;
  },
};
const actionStep157: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep340;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep158: ActionStep = {
  kind: 'broadcastLinkCommand',
  command: 25,
  get next(): ActionStep | null {
    return actionStep159;
  },
};
const actionStep159: ActionStep = {
  kind: 'frame',
  frame: 24,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep160;
  },
};
const actionStep160: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 7,
  anchorDelta: 44,
  get target(): ActionStep {
    return actionStep168;
  },
  get next(): ActionStep | null {
    return actionStep161;
  },
};
const actionStep161: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'comparePlayerTargetRoleWithSix',
  get target(): ActionStep {
    return actionStep163;
  },
  get next(): ActionStep | null {
    return actionStep162;
  },
};
const actionStep162: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 143,
  variant: 1,
  horizontal: 24,
  vertical: 0,
  get target(): ActionStep {
    return actionStep163;
  },
  get next(): ActionStep | null {
    return actionStep163;
  },
};
const actionStep163: ActionStep = {
  kind: 'frame',
  frame: 25,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep164;
  },
};
const actionStep164: ActionStep = {
  kind: 'frame',
  frame: 24,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep165;
  },
};
const actionStep165: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep164;
  },
  get next(): ActionStep | null {
    return actionStep166;
  },
};
const actionStep166: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep167;
  },
};
const actionStep167: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep168: ActionStep = {
  kind: 'frame',
  frame: 25,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep169;
  },
};
const actionStep169: ActionStep = {
  kind: 'frame',
  frame: 24,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep170;
  },
};
const actionStep170: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep171: ActionStep = {
  kind: 'broadcastLinkCommand',
  command: 25,
  get next(): ActionStep | null {
    return actionStep172;
  },
};
const actionStep172: ActionStep = {
  kind: 'frame',
  frame: 18,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep173;
  },
};
const actionStep173: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep174;
  },
};
const actionStep174: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 214,
  get next(): ActionStep | null {
    return actionStep175;
  },
};
const actionStep175: ActionStep = {
  kind: 'frame',
  frame: 22,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep176;
  },
};
const actionStep176: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 42,
  get next(): ActionStep | null {
    return actionStep177;
  },
};
const actionStep177: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep178;
  },
};
const actionStep178: ActionStep = {
  kind: 'frame',
  frame: 32,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep179;
  },
};
const actionStep179: ActionStep = {
  kind: 'frame',
  frame: 30,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep180;
  },
};
const actionStep180: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 9,
  anchorDelta: 44,
  get target(): ActionStep {
    return actionStep182;
  },
  get next(): ActionStep | null {
    return actionStep181;
  },
};
const actionStep181: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 17,
  get next(): ActionStep | null {
    return actionStep182;
  },
};
const actionStep182: ActionStep = {
  kind: 'frame',
  frame: 30,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep183;
  },
};
const actionStep183: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep184;
  },
};
const actionStep184: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep183;
  },
  get next(): ActionStep | null {
    return actionStep185;
  },
};
const actionStep185: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep186: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep187;
  },
};
const actionStep187: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep188;
  },
};
const actionStep188: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep189;
  },
};
const actionStep189: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep190;
  },
};
const actionStep190: ActionStep = {
  kind: 'subtractHealth',
  damage: 2,
  get next(): ActionStep | null {
    return actionStep191;
  },
};
const actionStep191: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 80,
  scoreMiddle: 1,
  get next(): ActionStep | null {
    return actionStep192;
  },
};
const actionStep192: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep340;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep193: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep194;
  },
};
const actionStep194: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 3,
  anchorDelta: 50,
  get target(): ActionStep {
    return actionStep205;
  },
  get next(): ActionStep | null {
    return actionStep195;
  },
};
const actionStep195: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep196;
  },
};
const actionStep196: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 4,
  get next(): ActionStep | null {
    return actionStep197;
  },
};
const actionStep197: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep198;
  },
};
const actionStep198: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 8,
  get next(): ActionStep | null {
    return actionStep199;
  },
};
const actionStep199: ActionStep = {
  kind: 'frame',
  frame: 13,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep200;
  },
};
const actionStep200: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 2,
  get next(): ActionStep | null {
    return actionStep201;
  },
};
const actionStep201: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep202;
  },
};
const actionStep202: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'targetRoleIsTwelve',
  get target(): ActionStep {
    return actionStep206;
  },
  get next(): ActionStep | null {
    return actionStep203;
  },
};
const actionStep203: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 6,
  get next(): ActionStep | null {
    return actionStep204;
  },
};
const actionStep204: ActionStep = {
  kind: 'frame',
  frame: 23,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep205;
  },
};
const actionStep205: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep206: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep207;
  },
};
const actionStep207: ActionStep = {
  kind: 'subtractHealth',
  damage: 1,
  get next(): ActionStep | null {
    return actionStep208;
  },
};
const actionStep208: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 17,
  get next(): ActionStep | null {
    return actionStep209;
  },
};
const actionStep209: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep210;
  },
};
const actionStep210: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep211;
  },
};
const actionStep211: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep212;
  },
};
const actionStep212: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep213;
  },
};
const actionStep213: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep214: ActionStep = {
  kind: 'callCallback',
  callback: 'restoreMusicAfterSequenceTwenty',
  get next(): ActionStep | null {
    return actionStep215;
  },
};
const actionStep215: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 255,
  get target(): ActionStep {
    return actionStep246;
  },
  get next(): ActionStep | null {
    return actionStep216;
  },
};
const actionStep216: ActionStep = {
  kind: 'callCallback',
  callback: 'setPlayerSideFromEntityProjectedX',
  get next(): ActionStep | null {
    return actionStep217;
  },
};
const actionStep217: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep218;
  },
};
const actionStep218: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep219;
  },
};
const actionStep219: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep220;
  },
};
const actionStep220: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep221;
  },
};
const actionStep221: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep222;
  },
};
const actionStep222: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep223: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep246;
  },
  get next(): ActionStep | null {
    return actionStep224;
  },
};
const actionStep224: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep225;
  },
};
const actionStep225: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep226;
  },
};
const actionStep226: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep227;
  },
};
const actionStep227: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep228;
  },
};
const actionStep228: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 0,
  get target(): ActionStep {
    return actionStep246;
  },
  get next(): ActionStep | null {
    return actionStep229;
  },
};
const actionStep229: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep245;
  },
  get next(): ActionStep | null {
    return actionStep230;
  },
};
const actionStep230: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 240,
  get next(): ActionStep | null {
    return actionStep231;
  },
};
const actionStep231: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 44,
  get next(): ActionStep | null {
    return actionStep232;
  },
};
const actionStep232: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 224,
  get next(): ActionStep | null {
    return actionStep233;
  },
};
const actionStep233: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 61,
  get next(): ActionStep | null {
    return actionStep234;
  },
};
const actionStep234: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep235;
  },
};
const actionStep235: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 10,
  get next(): ActionStep | null {
    return actionStep236;
  },
};
const actionStep236: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 9,
  get next(): ActionStep | null {
    return actionStep237;
  },
};
const actionStep237: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'currentRoleIsTwelve',
  get target(): ActionStep {
    return actionStep214;
  },
  get next(): ActionStep | null {
    return actionStep238;
  },
};
const actionStep238: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 21,
  get next(): ActionStep | null {
    return actionStep239;
  },
};
const actionStep239: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 31,
  get next(): ActionStep | null {
    return actionStep240;
  },
};
const actionStep240: ActionStep = {
  kind: 'disableCallbackBank',
  bank: 255,
  get next(): ActionStep | null {
    return actionStep241;
  },
};
const actionStep241: ActionStep = {
  kind: 'subtractHealth',
  damage: 2,
  get next(): ActionStep | null {
    return actionStep242;
  },
};
const actionStep242: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 37,
  scoreMiddle: 4,
  get next(): ActionStep | null {
    return actionStep243;
  },
};
const actionStep243: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep244;
  },
};
const actionStep244: ActionStep = {
  kind: 'countedBranch',
  count: 10,
  get target(): ActionStep {
    return actionStep243;
  },
  get next(): ActionStep | null {
    return actionStep245;
  },
};
const actionStep245: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 255,
  get target(): ActionStep {
    return actionStep246;
  },
  get next(): ActionStep | null {
    return actionStep246;
  },
};
const actionStep246: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep247;
  },
};
const actionStep247: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep248: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 4,
  get next(): ActionStep | null {
    return actionStep249;
  },
};
const actionStep249: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep250;
  },
};
const actionStep250: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 4,
  anchorDelta: 31,
  get target(): ActionStep {
    return actionStep259;
  },
  get next(): ActionStep | null {
    return actionStep251;
  },
};
const actionStep251: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 14,
  get next(): ActionStep | null {
    return actionStep252;
  },
};
const actionStep252: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep253;
  },
};
const actionStep253: ActionStep = {
  kind: 'frame',
  frame: 27,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep254;
  },
};
const actionStep254: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep251;
  },
  get next(): ActionStep | null {
    return actionStep255;
  },
};
const actionStep255: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep256;
  },
};
const actionStep256: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 252,
  get next(): ActionStep | null {
    return actionStep257;
  },
};
const actionStep257: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep258;
  },
};
const actionStep258: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep259: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 252,
  get next(): ActionStep | null {
    return actionStep260;
  },
};
const actionStep260: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep261: ActionStep = {
  kind: 'installCallbackB',
  callback: 'replaceScriptWhenLinkedStateIsActive',
  get replacement(): ActionStep {
    return actionStep274;
  },
  get next(): ActionStep | null {
    return actionStep262;
  },
};
const actionStep262: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep263;
  },
};
const actionStep263: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep264;
  },
};
const actionStep264: ActionStep = {
  kind: 'subtractHealth',
  damage: 1,
  get next(): ActionStep | null {
    return actionStep265;
  },
};
const actionStep265: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 37,
  scoreMiddle: 0,
  get next(): ActionStep | null {
    return actionStep266;
  },
};
const actionStep266: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 13,
  get next(): ActionStep | null {
    return actionStep267;
  },
};
const actionStep267: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep268;
  },
};
const actionStep268: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep269;
  },
};
const actionStep269: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 243,
  get next(): ActionStep | null {
    return actionStep270;
  },
};
const actionStep270: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep271;
  },
};
const actionStep271: ActionStep = {
  kind: 'countedBranch',
  count: 2,
  get target(): ActionStep {
    return actionStep266;
  },
  get next(): ActionStep | null {
    return actionStep272;
  },
};
const actionStep272: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'entityStaminaIsNonpositive',
  get target(): ActionStep {
    return actionStep266;
  },
  get next(): ActionStep | null {
    return actionStep273;
  },
};
const actionStep273: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep261;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep274: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep275;
  },
};
const actionStep275: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep276: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 4,
  get next(): ActionStep | null {
    return actionStep277;
  },
};
const actionStep277: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep278;
  },
};
const actionStep278: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 2,
  anchorDelta: 52,
  get target(): ActionStep {
    return actionStep287;
  },
  get next(): ActionStep | null {
    return actionStep279;
  },
};
const actionStep279: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep280;
  },
};
const actionStep280: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 236,
  get next(): ActionStep | null {
    return actionStep281;
  },
};
const actionStep281: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep282;
  },
};
const actionStep282: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 14,
  get next(): ActionStep | null {
    return actionStep283;
  },
};
const actionStep283: ActionStep = {
  kind: 'frame',
  frame: 16,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep284;
  },
};
const actionStep284: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 12,
  get next(): ActionStep | null {
    return actionStep285;
  },
};
const actionStep285: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep286;
  },
};
const actionStep286: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep287: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep288;
  },
};
const actionStep288: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 252,
  get next(): ActionStep | null {
    return actionStep289;
  },
};
const actionStep289: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep290: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 0,
  get target(): ActionStep {
    return actionStep291;
  },
  get next(): ActionStep | null {
    return actionStep291;
  },
};
const actionStep291: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep308;
  },
  get next(): ActionStep | null {
    return actionStep292;
  },
};
const actionStep292: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep293;
  },
};
const actionStep293: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep294;
  },
};
const actionStep294: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep295;
  },
};
const actionStep295: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep296;
  },
};
const actionStep296: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep297;
  },
};
const actionStep297: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 223,
  get next(): ActionStep | null {
    return actionStep298;
  },
};
const actionStep298: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 10,
  get next(): ActionStep | null {
    return actionStep299;
  },
};
const actionStep299: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 8,
  get next(): ActionStep | null {
    return actionStep300;
  },
};
const actionStep300: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep301;
  },
};
const actionStep301: ActionStep = {
  motion: 5,
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep302;
  },
};
const actionStep302: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep303;
  },
};
const actionStep303: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep304;
  },
};
const actionStep304: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 6,
  get next(): ActionStep | null {
    return actionStep305;
  },
};
const actionStep305: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 10,
  get next(): ActionStep | null {
    return actionStep306;
  },
};
const actionStep306: ActionStep = {
  kind: 'subtractHealth',
  damage: 2,
  get next(): ActionStep | null {
    return actionStep307;
  },
};
const actionStep307: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 32,
  scoreMiddle: 2,
  get next(): ActionStep | null {
    return actionStep308;
  },
};
const actionStep308: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep309;
  },
};
const actionStep309: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 255,
  get target(): ActionStep {
    return actionStep310;
  },
  get next(): ActionStep | null {
    return actionStep310;
  },
};
const actionStep310: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep311: ActionStep = {
  kind: 'broadcastLinkCommand',
  command: 25,
  get next(): ActionStep | null {
    return actionStep312;
  },
};
const actionStep312: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 4,
  get next(): ActionStep | null {
    return actionStep313;
  },
};
const actionStep313: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep314;
  },
};
const actionStep314: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 1,
  anchorDelta: 52,
  get target(): ActionStep {
    return actionStep327;
  },
  get next(): ActionStep | null {
    return actionStep315;
  },
};
const actionStep315: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep316;
  },
};
const actionStep316: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 236,
  get next(): ActionStep | null {
    return actionStep317;
  },
};
const actionStep317: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep318;
  },
};
const actionStep318: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 7,
  get next(): ActionStep | null {
    return actionStep319;
  },
};
const actionStep319: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 20,
  get next(): ActionStep | null {
    return actionStep320;
  },
};
const actionStep320: ActionStep = {
  kind: 'frame',
  frame: 17,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep321;
  },
};
const actionStep321: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 252,
  get next(): ActionStep | null {
    return actionStep322;
  },
};
const actionStep322: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep323;
  },
};
const actionStep323: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep324;
  },
};
const actionStep324: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep325;
  },
};
const actionStep325: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return actionStep326;
  },
};
const actionStep326: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep327: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 252,
  get next(): ActionStep | null {
    return actionStep328;
  },
};
const actionStep328: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep329: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep351;
  },
  get next(): ActionStep | null {
    return actionStep330;
  },
};
const actionStep330: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep331;
  },
};
const actionStep331: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep332;
  },
};
const actionStep332: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep333;
  },
};
const actionStep333: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep334;
  },
};
const actionStep334: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep335;
  },
};
const actionStep335: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 223,
  get next(): ActionStep | null {
    return actionStep336;
  },
};
const actionStep336: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 10,
  get next(): ActionStep | null {
    return actionStep337;
  },
};
const actionStep337: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep338;
  },
};
const actionStep338: ActionStep = {
  kind: 'subtractHealth',
  damage: 1,
  get next(): ActionStep | null {
    return actionStep339;
  },
};
const actionStep339: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 37,
  scoreMiddle: 2,
  get next(): ActionStep | null {
    return actionStep340;
  },
};
const actionStep340: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep341;
  },
};
const actionStep341: ActionStep = {
  kind: 'callCallback',
  callback: 'setEntityCallbackModeTwo',
  get next(): ActionStep | null {
    return actionStep342;
  },
};
const actionStep342: ActionStep = {
  kind: 'callCallback',
  callback: 'clearSceneCallbackFlag',
  get next(): ActionStep | null {
    return actionStep343;
  },
};
const actionStep343: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 67,
  get next(): ActionStep | null {
    return actionStep344;
  },
};
const actionStep344: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep345;
  },
};
const actionStep345: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 25,
  get next(): ActionStep | null {
    return actionStep346;
  },
};
const actionStep346: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep347;
  },
};
const actionStep347: ActionStep = {
  kind: 'callCallback',
  callback: 'setSceneCallbackFlag',
  get next(): ActionStep | null {
    return actionStep348;
  },
};
const actionStep348: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 7,
  get next(): ActionStep | null {
    return actionStep349;
  },
};
const actionStep349: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep350;
  },
};
const actionStep350: ActionStep = {
  kind: 'callCallback',
  callback: 'setEntityCallbackModeOne',
  get next(): ActionStep | null {
    return actionStep351;
  },
};
const actionStep351: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep352;
  },
};
const actionStep352: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep353: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 15,
  get next(): ActionStep | null {
    return actionStep354;
  },
};
const actionStep354: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep355;
  },
};
const actionStep355: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 0,
  anchorDelta: 44,
  get target(): ActionStep {
    return actionStep357;
  },
  get next(): ActionStep | null {
    return actionStep356;
  },
};
const actionStep356: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep357;
  },
};
const actionStep357: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep358: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 15,
  get next(): ActionStep | null {
    return actionStep359;
  },
};
const actionStep359: ActionStep = {
  kind: 'frame',
  frame: 31,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep360;
  },
};
const actionStep360: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 0,
  anchorDelta: 44,
  get target(): ActionStep {
    return actionStep357;
  },
  get next(): ActionStep | null {
    return actionStep361;
  },
};
const actionStep361: ActionStep = {
  kind: 'frame',
  frame: 31,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep362;
  },
};
const actionStep362: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep363: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep364;
  },
};
const actionStep364: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep365;
  },
};
const actionStep365: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep366;
  },
};
const actionStep366: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 4,
  get next(): ActionStep | null {
    return actionStep367;
  },
};
const actionStep367: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep368;
  },
};
const actionStep368: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 20,
  get next(): ActionStep | null {
    return actionStep369;
  },
};
const actionStep369: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep370;
  },
};
const actionStep370: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 10,
  get next(): ActionStep | null {
    return actionStep371;
  },
};
const actionStep371: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep372;
  },
};
const actionStep372: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep373;
  },
};
const actionStep373: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep374;
  },
};
const actionStep374: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep375: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep376;
  },
};
const actionStep376: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep377;
  },
};
const actionStep377: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep378;
  },
};
const actionStep378: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep379: ActionStep = {
  kind: 'callCallback',
  callback: 'restoreMusicAfterSequenceTwenty',
  get next(): ActionStep | null {
    return actionStep380;
  },
};
const actionStep380: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep381;
  },
};
const actionStep381: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep382;
  },
};
const actionStep382: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep383;
  },
};
const actionStep383: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep384;
  },
};
const actionStep384: ActionStep = {
  kind: 'frame',
  frame: 11,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep385;
  },
};
const actionStep385: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep386;
  },
};
const actionStep386: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep387;
  },
};
const actionStep387: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep388;
  },
};
const actionStep388: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep389;
  },
};
const actionStep389: ActionStep = {
  kind: 'frame',
  frame: 11,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep390;
  },
};
const actionStep390: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep391;
  },
};
const actionStep391: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep392;
  },
};
const actionStep392: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep393;
  },
};
const actionStep393: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep394;
  },
};
const actionStep394: ActionStep = {
  kind: 'frame',
  frame: 11,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep395;
  },
};
const actionStep395: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep396;
  },
};
const actionStep396: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep397;
  },
};
const actionStep397: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep398;
  },
};
const actionStep398: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep399;
  },
};
const actionStep399: ActionStep = {
  kind: 'frame',
  frame: 11,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep400;
  },
};
const actionStep400: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep404;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep401: ActionStep = {
  kind: 'callCallback',
  callback: 'restoreMusicAfterSequenceTwenty',
  get next(): ActionStep | null {
    return actionStep402;
  },
};
const actionStep402: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep403;
  },
};
const actionStep403: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep404;
  },
};
const actionStep404: ActionStep = {
  kind: 'frame',
  frame: 19,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep405;
  },
};
const actionStep405: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 9,
  get next(): ActionStep | null {
    return actionStep406;
  },
};
const actionStep406: ActionStep = {
  kind: 'callCallback',
  callback: 'selectCallbackOperandFromEntityLookup',
  get next(): ActionStep | null {
    return actionStep407;
  },
};
const actionStep407: ActionStep = {
  kind: 'subtractHealth',
  damage: 'interaction',
  get next(): ActionStep | null {
    return actionStep408;
  },
};
const actionStep408: ActionStep = {
  kind: 'frame',
  frame: 19,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep409;
  },
};
const actionStep409: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep410;
  },
};
const actionStep410: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep409;
  },
  get next(): ActionStep | null {
    return actionStep411;
  },
};
const actionStep411: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep412: ActionStep = {
  kind: 'callCallback',
  callback: 'restoreMusicAfterSequenceTwenty',
  get next(): ActionStep | null {
    return actionStep413;
  },
};
const actionStep413: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep414;
  },
};
const actionStep414: ActionStep = {
  kind: 'frame',
  frame: 19,
  duration: 2,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep415;
  },
};
const actionStep415: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep416;
  },
};
const actionStep416: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 23,
  get next(): ActionStep | null {
    return actionStep417;
  },
};
const actionStep417: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep418;
  },
};
const actionStep418: ActionStep = {
  kind: 'countedBranch',
  count: 20,
  get target(): ActionStep {
    return actionStep417;
  },
  get next(): ActionStep | null {
    return actionStep419;
  },
};
const actionStep419: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep420: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 246,
  get next(): ActionStep | null {
    return actionStep421;
  },
};
const actionStep421: ActionStep = {
  kind: 'broadcastLinkCommand',
  command: 25,
  get next(): ActionStep | null {
    return actionStep422;
  },
};
const actionStep422: ActionStep = {
  kind: 'frame',
  frame: 28,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep423;
  },
};
const actionStep423: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 10,
  get next(): ActionStep | null {
    return actionStep424;
  },
};
const actionStep424: ActionStep = {
  kind: 'frame',
  frame: 29,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep425;
  },
};
const actionStep425: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 8,
  anchorDelta: 44,
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return actionStep426;
  },
};
const actionStep426: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 8,
  get next(): ActionStep | null {
    return actionStep427;
  },
};
const actionStep427: ActionStep = {
  kind: 'frame',
  frame: 29,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep428;
  },
};
const actionStep428: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep429: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep430;
  },
};
const actionStep430: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep431;
  },
};
const actionStep431: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep432;
  },
};
const actionStep432: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep433;
  },
};
const actionStep433: ActionStep = {
  kind: 'subtractHealth',
  damage: 2,
  get next(): ActionStep | null {
    return actionStep434;
  },
};
const actionStep434: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 80,
  scoreMiddle: 3,
  get next(): ActionStep | null {
    return actionStep435;
  },
};
const actionStep435: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 12,
  get next(): ActionStep | null {
    return actionStep436;
  },
};
const actionStep436: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 38,
  get next(): ActionStep | null {
    return actionStep437;
  },
};
const actionStep437: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 28,
  get next(): ActionStep | null {
    return actionStep438;
  },
};
const actionStep438: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 6,
  get next(): ActionStep | null {
    return actionStep439;
  },
};
const actionStep439: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep368;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep440: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 236,
  get next(): ActionStep | null {
    return actionStep441;
  },
};
const actionStep441: ActionStep = {
  kind: 'frame',
  frame: 22,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep442;
  },
};
const actionStep442: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 20,
  get next(): ActionStep | null {
    return actionStep443;
  },
};
const actionStep443: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep444;
  },
};
const actionStep444: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep443;
  },
  get next(): ActionStep | null {
    return actionStep445;
  },
};
const actionStep445: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep446: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 15,
  get next(): ActionStep | null {
    return actionStep447;
  },
};
const actionStep447: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep448;
  },
};
const actionStep448: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 6,
  anchorDelta: 44,
  get target(): ActionStep {
    return actionStep449;
  },
  get next(): ActionStep | null {
    return actionStep449;
  },
};
const actionStep449: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep450;
  },
};
const actionStep450: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep451;
  },
};
const actionStep451: ActionStep = {
  kind: 'frame',
  frame: 31,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep452;
  },
};
const actionStep452: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep453;
  },
};
const actionStep453: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep454: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep469;
  },
  get next(): ActionStep | null {
    return actionStep455;
  },
};
const actionStep455: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep456;
  },
};
const actionStep456: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep457;
  },
};
const actionStep457: ActionStep = {
  kind: 'subtractHealth',
  damage: 2,
  get next(): ActionStep | null {
    return actionStep458;
  },
};
const actionStep458: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 80,
  scoreMiddle: 1,
  get next(): ActionStep | null {
    return actionStep459;
  },
};
const actionStep459: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep460;
  },
};
const actionStep460: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep461;
  },
};
const actionStep461: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 14,
  get next(): ActionStep | null {
    return actionStep462;
  },
};
const actionStep462: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep463;
  },
};
const actionStep463: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 242,
  get next(): ActionStep | null {
    return actionStep464;
  },
};
const actionStep464: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep465;
  },
};
const actionStep465: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 14,
  get next(): ActionStep | null {
    return actionStep466;
  },
};
const actionStep466: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep467;
  },
};
const actionStep467: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep468;
  },
};
const actionStep468: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep469;
  },
};
const actionStep469: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep470: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep471;
  },
};
const actionStep471: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep472;
  },
};
const actionStep472: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep473;
  },
};
const actionStep473: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep474;
  },
};
const actionStep474: ActionStep = {
  kind: 'subtractHealth',
  damage: 2,
  get next(): ActionStep | null {
    return actionStep475;
  },
};
const actionStep475: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 80,
  scoreMiddle: 1,
  get next(): ActionStep | null {
    return actionStep476;
  },
};
const actionStep476: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 20,
  get next(): ActionStep | null {
    return actionStep477;
  },
};
const actionStep477: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep478;
  },
};
const actionStep478: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 14,
  get next(): ActionStep | null {
    return actionStep479;
  },
};
const actionStep479: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep480;
  },
};
const actionStep480: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 5,
  get next(): ActionStep | null {
    return actionStep481;
  },
};
const actionStep481: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep482;
  },
};
const actionStep482: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep483: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 11,
  get next(): ActionStep | null {
    return actionStep484;
  },
};
const actionStep484: ActionStep = {
  kind: 'broadcastLinkCommand',
  command: 25,
  get next(): ActionStep | null {
    return actionStep485;
  },
};
const actionStep485: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 56,
  get next(): ActionStep | null {
    return actionStep486;
  },
};
const actionStep486: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep487;
  },
};
const actionStep487: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 38,
  get next(): ActionStep | null {
    return actionStep488;
  },
};
const actionStep488: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 36,
  get next(): ActionStep | null {
    return actionStep489;
  },
};
const actionStep489: ActionStep = {
  kind: 'callCallback',
  callback: 'increaseEntityHeightByThirtyTwo',
  get next(): ActionStep | null {
    return actionStep490;
  },
};
const actionStep490: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 9,
  get next(): ActionStep | null {
    return actionStep491;
  },
};
const actionStep491: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 5,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep492;
  },
  get next(): ActionStep | null {
    return actionStep492;
  },
};
const actionStep492: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep493;
  },
};
const actionStep493: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 5,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep494;
  },
  get next(): ActionStep | null {
    return actionStep494;
  },
};
const actionStep494: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep495;
  },
};
const actionStep495: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 5,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep496;
  },
  get next(): ActionStep | null {
    return actionStep496;
  },
};
const actionStep496: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 3,
  get next(): ActionStep | null {
    return actionStep497;
  },
};
const actionStep497: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 5,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep498;
  },
  get next(): ActionStep | null {
    return actionStep498;
  },
};
const actionStep498: ActionStep = {
  kind: 'callCallback',
  callback: 'decreaseEntityHeightByThirtyTwo',
  get next(): ActionStep | null {
    return actionStep499;
  },
};
const actionStep499: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 40,
  get next(): ActionStep | null {
    return actionStep500;
  },
};
const actionStep500: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 6,
  get next(): ActionStep | null {
    return actionStep501;
  },
};
const actionStep501: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 10,
  get next(): ActionStep | null {
    return actionStep502;
  },
};
const actionStep502: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 24,
  get next(): ActionStep | null {
    return actionStep503;
  },
};
const actionStep503: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep504;
  },
};
const actionStep504: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep505: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep506;
  },
};
const actionStep506: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep507;
  },
};
const actionStep507: ActionStep = {
  kind: 'subtractHealth',
  damage: 1,
  get next(): ActionStep | null {
    return actionStep508;
  },
};
const actionStep508: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 37,
  scoreMiddle: 0,
  get next(): ActionStep | null {
    return actionStep509;
  },
};
const actionStep509: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep340;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep510: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 11,
  get next(): ActionStep | null {
    return actionStep511;
  },
};
const actionStep511: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'advanceCallbackProgressCounter',
  get target(): ActionStep {
    return actionStep520;
  },
  get next(): ActionStep | null {
    return actionStep512;
  },
};
const actionStep512: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareCallbackProgressWithThreeSteps',
  get target(): ActionStep {
    return actionStep518;
  },
  get next(): ActionStep | null {
    return actionStep513;
  },
};
const actionStep513: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareCallbackProgressWithSaturatedValue',
  get target(): ActionStep {
    return actionStep516;
  },
  get next(): ActionStep | null {
    return actionStep514;
  },
};
const actionStep514: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 48,
  get next(): ActionStep | null {
    return actionStep515;
  },
};
const actionStep515: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep528;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep516: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 56,
  get next(): ActionStep | null {
    return actionStep517;
  },
};
const actionStep517: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep538;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep518: ActionStep = {
  motion: 2,
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep519;
  },
};
const actionStep519: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep550;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep520: ActionStep = {
  motion: 2,
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 48,
  get next(): ActionStep | null {
    return actionStep521;
  },
};
const actionStep521: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep564;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep522: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 11,
  get next(): ActionStep | null {
    return actionStep523;
  },
};
const actionStep523: ActionStep = {
  kind: 'broadcastLinkCommand',
  command: 10,
  get next(): ActionStep | null {
    return actionStep524;
  },
};
const actionStep524: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'advanceCallbackProgressCounter',
  get target(): ActionStep {
    return actionStep563;
  },
  get next(): ActionStep | null {
    return actionStep525;
  },
};
const actionStep525: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareCallbackProgressWithThreeSteps',
  get target(): ActionStep {
    return actionStep549;
  },
  get next(): ActionStep | null {
    return actionStep526;
  },
};
const actionStep526: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareCallbackProgressWithSaturatedValue',
  get target(): ActionStep {
    return actionStep537;
  },
  get next(): ActionStep | null {
    return actionStep527;
  },
};
const actionStep527: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 48,
  get next(): ActionStep | null {
    return actionStep528;
  },
};
const actionStep528: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 36,
  get next(): ActionStep | null {
    return actionStep529;
  },
};
const actionStep529: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep530;
  },
};
const actionStep530: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep531;
  },
};
const actionStep531: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep532;
  },
};
const actionStep532: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 4,
  get next(): ActionStep | null {
    return actionStep533;
  },
};
const actionStep533: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 16,
  get next(): ActionStep | null {
    return actionStep534;
  },
};
const actionStep534: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 12,
  get next(): ActionStep | null {
    return actionStep535;
  },
};
const actionStep535: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep536;
  },
};
const actionStep536: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep537: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 56,
  get next(): ActionStep | null {
    return actionStep538;
  },
};
const actionStep538: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep539;
  },
};
const actionStep539: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 38,
  get next(): ActionStep | null {
    return actionStep540;
  },
};
const actionStep540: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep541;
  },
};
const actionStep541: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep542;
  },
};
const actionStep542: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep543;
  },
};
const actionStep543: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 6,
  get next(): ActionStep | null {
    return actionStep544;
  },
};
const actionStep544: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 10,
  get next(): ActionStep | null {
    return actionStep545;
  },
};
const actionStep545: ActionStep = {
  kind: 'frame',
  frame: 14,
  duration: 1,
  verticalDisplacement: 24,
  get next(): ActionStep | null {
    return actionStep546;
  },
};
const actionStep546: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 12,
  get next(): ActionStep | null {
    return actionStep547;
  },
};
const actionStep547: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep548;
  },
};
const actionStep548: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep549: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep550;
  },
};
const actionStep550: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 47,
  get next(): ActionStep | null {
    return actionStep551;
  },
};
const actionStep551: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 40,
  get next(): ActionStep | null {
    return actionStep552;
  },
};
const actionStep552: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep553;
  },
};
const actionStep553: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep554;
  },
};
const actionStep554: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep555;
  },
};
const actionStep555: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep556;
  },
};
const actionStep556: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep557;
  },
};
const actionStep557: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 8,
  get next(): ActionStep | null {
    return actionStep558;
  },
};
const actionStep558: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 15,
  get next(): ActionStep | null {
    return actionStep559;
  },
};
const actionStep559: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep560;
  },
};
const actionStep560: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 12,
  get next(): ActionStep | null {
    return actionStep561;
  },
};
const actionStep561: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep562;
  },
};
const actionStep562: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep563: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 48,
  get next(): ActionStep | null {
    return actionStep564;
  },
};
const actionStep564: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 43,
  get next(): ActionStep | null {
    return actionStep565;
  },
};
const actionStep565: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 40,
  get next(): ActionStep | null {
    return actionStep566;
  },
};
const actionStep566: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep567;
  },
};
const actionStep567: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep568;
  },
};
const actionStep568: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep569;
  },
};
const actionStep569: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep570;
  },
};
const actionStep570: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep571;
  },
};
const actionStep571: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep572;
  },
};
const actionStep572: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep573;
  },
};
const actionStep573: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 8,
  get next(): ActionStep | null {
    return actionStep574;
  },
};
const actionStep574: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 11,
  get next(): ActionStep | null {
    return actionStep575;
  },
};
const actionStep575: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 16,
  get next(): ActionStep | null {
    return actionStep576;
  },
};
const actionStep576: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 12,
  get next(): ActionStep | null {
    return actionStep577;
  },
};
const actionStep577: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep578;
  },
};
const actionStep578: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep579: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 4,
  get next(): ActionStep | null {
    return actionStep580;
  },
};
const actionStep580: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep581;
  },
};
const actionStep581: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 236,
  get next(): ActionStep | null {
    return actionStep582;
  },
};
const actionStep582: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep583;
  },
};
const actionStep583: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 16,
  get next(): ActionStep | null {
    return actionStep584;
  },
};
const actionStep584: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep585;
  },
};
const actionStep585: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep584;
  },
  get next(): ActionStep | null {
    return actionStep586;
  },
};
const actionStep586: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep587: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep588;
  },
};
const actionStep588: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep589: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep590;
  },
};
const actionStep590: ActionStep = {
  kind: 'branchIfCommandEqual',
  get target(): ActionStep {
    return actionStep589;
  },
  get next(): ActionStep | null {
    return actionStep591;
  },
};
const actionStep591: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep592: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep593;
  },
};
const actionStep593: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep594;
  },
};
const actionStep594: ActionStep = {
  kind: 'continueIfCommandEqual',
  get next(): ActionStep | null {
    return actionStep595;
  },
};
const actionStep595: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep596;
  },
};
const actionStep596: ActionStep = {
  kind: 'continueIfCommandEqual',
  get next(): ActionStep | null {
    return actionStep597;
  },
};
const actionStep597: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep598;
  },
};
const actionStep598: ActionStep = {
  kind: 'continueIfCommandEqual',
  get next(): ActionStep | null {
    return actionStep599;
  },
};
const actionStep599: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep600;
  },
};
const actionStep600: ActionStep = {
  kind: 'continueIfCommandEqual',
  get next(): ActionStep | null {
    return actionStep601;
  },
};
const actionStep601: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep602;
  },
};
const actionStep602: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep594;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep603: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep604;
  },
};
const actionStep604: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep605;
  },
};
const actionStep605: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 10,
  anchorDelta: 48,
  get target(): ActionStep {
    return actionStep628;
  },
  get next(): ActionStep | null {
    return actionStep606;
  },
};
const actionStep606: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep607;
  },
};
const actionStep607: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 18,
  get next(): ActionStep | null {
    return actionStep608;
  },
};
const actionStep608: ActionStep = {
  kind: 'frame',
  frame: 11,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep609;
  },
};
const actionStep609: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep610;
  },
};
const actionStep610: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 238,
  get next(): ActionStep | null {
    return actionStep611;
  },
};
const actionStep611: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep612;
  },
};
const actionStep612: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep613;
  },
};
const actionStep613: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep614;
  },
};
const actionStep614: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareFacingAdjustedPlayerCommand',
  get target(): ActionStep {
    return actionStep624;
  },
  get next(): ActionStep | null {
    return actionStep615;
  },
};
const actionStep615: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep616;
  },
};
const actionStep616: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 18,
  get next(): ActionStep | null {
    return actionStep617;
  },
};
const actionStep617: ActionStep = {
  kind: 'frame',
  frame: 11,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep618;
  },
};
const actionStep618: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep619;
  },
};
const actionStep619: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 238,
  get next(): ActionStep | null {
    return actionStep620;
  },
};
const actionStep620: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep621;
  },
};
const actionStep621: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareFacingAdjustedPlayerCommand',
  get target(): ActionStep {
    return actionStep624;
  },
  get next(): ActionStep | null {
    return actionStep622;
  },
};
const actionStep622: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep623;
  },
};
const actionStep623: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep612;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep624: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep625;
  },
};
const actionStep625: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep626;
  },
};
const actionStep626: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep627;
  },
};
const actionStep627: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep628: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep629;
  },
};
const actionStep629: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep630: ActionStep = {
  kind: 'installCallbackB',
  callback: 'replaceScriptWhenLinkedStateIsActive',
  get replacement(): ActionStep {
    return actionStep653;
  },
  get next(): ActionStep | null {
    return actionStep631;
  },
};
const actionStep631: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep632;
  },
};
const actionStep632: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep633;
  },
};
const actionStep633: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 244,
  get next(): ActionStep | null {
    return actionStep634;
  },
};
const actionStep634: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep635;
  },
};
const actionStep635: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep636;
  },
};
const actionStep636: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 228,
  get next(): ActionStep | null {
    return actionStep637;
  },
};
const actionStep637: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep638;
  },
};
const actionStep638: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep639;
  },
};
const actionStep639: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 228,
  get next(): ActionStep | null {
    return actionStep640;
  },
};
const actionStep640: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep641;
  },
};
const actionStep641: ActionStep = {
  kind: 'subtractHealth',
  damage: 1,
  get next(): ActionStep | null {
    return actionStep642;
  },
};
const actionStep642: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 37,
  scoreMiddle: 0,
  get next(): ActionStep | null {
    return actionStep643;
  },
};
const actionStep643: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep644;
  },
};
const actionStep644: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 56,
  get next(): ActionStep | null {
    return actionStep645;
  },
};
const actionStep645: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep646;
  },
};
const actionStep646: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 228,
  get next(): ActionStep | null {
    return actionStep647;
  },
};
const actionStep647: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep648;
  },
};
const actionStep648: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep649;
  },
};
const actionStep649: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 228,
  get next(): ActionStep | null {
    return actionStep650;
  },
};
const actionStep650: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep651;
  },
};
const actionStep651: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'entityStaminaIsNonpositive',
  get target(): ActionStep {
    return actionStep643;
  },
  get next(): ActionStep | null {
    return actionStep652;
  },
};
const actionStep652: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep641;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep653: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep654;
  },
};
const actionStep654: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep655;
  },
};
const actionStep655: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep656;
  },
};
const actionStep656: ActionStep = {
  kind: 'subtractHealth',
  damage: 3,
  get next(): ActionStep | null {
    return actionStep657;
  },
};
const actionStep657: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 80,
  scoreMiddle: 5,
  get next(): ActionStep | null {
    return actionStep658;
  },
};
const actionStep658: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep340;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep659: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep660: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep661;
  },
};
const actionStep661: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 4,
  get next(): ActionStep | null {
    return actionStep662;
  },
};
const actionStep662: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep663;
  },
};
const actionStep663: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 13,
  anchorDelta: 50,
  get target(): ActionStep {
    return actionStep684;
  },
  get next(): ActionStep | null {
    return actionStep664;
  },
};
const actionStep664: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep665;
  },
};
const actionStep665: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 236,
  get next(): ActionStep | null {
    return actionStep666;
  },
};
const actionStep666: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep667;
  },
};
const actionStep667: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 20,
  get next(): ActionStep | null {
    return actionStep668;
  },
};
const actionStep668: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 10,
  get next(): ActionStep | null {
    return actionStep669;
  },
};
const actionStep669: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep670;
  },
};
const actionStep670: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'targetRoleIsTwelve',
  get target(): ActionStep {
    return actionStep206;
  },
  get next(): ActionStep | null {
    return actionStep671;
  },
};
const actionStep671: ActionStep = {
  kind: 'frame',
  frame: 12,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep672;
  },
};
const actionStep672: ActionStep = {
  kind: 'frame',
  frame: 13,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep673;
  },
};
const actionStep673: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 20,
  get next(): ActionStep | null {
    return actionStep674;
  },
};
const actionStep674: ActionStep = {
  kind: 'frame',
  frame: 12,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep675;
  },
};
const actionStep675: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareFacingAdjustedPlayerCommand',
  get target(): ActionStep {
    return actionStep679;
  },
  get next(): ActionStep | null {
    return actionStep676;
  },
};
const actionStep676: ActionStep = {
  kind: 'frame',
  frame: 13,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep677;
  },
};
const actionStep677: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareFacingAdjustedPlayerCommand',
  get target(): ActionStep {
    return actionStep679;
  },
  get next(): ActionStep | null {
    return actionStep678;
  },
};
const actionStep678: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep673;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep679: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 2,
  get next(): ActionStep | null {
    return actionStep680;
  },
};
const actionStep680: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep681;
  },
};
const actionStep681: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 20,
  get next(): ActionStep | null {
    return actionStep682;
  },
};
const actionStep682: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep683;
  },
};
const actionStep683: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 242,
  get next(): ActionStep | null {
    return actionStep684;
  },
};
const actionStep684: ActionStep = {
  kind: 'clearLinkState',
  get next(): ActionStep | null {
    return actionStep685;
  },
};
const actionStep685: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep323;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep686: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep687;
  },
};
const actionStep687: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep688;
  },
};
const actionStep688: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep689;
  },
};
const actionStep689: ActionStep = {
  kind: 'adjustLinkedGeometry',
  get next(): ActionStep | null {
    return actionStep690;
  },
};
const actionStep690: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep691;
  },
};
const actionStep691: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 231,
  get next(): ActionStep | null {
    return actionStep692;
  },
};
const actionStep692: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep693;
  },
};
const actionStep693: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 0,
  get target(): ActionStep {
    return actionStep720;
  },
  get next(): ActionStep | null {
    return actionStep694;
  },
};
const actionStep694: ActionStep = {
  kind: 'callCallback',
  callback: 'saveEntityInterruptedAssetVariant',
  get next(): ActionStep | null {
    return actionStep695;
  },
};
const actionStep695: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 216,
  get next(): ActionStep | null {
    return actionStep696;
  },
};
const actionStep696: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 63,
  get next(): ActionStep | null {
    return actionStep697;
  },
};
const actionStep697: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'currentRoleIsTwelve',
  get target(): ActionStep {
    return actionStep214;
  },
  get next(): ActionStep | null {
    return actionStep698;
  },
};
const actionStep698: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 2,
  get target(): ActionStep {
    return actionStep718;
  },
  get next(): ActionStep | null {
    return actionStep699;
  },
};
const actionStep699: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'selectEntityAssetActionAndComparePlayerFacing',
  get target(): ActionStep {
    return actionStep701;
  },
  get next(): ActionStep | null {
    return actionStep700;
  },
};
const actionStep700: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 50,
  get next(): ActionStep | null {
    return actionStep701;
  },
};
const actionStep701: ActionStep = {
  kind: 'installCallbackB',
  callback: 'replaceScriptWhenLinkedStateIsOne',
  get replacement(): ActionStep {
    return actionStep712;
  },
  get next(): ActionStep | null {
    return actionStep702;
  },
};
const actionStep702: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 216,
  get next(): ActionStep | null {
    return actionStep703;
  },
};
const actionStep703: ActionStep = {
  kind: 'frame',
  frame: 90,
  duration: 1,
  verticalDisplacement: 40,
  get next(): ActionStep | null {
    return actionStep704;
  },
};
const actionStep704: ActionStep = {
  kind: 'subtractHealth',
  damage: 1,
  get next(): ActionStep | null {
    return actionStep705;
  },
};
const actionStep705: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 32,
  scoreMiddle: 0,
  get next(): ActionStep | null {
    return actionStep706;
  },
};
const actionStep706: ActionStep = {
  kind: 'frame',
  frame: 90,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep707;
  },
};
const actionStep707: ActionStep = {
  kind: 'frame',
  frame: 91,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep708;
  },
};
const actionStep708: ActionStep = {
  kind: 'frame',
  frame: 92,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep709;
  },
};
const actionStep709: ActionStep = {
  kind: 'frame',
  frame: 93,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep710;
  },
};
const actionStep710: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'entityStaminaIsNonpositive',
  get target(): ActionStep {
    return actionStep706;
  },
  get next(): ActionStep | null {
    return actionStep711;
  },
};
const actionStep711: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep704;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep712: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep718;
  },
  get next(): ActionStep | null {
    return actionStep713;
  },
};
const actionStep713: ActionStep = {
  motion: 15,
  kind: 'frame',
  frame: 90,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep714;
  },
};
const actionStep714: ActionStep = {
  kind: 'frame',
  frame: 91,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep715;
  },
};
const actionStep715: ActionStep = {
  kind: 'frame',
  frame: 92,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep716;
  },
};
const actionStep716: ActionStep = {
  kind: 'frame',
  frame: 93,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep717;
  },
};
const actionStep717: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep713;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep718: ActionStep = {
  kind: 'callCallback',
  callback: 'restoreEntityInterruptedAssetVariant',
  get next(): ActionStep | null {
    return actionStep719;
  },
};
const actionStep719: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 255,
  get target(): ActionStep {
    return actionStep722;
  },
  get next(): ActionStep | null {
    return actionStep720;
  },
};
const actionStep720: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep721;
  },
};
const actionStep721: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep722: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep723: ActionStep = {
  kind: 'callCallback',
  callback: 'disableLinkedCommandBypass',
  get next(): ActionStep | null {
    return actionStep724;
  },
};
const actionStep724: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep725;
  },
};
const actionStep725: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep726;
  },
};
const actionStep726: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep806;
  },
  get next(): ActionStep | null {
    return actionStep727;
  },
};
const actionStep727: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithThirtyThree',
  get replacement(): ActionStep {
    return actionStep729;
  },
  get next(): ActionStep | null {
    return actionStep728;
  },
};
const actionStep728: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep723;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep729: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep730;
  },
};
const actionStep730: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep759;
  },
  get next(): ActionStep | null {
    return actionStep731;
  },
};
const actionStep731: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep732;
  },
};
const actionStep732: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep806;
  },
  get next(): ActionStep | null {
    return actionStep733;
  },
};
const actionStep733: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep732;
  },
  get next(): ActionStep | null {
    return actionStep734;
  },
};
const actionStep734: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep735: ActionStep = {
  kind: 'callCallback',
  callback: 'disableLinkedCommandBypass',
  get next(): ActionStep | null {
    return actionStep736;
  },
};
const actionStep736: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep737;
  },
};
const actionStep737: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep738;
  },
};
const actionStep738: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityXWithWrapDependentLimit',
  get target(): ActionStep {
    return actionStep740;
  },
  get next(): ActionStep | null {
    return actionStep739;
  },
};
const actionStep739: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep742;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep740: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep806;
  },
  get next(): ActionStep | null {
    return actionStep741;
  },
};
const actionStep741: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep742: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep780;
  },
  get next(): ActionStep | null {
    return actionStep743;
  },
};
const actionStep743: ActionStep = {
  kind: 'randomBranch',
  threshold: 100,
  get target(): ActionStep {
    return actionStep742;
  },
  get next(): ActionStep | null {
    return actionStep744;
  },
};
const actionStep744: ActionStep = {
  kind: 'installCallbackA',
  callback: 'compareEntityXWithWrapDependentLimit',
  get replacement(): ActionStep {
    return actionStep748;
  },
  get next(): ActionStep | null {
    return actionStep745;
  },
};
const actionStep745: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'comparePlayerHorizontalDistanceWithFortyFive',
  get target(): ActionStep {
    return actionStep751;
  },
  get next(): ActionStep | null {
    return actionStep746;
  },
};
const actionStep746: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep806;
  },
  get next(): ActionStep | null {
    return actionStep747;
  },
};
const actionStep747: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep745;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep748: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep749;
  },
};
const actionStep749: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep750;
  },
};
const actionStep750: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep751: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep810;
  },
  get next(): ActionStep | null {
    return actionStep752;
  },
};
const actionStep752: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'comparePlayerHorizontalDistanceWithStageMargin',
  get target(): ActionStep {
    return actionStep755;
  },
  get next(): ActionStep | null {
    return actionStep753;
  },
};
const actionStep753: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep806;
  },
  get next(): ActionStep | null {
    return actionStep754;
  },
};
const actionStep754: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep752;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep755: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep756;
  },
};
const actionStep756: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep759;
  },
  get next(): ActionStep | null {
    return actionStep757;
  },
};
const actionStep757: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep758;
  },
};
const actionStep758: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep753;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep759: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep760;
  },
};
const actionStep760: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep761;
  },
};
const actionStep761: ActionStep = {
  kind: 'callCallback',
  callback: 'enableLinkedCommandBypass',
  get next(): ActionStep | null {
    return actionStep762;
  },
};
const actionStep762: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep763;
  },
};
const actionStep763: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 4,
  variant: 1,
  horizontal: 48,
  vertical: 214,
  get target(): ActionStep {
    return actionStep768;
  },
  get next(): ActionStep | null {
    return actionStep764;
  },
};
const actionStep764: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep765;
  },
};
const actionStep765: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep766;
  },
};
const actionStep766: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep767;
  },
};
const actionStep767: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep763;
  },
  get next(): ActionStep | null {
    return actionStep768;
  },
};
const actionStep768: ActionStep = {
  kind: 'callCallback',
  callback: 'disableLinkedCommandBypass',
  get next(): ActionStep | null {
    return actionStep769;
  },
};
const actionStep769: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep770;
  },
};
const actionStep770: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep771: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep772;
  },
};
const actionStep772: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedCommandUnlessBypassed',
  get replacement(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return actionStep773;
  },
};
const actionStep773: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep774;
  },
};
const actionStep774: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 24,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep775;
  },
  get next(): ActionStep | null {
    return actionStep775;
  },
};
const actionStep775: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep776;
  },
};
const actionStep776: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep777;
  },
};
const actionStep777: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 24,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep778;
  },
  get next(): ActionStep | null {
    return actionStep778;
  },
};
const actionStep778: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep779;
  },
};
const actionStep779: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep780: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep781;
  },
};
const actionStep781: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 0,
  get target(): ActionStep {
    return actionStep803;
  },
  get next(): ActionStep | null {
    return actionStep782;
  },
};
const actionStep782: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep783;
  },
};
const actionStep783: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep784;
  },
};
const actionStep784: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep785;
  },
};
const actionStep785: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 51,
  get next(): ActionStep | null {
    return actionStep786;
  },
};
const actionStep786: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep787;
  },
};
const actionStep787: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 38,
  get next(): ActionStep | null {
    return actionStep788;
  },
};
const actionStep788: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 35,
  get next(): ActionStep | null {
    return actionStep789;
  },
};
const actionStep789: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep790;
  },
};
const actionStep790: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep791;
  },
};
const actionStep791: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 4,
  variant: 0,
  horizontal: 24,
  vertical: 206,
  get target(): ActionStep {
    return actionStep792;
  },
  get next(): ActionStep | null {
    return actionStep792;
  },
};
const actionStep792: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep793;
  },
};
const actionStep793: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep794;
  },
};
const actionStep794: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 3,
  get next(): ActionStep | null {
    return actionStep795;
  },
};
const actionStep795: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 6,
  get next(): ActionStep | null {
    return actionStep796;
  },
};
const actionStep796: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 10,
  get next(): ActionStep | null {
    return actionStep797;
  },
};
const actionStep797: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep798;
  },
};
const actionStep798: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep799;
  },
};
const actionStep799: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 12,
  get next(): ActionStep | null {
    return actionStep800;
  },
};
const actionStep800: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep801;
  },
};
const actionStep801: ActionStep = {
  kind: 'callCallback',
  callback: 'setRendererResponseToFive',
  get next(): ActionStep | null {
    return actionStep802;
  },
};
const actionStep802: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 255,
  get target(): ActionStep {
    return actionStep803;
  },
  get next(): ActionStep | null {
    return actionStep803;
  },
};
const actionStep803: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep804;
  },
};
const actionStep804: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep805;
  },
};
const actionStep805: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep806: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 1,
  duration: 3,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep807;
  },
};
const actionStep807: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep808;
  },
};
const actionStep808: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep809;
  },
};
const actionStep809: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep810: ActionStep = {
  motion: 66,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep811;
  },
};
const actionStep811: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep812;
  },
};
const actionStep812: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 0,
  get target(): ActionStep {
    return actionStep832;
  },
  get next(): ActionStep | null {
    return actionStep813;
  },
};
const actionStep813: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep814;
  },
};
const actionStep814: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep815;
  },
};
const actionStep815: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 51,
  get next(): ActionStep | null {
    return actionStep816;
  },
};
const actionStep816: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 42,
  get next(): ActionStep | null {
    return actionStep817;
  },
};
const actionStep817: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 38,
  get next(): ActionStep | null {
    return actionStep818;
  },
};
const actionStep818: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 35,
  get next(): ActionStep | null {
    return actionStep819;
  },
};
const actionStep819: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep820;
  },
};
const actionStep820: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep821;
  },
};
const actionStep821: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep822;
  },
};
const actionStep822: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep823;
  },
};
const actionStep823: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 3,
  get next(): ActionStep | null {
    return actionStep824;
  },
};
const actionStep824: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 6,
  get next(): ActionStep | null {
    return actionStep825;
  },
};
const actionStep825: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 10,
  get next(): ActionStep | null {
    return actionStep826;
  },
};
const actionStep826: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep827;
  },
};
const actionStep827: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep828;
  },
};
const actionStep828: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 12,
  get next(): ActionStep | null {
    return actionStep829;
  },
};
const actionStep829: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep830;
  },
};
const actionStep830: ActionStep = {
  kind: 'callCallback',
  callback: 'setRendererResponseToFive',
  get next(): ActionStep | null {
    return actionStep831;
  },
};
const actionStep831: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 255,
  get target(): ActionStep {
    return actionStep832;
  },
  get next(): ActionStep | null {
    return actionStep832;
  },
};
const actionStep832: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep833;
  },
};
const actionStep833: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep834: ActionStep = {
  kind: 'callCallback',
  callback: 'selectEntityAssetActionWithRendererFlag',
  get next(): ActionStep | null {
    return actionStep835;
  },
};
const actionStep835: ActionStep = {
  kind: 'callCallback',
  callback: 'chooseRandomCallbackOffsetIndex',
  get next(): ActionStep | null {
    return actionStep836;
  },
};
const actionStep836: ActionStep = {
  kind: 'callCallback',
  callback: 'copyLinkedFacingIntoPackedMotion',
  get next(): ActionStep | null {
    return actionStep837;
  },
};
const actionStep837: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep838;
  },
};
const actionStep838: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return actionStep839;
  },
};
const actionStep839: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityHeightWithTwenty',
  get target(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return actionStep840;
  },
};
const actionStep840: ActionStep = {
  kind: 'callCallback',
  callback: 'applyRandomHeightOffsetAndResetMotionPhase',
  get next(): ActionStep | null {
    return actionStep841;
  },
};
const actionStep841: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep842;
  },
};
const actionStep842: ActionStep = {
  motion: 5,
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep843;
  },
};
const actionStep843: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 17,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep845;
  },
  get next(): ActionStep | null {
    return actionStep844;
  },
};
const actionStep844: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep845: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityHeightWithTwenty',
  get target(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return actionStep846;
  },
};
const actionStep846: ActionStep = {
  kind: 'callCallback',
  callback: 'applyRandomHeightOffsetAndResetMotionPhase',
  get next(): ActionStep | null {
    return actionStep847;
  },
};
const actionStep847: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep848;
  },
};
const actionStep848: ActionStep = {
  motion: 5,
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep849;
  },
};
const actionStep849: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 17,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep839;
  },
  get next(): ActionStep | null {
    return actionStep850;
  },
};
const actionStep850: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep851: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityXWithWrapDependentLimit',
  get target(): ActionStep {
    return actionStep853;
  },
  get next(): ActionStep | null {
    return actionStep852;
  },
};
const actionStep852: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep860;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep853: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep854;
  },
};
const actionStep854: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep870;
  },
  get next(): ActionStep | null {
    return actionStep855;
  },
};
const actionStep855: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityXWithWrapDependentLimit',
  get target(): ActionStep {
    return actionStep853;
  },
  get next(): ActionStep | null {
    return actionStep856;
  },
};
const actionStep856: ActionStep = {
  kind: 'randomBranch',
  threshold: 20,
  get target(): ActionStep {
    return actionStep860;
  },
  get next(): ActionStep | null {
    return actionStep857;
  },
};
const actionStep857: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep858;
  },
};
const actionStep858: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep870;
  },
  get next(): ActionStep | null {
    return actionStep859;
  },
};
const actionStep859: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep870;
  },
  get next(): ActionStep | null {
    return actionStep860;
  },
};
const actionStep860: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityXWithWrapDependentLimit',
  get target(): ActionStep {
    return actionStep851;
  },
  get next(): ActionStep | null {
    return actionStep861;
  },
};
const actionStep861: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep862;
  },
};
const actionStep862: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep863;
  },
};
const actionStep863: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep864;
  },
};
const actionStep864: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 11,
  variant: 0,
  horizontal: 48,
  vertical: 214,
  get target(): ActionStep {
    return actionStep867;
  },
  get next(): ActionStep | null {
    return actionStep865;
  },
};
const actionStep865: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep866;
  },
};
const actionStep866: ActionStep = {
  kind: 'countedBranch',
  count: 5,
  get target(): ActionStep {
    return actionStep865;
  },
  get next(): ActionStep | null {
    return actionStep867;
  },
};
const actionStep867: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep868;
  },
};
const actionStep868: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep870;
  },
  get next(): ActionStep | null {
    return actionStep869;
  },
};
const actionStep869: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep870: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep871;
  },
};
const actionStep871: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep872;
  },
};
const actionStep872: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep873;
  },
};
const actionStep873: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep874;
  },
};
const actionStep874: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep875: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep876;
  },
};
const actionStep876: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep877;
  },
};
const actionStep877: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep878;
  },
};
const actionStep878: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep870;
  },
  get next(): ActionStep | null {
    return actionStep879;
  },
};
const actionStep879: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep870;
  },
  get next(): ActionStep | null {
    return actionStep880;
  },
};
const actionStep880: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep881: ActionStep = {
  kind: 'callCallback',
  callback: 'chooseRandomCallbackOffsetIndex',
  get next(): ActionStep | null {
    return actionStep882;
  },
};
const actionStep882: ActionStep = {
  kind: 'callCallback',
  callback: 'copyLinkedFacingIntoPackedMotion',
  get next(): ActionStep | null {
    return actionStep883;
  },
};
const actionStep883: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep884;
  },
};
const actionStep884: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return actionStep885;
  },
};
const actionStep885: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityHeightWithTwenty',
  get target(): ActionStep {
    return actionStep850;
  },
  get next(): ActionStep | null {
    return actionStep886;
  },
};
const actionStep886: ActionStep = {
  kind: 'callCallback',
  callback: 'applyRandomHeightOffsetAndResetMotionPhase',
  get next(): ActionStep | null {
    return actionStep887;
  },
};
const actionStep887: ActionStep = {
  motion: 7,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep888;
  },
};
const actionStep888: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 22,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep885;
  },
  get next(): ActionStep | null {
    return actionStep889;
  },
};
const actionStep889: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep890: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep891;
  },
};
const actionStep891: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep892: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithStageThreshold',
  get replacement(): ActionStep {
    return actionStep896;
  },
  get next(): ActionStep | null {
    return actionStep893;
  },
};
const actionStep893: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep941;
  },
  get next(): ActionStep | null {
    return actionStep894;
  },
};
const actionStep894: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep895;
  },
};
const actionStep895: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep893;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep896: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep897;
  },
};
const actionStep897: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep919;
  },
  get next(): ActionStep | null {
    return actionStep898;
  },
};
const actionStep898: ActionStep = {
  kind: 'randomBranch',
  threshold: 50,
  get target(): ActionStep {
    return actionStep902;
  },
  get next(): ActionStep | null {
    return actionStep899;
  },
};
const actionStep899: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep914;
  },
  get next(): ActionStep | null {
    return actionStep900;
  },
};
const actionStep900: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep903;
  },
  get next(): ActionStep | null {
    return actionStep901;
  },
};
const actionStep901: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep903;
  },
  get next(): ActionStep | null {
    return actionStep902;
  },
};
const actionStep902: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep903: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 7,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep904;
  },
};
const actionStep904: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep905;
  },
};
const actionStep905: ActionStep = {
  motion: 64,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep906;
  },
};
const actionStep906: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep907;
  },
};
const actionStep907: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 8,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep908;
  },
};
const actionStep908: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep909;
  },
};
const actionStep909: ActionStep = {
  motion: 64,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep910;
  },
};
const actionStep910: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep911;
  },
};
const actionStep911: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 7,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep912;
  },
};
const actionStep912: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep913;
  },
};
const actionStep913: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep914: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 3,
  get next(): ActionStep | null {
    return actionStep915;
  },
};
const actionStep915: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 1,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep916;
  },
};
const actionStep916: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep917;
  },
};
const actionStep917: ActionStep = {
  kind: 'countedBranch',
  count: 3,
  get target(): ActionStep {
    return actionStep914;
  },
  get next(): ActionStep | null {
    return actionStep918;
  },
};
const actionStep918: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep919: ActionStep = {
  motion: 66,
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 43,
  get next(): ActionStep | null {
    return actionStep920;
  },
};
const actionStep920: ActionStep = {
  kind: 'installCallbackA',
  callback: 'saveCurrentEntityScript',
  get replacement(): ActionStep {
    return actionStep933;
  },
  get next(): ActionStep | null {
    return actionStep921;
  },
};
const actionStep921: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 41,
  get next(): ActionStep | null {
    return actionStep922;
  },
};
const actionStep922: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 39,
  get next(): ActionStep | null {
    return actionStep923;
  },
};
const actionStep923: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep924;
  },
};
const actionStep924: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep925;
  },
};
const actionStep925: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep926;
  },
};
const actionStep926: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep927;
  },
};
const actionStep927: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep928;
  },
};
const actionStep928: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 7,
  get next(): ActionStep | null {
    return actionStep929;
  },
};
const actionStep929: ActionStep = {
  kind: 'disableCallbackBank',
  bank: 0,
  get next(): ActionStep | null {
    return actionStep930;
  },
};
const actionStep930: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 11,
  get next(): ActionStep | null {
    return actionStep931;
  },
};
const actionStep931: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 9,
  get next(): ActionStep | null {
    return actionStep932;
  },
};
const actionStep932: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep933: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 23,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep939;
  },
  get next(): ActionStep | null {
    return actionStep934;
  },
};
const actionStep934: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep935;
  },
};
const actionStep935: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep936;
  },
};
const actionStep936: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep941;
  },
  get next(): ActionStep | null {
    return actionStep937;
  },
};
const actionStep937: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep941;
  },
  get next(): ActionStep | null {
    return actionStep938;
  },
};
const actionStep938: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep939: ActionStep = {
  kind: 'installCallbackA',
  callback: 'saveCurrentEntityScript',
  get replacement(): ActionStep {
    return actionStep933;
  },
  get next(): ActionStep | null {
    return actionStep940;
  },
};
const actionStep940: ActionStep = {
  kind: 'restoreInterruptedScript',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep941: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep942;
  },
};
const actionStep942: ActionStep = {
  motion: 65,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep943;
  },
};
const actionStep943: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep944;
  },
};
const actionStep944: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 33,
  get next(): ActionStep | null {
    return actionStep945;
  },
};
const actionStep945: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep946;
  },
};
const actionStep946: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep947;
  },
};
const actionStep947: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 2,
  get next(): ActionStep | null {
    return actionStep948;
  },
};
const actionStep948: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep949;
  },
};
const actionStep949: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep950: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep951;
  },
};
const actionStep951: ActionStep = {
  kind: 'callCallback',
  callback: 'clearLinkAndConditionallyPlaceEntityOnRight',
  get next(): ActionStep | null {
    return actionStep952;
  },
};
const actionStep952: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep953;
  },
};
const actionStep953: ActionStep = {
  kind: 'installCallbackB',
  callback: 'advanceLinkForNearPlayerOutsideCenterBand',
  get replacement(): ActionStep {
    return actionStep959;
  },
  get next(): ActionStep | null {
    return actionStep954;
  },
};
const actionStep954: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep980;
  },
  get next(): ActionStep | null {
    return actionStep955;
  },
};
const actionStep955: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep954;
  },
  get next(): ActionStep | null {
    return actionStep956;
  },
};
const actionStep956: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep957;
  },
};
const actionStep957: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep958;
  },
};
const actionStep958: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep954;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep959: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'testEntityEventThroughComplement',
  get target(): ActionStep {
    return actionStep974;
  },
  get next(): ActionStep | null {
    return actionStep960;
  },
};
const actionStep960: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareLinkSlotWithOneThenClearIt',
  get target(): ActionStep {
    return actionStep968;
  },
  get next(): ActionStep | null {
    return actionStep961;
  },
};
const actionStep961: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep962;
  },
};
const actionStep962: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep963;
  },
};
const actionStep963: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep984;
  },
  get next(): ActionStep | null {
    return actionStep964;
  },
};
const actionStep964: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep961;
  },
  get next(): ActionStep | null {
    return actionStep965;
  },
};
const actionStep965: ActionStep = {
  kind: 'installCallbackB',
  callback: 'advanceLinkForNearPlayerOutsideCenterBand',
  get replacement(): ActionStep {
    return actionStep959;
  },
  get next(): ActionStep | null {
    return actionStep966;
  },
};
const actionStep966: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep967;
  },
};
const actionStep967: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep956;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep968: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 3,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep969;
  },
};
const actionStep969: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityCallbackLatchWithOne',
  get target(): ActionStep {
    return actionStep970;
  },
  get next(): ActionStep | null {
    return actionStep970;
  },
};
const actionStep970: ActionStep = {
  kind: 'randomBranch',
  threshold: 150,
  get target(): ActionStep {
    return actionStep972;
  },
  get next(): ActionStep | null {
    return actionStep971;
  },
};
const actionStep971: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 21,
  variant: 3,
  horizontal: 34,
  vertical: 0,
  get target(): ActionStep {
    return actionStep973;
  },
  get next(): ActionStep | null {
    return actionStep972;
  },
};
const actionStep972: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 18,
  variant: 1,
  horizontal: 34,
  vertical: 10,
  get target(): ActionStep {
    return actionStep973;
  },
  get next(): ActionStep | null {
    return actionStep973;
  },
};
const actionStep973: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 3,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep974;
  },
};
const actionStep974: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep979;
  },
  get next(): ActionStep | null {
    return actionStep975;
  },
};
const actionStep975: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep976;
  },
};
const actionStep976: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep977;
  },
};
const actionStep977: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep984;
  },
  get next(): ActionStep | null {
    return actionStep978;
  },
};
const actionStep978: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep975;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep979: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep980: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep981;
  },
};
const actionStep981: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep982;
  },
};
const actionStep982: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep983;
  },
};
const actionStep983: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep984: ActionStep = {
  motion: 2,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep985;
  },
};
const actionStep985: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep986;
  },
};
const actionStep986: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep987;
  },
};
const actionStep987: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep988: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep989;
  },
};
const actionStep989: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1007;
  },
  get next(): ActionStep | null {
    return actionStep990;
  },
};
const actionStep990: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1007;
  },
  get next(): ActionStep | null {
    return actionStep991;
  },
};
const actionStep991: ActionStep = {
  kind: 'setFacingMode',
  facing: 250,
  get next(): ActionStep | null {
    return actionStep992;
  },
};
const actionStep992: ActionStep = {
  kind: 'callCallback',
  callback: 'selectCallbackOperandFromQuarterPlayerState',
  get next(): ActionStep | null {
    return actionStep993;
  },
};
const actionStep993: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1002;
  },
  get next(): ActionStep | null {
    return actionStep994;
  },
};
const actionStep994: ActionStep = {
  kind: 'randomBranch',
  threshold: 'reward',
  get target(): ActionStep {
    return actionStep998;
  },
  get next(): ActionStep | null {
    return actionStep995;
  },
};
const actionStep995: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1007;
  },
  get next(): ActionStep | null {
    return actionStep996;
  },
};
const actionStep996: ActionStep = {
  kind: 'countedBranch',
  count: 4,
  get target(): ActionStep {
    return actionStep993;
  },
  get next(): ActionStep | null {
    return actionStep997;
  },
};
const actionStep997: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep998: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityXWithWrapDependentLimit',
  get target(): ActionStep {
    return actionStep1001;
  },
  get next(): ActionStep | null {
    return actionStep999;
  },
};
const actionStep999: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1010;
  },
  get next(): ActionStep | null {
    return actionStep1000;
  },
};
const actionStep1000: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1018;
  },
  get next(): ActionStep | null {
    return actionStep1001;
  },
};
const actionStep1001: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1002: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareAndSnapshotPlayerCallbackState',
  get target(): ActionStep {
    return actionStep1005;
  },
  get next(): ActionStep | null {
    return actionStep1003;
  },
};
const actionStep1003: ActionStep = {
  kind: 'randomBranch',
  threshold: 198,
  get target(): ActionStep {
    return actionStep1030;
  },
  get next(): ActionStep | null {
    return actionStep1004;
  },
};
const actionStep1004: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1005: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 143,
  variant: 0,
  horizontal: 0,
  vertical: 0,
  get target(): ActionStep {
    return actionStep1006;
  },
  get next(): ActionStep | null {
    return actionStep1006;
  },
};
const actionStep1006: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1007: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1008;
  },
};
const actionStep1008: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1009;
  },
};
const actionStep1009: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1010: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1011;
  },
};
const actionStep1011: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1012;
  },
};
const actionStep1012: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 6,
  get next(): ActionStep | null {
    return actionStep1013;
  },
};
const actionStep1013: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1014;
  },
};
const actionStep1014: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1015;
  },
};
const actionStep1015: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1016;
  },
};
const actionStep1016: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep1012;
  },
  get next(): ActionStep | null {
    return actionStep1017;
  },
};
const actionStep1017: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1018: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1019;
  },
};
const actionStep1019: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 9,
  variant: 0,
  horizontal: 10,
  vertical: 210,
  get target(): ActionStep {
    return actionStep1022;
  },
  get next(): ActionStep | null {
    return actionStep1020;
  },
};
const actionStep1020: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 18,
  get next(): ActionStep | null {
    return actionStep1021;
  },
};
const actionStep1021: ActionStep = {
  kind: 'callCallback',
  callback: 'decreasePlayerCallbackStateByTwoSaturating',
  get next(): ActionStep | null {
    return actionStep1022;
  },
};
const actionStep1022: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1023;
  },
};
const actionStep1023: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1024: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1025;
  },
};
const actionStep1025: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep1028;
  },
  get next(): ActionStep | null {
    return actionStep1026;
  },
};
const actionStep1026: ActionStep = {
  motion: 6,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1027;
  },
};
const actionStep1027: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 18,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1026;
  },
  get next(): ActionStep | null {
    return actionStep1028;
  },
};
const actionStep1028: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 0,
  get next(): ActionStep | null {
    return actionStep1029;
  },
};
const actionStep1029: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1030: ActionStep = {
  kind: 'randomBranch',
  threshold: 198,
  get target(): ActionStep {
    return actionStep1004;
  },
  get next(): ActionStep | null {
    return actionStep1031;
  },
};
const actionStep1031: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1032;
  },
};
const actionStep1032: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 9,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1033;
  },
};
const actionStep1033: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1034;
  },
};
const actionStep1034: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityXWithWrapDependentLimit',
  get target(): ActionStep {
    return actionStep1036;
  },
  get next(): ActionStep | null {
    return actionStep1035;
  },
};
const actionStep1035: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 143,
  variant: 2,
  horizontal: 0,
  vertical: 0,
  get target(): ActionStep {
    return actionStep1036;
  },
  get next(): ActionStep | null {
    return actionStep1036;
  },
};
const actionStep1036: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1037;
  },
};
const actionStep1037: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1038;
  },
};
const actionStep1038: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1039;
  },
};
const actionStep1039: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1040;
  },
};
const actionStep1040: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1041;
  },
};
const actionStep1041: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1042;
  },
};
const actionStep1042: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep1040;
  },
  get next(): ActionStep | null {
    return actionStep1043;
  },
};
const actionStep1043: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1044;
  },
};
const actionStep1044: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 0,
  get target(): ActionStep {
    return actionStep1063;
  },
  get next(): ActionStep | null {
    return actionStep1045;
  },
};
const actionStep1045: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep1046;
  },
};
const actionStep1046: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep1047;
  },
};
const actionStep1047: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep1048;
  },
};
const actionStep1048: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep1049;
  },
};
const actionStep1049: ActionStep = {
  motion: 64,
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep1050;
  },
};
const actionStep1050: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep1051;
  },
};
const actionStep1051: ActionStep = {
  motion: 2,
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 37,
  get next(): ActionStep | null {
    return actionStep1052;
  },
};
const actionStep1052: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1053;
  },
};
const actionStep1053: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1054;
  },
};
const actionStep1054: ActionStep = {
  kind: 'countedBranch',
  count: 10,
  get target(): ActionStep {
    return actionStep1052;
  },
  get next(): ActionStep | null {
    return actionStep1055;
  },
};
const actionStep1055: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1056;
  },
};
const actionStep1056: ActionStep = {
  motion: 64,
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1057;
  },
};
const actionStep1057: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1058;
  },
};
const actionStep1058: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1059;
  },
};
const actionStep1059: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1060;
  },
};
const actionStep1060: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1061;
  },
};
const actionStep1061: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1062;
  },
};
const actionStep1062: ActionStep = {
  kind: 'replaceAssetOrBranch',
  variant: 255,
  get target(): ActionStep {
    return actionStep1063;
  },
  get next(): ActionStep | null {
    return actionStep1063;
  },
};
const actionStep1063: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1064;
  },
};
const actionStep1064: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1065;
  },
};
const actionStep1065: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1066;
  },
};
const actionStep1066: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1067;
  },
};
const actionStep1067: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1068;
  },
};
const actionStep1068: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1069;
  },
};
const actionStep1069: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1070;
  },
};
const actionStep1070: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1071;
  },
};
const actionStep1071: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1072: ActionStep = {
  kind: 'installCallbackB',
  callback: 'comparePlayerHorizontalDistanceWithStageMargin',
  get replacement(): ActionStep {
    return actionStep1075;
  },
  get next(): ActionStep | null {
    return actionStep1073;
  },
};
const actionStep1073: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1074;
  },
};
const actionStep1074: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1073;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1075: ActionStep = {
  kind: 'randomBranch',
  threshold: 190,
  get target(): ActionStep {
    return actionStep1090;
  },
  get next(): ActionStep | null {
    return actionStep1076;
  },
};
const actionStep1076: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep1077;
  },
};
const actionStep1077: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1078;
  },
};
const actionStep1078: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 6,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1079;
  },
};
const actionStep1079: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1080;
  },
};
const actionStep1080: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1124;
  },
  get next(): ActionStep | null {
    return actionStep1081;
  },
};
const actionStep1081: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1129;
  },
  get next(): ActionStep | null {
    return actionStep1082;
  },
};
const actionStep1082: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1083;
  },
};
const actionStep1083: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1124;
  },
  get next(): ActionStep | null {
    return actionStep1084;
  },
};
const actionStep1084: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1129;
  },
  get next(): ActionStep | null {
    return actionStep1085;
  },
};
const actionStep1085: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1086;
  },
};
const actionStep1086: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1087;
  },
};
const actionStep1087: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1088;
  },
};
const actionStep1088: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1089;
  },
};
const actionStep1089: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1090: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1091;
  },
};
const actionStep1091: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1092;
  },
};
const actionStep1092: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1093;
  },
};
const actionStep1093: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1094;
  },
};
const actionStep1094: ActionStep = {
  kind: 'installCallbackB',
  callback: 'comparePlayerHorizontalDistanceWithStageMargin',
  get replacement(): ActionStep {
    return actionStep1096;
  },
  get next(): ActionStep | null {
    return actionStep1095;
  },
};
const actionStep1095: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1090;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1096: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareLinkedPreviousCommandWithTwo',
  get target(): ActionStep {
    return actionStep1102;
  },
  get next(): ActionStep | null {
    return actionStep1097;
  },
};
const actionStep1097: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1098;
  },
};
const actionStep1098: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1099;
  },
};
const actionStep1099: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1100;
  },
};
const actionStep1100: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1101;
  },
};
const actionStep1101: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1102: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'testLinkedCommandFireOrLowBit',
  get target(): ActionStep {
    return actionStep1097;
  },
  get next(): ActionStep | null {
    return actionStep1103;
  },
};
const actionStep1103: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep1104;
  },
};
const actionStep1104: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1105;
  },
};
const actionStep1105: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1106;
  },
};
const actionStep1106: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1124;
  },
  get next(): ActionStep | null {
    return actionStep1107;
  },
};
const actionStep1107: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1129;
  },
  get next(): ActionStep | null {
    return actionStep1108;
  },
};
const actionStep1108: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1124;
  },
  get next(): ActionStep | null {
    return actionStep1109;
  },
};
const actionStep1109: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1129;
  },
  get next(): ActionStep | null {
    return actionStep1110;
  },
};
const actionStep1110: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1111;
  },
};
const actionStep1111: ActionStep = {
  kind: 'frame',
  frame: 6,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1112;
  },
};
const actionStep1112: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep1113;
  },
};
const actionStep1113: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1097;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1114: ActionStep = {
  kind: 'setFacingMode',
  facing: 0,
  get next(): ActionStep | null {
    return actionStep1115;
  },
};
const actionStep1115: ActionStep = {
  motion: 3,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1116;
  },
};
const actionStep1116: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1117;
  },
};
const actionStep1117: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 19,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1118;
  },
  get next(): ActionStep | null {
    return actionStep1118;
  },
};
const actionStep1118: ActionStep = {
  kind: 'setFacingMode',
  facing: 1,
  get next(): ActionStep | null {
    return actionStep1119;
  },
};
const actionStep1119: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1120;
  },
};
const actionStep1120: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 19,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1121;
  },
  get next(): ActionStep | null {
    return actionStep1121;
  },
};
const actionStep1121: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1122;
  },
};
const actionStep1122: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 19,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1123;
  },
  get next(): ActionStep | null {
    return actionStep1123;
  },
};
const actionStep1123: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1124: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1125;
  },
};
const actionStep1125: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 10,
  variant: 0,
  horizontal: 48,
  vertical: 214,
  get target(): ActionStep {
    return actionStep1072;
  },
  get next(): ActionStep | null {
    return actionStep1126;
  },
};
const actionStep1126: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1127;
  },
};
const actionStep1127: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1128;
  },
};
const actionStep1128: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1129: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1130;
  },
};
const actionStep1130: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 10,
  variant: 1,
  horizontal: 48,
  vertical: 214,
  get target(): ActionStep {
    return actionStep1072;
  },
  get next(): ActionStep | null {
    return actionStep1131;
  },
};
const actionStep1131: ActionStep = {
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1132;
  },
};
const actionStep1132: ActionStep = {
  kind: 'frame',
  frame: 8,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1133;
  },
};
const actionStep1133: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1134: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1135;
  },
};
const actionStep1135: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep1140;
  },
  get next(): ActionStep | null {
    return actionStep1136;
  },
};
const actionStep1136: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1137;
  },
};
const actionStep1137: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 20,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1138;
  },
  get next(): ActionStep | null {
    return actionStep1138;
  },
};
const actionStep1138: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1139;
  },
};
const actionStep1139: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 20,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1140;
  },
  get next(): ActionStep | null {
    return actionStep1140;
  },
};
const actionStep1140: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1141: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1142;
  },
};
const actionStep1142: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep1140;
  },
  get next(): ActionStep | null {
    return actionStep1143;
  },
};
const actionStep1143: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1144;
  },
};
const actionStep1144: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 21,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1145;
  },
  get next(): ActionStep | null {
    return actionStep1145;
  },
};
const actionStep1145: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1146;
  },
};
const actionStep1146: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 21,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1140;
  },
  get next(): ActionStep | null {
    return actionStep1147;
  },
};
const actionStep1147: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1148: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1149;
  },
};
const actionStep1149: ActionStep = {
  kind: 'setFacingMode',
  facing: 254,
  get next(): ActionStep | null {
    return actionStep1150;
  },
};
const actionStep1150: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get target(): ActionStep {
    return actionStep1153;
  },
  get next(): ActionStep | null {
    return actionStep1151;
  },
};
const actionStep1151: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1114;
  },
  get next(): ActionStep | null {
    return actionStep1152;
  },
};
const actionStep1152: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1148;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1153: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1154: ActionStep = {
  kind: 'callCallback',
  callback: 'snapshotFacingAndResetEntityCallbackMode',
  get next(): ActionStep | null {
    return actionStep1155;
  },
};
const actionStep1155: ActionStep = {
  kind: 'callCallback',
  callback: 'saveFixedRecoveryScript',
  get next(): ActionStep | null {
    return actionStep1156;
  },
};
const actionStep1156: ActionStep = {
  kind: 'callCallback',
  callback: 'beginRecovery',
  get next(): ActionStep | null {
    return actionStep1157;
  },
};
const actionStep1157: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1175;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1158: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1159;
  },
};
const actionStep1159: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 17,
  get next(): ActionStep | null {
    return actionStep1160;
  },
};
const actionStep1160: ActionStep = {
  kind: 'installCallbackB',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get replacement(): ActionStep {
    return actionStep1167;
  },
  get next(): ActionStep | null {
    return actionStep1161;
  },
};
const actionStep1161: ActionStep = {
  motion: 8,
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1162;
  },
};
const actionStep1162: ActionStep = {
  motion: 7,
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1163;
  },
};
const actionStep1163: ActionStep = {
  motion: 6,
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1164;
  },
};
const actionStep1164: ActionStep = {
  motion: 5,
  kind: 'frame',
  frame: 2,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1165;
  },
};
const actionStep1165: ActionStep = {
  motion: 4,
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1166;
  },
};
const actionStep1166: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1165;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1167: ActionStep = {
  kind: 'subtractHealth',
  damage: 10,
  get next(): ActionStep | null {
    return actionStep1168;
  },
};
const actionStep1168: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 21,
  get next(): ActionStep | null {
    return actionStep1169;
  },
};
const actionStep1169: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 3,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1170;
  },
};
const actionStep1170: ActionStep = {
  kind: 'addBcdScore',
  scoreLow: 0,
  scoreMiddle: 5,
  get next(): ActionStep | null {
    return actionStep1171;
  },
};
const actionStep1171: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1172: ActionStep = {
  kind: 'callCallback',
  callback: 'beginRecovery',
  get next(): ActionStep | null {
    return actionStep1173;
  },
};
const actionStep1173: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1174;
  },
};
const actionStep1174: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'advanceRecovery',
  get target(): ActionStep {
    return actionStep1173;
  },
  get next(): ActionStep | null {
    return actionStep1175;
  },
};
const actionStep1175: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 22,
  get next(): ActionStep | null {
    return actionStep1176;
  },
};
const actionStep1176: ActionStep = {
  kind: 'callCallback',
  callback: 'restartRecoveryCountdown',
  get next(): ActionStep | null {
    return actionStep1177;
  },
};
const actionStep1177: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 4,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1178;
  },
};
const actionStep1178: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'advanceRecovery',
  get target(): ActionStep {
    return actionStep1177;
  },
  get next(): ActionStep | null {
    return actionStep1179;
  },
};
const actionStep1179: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1180;
  },
};
const actionStep1180: ActionStep = {
  kind: 'installCallbackA',
  callback: 'saveScriptWhenEntityFacingChanges',
  get replacement(): ActionStep {
    return actionStep1172;
  },
  get next(): ActionStep | null {
    return actionStep1181;
  },
};
const actionStep1181: ActionStep = {
  kind: 'restoreInterruptedScript',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1182: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1183;
  },
};
const actionStep1183: ActionStep = {
  kind: 'setFacingMode',
  facing: 252,
  get next(): ActionStep | null {
    return actionStep1184;
  },
};
const actionStep1184: ActionStep = {
  motion: 4,
  kind: 'frame',
  frame: 21,
  duration: 1,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep1185;
  },
};
const actionStep1185: ActionStep = {
  motion: 3,
  kind: 'frame',
  frame: 21,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1186;
  },
};
const actionStep1186: ActionStep = {
  motion: 2,
  kind: 'frame',
  frame: 21,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1187;
  },
};
const actionStep1187: ActionStep = {
  motion: 1,
  kind: 'frame',
  frame: 21,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1188;
  },
};
const actionStep1188: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 21,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1189;
  },
};
const actionStep1189: ActionStep = {
  kind: 'subtractHealth',
  damage: 5,
  get next(): ActionStep | null {
    return actionStep1190;
  },
};
const actionStep1190: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'testEntityStaminaAtLeastOne',
  get target(): ActionStep {
    return actionStep416;
  },
  get next(): ActionStep | null {
    return actionStep1191;
  },
};
const actionStep1191: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1192;
  },
};
const actionStep1192: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1193;
  },
};
const actionStep1193: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1194;
  },
};
const actionStep1194: ActionStep = {
  kind: 'frame',
  frame: 21,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1195;
  },
};
const actionStep1195: ActionStep = {
  kind: 'frame',
  frame: 20,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1196;
  },
};
const actionStep1196: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1197: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1198;
  },
};
const actionStep1198: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep1199;
  },
};
const actionStep1199: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1368;
  },
  get next(): ActionStep | null {
    return actionStep1200;
  },
};
const actionStep1200: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1368;
  },
  get next(): ActionStep | null {
    return actionStep1201;
  },
};
const actionStep1201: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithStageThreshold',
  get replacement(): ActionStep {
    return actionStep1205;
  },
  get next(): ActionStep | null {
    return actionStep1202;
  },
};
const actionStep1202: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1203;
  },
};
const actionStep1203: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1368;
  },
  get next(): ActionStep | null {
    return actionStep1204;
  },
};
const actionStep1204: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1202;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1205: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1206;
  },
};
const actionStep1206: ActionStep = {
  kind: 'randomBranch',
  threshold: 110,
  get target(): ActionStep {
    return actionStep1210;
  },
  get next(): ActionStep | null {
    return actionStep1207;
  },
};
const actionStep1207: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1208;
  },
};
const actionStep1208: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1300;
  },
  get next(): ActionStep | null {
    return actionStep1209;
  },
};
const actionStep1209: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1210;
  },
};
const actionStep1210: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1211: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1212;
  },
};
const actionStep1212: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1368;
  },
  get next(): ActionStep | null {
    return actionStep1213;
  },
};
const actionStep1213: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1368;
  },
  get next(): ActionStep | null {
    return actionStep1214;
  },
};
const actionStep1214: ActionStep = {
  kind: 'randomBranch',
  threshold: 50,
  get target(): ActionStep {
    return actionStep1216;
  },
  get next(): ActionStep | null {
    return actionStep1215;
  },
};
const actionStep1215: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep1216;
  },
};
const actionStep1216: ActionStep = {
  kind: 'randomBranch',
  threshold: 90,
  get target(): ActionStep {
    return actionStep1219;
  },
  get next(): ActionStep | null {
    return actionStep1217;
  },
};
const actionStep1217: ActionStep = {
  kind: 'countedBranch',
  count: 7,
  get target(): ActionStep {
    return actionStep1212;
  },
  get next(): ActionStep | null {
    return actionStep1218;
  },
};
const actionStep1218: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1219: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1220;
  },
};
const actionStep1220: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1289;
  },
  get next(): ActionStep | null {
    return actionStep1221;
  },
};
const actionStep1221: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1222;
  },
};
const actionStep1222: ActionStep = {
  kind: 'randomBranch',
  threshold: 160,
  get target(): ActionStep {
    return actionStep1212;
  },
  get next(): ActionStep | null {
    return actionStep1223;
  },
};
const actionStep1223: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1300;
  },
  get next(): ActionStep | null {
    return actionStep1224;
  },
};
const actionStep1224: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1212;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1225: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithStageMargin',
  get replacement(): ActionStep {
    return actionStep1233;
  },
  get next(): ActionStep | null {
    return actionStep1226;
  },
};
const actionStep1226: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'compareEntityXWithWrapDependentLimit',
  get target(): ActionStep {
    return actionStep1230;
  },
  get next(): ActionStep | null {
    return actionStep1227;
  },
};
const actionStep1227: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1228;
  },
};
const actionStep1228: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 11,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1229;
  },
};
const actionStep1229: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1230: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1231;
  },
};
const actionStep1231: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1372;
  },
  get next(): ActionStep | null {
    return actionStep1232;
  },
};
const actionStep1232: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1233: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1234;
  },
};
const actionStep1234: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1235;
  },
};
const actionStep1235: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1271;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1236: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithStageThreshold',
  get replacement(): ActionStep {
    return actionStep1240;
  },
  get next(): ActionStep | null {
    return actionStep1237;
  },
};
const actionStep1237: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1238;
  },
};
const actionStep1238: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1372;
  },
  get next(): ActionStep | null {
    return actionStep1239;
  },
};
const actionStep1239: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1237;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1240: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1241;
  },
};
const actionStep1241: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1300;
  },
  get next(): ActionStep | null {
    return actionStep1242;
  },
};
const actionStep1242: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1289;
  },
  get next(): ActionStep | null {
    return actionStep1243;
  },
};
const actionStep1243: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep1244;
  },
};
const actionStep1244: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1245;
  },
};
const actionStep1245: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1308;
  },
  get next(): ActionStep | null {
    return actionStep1246;
  },
};
const actionStep1246: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1300;
  },
  get next(): ActionStep | null {
    return actionStep1247;
  },
};
const actionStep1247: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 3,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1248;
  },
};
const actionStep1248: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1262;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1249: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithStageThreshold',
  get replacement(): ActionStep {
    return actionStep1253;
  },
  get next(): ActionStep | null {
    return actionStep1250;
  },
};
const actionStep1250: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1372;
  },
  get next(): ActionStep | null {
    return actionStep1251;
  },
};
const actionStep1251: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1252;
  },
};
const actionStep1252: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1250;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1253: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1254;
  },
};
const actionStep1254: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1300;
  },
  get next(): ActionStep | null {
    return actionStep1255;
  },
};
const actionStep1255: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1256;
  },
};
const actionStep1256: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1289;
  },
  get next(): ActionStep | null {
    return actionStep1257;
  },
};
const actionStep1257: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1258;
  },
};
const actionStep1258: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1300;
  },
  get next(): ActionStep | null {
    return actionStep1259;
  },
};
const actionStep1259: ActionStep = {
  kind: 'randomBranch',
  threshold: 50,
  get target(): ActionStep {
    return actionStep1262;
  },
  get next(): ActionStep | null {
    return actionStep1260;
  },
};
const actionStep1260: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1316;
  },
  get next(): ActionStep | null {
    return actionStep1261;
  },
};
const actionStep1261: ActionStep = {
  kind: 'countedBranch',
  count: 3,
  get target(): ActionStep {
    return actionStep1260;
  },
  get next(): ActionStep | null {
    return actionStep1262;
  },
};
const actionStep1262: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1263;
  },
};
const actionStep1263: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep1264;
  },
};
const actionStep1264: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1372;
  },
  get next(): ActionStep | null {
    return actionStep1265;
  },
};
const actionStep1265: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep1264;
  },
  get next(): ActionStep | null {
    return actionStep1266;
  },
};
const actionStep1266: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1267: ActionStep = {
  kind: 'installCallbackA',
  callback: 'comparePlayerHorizontalDistanceWithStageThreshold',
  get replacement(): ActionStep {
    return actionStep1271;
  },
  get next(): ActionStep | null {
    return actionStep1268;
  },
};
const actionStep1268: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1269;
  },
};
const actionStep1269: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1372;
  },
  get next(): ActionStep | null {
    return actionStep1270;
  },
};
const actionStep1270: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1268;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1271: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1272;
  },
};
const actionStep1272: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1300;
  },
  get next(): ActionStep | null {
    return actionStep1273;
  },
};
const actionStep1273: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1274;
  },
};
const actionStep1274: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1289;
  },
  get next(): ActionStep | null {
    return actionStep1275;
  },
};
const actionStep1275: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1276;
  },
};
const actionStep1276: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1277;
  },
};
const actionStep1277: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1308;
  },
  get next(): ActionStep | null {
    return actionStep1278;
  },
};
const actionStep1278: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1316;
  },
  get next(): ActionStep | null {
    return actionStep1279;
  },
};
const actionStep1279: ActionStep = {
  kind: 'countedBranch',
  count: 2,
  get target(): ActionStep {
    return actionStep1278;
  },
  get next(): ActionStep | null {
    return actionStep1280;
  },
};
const actionStep1280: ActionStep = {
  kind: 'refreshCommandAction',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1281: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1282;
  },
};
const actionStep1282: ActionStep = {
  kind: 'randomBranch',
  threshold: 150,
  get target(): ActionStep {
    return actionStep1286;
  },
  get next(): ActionStep | null {
    return actionStep1283;
  },
};
const actionStep1283: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1284;
  },
};
const actionStep1284: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1285;
  },
};
const actionStep1285: ActionStep = {
  kind: 'frame',
  frame: 9,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1286;
  },
};
const actionStep1286: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1287;
  },
};
const actionStep1287: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1288;
  },
};
const actionStep1288: ActionStep = {
  kind: 'restoreInterruptedScript',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1289: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 16,
  get next(): ActionStep | null {
    return actionStep1290;
  },
};
const actionStep1290: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep1291;
  },
};
const actionStep1291: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 11,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1292;
  },
};
const actionStep1292: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 16,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1293;
  },
  get next(): ActionStep | null {
    return actionStep1293;
  },
};
const actionStep1293: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1294;
  },
};
const actionStep1294: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 3,
  variant: 0,
  horizontal: 48,
  vertical: 0,
  get target(): ActionStep {
    return actionStep1298;
  },
  get next(): ActionStep | null {
    return actionStep1295;
  },
};
const actionStep1295: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1296;
  },
};
const actionStep1296: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1297;
  },
};
const actionStep1297: ActionStep = {
  kind: 'frame',
  frame: 12,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1298;
  },
};
const actionStep1298: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1299;
  },
};
const actionStep1299: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1300: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 10,
  get next(): ActionStep | null {
    return actionStep1301;
  },
};
const actionStep1301: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep1302;
  },
};
const actionStep1302: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1303;
  },
};
const actionStep1303: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 3,
  variant: 1,
  horizontal: 48,
  vertical: 0,
  get target(): ActionStep {
    return actionStep1306;
  },
  get next(): ActionStep | null {
    return actionStep1304;
  },
};
const actionStep1304: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1305;
  },
};
const actionStep1305: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1306;
  },
};
const actionStep1306: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1307;
  },
};
const actionStep1307: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1308: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 10,
  get next(): ActionStep | null {
    return actionStep1309;
  },
};
const actionStep1309: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep1310;
  },
};
const actionStep1310: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1311;
  },
};
const actionStep1311: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 3,
  variant: 2,
  horizontal: 48,
  vertical: 0,
  get target(): ActionStep {
    return actionStep1314;
  },
  get next(): ActionStep | null {
    return actionStep1312;
  },
};
const actionStep1312: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1313;
  },
};
const actionStep1313: ActionStep = {
  kind: 'frame',
  frame: 12,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1314;
  },
};
const actionStep1314: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1315;
  },
};
const actionStep1315: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1316: ActionStep = {
  kind: 'selectSoundPriority',
  selection: 16,
  get next(): ActionStep | null {
    return actionStep1317;
  },
};
const actionStep1317: ActionStep = {
  kind: 'setActionMode',
  mode: 1,
  get next(): ActionStep | null {
    return actionStep1318;
  },
};
const actionStep1318: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1319;
  },
};
const actionStep1319: ActionStep = {
  motion: 0,
  kind: 'frame',
  frame: 11,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1320;
  },
};
const actionStep1320: ActionStep = {
  kind: 'spawnLinkedEntity',
  descriptor: 3,
  variant: 3,
  horizontal: 48,
  vertical: 0,
  get target(): ActionStep {
    return actionStep1332;
  },
  get next(): ActionStep | null {
    return actionStep1321;
  },
};
const actionStep1321: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 16,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1322;
  },
  get next(): ActionStep | null {
    return actionStep1322;
  },
};
const actionStep1322: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1323;
  },
};
const actionStep1323: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1324;
  },
};
const actionStep1324: ActionStep = {
  kind: 'frame',
  frame: 12,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1325;
  },
};
const actionStep1325: ActionStep = {
  kind: 'setFacingMode',
  facing: 255,
  get next(): ActionStep | null {
    return actionStep1326;
  },
};
const actionStep1326: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep1327;
  },
};
const actionStep1327: ActionStep = {
  kind: 'frame',
  frame: 12,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1328;
  },
};
const actionStep1328: ActionStep = {
  kind: 'frame',
  frame: 10,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1329;
  },
};
const actionStep1329: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 16,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1330;
  },
  get next(): ActionStep | null {
    return actionStep1330;
  },
};
const actionStep1330: ActionStep = {
  kind: 'frame',
  frame: 7,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1331;
  },
};
const actionStep1331: ActionStep = {
  kind: 'frame',
  frame: 11,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1332;
  },
};
const actionStep1332: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1333;
  },
};
const actionStep1333: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1334: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep1367;
  },
  get next(): ActionStep | null {
    return actionStep1335;
  },
};
const actionStep1335: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1336;
  },
};
const actionStep1336: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 14,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1337;
  },
  get next(): ActionStep | null {
    return actionStep1337;
  },
};
const actionStep1337: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1338;
  },
};
const actionStep1338: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1339;
  },
};
const actionStep1339: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 15,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1340;
  },
  get next(): ActionStep | null {
    return actionStep1340;
  },
};
const actionStep1340: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1341;
  },
};
const actionStep1341: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1342;
  },
};
const actionStep1342: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1343: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep1367;
  },
  get next(): ActionStep | null {
    return actionStep1344;
  },
};
const actionStep1344: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1345;
  },
};
const actionStep1345: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 14,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1346;
  },
  get next(): ActionStep | null {
    return actionStep1346;
  },
};
const actionStep1346: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1347;
  },
};
const actionStep1347: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1348;
  },
};
const actionStep1348: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1349: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep1367;
  },
  get next(): ActionStep | null {
    return actionStep1350;
  },
};
const actionStep1350: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1351;
  },
};
const actionStep1351: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 15,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1352;
  },
  get next(): ActionStep | null {
    return actionStep1352;
  },
};
const actionStep1352: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1353;
  },
};
const actionStep1353: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1354;
  },
};
const actionStep1354: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1355: ActionStep = {
  kind: 'installCallbackB',
  callback: 'compareLinkedEntityCommand',
  get replacement(): ActionStep {
    return actionStep1367;
  },
  get next(): ActionStep | null {
    return actionStep1356;
  },
};
const actionStep1356: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1357;
  },
};
const actionStep1357: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 14,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1358;
  },
  get next(): ActionStep | null {
    return actionStep1358;
  },
};
const actionStep1358: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1359;
  },
};
const actionStep1359: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 15,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1360;
  },
  get next(): ActionStep | null {
    return actionStep1360;
  },
};
const actionStep1360: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1361;
  },
};
const actionStep1361: ActionStep = {
  kind: 'addFacingRelativeHorizontalDelta',
  delta: 176,
  get next(): ActionStep | null {
    return actionStep1362;
  },
};
const actionStep1362: ActionStep = {
  kind: 'setFacingMode',
  facing: 253,
  get next(): ActionStep | null {
    return actionStep1363;
  },
};
const actionStep1363: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 15,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1364;
  },
  get next(): ActionStep | null {
    return actionStep1364;
  },
};
const actionStep1364: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1365;
  },
};
const actionStep1365: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 14,
  anchorDelta: 128,
  get target(): ActionStep {
    return actionStep1366;
  },
  get next(): ActionStep | null {
    return actionStep1366;
  },
};
const actionStep1366: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1367;
  },
};
const actionStep1367: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1368: ActionStep = {
  motion: 33,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep1369;
  },
};
const actionStep1369: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1370;
  },
};
const actionStep1370: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1371;
  },
};
const actionStep1371: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1372: ActionStep = {
  motion: 65,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 32,
  get next(): ActionStep | null {
    return actionStep1373;
  },
};
const actionStep1373: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1369;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1374: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1375;
  },
};
const actionStep1375: ActionStep = {
  kind: 'setFacingMode',
  facing: 254,
  get next(): ActionStep | null {
    return actionStep1376;
  },
};
const actionStep1376: ActionStep = {
  kind: 'disableCallbackBank',
  bank: 0,
  get next(): ActionStep | null {
    return actionStep1377;
  },
};
const actionStep1377: ActionStep = {
  kind: 'disableCallbackBank',
  bank: 255,
  get next(): ActionStep | null {
    return actionStep1378;
  },
};
const actionStep1378: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get target(): ActionStep {
    return actionStep1381;
  },
  get next(): ActionStep | null {
    return actionStep1379;
  },
};
const actionStep1379: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1368;
  },
  get next(): ActionStep | null {
    return actionStep1380;
  },
};
const actionStep1380: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1374;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1381: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1382: ActionStep = {
  kind: 'setActionMode',
  mode: 0,
  get next(): ActionStep | null {
    return actionStep1383;
  },
};
const actionStep1383: ActionStep = {
  kind: 'setFacingMode',
  facing: 254,
  get next(): ActionStep | null {
    return actionStep1384;
  },
};
const actionStep1384: ActionStep = {
  kind: 'disableCallbackBank',
  bank: 0,
  get next(): ActionStep | null {
    return actionStep1385;
  },
};
const actionStep1385: ActionStep = {
  kind: 'disableCallbackBank',
  bank: 255,
  get next(): ActionStep | null {
    return actionStep1386;
  },
};
const actionStep1386: ActionStep = {
  kind: 'callCallbackAndBranch',
  callback: 'clearCallbackModeAndCompareHorizontalBand',
  get target(): ActionStep {
    return actionStep1381;
  },
  get next(): ActionStep | null {
    return actionStep1387;
  },
};
const actionStep1387: ActionStep = {
  kind: 'callScriptSingleReturn',
  get target(): ActionStep {
    return actionStep1389;
  },
  get next(): ActionStep | null {
    return actionStep1388;
  },
};
const actionStep1388: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1382;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1389: ActionStep = {
  motion: 2,
  kind: 'frame',
  frame: 0,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1390;
  },
};
const actionStep1390: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1391;
  },
};
const actionStep1391: ActionStep = {
  kind: 'frame',
  frame: 2,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1392;
  },
};
const actionStep1392: ActionStep = {
  kind: 'frame',
  frame: 3,
  duration: 2,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1393;
  },
};
const actionStep1393: ActionStep = {
  kind: 'returnScriptSingleReturn',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1394: ActionStep = {
  kind: 'setActionMode',
  mode: 2,
  get next(): ActionStep | null {
    return actionStep1395;
  },
};
const actionStep1395: ActionStep = {
  kind: 'frame',
  frame: 5,
  duration: 4,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1396;
  },
};
const actionStep1396: ActionStep = {
  kind: 'countedBranch',
  count: 1,
  get target(): ActionStep {
    return actionStep1395;
  },
  get next(): ActionStep | null {
    return actionStep1397;
  },
};
const actionStep1397: ActionStep = {
  kind: 'removeEntity',
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1398: ActionStep = {
  motion: 9,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1399;
  },
};
const actionStep1399: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 28,
  anchorDelta: 40,
  get target(): ActionStep {
    return actionStep1400;
  },
  get next(): ActionStep | null {
    return actionStep1401;
  },
};
const actionStep1400: ActionStep = {
  motion: 9,
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 0,
  get next(): ActionStep | null {
    return actionStep1402;
  },
};
const actionStep1401: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1403;
  },
  get next(): ActionStep | null {
    return null;
  },
};
const actionStep1402: ActionStep = {
  kind: 'linkSelectedEntity',
  descriptor: 28,
  anchorDelta: 40,
  get target(): ActionStep {
    return actionStep1398;
  },
  get next(): ActionStep | null {
    return actionStep1403;
  },
};
const actionStep1403: ActionStep = {
  motion: 5,
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 40,
  get next(): ActionStep | null {
    return actionStep1404;
  },
};
const actionStep1404: ActionStep = {
  motion: 4,
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 38,
  get next(): ActionStep | null {
    return actionStep1405;
  },
};
const actionStep1405: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 3,
  get next(): ActionStep | null {
    return actionStep1406;
  },
};
const actionStep1406: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 36,
  get next(): ActionStep | null {
    return actionStep1407;
  },
};
const actionStep1407: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 3,
  get next(): ActionStep | null {
    return actionStep1408;
  },
};
const actionStep1408: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep1409;
  },
};
const actionStep1409: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep1410;
  },
};
const actionStep1410: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 3,
  get next(): ActionStep | null {
    return actionStep1411;
  },
};
const actionStep1411: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 35,
  get next(): ActionStep | null {
    return actionStep1412;
  },
};
const actionStep1412: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 34,
  get next(): ActionStep | null {
    return actionStep1413;
  },
};
const actionStep1413: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 1,
  get next(): ActionStep | null {
    return actionStep1414;
  },
};
const actionStep1414: ActionStep = {
  kind: 'frame',
  frame: 0,
  duration: 1,
  verticalDisplacement: 5,
  get next(): ActionStep | null {
    return actionStep1415;
  },
};
const actionStep1415: ActionStep = {
  kind: 'frame',
  frame: 1,
  duration: 1,
  verticalDisplacement: 9,
  get next(): ActionStep | null {
    return actionStep1416;
  },
};
const actionStep1416: ActionStep = {
  kind: 'jumpScript',
  get target(): ActionStep {
    return actionStep1398;
  },
  get next(): ActionStep | null {
    return null;
  },
};

export const ACTION_SCRIPTS: readonly ActionStep[] = [
  actionStep308,
  actionStep592,
  actionStep353,
  actionStep358,
  actionStep446,
  actionStep171,
  actionStep660,
  actionStep483,
  actionStep483,
  actionStep579,
  actionStep276,
  actionStep311,
  actionStep248,
  actionStep579,
  actionStep446,
  actionStep440,
  actionStep158,
  actionStep193,
  actionStep127,
  actionStep420,
  actionStep579,
  actionStep440,
  actionStep412,
  actionStep522,
  actionStep589,
  actionStep510,
  actionStep587,
  actionStep1197,
  actionStep363,
  actionStep329,
  actionStep290,
  actionStep223,
  actionStep261,
  actionStep505,
  actionStep454,
  actionStep115,
  actionStep375,
  actionStep377,
  actionStep429,
  actionStep186,
  actionStep630,
  actionStep603,
  actionStep150,
  actionStep440,
  actionStep686,
  actionStep851,
  actionStep1394,
  actionStep1334,
  actionStep401,
  actionStep1343,
  actionStep1349,
  actionStep1355,
  actionStep1374,
  actionStep1211,
  actionStep723,
  actionStep892,
  actionStep1072,
  actionStep1236,
  actionStep1225,
  actionStep1249,
  actionStep1267,
  actionStep834,
  actionStep988,
  actionStep1024,
  actionStep1134,
  actionStep1141,
  actionStep379,
  actionStep470,
  actionStep881,
  actionStep1090,
  actionStep1148,
  actionStep112,
  actionStep771,
  actionStep1382,
  actionStep1281,
  actionStep67,
  actionStep57,
  actionStep52,
  actionStep1154,
  actionStep890,
  actionStep32,
  actionStep892,
  actionStep950,
  actionStep93,
  actionStep1182,
  actionStep1158,
  actionStep0,
  actionStep950,
  actionStep87,
  actionStep15,
  actionStep62,
  actionStep735,
  actionStep875,
];
export const ACTION_CONTINUATIONS = {
  recovery: actionStep1398,
  nearPlayer: actionStep659,
  farPlayer: actionStep718,
};
export const ACTION_STEPS: readonly ActionStep[] = [
  actionStep0,
  actionStep1,
  actionStep2,
  actionStep3,
  actionStep4,
  actionStep5,
  actionStep6,
  actionStep7,
  actionStep8,
  actionStep9,
  actionStep10,
  actionStep11,
  actionStep12,
  actionStep13,
  actionStep14,
  actionStep15,
  actionStep16,
  actionStep17,
  actionStep18,
  actionStep19,
  actionStep20,
  actionStep21,
  actionStep22,
  actionStep23,
  actionStep24,
  actionStep25,
  actionStep26,
  actionStep27,
  actionStep28,
  actionStep29,
  actionStep30,
  actionStep31,
  actionStep32,
  actionStep33,
  actionStep34,
  actionStep35,
  actionStep36,
  actionStep37,
  actionStep38,
  actionStep39,
  actionStep40,
  actionStep41,
  actionStep42,
  actionStep43,
  actionStep44,
  actionStep45,
  actionStep46,
  actionStep47,
  actionStep48,
  actionStep49,
  actionStep50,
  actionStep51,
  actionStep52,
  actionStep53,
  actionStep54,
  actionStep55,
  actionStep56,
  actionStep57,
  actionStep58,
  actionStep59,
  actionStep60,
  actionStep61,
  actionStep62,
  actionStep63,
  actionStep64,
  actionStep65,
  actionStep66,
  actionStep67,
  actionStep68,
  actionStep69,
  actionStep70,
  actionStep71,
  actionStep72,
  actionStep73,
  actionStep74,
  actionStep75,
  actionStep76,
  actionStep77,
  actionStep78,
  actionStep79,
  actionStep80,
  actionStep81,
  actionStep82,
  actionStep83,
  actionStep84,
  actionStep85,
  actionStep86,
  actionStep87,
  actionStep88,
  actionStep89,
  actionStep90,
  actionStep91,
  actionStep92,
  actionStep93,
  actionStep94,
  actionStep95,
  actionStep96,
  actionStep97,
  actionStep98,
  actionStep99,
  actionStep100,
  actionStep101,
  actionStep102,
  actionStep103,
  actionStep104,
  actionStep105,
  actionStep106,
  actionStep107,
  actionStep108,
  actionStep109,
  actionStep110,
  actionStep111,
  actionStep112,
  actionStep113,
  actionStep114,
  actionStep115,
  actionStep116,
  actionStep117,
  actionStep118,
  actionStep119,
  actionStep120,
  actionStep121,
  actionStep122,
  actionStep123,
  actionStep124,
  actionStep125,
  actionStep126,
  actionStep127,
  actionStep128,
  actionStep129,
  actionStep130,
  actionStep131,
  actionStep132,
  actionStep133,
  actionStep134,
  actionStep135,
  actionStep136,
  actionStep137,
  actionStep138,
  actionStep139,
  actionStep140,
  actionStep141,
  actionStep142,
  actionStep143,
  actionStep144,
  actionStep145,
  actionStep146,
  actionStep147,
  actionStep148,
  actionStep149,
  actionStep150,
  actionStep151,
  actionStep152,
  actionStep153,
  actionStep154,
  actionStep155,
  actionStep156,
  actionStep157,
  actionStep158,
  actionStep159,
  actionStep160,
  actionStep161,
  actionStep162,
  actionStep163,
  actionStep164,
  actionStep165,
  actionStep166,
  actionStep167,
  actionStep168,
  actionStep169,
  actionStep170,
  actionStep171,
  actionStep172,
  actionStep173,
  actionStep174,
  actionStep175,
  actionStep176,
  actionStep177,
  actionStep178,
  actionStep179,
  actionStep180,
  actionStep181,
  actionStep182,
  actionStep183,
  actionStep184,
  actionStep185,
  actionStep186,
  actionStep187,
  actionStep188,
  actionStep189,
  actionStep190,
  actionStep191,
  actionStep192,
  actionStep193,
  actionStep194,
  actionStep195,
  actionStep196,
  actionStep197,
  actionStep198,
  actionStep199,
  actionStep200,
  actionStep201,
  actionStep202,
  actionStep203,
  actionStep204,
  actionStep205,
  actionStep206,
  actionStep207,
  actionStep208,
  actionStep209,
  actionStep210,
  actionStep211,
  actionStep212,
  actionStep213,
  actionStep214,
  actionStep215,
  actionStep216,
  actionStep217,
  actionStep218,
  actionStep219,
  actionStep220,
  actionStep221,
  actionStep222,
  actionStep223,
  actionStep224,
  actionStep225,
  actionStep226,
  actionStep227,
  actionStep228,
  actionStep229,
  actionStep230,
  actionStep231,
  actionStep232,
  actionStep233,
  actionStep234,
  actionStep235,
  actionStep236,
  actionStep237,
  actionStep238,
  actionStep239,
  actionStep240,
  actionStep241,
  actionStep242,
  actionStep243,
  actionStep244,
  actionStep245,
  actionStep246,
  actionStep247,
  actionStep248,
  actionStep249,
  actionStep250,
  actionStep251,
  actionStep252,
  actionStep253,
  actionStep254,
  actionStep255,
  actionStep256,
  actionStep257,
  actionStep258,
  actionStep259,
  actionStep260,
  actionStep261,
  actionStep262,
  actionStep263,
  actionStep264,
  actionStep265,
  actionStep266,
  actionStep267,
  actionStep268,
  actionStep269,
  actionStep270,
  actionStep271,
  actionStep272,
  actionStep273,
  actionStep274,
  actionStep275,
  actionStep276,
  actionStep277,
  actionStep278,
  actionStep279,
  actionStep280,
  actionStep281,
  actionStep282,
  actionStep283,
  actionStep284,
  actionStep285,
  actionStep286,
  actionStep287,
  actionStep288,
  actionStep289,
  actionStep290,
  actionStep291,
  actionStep292,
  actionStep293,
  actionStep294,
  actionStep295,
  actionStep296,
  actionStep297,
  actionStep298,
  actionStep299,
  actionStep300,
  actionStep301,
  actionStep302,
  actionStep303,
  actionStep304,
  actionStep305,
  actionStep306,
  actionStep307,
  actionStep308,
  actionStep309,
  actionStep310,
  actionStep311,
  actionStep312,
  actionStep313,
  actionStep314,
  actionStep315,
  actionStep316,
  actionStep317,
  actionStep318,
  actionStep319,
  actionStep320,
  actionStep321,
  actionStep322,
  actionStep323,
  actionStep324,
  actionStep325,
  actionStep326,
  actionStep327,
  actionStep328,
  actionStep329,
  actionStep330,
  actionStep331,
  actionStep332,
  actionStep333,
  actionStep334,
  actionStep335,
  actionStep336,
  actionStep337,
  actionStep338,
  actionStep339,
  actionStep340,
  actionStep341,
  actionStep342,
  actionStep343,
  actionStep344,
  actionStep345,
  actionStep346,
  actionStep347,
  actionStep348,
  actionStep349,
  actionStep350,
  actionStep351,
  actionStep352,
  actionStep353,
  actionStep354,
  actionStep355,
  actionStep356,
  actionStep357,
  actionStep358,
  actionStep359,
  actionStep360,
  actionStep361,
  actionStep362,
  actionStep363,
  actionStep364,
  actionStep365,
  actionStep366,
  actionStep367,
  actionStep368,
  actionStep369,
  actionStep370,
  actionStep371,
  actionStep372,
  actionStep373,
  actionStep374,
  actionStep375,
  actionStep376,
  actionStep377,
  actionStep378,
  actionStep379,
  actionStep380,
  actionStep381,
  actionStep382,
  actionStep383,
  actionStep384,
  actionStep385,
  actionStep386,
  actionStep387,
  actionStep388,
  actionStep389,
  actionStep390,
  actionStep391,
  actionStep392,
  actionStep393,
  actionStep394,
  actionStep395,
  actionStep396,
  actionStep397,
  actionStep398,
  actionStep399,
  actionStep400,
  actionStep401,
  actionStep402,
  actionStep403,
  actionStep404,
  actionStep405,
  actionStep406,
  actionStep407,
  actionStep408,
  actionStep409,
  actionStep410,
  actionStep411,
  actionStep412,
  actionStep413,
  actionStep414,
  actionStep415,
  actionStep416,
  actionStep417,
  actionStep418,
  actionStep419,
  actionStep420,
  actionStep421,
  actionStep422,
  actionStep423,
  actionStep424,
  actionStep425,
  actionStep426,
  actionStep427,
  actionStep428,
  actionStep429,
  actionStep430,
  actionStep431,
  actionStep432,
  actionStep433,
  actionStep434,
  actionStep435,
  actionStep436,
  actionStep437,
  actionStep438,
  actionStep439,
  actionStep440,
  actionStep441,
  actionStep442,
  actionStep443,
  actionStep444,
  actionStep445,
  actionStep446,
  actionStep447,
  actionStep448,
  actionStep449,
  actionStep450,
  actionStep451,
  actionStep452,
  actionStep453,
  actionStep454,
  actionStep455,
  actionStep456,
  actionStep457,
  actionStep458,
  actionStep459,
  actionStep460,
  actionStep461,
  actionStep462,
  actionStep463,
  actionStep464,
  actionStep465,
  actionStep466,
  actionStep467,
  actionStep468,
  actionStep469,
  actionStep470,
  actionStep471,
  actionStep472,
  actionStep473,
  actionStep474,
  actionStep475,
  actionStep476,
  actionStep477,
  actionStep478,
  actionStep479,
  actionStep480,
  actionStep481,
  actionStep482,
  actionStep483,
  actionStep484,
  actionStep485,
  actionStep486,
  actionStep487,
  actionStep488,
  actionStep489,
  actionStep490,
  actionStep491,
  actionStep492,
  actionStep493,
  actionStep494,
  actionStep495,
  actionStep496,
  actionStep497,
  actionStep498,
  actionStep499,
  actionStep500,
  actionStep501,
  actionStep502,
  actionStep503,
  actionStep504,
  actionStep505,
  actionStep506,
  actionStep507,
  actionStep508,
  actionStep509,
  actionStep510,
  actionStep511,
  actionStep512,
  actionStep513,
  actionStep514,
  actionStep515,
  actionStep516,
  actionStep517,
  actionStep518,
  actionStep519,
  actionStep520,
  actionStep521,
  actionStep522,
  actionStep523,
  actionStep524,
  actionStep525,
  actionStep526,
  actionStep527,
  actionStep528,
  actionStep529,
  actionStep530,
  actionStep531,
  actionStep532,
  actionStep533,
  actionStep534,
  actionStep535,
  actionStep536,
  actionStep537,
  actionStep538,
  actionStep539,
  actionStep540,
  actionStep541,
  actionStep542,
  actionStep543,
  actionStep544,
  actionStep545,
  actionStep546,
  actionStep547,
  actionStep548,
  actionStep549,
  actionStep550,
  actionStep551,
  actionStep552,
  actionStep553,
  actionStep554,
  actionStep555,
  actionStep556,
  actionStep557,
  actionStep558,
  actionStep559,
  actionStep560,
  actionStep561,
  actionStep562,
  actionStep563,
  actionStep564,
  actionStep565,
  actionStep566,
  actionStep567,
  actionStep568,
  actionStep569,
  actionStep570,
  actionStep571,
  actionStep572,
  actionStep573,
  actionStep574,
  actionStep575,
  actionStep576,
  actionStep577,
  actionStep578,
  actionStep579,
  actionStep580,
  actionStep581,
  actionStep582,
  actionStep583,
  actionStep584,
  actionStep585,
  actionStep586,
  actionStep587,
  actionStep588,
  actionStep589,
  actionStep590,
  actionStep591,
  actionStep592,
  actionStep593,
  actionStep594,
  actionStep595,
  actionStep596,
  actionStep597,
  actionStep598,
  actionStep599,
  actionStep600,
  actionStep601,
  actionStep602,
  actionStep603,
  actionStep604,
  actionStep605,
  actionStep606,
  actionStep607,
  actionStep608,
  actionStep609,
  actionStep610,
  actionStep611,
  actionStep612,
  actionStep613,
  actionStep614,
  actionStep615,
  actionStep616,
  actionStep617,
  actionStep618,
  actionStep619,
  actionStep620,
  actionStep621,
  actionStep622,
  actionStep623,
  actionStep624,
  actionStep625,
  actionStep626,
  actionStep627,
  actionStep628,
  actionStep629,
  actionStep630,
  actionStep631,
  actionStep632,
  actionStep633,
  actionStep634,
  actionStep635,
  actionStep636,
  actionStep637,
  actionStep638,
  actionStep639,
  actionStep640,
  actionStep641,
  actionStep642,
  actionStep643,
  actionStep644,
  actionStep645,
  actionStep646,
  actionStep647,
  actionStep648,
  actionStep649,
  actionStep650,
  actionStep651,
  actionStep652,
  actionStep653,
  actionStep654,
  actionStep655,
  actionStep656,
  actionStep657,
  actionStep658,
  actionStep659,
  actionStep660,
  actionStep661,
  actionStep662,
  actionStep663,
  actionStep664,
  actionStep665,
  actionStep666,
  actionStep667,
  actionStep668,
  actionStep669,
  actionStep670,
  actionStep671,
  actionStep672,
  actionStep673,
  actionStep674,
  actionStep675,
  actionStep676,
  actionStep677,
  actionStep678,
  actionStep679,
  actionStep680,
  actionStep681,
  actionStep682,
  actionStep683,
  actionStep684,
  actionStep685,
  actionStep686,
  actionStep687,
  actionStep688,
  actionStep689,
  actionStep690,
  actionStep691,
  actionStep692,
  actionStep693,
  actionStep694,
  actionStep695,
  actionStep696,
  actionStep697,
  actionStep698,
  actionStep699,
  actionStep700,
  actionStep701,
  actionStep702,
  actionStep703,
  actionStep704,
  actionStep705,
  actionStep706,
  actionStep707,
  actionStep708,
  actionStep709,
  actionStep710,
  actionStep711,
  actionStep712,
  actionStep713,
  actionStep714,
  actionStep715,
  actionStep716,
  actionStep717,
  actionStep718,
  actionStep719,
  actionStep720,
  actionStep721,
  actionStep722,
  actionStep723,
  actionStep724,
  actionStep725,
  actionStep726,
  actionStep727,
  actionStep728,
  actionStep729,
  actionStep730,
  actionStep731,
  actionStep732,
  actionStep733,
  actionStep734,
  actionStep735,
  actionStep736,
  actionStep737,
  actionStep738,
  actionStep739,
  actionStep740,
  actionStep741,
  actionStep742,
  actionStep743,
  actionStep744,
  actionStep745,
  actionStep746,
  actionStep747,
  actionStep748,
  actionStep749,
  actionStep750,
  actionStep751,
  actionStep752,
  actionStep753,
  actionStep754,
  actionStep755,
  actionStep756,
  actionStep757,
  actionStep758,
  actionStep759,
  actionStep760,
  actionStep761,
  actionStep762,
  actionStep763,
  actionStep764,
  actionStep765,
  actionStep766,
  actionStep767,
  actionStep768,
  actionStep769,
  actionStep770,
  actionStep771,
  actionStep772,
  actionStep773,
  actionStep774,
  actionStep775,
  actionStep776,
  actionStep777,
  actionStep778,
  actionStep779,
  actionStep780,
  actionStep781,
  actionStep782,
  actionStep783,
  actionStep784,
  actionStep785,
  actionStep786,
  actionStep787,
  actionStep788,
  actionStep789,
  actionStep790,
  actionStep791,
  actionStep792,
  actionStep793,
  actionStep794,
  actionStep795,
  actionStep796,
  actionStep797,
  actionStep798,
  actionStep799,
  actionStep800,
  actionStep801,
  actionStep802,
  actionStep803,
  actionStep804,
  actionStep805,
  actionStep806,
  actionStep807,
  actionStep808,
  actionStep809,
  actionStep810,
  actionStep811,
  actionStep812,
  actionStep813,
  actionStep814,
  actionStep815,
  actionStep816,
  actionStep817,
  actionStep818,
  actionStep819,
  actionStep820,
  actionStep821,
  actionStep822,
  actionStep823,
  actionStep824,
  actionStep825,
  actionStep826,
  actionStep827,
  actionStep828,
  actionStep829,
  actionStep830,
  actionStep831,
  actionStep832,
  actionStep833,
  actionStep834,
  actionStep835,
  actionStep836,
  actionStep837,
  actionStep838,
  actionStep839,
  actionStep840,
  actionStep841,
  actionStep842,
  actionStep843,
  actionStep844,
  actionStep845,
  actionStep846,
  actionStep847,
  actionStep848,
  actionStep849,
  actionStep850,
  actionStep851,
  actionStep852,
  actionStep853,
  actionStep854,
  actionStep855,
  actionStep856,
  actionStep857,
  actionStep858,
  actionStep859,
  actionStep860,
  actionStep861,
  actionStep862,
  actionStep863,
  actionStep864,
  actionStep865,
  actionStep866,
  actionStep867,
  actionStep868,
  actionStep869,
  actionStep870,
  actionStep871,
  actionStep872,
  actionStep873,
  actionStep874,
  actionStep875,
  actionStep876,
  actionStep877,
  actionStep878,
  actionStep879,
  actionStep880,
  actionStep881,
  actionStep882,
  actionStep883,
  actionStep884,
  actionStep885,
  actionStep886,
  actionStep887,
  actionStep888,
  actionStep889,
  actionStep890,
  actionStep891,
  actionStep892,
  actionStep893,
  actionStep894,
  actionStep895,
  actionStep896,
  actionStep897,
  actionStep898,
  actionStep899,
  actionStep900,
  actionStep901,
  actionStep902,
  actionStep903,
  actionStep904,
  actionStep905,
  actionStep906,
  actionStep907,
  actionStep908,
  actionStep909,
  actionStep910,
  actionStep911,
  actionStep912,
  actionStep913,
  actionStep914,
  actionStep915,
  actionStep916,
  actionStep917,
  actionStep918,
  actionStep919,
  actionStep920,
  actionStep921,
  actionStep922,
  actionStep923,
  actionStep924,
  actionStep925,
  actionStep926,
  actionStep927,
  actionStep928,
  actionStep929,
  actionStep930,
  actionStep931,
  actionStep932,
  actionStep933,
  actionStep934,
  actionStep935,
  actionStep936,
  actionStep937,
  actionStep938,
  actionStep939,
  actionStep940,
  actionStep941,
  actionStep942,
  actionStep943,
  actionStep944,
  actionStep945,
  actionStep946,
  actionStep947,
  actionStep948,
  actionStep949,
  actionStep950,
  actionStep951,
  actionStep952,
  actionStep953,
  actionStep954,
  actionStep955,
  actionStep956,
  actionStep957,
  actionStep958,
  actionStep959,
  actionStep960,
  actionStep961,
  actionStep962,
  actionStep963,
  actionStep964,
  actionStep965,
  actionStep966,
  actionStep967,
  actionStep968,
  actionStep969,
  actionStep970,
  actionStep971,
  actionStep972,
  actionStep973,
  actionStep974,
  actionStep975,
  actionStep976,
  actionStep977,
  actionStep978,
  actionStep979,
  actionStep980,
  actionStep981,
  actionStep982,
  actionStep983,
  actionStep984,
  actionStep985,
  actionStep986,
  actionStep987,
  actionStep988,
  actionStep989,
  actionStep990,
  actionStep991,
  actionStep992,
  actionStep993,
  actionStep994,
  actionStep995,
  actionStep996,
  actionStep997,
  actionStep998,
  actionStep999,
  actionStep1000,
  actionStep1001,
  actionStep1002,
  actionStep1003,
  actionStep1004,
  actionStep1005,
  actionStep1006,
  actionStep1007,
  actionStep1008,
  actionStep1009,
  actionStep1010,
  actionStep1011,
  actionStep1012,
  actionStep1013,
  actionStep1014,
  actionStep1015,
  actionStep1016,
  actionStep1017,
  actionStep1018,
  actionStep1019,
  actionStep1020,
  actionStep1021,
  actionStep1022,
  actionStep1023,
  actionStep1024,
  actionStep1025,
  actionStep1026,
  actionStep1027,
  actionStep1028,
  actionStep1029,
  actionStep1030,
  actionStep1031,
  actionStep1032,
  actionStep1033,
  actionStep1034,
  actionStep1035,
  actionStep1036,
  actionStep1037,
  actionStep1038,
  actionStep1039,
  actionStep1040,
  actionStep1041,
  actionStep1042,
  actionStep1043,
  actionStep1044,
  actionStep1045,
  actionStep1046,
  actionStep1047,
  actionStep1048,
  actionStep1049,
  actionStep1050,
  actionStep1051,
  actionStep1052,
  actionStep1053,
  actionStep1054,
  actionStep1055,
  actionStep1056,
  actionStep1057,
  actionStep1058,
  actionStep1059,
  actionStep1060,
  actionStep1061,
  actionStep1062,
  actionStep1063,
  actionStep1064,
  actionStep1065,
  actionStep1066,
  actionStep1067,
  actionStep1068,
  actionStep1069,
  actionStep1070,
  actionStep1071,
  actionStep1072,
  actionStep1073,
  actionStep1074,
  actionStep1075,
  actionStep1076,
  actionStep1077,
  actionStep1078,
  actionStep1079,
  actionStep1080,
  actionStep1081,
  actionStep1082,
  actionStep1083,
  actionStep1084,
  actionStep1085,
  actionStep1086,
  actionStep1087,
  actionStep1088,
  actionStep1089,
  actionStep1090,
  actionStep1091,
  actionStep1092,
  actionStep1093,
  actionStep1094,
  actionStep1095,
  actionStep1096,
  actionStep1097,
  actionStep1098,
  actionStep1099,
  actionStep1100,
  actionStep1101,
  actionStep1102,
  actionStep1103,
  actionStep1104,
  actionStep1105,
  actionStep1106,
  actionStep1107,
  actionStep1108,
  actionStep1109,
  actionStep1110,
  actionStep1111,
  actionStep1112,
  actionStep1113,
  actionStep1114,
  actionStep1115,
  actionStep1116,
  actionStep1117,
  actionStep1118,
  actionStep1119,
  actionStep1120,
  actionStep1121,
  actionStep1122,
  actionStep1123,
  actionStep1124,
  actionStep1125,
  actionStep1126,
  actionStep1127,
  actionStep1128,
  actionStep1129,
  actionStep1130,
  actionStep1131,
  actionStep1132,
  actionStep1133,
  actionStep1134,
  actionStep1135,
  actionStep1136,
  actionStep1137,
  actionStep1138,
  actionStep1139,
  actionStep1140,
  actionStep1141,
  actionStep1142,
  actionStep1143,
  actionStep1144,
  actionStep1145,
  actionStep1146,
  actionStep1147,
  actionStep1148,
  actionStep1149,
  actionStep1150,
  actionStep1151,
  actionStep1152,
  actionStep1153,
  actionStep1154,
  actionStep1155,
  actionStep1156,
  actionStep1157,
  actionStep1158,
  actionStep1159,
  actionStep1160,
  actionStep1161,
  actionStep1162,
  actionStep1163,
  actionStep1164,
  actionStep1165,
  actionStep1166,
  actionStep1167,
  actionStep1168,
  actionStep1169,
  actionStep1170,
  actionStep1171,
  actionStep1172,
  actionStep1173,
  actionStep1174,
  actionStep1175,
  actionStep1176,
  actionStep1177,
  actionStep1178,
  actionStep1179,
  actionStep1180,
  actionStep1181,
  actionStep1182,
  actionStep1183,
  actionStep1184,
  actionStep1185,
  actionStep1186,
  actionStep1187,
  actionStep1188,
  actionStep1189,
  actionStep1190,
  actionStep1191,
  actionStep1192,
  actionStep1193,
  actionStep1194,
  actionStep1195,
  actionStep1196,
  actionStep1197,
  actionStep1198,
  actionStep1199,
  actionStep1200,
  actionStep1201,
  actionStep1202,
  actionStep1203,
  actionStep1204,
  actionStep1205,
  actionStep1206,
  actionStep1207,
  actionStep1208,
  actionStep1209,
  actionStep1210,
  actionStep1211,
  actionStep1212,
  actionStep1213,
  actionStep1214,
  actionStep1215,
  actionStep1216,
  actionStep1217,
  actionStep1218,
  actionStep1219,
  actionStep1220,
  actionStep1221,
  actionStep1222,
  actionStep1223,
  actionStep1224,
  actionStep1225,
  actionStep1226,
  actionStep1227,
  actionStep1228,
  actionStep1229,
  actionStep1230,
  actionStep1231,
  actionStep1232,
  actionStep1233,
  actionStep1234,
  actionStep1235,
  actionStep1236,
  actionStep1237,
  actionStep1238,
  actionStep1239,
  actionStep1240,
  actionStep1241,
  actionStep1242,
  actionStep1243,
  actionStep1244,
  actionStep1245,
  actionStep1246,
  actionStep1247,
  actionStep1248,
  actionStep1249,
  actionStep1250,
  actionStep1251,
  actionStep1252,
  actionStep1253,
  actionStep1254,
  actionStep1255,
  actionStep1256,
  actionStep1257,
  actionStep1258,
  actionStep1259,
  actionStep1260,
  actionStep1261,
  actionStep1262,
  actionStep1263,
  actionStep1264,
  actionStep1265,
  actionStep1266,
  actionStep1267,
  actionStep1268,
  actionStep1269,
  actionStep1270,
  actionStep1271,
  actionStep1272,
  actionStep1273,
  actionStep1274,
  actionStep1275,
  actionStep1276,
  actionStep1277,
  actionStep1278,
  actionStep1279,
  actionStep1280,
  actionStep1281,
  actionStep1282,
  actionStep1283,
  actionStep1284,
  actionStep1285,
  actionStep1286,
  actionStep1287,
  actionStep1288,
  actionStep1289,
  actionStep1290,
  actionStep1291,
  actionStep1292,
  actionStep1293,
  actionStep1294,
  actionStep1295,
  actionStep1296,
  actionStep1297,
  actionStep1298,
  actionStep1299,
  actionStep1300,
  actionStep1301,
  actionStep1302,
  actionStep1303,
  actionStep1304,
  actionStep1305,
  actionStep1306,
  actionStep1307,
  actionStep1308,
  actionStep1309,
  actionStep1310,
  actionStep1311,
  actionStep1312,
  actionStep1313,
  actionStep1314,
  actionStep1315,
  actionStep1316,
  actionStep1317,
  actionStep1318,
  actionStep1319,
  actionStep1320,
  actionStep1321,
  actionStep1322,
  actionStep1323,
  actionStep1324,
  actionStep1325,
  actionStep1326,
  actionStep1327,
  actionStep1328,
  actionStep1329,
  actionStep1330,
  actionStep1331,
  actionStep1332,
  actionStep1333,
  actionStep1334,
  actionStep1335,
  actionStep1336,
  actionStep1337,
  actionStep1338,
  actionStep1339,
  actionStep1340,
  actionStep1341,
  actionStep1342,
  actionStep1343,
  actionStep1344,
  actionStep1345,
  actionStep1346,
  actionStep1347,
  actionStep1348,
  actionStep1349,
  actionStep1350,
  actionStep1351,
  actionStep1352,
  actionStep1353,
  actionStep1354,
  actionStep1355,
  actionStep1356,
  actionStep1357,
  actionStep1358,
  actionStep1359,
  actionStep1360,
  actionStep1361,
  actionStep1362,
  actionStep1363,
  actionStep1364,
  actionStep1365,
  actionStep1366,
  actionStep1367,
  actionStep1368,
  actionStep1369,
  actionStep1370,
  actionStep1371,
  actionStep1372,
  actionStep1373,
  actionStep1374,
  actionStep1375,
  actionStep1376,
  actionStep1377,
  actionStep1378,
  actionStep1379,
  actionStep1380,
  actionStep1381,
  actionStep1382,
  actionStep1383,
  actionStep1384,
  actionStep1385,
  actionStep1386,
  actionStep1387,
  actionStep1388,
  actionStep1389,
  actionStep1390,
  actionStep1391,
  actionStep1392,
  actionStep1393,
  actionStep1394,
  actionStep1395,
  actionStep1396,
  actionStep1397,
  actionStep1398,
  actionStep1399,
  actionStep1400,
  actionStep1401,
  actionStep1402,
  actionStep1403,
  actionStep1404,
  actionStep1405,
  actionStep1406,
  actionStep1407,
  actionStep1408,
  actionStep1409,
  actionStep1410,
  actionStep1411,
  actionStep1412,
  actionStep1413,
  actionStep1414,
  actionStep1415,
  actionStep1416,
];
