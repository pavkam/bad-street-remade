/** Frozen stage records for offline evidence and differential tests; never used by the browser. */
export type StageInstruction =
  | { readonly kind: 'spawn'; readonly descriptor: number }
  | { readonly kind: 'incrementDifficulty' }
  | { readonly kind: 'setSpawnPosition'; readonly position: number }
  | { readonly kind: 'snapshotProgress' }
  | {
      readonly kind: 'relativeProgressBranch';
      readonly threshold: number;
      readonly target: StageStep;
    }
  | { readonly kind: 'relativeProgressWait'; readonly threshold: number }
  | { readonly kind: 'returnSavedStageStream' }
  | { readonly kind: 'callStageStream'; readonly target: StageStep }
  | {
      readonly kind: 'absoluteProgressBranch';
      readonly threshold: number;
      readonly target: StageStep;
    }
  | { readonly kind: 'absoluteProgressWait'; readonly threshold: number }
  | { readonly kind: 'triggerEntityKind'; readonly descriptor: number }
  | {
      readonly kind: 'branchWhileEntitiesRemain';
      readonly descriptor: number;
      readonly target: StageStep;
    }
  | { readonly kind: 'setStageStreamMarker'; readonly marker: number }
  | { readonly kind: 'finishSpawnStream' };

export type StageStep = StageInstruction & { readonly next: StageStep | null };
const stageStep0: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep1;
  },
};
const stageStep1: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep2;
  },
};
const stageStep2: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 50,
  get next(): StageStep | null {
    return stageStep3;
  },
};
const stageStep3: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep4;
  },
};
const stageStep4: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 60,
  get next(): StageStep | null {
    return stageStep5;
  },
};
const stageStep5: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep6;
  },
};
const stageStep6: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep7;
  },
};
const stageStep7: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep8;
  },
};
const stageStep8: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 70,
  get next(): StageStep | null {
    return stageStep9;
  },
};
const stageStep9: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep10;
  },
};
const stageStep10: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep11;
  },
};
const stageStep11: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep12;
  },
};
const stageStep12: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 80,
  get next(): StageStep | null {
    return stageStep13;
  },
};
const stageStep13: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep14;
  },
};
const stageStep14: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep15;
  },
};
const stageStep15: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep16;
  },
};
const stageStep16: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep17;
  },
};
const stageStep17: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 1,
  get target(): StageStep {
    return stageStep17;
  },
  get next(): StageStep | null {
    return stageStep18;
  },
};
const stageStep18: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep19;
  },
};
const stageStep19: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep20;
  },
};
const stageStep20: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep21;
  },
};
const stageStep21: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 90,
  get next(): StageStep | null {
    return stageStep22;
  },
};
const stageStep22: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep23;
  },
};
const stageStep23: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep24;
  },
};
const stageStep24: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 100,
  get next(): StageStep | null {
    return stageStep25;
  },
};
const stageStep25: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep26;
  },
};
const stageStep26: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep27;
  },
};
const stageStep27: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep28;
  },
};
const stageStep28: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep29;
  },
};
const stageStep29: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 7,
  get target(): StageStep {
    return stageStep29;
  },
  get next(): StageStep | null {
    return stageStep30;
  },
};
const stageStep30: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep31;
  },
};
const stageStep31: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep32;
  },
};
const stageStep32: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep33: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep34;
  },
};
const stageStep34: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep35;
  },
};
const stageStep35: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep36;
  },
};
const stageStep36: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 50,
  get next(): StageStep | null {
    return stageStep37;
  },
};
const stageStep37: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep38;
  },
};
const stageStep38: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep39;
  },
};
const stageStep39: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep40;
  },
};
const stageStep40: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 60,
  get target(): StageStep {
    return stageStep38;
  },
  get next(): StageStep | null {
    return stageStep41;
  },
};
const stageStep41: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep42;
  },
};
const stageStep42: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep43;
  },
};
const stageStep43: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep44;
  },
};
const stageStep44: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 70,
  get next(): StageStep | null {
    return stageStep45;
  },
};
const stageStep45: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep46;
  },
};
const stageStep46: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep47;
  },
};
const stageStep47: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep48;
  },
};
const stageStep48: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep49;
  },
};
const stageStep49: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep50;
  },
};
const stageStep50: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 80,
  get next(): StageStep | null {
    return stageStep51;
  },
};
const stageStep51: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep52;
  },
};
const stageStep52: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep53;
  },
};
const stageStep53: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep54;
  },
};
const stageStep54: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 90,
  get next(): StageStep | null {
    return stageStep55;
  },
};
const stageStep55: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep56;
  },
};
const stageStep56: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep57;
  },
};
const stageStep57: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep58;
  },
};
const stageStep58: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 102,
  get next(): StageStep | null {
    return stageStep59;
  },
};
const stageStep59: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep60;
  },
};
const stageStep60: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep61;
  },
};
const stageStep61: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep62;
  },
};
const stageStep62: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 6,
  get target(): StageStep {
    return stageStep62;
  },
  get next(): StageStep | null {
    return stageStep63;
  },
};
const stageStep63: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep64;
  },
};
const stageStep64: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep65;
  },
};
const stageStep65: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep66;
  },
};
const stageStep66: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep67;
  },
};
const stageStep67: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep68;
  },
};
const stageStep68: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep69;
  },
};
const stageStep69: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep70;
  },
};
const stageStep70: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 110,
  get next(): StageStep | null {
    return stageStep71;
  },
};
const stageStep71: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep72;
  },
};
const stageStep72: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep73;
  },
};
const stageStep73: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep74;
  },
};
const stageStep74: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep75;
  },
};
const stageStep75: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 125,
  get next(): StageStep | null {
    return stageStep76;
  },
};
const stageStep76: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep77;
  },
};
const stageStep77: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep78;
  },
};
const stageStep78: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep79;
  },
};
const stageStep79: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep80;
  },
};
const stageStep80: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 140,
  get target(): StageStep {
    return stageStep78;
  },
  get next(): StageStep | null {
    return stageStep81;
  },
};
const stageStep81: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep82;
  },
};
const stageStep82: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep83;
  },
};
const stageStep83: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep84;
  },
};
const stageStep84: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep85;
  },
};
const stageStep85: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 6,
  get target(): StageStep {
    return stageStep85;
  },
  get next(): StageStep | null {
    return stageStep86;
  },
};
const stageStep86: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep87;
  },
};
const stageStep87: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep88: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep89;
  },
};
const stageStep89: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep90;
  },
};
const stageStep90: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep91;
  },
};
const stageStep91: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep92;
  },
};
const stageStep92: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep93;
  },
};
const stageStep93: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 50,
  get next(): StageStep | null {
    return stageStep94;
  },
};
const stageStep94: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep95;
  },
};
const stageStep95: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep96;
  },
};
const stageStep96: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep97;
  },
};
const stageStep97: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep98;
  },
};
const stageStep98: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 60,
  get next(): StageStep | null {
    return stageStep99;
  },
};
const stageStep99: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep100;
  },
};
const stageStep100: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep101;
  },
};
const stageStep101: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep102;
  },
};
const stageStep102: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep103;
  },
};
const stageStep103: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 70,
  get next(): StageStep | null {
    return stageStep104;
  },
};
const stageStep104: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep105;
  },
};
const stageStep105: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep106;
  },
};
const stageStep106: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep107;
  },
};
const stageStep107: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 80,
  get next(): StageStep | null {
    return stageStep108;
  },
};
const stageStep108: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep109;
  },
};
const stageStep109: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep110;
  },
};
const stageStep110: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep111;
  },
};
const stageStep111: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep112;
  },
};
const stageStep112: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep113;
  },
};
const stageStep113: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep114;
  },
};
const stageStep114: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 1,
  get target(): StageStep {
    return stageStep114;
  },
  get next(): StageStep | null {
    return stageStep115;
  },
};
const stageStep115: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep116;
  },
};
const stageStep116: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep117;
  },
};
const stageStep117: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep118;
  },
};
const stageStep118: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep119;
  },
};
const stageStep119: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep120;
  },
};
const stageStep120: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 100,
  get next(): StageStep | null {
    return stageStep121;
  },
};
const stageStep121: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep122;
  },
};
const stageStep122: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep123;
  },
};
const stageStep123: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep124;
  },
};
const stageStep124: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep125;
  },
};
const stageStep125: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 110,
  get next(): StageStep | null {
    return stageStep126;
  },
};
const stageStep126: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep127;
  },
};
const stageStep127: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep128;
  },
};
const stageStep128: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep129;
  },
};
const stageStep129: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 120,
  get next(): StageStep | null {
    return stageStep130;
  },
};
const stageStep130: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep131;
  },
};
const stageStep131: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep132;
  },
};
const stageStep132: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep133;
  },
};
const stageStep133: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep134;
  },
};
const stageStep134: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 130,
  get next(): StageStep | null {
    return stageStep135;
  },
};
const stageStep135: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep136;
  },
};
const stageStep136: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep137;
  },
};
const stageStep137: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep138;
  },
};
const stageStep138: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 140,
  get next(): StageStep | null {
    return stageStep139;
  },
};
const stageStep139: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep140;
  },
};
const stageStep140: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep141;
  },
};
const stageStep141: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep142;
  },
};
const stageStep142: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 8,
  get target(): StageStep {
    return stageStep142;
  },
  get next(): StageStep | null {
    return stageStep143;
  },
};
const stageStep143: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep144;
  },
};
const stageStep144: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep145;
  },
};
const stageStep145: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep146;
  },
};
const stageStep146: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep147;
  },
};
const stageStep147: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep148;
  },
};
const stageStep148: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep149;
  },
};
const stageStep149: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep150;
  },
};
const stageStep150: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep151;
  },
};
const stageStep151: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep152;
  },
};
const stageStep152: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 160,
  get target(): StageStep {
    return stageStep150;
  },
  get next(): StageStep | null {
    return stageStep153;
  },
};
const stageStep153: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep154;
  },
};
const stageStep154: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep155;
  },
};
const stageStep155: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep156;
  },
};
const stageStep156: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep157: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep158;
  },
};
const stageStep158: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep159;
  },
};
const stageStep159: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep160;
  },
};
const stageStep160: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep161;
  },
};
const stageStep161: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 50,
  get next(): StageStep | null {
    return stageStep162;
  },
};
const stageStep162: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep163;
  },
};
const stageStep163: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep164;
  },
};
const stageStep164: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep165;
  },
};
const stageStep165: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 60,
  get next(): StageStep | null {
    return stageStep166;
  },
};
const stageStep166: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep167;
  },
};
const stageStep167: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep168;
  },
};
const stageStep168: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 70,
  get next(): StageStep | null {
    return stageStep169;
  },
};
const stageStep169: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep170;
  },
};
const stageStep170: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 80,
  get next(): StageStep | null {
    return stageStep171;
  },
};
const stageStep171: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep172;
  },
};
const stageStep172: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep173;
  },
};
const stageStep173: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep174;
  },
};
const stageStep174: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 90,
  get next(): StageStep | null {
    return stageStep175;
  },
};
const stageStep175: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep176;
  },
};
const stageStep176: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep177;
  },
};
const stageStep177: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 101,
  get next(): StageStep | null {
    return stageStep178;
  },
};
const stageStep178: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep179;
  },
};
const stageStep179: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep180;
  },
};
const stageStep180: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep181;
  },
};
const stageStep181: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 8,
  get target(): StageStep {
    return stageStep181;
  },
  get next(): StageStep | null {
    return stageStep182;
  },
};
const stageStep182: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep183;
  },
};
const stageStep183: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep184;
  },
};
const stageStep184: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep185;
  },
};
const stageStep185: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep186;
  },
};
const stageStep186: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep187;
  },
};
const stageStep187: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep188;
  },
};
const stageStep188: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 150,
  get target(): StageStep {
    return stageStep187;
  },
  get next(): StageStep | null {
    return stageStep189;
  },
};
const stageStep189: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep190;
  },
};
const stageStep190: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep191;
  },
};
const stageStep191: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep192;
  },
};
const stageStep192: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 160,
  get next(): StageStep | null {
    return stageStep193;
  },
};
const stageStep193: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep194;
  },
};
const stageStep194: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep195;
  },
};
const stageStep195: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep196;
  },
};
const stageStep196: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep197;
  },
};
const stageStep197: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep198;
  },
};
const stageStep198: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 185,
  get target(): StageStep {
    return stageStep196;
  },
  get next(): StageStep | null {
    return stageStep199;
  },
};
const stageStep199: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep200;
  },
};
const stageStep200: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep201;
  },
};
const stageStep201: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep202;
  },
};
const stageStep202: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep203;
  },
};
const stageStep203: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 194,
  get next(): StageStep | null {
    return stageStep204;
  },
};
const stageStep204: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep205;
  },
};
const stageStep205: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep206;
  },
};
const stageStep206: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep207;
  },
};
const stageStep207: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep208;
  },
};
const stageStep208: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 14,
  get target(): StageStep {
    return stageStep208;
  },
  get next(): StageStep | null {
    return stageStep209;
  },
};
const stageStep209: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep210;
  },
};
const stageStep210: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep211;
  },
};
const stageStep211: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep212;
  },
};
const stageStep212: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep213;
  },
};
const stageStep213: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep214;
  },
};
const stageStep214: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 210,
  get next(): StageStep | null {
    return stageStep215;
  },
};
const stageStep215: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep216;
  },
};
const stageStep216: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 220,
  get next(): StageStep | null {
    return stageStep217;
  },
};
const stageStep217: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep218;
  },
};
const stageStep218: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep219;
  },
};
const stageStep219: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 225,
  get target(): StageStep {
    return stageStep217;
  },
  get next(): StageStep | null {
    return stageStep220;
  },
};
const stageStep220: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep221;
  },
};
const stageStep221: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep222;
  },
};
const stageStep222: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 230,
  get next(): StageStep | null {
    return stageStep223;
  },
};
const stageStep223: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep224;
  },
};
const stageStep224: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep225: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep226;
  },
};
const stageStep226: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep227;
  },
};
const stageStep227: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep228;
  },
};
const stageStep228: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep229;
  },
};
const stageStep229: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 55,
  get next(): StageStep | null {
    return stageStep230;
  },
};
const stageStep230: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep231;
  },
};
const stageStep231: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep232;
  },
};
const stageStep232: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep233;
  },
};
const stageStep233: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 94,
  get target(): StageStep {
    return stageStep231;
  },
  get next(): StageStep | null {
    return stageStep234;
  },
};
const stageStep234: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep235;
  },
};
const stageStep235: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep236;
  },
};
const stageStep236: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep237;
  },
};
const stageStep237: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep238;
  },
};
const stageStep238: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep239;
  },
};
const stageStep239: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 1,
  get target(): StageStep {
    return stageStep239;
  },
  get next(): StageStep | null {
    return stageStep240;
  },
};
const stageStep240: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep241;
  },
};
const stageStep241: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep242;
  },
};
const stageStep242: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep243;
  },
};
const stageStep243: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep244;
  },
};
const stageStep244: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep245;
  },
};
const stageStep245: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep246;
  },
};
const stageStep246: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 150,
  get target(): StageStep {
    return stageStep244;
  },
  get next(): StageStep | null {
    return stageStep247;
  },
};
const stageStep247: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep248;
  },
};
const stageStep248: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep249;
  },
};
const stageStep249: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep250;
  },
};
const stageStep250: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep251;
  },
};
const stageStep251: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 172,
  get target(): StageStep {
    return stageStep249;
  },
  get next(): StageStep | null {
    return stageStep252;
  },
};
const stageStep252: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep253;
  },
};
const stageStep253: StageStep = {
  kind: 'spawn',
  descriptor: 2,
  get next(): StageStep | null {
    return stageStep254;
  },
};
const stageStep254: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 2,
  get target(): StageStep {
    return stageStep254;
  },
  get next(): StageStep | null {
    return stageStep255;
  },
};
const stageStep255: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep256;
  },
};
const stageStep256: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep257;
  },
};
const stageStep257: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep258;
  },
};
const stageStep258: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep259;
  },
};
const stageStep259: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep260;
  },
};
const stageStep260: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep261;
  },
};
const stageStep261: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep262;
  },
};
const stageStep262: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 220,
  get target(): StageStep {
    return stageStep260;
  },
  get next(): StageStep | null {
    return stageStep263;
  },
};
const stageStep263: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep264;
  },
};
const stageStep264: StageStep = {
  kind: 'spawn',
  descriptor: 16,
  get next(): StageStep | null {
    return stageStep265;
  },
};
const stageStep265: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep266: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep267;
  },
};
const stageStep267: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep268;
  },
};
const stageStep268: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep269;
  },
};
const stageStep269: StageStep = {
  kind: 'setSpawnPosition',
  position: 2,
  get next(): StageStep | null {
    return stageStep270;
  },
};
const stageStep270: StageStep = {
  kind: 'spawn',
  descriptor: 12,
  get next(): StageStep | null {
    return stageStep271;
  },
};
const stageStep271: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 55,
  get next(): StageStep | null {
    return stageStep272;
  },
};
const stageStep272: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep273;
  },
};
const stageStep273: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep274;
  },
};
const stageStep274: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep275;
  },
};
const stageStep275: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep276;
  },
};
const stageStep276: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 80,
  get target(): StageStep {
    return stageStep274;
  },
  get next(): StageStep | null {
    return stageStep277;
  },
};
const stageStep277: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep278;
  },
};
const stageStep278: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep279;
  },
};
const stageStep279: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep280;
  },
};
const stageStep280: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep281;
  },
};
const stageStep281: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep282;
  },
};
const stageStep282: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 90,
  get next(): StageStep | null {
    return stageStep283;
  },
};
const stageStep283: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep284;
  },
};
const stageStep284: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep285;
  },
};
const stageStep285: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 114,
  get target(): StageStep {
    return stageStep283;
  },
  get next(): StageStep | null {
    return stageStep286;
  },
};
const stageStep286: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep287;
  },
};
const stageStep287: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep288;
  },
};
const stageStep288: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep289;
  },
};
const stageStep289: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 8,
  get target(): StageStep {
    return stageStep287;
  },
  get next(): StageStep | null {
    return stageStep290;
  },
};
const stageStep290: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep291;
  },
};
const stageStep291: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep292: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep293;
  },
};
const stageStep293: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep294;
  },
};
const stageStep294: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep295;
  },
};
const stageStep295: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 60,
  get next(): StageStep | null {
    return stageStep296;
  },
};
const stageStep296: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep297;
  },
};
const stageStep297: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep298;
  },
};
const stageStep298: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep299;
  },
};
const stageStep299: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 102,
  get target(): StageStep {
    return stageStep297;
  },
  get next(): StageStep | null {
    return stageStep300;
  },
};
const stageStep300: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep301;
  },
};
const stageStep301: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep302;
  },
};
const stageStep302: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep303;
  },
};
const stageStep303: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep304;
  },
};
const stageStep304: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep305;
  },
};
const stageStep305: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 6,
  get target(): StageStep {
    return stageStep303;
  },
  get next(): StageStep | null {
    return stageStep306;
  },
};
const stageStep306: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep307;
  },
};
const stageStep307: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep308;
  },
};
const stageStep308: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep309;
  },
};
const stageStep309: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep310;
  },
};
const stageStep310: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep311;
  },
};
const stageStep311: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 120,
  get next(): StageStep | null {
    return stageStep312;
  },
};
const stageStep312: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep313;
  },
};
const stageStep313: StageStep = {
  kind: 'setSpawnPosition',
  position: 6,
  get next(): StageStep | null {
    return stageStep314;
  },
};
const stageStep314: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep315;
  },
};
const stageStep315: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 144,
  get target(): StageStep {
    return stageStep313;
  },
  get next(): StageStep | null {
    return stageStep316;
  },
};
const stageStep316: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep317;
  },
};
const stageStep317: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep318;
  },
};
const stageStep318: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep319;
  },
};
const stageStep319: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep320;
  },
};
const stageStep320: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep321;
  },
};
const stageStep321: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep322: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep323;
  },
};
const stageStep323: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep324;
  },
};
const stageStep324: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep325;
  },
};
const stageStep325: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep326;
  },
};
const stageStep326: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 55,
  get next(): StageStep | null {
    return stageStep327;
  },
};
const stageStep327: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep328;
  },
};
const stageStep328: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep329;
  },
};
const stageStep329: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 65,
  get next(): StageStep | null {
    return stageStep330;
  },
};
const stageStep330: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep331;
  },
};
const stageStep331: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep332;
  },
};
const stageStep332: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep333;
  },
};
const stageStep333: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep334;
  },
};
const stageStep334: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 80,
  get target(): StageStep {
    return stageStep332;
  },
  get next(): StageStep | null {
    return stageStep335;
  },
};
const stageStep335: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep336;
  },
};
const stageStep336: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep337;
  },
};
const stageStep337: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep338;
  },
};
const stageStep338: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep339;
  },
};
const stageStep339: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 8,
  get target(): StageStep {
    return stageStep338;
  },
  get next(): StageStep | null {
    return stageStep340;
  },
};
const stageStep340: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep341;
  },
};
const stageStep341: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep342;
  },
};
const stageStep342: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep343;
  },
};
const stageStep343: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep344;
  },
};
const stageStep344: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 120,
  get target(): StageStep {
    return stageStep343;
  },
  get next(): StageStep | null {
    return stageStep345;
  },
};
const stageStep345: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep346;
  },
};
const stageStep346: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep347;
  },
};
const stageStep347: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep348;
  },
};
const stageStep348: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep349;
  },
};
const stageStep349: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 140,
  get target(): StageStep {
    return stageStep348;
  },
  get next(): StageStep | null {
    return stageStep350;
  },
};
const stageStep350: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep351;
  },
};
const stageStep351: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep352;
  },
};
const stageStep352: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep353;
  },
};
const stageStep353: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep354;
  },
};
const stageStep354: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep355;
  },
};
const stageStep355: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 8,
  get target(): StageStep {
    return stageStep355;
  },
  get next(): StageStep | null {
    return stageStep356;
  },
};
const stageStep356: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep357;
  },
};
const stageStep357: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep358;
  },
};
const stageStep358: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep359;
  },
};
const stageStep359: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep360;
  },
};
const stageStep360: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep361;
  },
};
const stageStep361: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 165,
  get target(): StageStep {
    return stageStep359;
  },
  get next(): StageStep | null {
    return stageStep362;
  },
};
const stageStep362: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep363;
  },
};
const stageStep363: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep364;
  },
};
const stageStep364: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep365;
  },
};
const stageStep365: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep366;
  },
};
const stageStep366: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep367;
  },
};
const stageStep367: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep368;
  },
};
const stageStep368: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep369;
  },
};
const stageStep369: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep370: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep371;
  },
};
const stageStep371: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep372;
  },
};
const stageStep372: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep373;
  },
};
const stageStep373: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep374;
  },
};
const stageStep374: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 55,
  get next(): StageStep | null {
    return stageStep375;
  },
};
const stageStep375: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep376;
  },
};
const stageStep376: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep377;
  },
};
const stageStep377: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep378;
  },
};
const stageStep378: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 65,
  get next(): StageStep | null {
    return stageStep379;
  },
};
const stageStep379: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep380;
  },
};
const stageStep380: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep381;
  },
};
const stageStep381: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep382;
  },
};
const stageStep382: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 80,
  get next(): StageStep | null {
    return stageStep383;
  },
};
const stageStep383: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep384;
  },
};
const stageStep384: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep385;
  },
};
const stageStep385: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep386;
  },
};
const stageStep386: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep387;
  },
};
const stageStep387: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep388;
  },
};
const stageStep388: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 101,
  get next(): StageStep | null {
    return stageStep389;
  },
};
const stageStep389: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep390;
  },
};
const stageStep390: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep391;
  },
};
const stageStep391: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep392;
  },
};
const stageStep392: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep393;
  },
};
const stageStep393: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep394;
  },
};
const stageStep394: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 6,
  get target(): StageStep {
    return stageStep392;
  },
  get next(): StageStep | null {
    return stageStep395;
  },
};
const stageStep395: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep396;
  },
};
const stageStep396: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep397;
  },
};
const stageStep397: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep398;
  },
};
const stageStep398: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep399;
  },
};
const stageStep399: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep400;
  },
};
const stageStep400: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep401;
  },
};
const stageStep401: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep402;
  },
};
const stageStep402: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 175,
  get target(): StageStep {
    return stageStep400;
  },
  get next(): StageStep | null {
    return stageStep403;
  },
};
const stageStep403: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep404;
  },
};
const stageStep404: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep405;
  },
};
const stageStep405: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep406;
  },
};
const stageStep406: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep407;
  },
};
const stageStep407: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 194,
  get next(): StageStep | null {
    return stageStep408;
  },
};
const stageStep408: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep409;
  },
};
const stageStep409: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep410;
  },
};
const stageStep410: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep411;
  },
};
const stageStep411: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep412;
  },
};
const stageStep412: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep413;
  },
};
const stageStep413: StageStep = {
  kind: 'spawn',
  descriptor: 6,
  get next(): StageStep | null {
    return stageStep414;
  },
};
const stageStep414: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 14,
  get target(): StageStep {
    return stageStep414;
  },
  get next(): StageStep | null {
    return stageStep415;
  },
};
const stageStep415: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 6,
  get target(): StageStep {
    return stageStep414;
  },
  get next(): StageStep | null {
    return stageStep416;
  },
};
const stageStep416: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep417;
  },
};
const stageStep417: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep418;
  },
};
const stageStep418: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep419;
  },
};
const stageStep419: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep420;
  },
};
const stageStep420: StageStep = {
  kind: 'spawn',
  descriptor: 13,
  get next(): StageStep | null {
    return stageStep421;
  },
};
const stageStep421: StageStep = {
  kind: 'spawn',
  descriptor: 7,
  get next(): StageStep | null {
    return stageStep422;
  },
};
const stageStep422: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep423;
  },
};
const stageStep423: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep424;
  },
};
const stageStep424: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep425;
  },
};
const stageStep425: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 234,
  get target(): StageStep {
    return stageStep423;
  },
  get next(): StageStep | null {
    return stageStep426;
  },
};
const stageStep426: StageStep = {
  kind: 'setSpawnPosition',
  position: 1,
  get next(): StageStep | null {
    return stageStep427;
  },
};
const stageStep427: StageStep = {
  kind: 'spawn',
  descriptor: 8,
  get next(): StageStep | null {
    return stageStep428;
  },
};
const stageStep428: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep429;
  },
};
const stageStep429: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep430;
  },
};
const stageStep430: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep431;
  },
};
const stageStep431: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
const stageStep432: StageStep = {
  kind: 'spawn',
  descriptor: 0,
  get next(): StageStep | null {
    return stageStep433;
  },
};
const stageStep433: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep434;
  },
};
const stageStep434: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep435;
  },
};
const stageStep435: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep436;
  },
};
const stageStep436: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 50,
  get next(): StageStep | null {
    return stageStep437;
  },
};
const stageStep437: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep438;
  },
};
const stageStep438: StageStep = {
  kind: 'spawn',
  descriptor: 2,
  get next(): StageStep | null {
    return stageStep439;
  },
};
const stageStep439: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep440;
  },
};
const stageStep440: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep441;
  },
};
const stageStep441: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 94,
  get target(): StageStep {
    return stageStep439;
  },
  get next(): StageStep | null {
    return stageStep442;
  },
};
const stageStep442: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep443;
  },
};
const stageStep443: StageStep = {
  kind: 'spawn',
  descriptor: 16,
  get next(): StageStep | null {
    return stageStep444;
  },
};
const stageStep444: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 16,
  get target(): StageStep {
    return stageStep444;
  },
  get next(): StageStep | null {
    return stageStep445;
  },
};
const stageStep445: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep446;
  },
};
const stageStep446: StageStep = {
  kind: 'spawn',
  descriptor: 20,
  get next(): StageStep | null {
    return stageStep447;
  },
};
const stageStep447: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep448;
  },
};
const stageStep448: StageStep = {
  kind: 'absoluteProgressWait',
  threshold: 99,
  get next(): StageStep | null {
    return stageStep449;
  },
};
const stageStep449: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep450;
  },
};
const stageStep450: StageStep = {
  kind: 'spawn',
  descriptor: 16,
  get next(): StageStep | null {
    return stageStep451;
  },
};
const stageStep451: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 172,
  get target(): StageStep {
    return stageStep450;
  },
  get next(): StageStep | null {
    return stageStep452;
  },
};
const stageStep452: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 1,
  get next(): StageStep | null {
    return stageStep453;
  },
};
const stageStep453: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep454;
  },
};
const stageStep454: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep455;
  },
};
const stageStep455: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep456;
  },
};
const stageStep456: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep457;
  },
};
const stageStep457: StageStep = {
  kind: 'spawn',
  descriptor: 2,
  get next(): StageStep | null {
    return stageStep458;
  },
};
const stageStep458: StageStep = {
  kind: 'branchWhileEntitiesRemain',
  descriptor: 2,
  get target(): StageStep {
    return stageStep458;
  },
  get next(): StageStep | null {
    return stageStep459;
  },
};
const stageStep459: StageStep = {
  kind: 'setStageStreamMarker',
  marker: 0,
  get next(): StageStep | null {
    return stageStep460;
  },
};
const stageStep460: StageStep = {
  kind: 'triggerEntityKind',
  descriptor: 255,
  get next(): StageStep | null {
    return stageStep461;
  },
};
const stageStep461: StageStep = {
  kind: 'incrementDifficulty',
  get next(): StageStep | null {
    return stageStep462;
  },
};
const stageStep462: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep463;
  },
};
const stageStep463: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep464;
  },
};
const stageStep464: StageStep = {
  kind: 'spawn',
  descriptor: 5,
  get next(): StageStep | null {
    return stageStep465;
  },
};
const stageStep465: StageStep = {
  kind: 'spawn',
  descriptor: 16,
  get next(): StageStep | null {
    return stageStep466;
  },
};
const stageStep466: StageStep = {
  kind: 'absoluteProgressBranch',
  threshold: 218,
  get target(): StageStep {
    return stageStep465;
  },
  get next(): StageStep | null {
    return stageStep467;
  },
};
const stageStep467: StageStep = {
  kind: 'spawn',
  descriptor: 2,
  get next(): StageStep | null {
    return stageStep468;
  },
};
const stageStep468: StageStep = {
  kind: 'spawn',
  descriptor: 14,
  get next(): StageStep | null {
    return stageStep469;
  },
};
const stageStep469: StageStep = {
  kind: 'setSpawnPosition',
  position: 9,
  get next(): StageStep | null {
    return stageStep470;
  },
};
const stageStep470: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep471;
  },
};
const stageStep471: StageStep = {
  kind: 'setSpawnPosition',
  position: 5,
  get next(): StageStep | null {
    return stageStep472;
  },
};
const stageStep472: StageStep = {
  kind: 'spawn',
  descriptor: 1,
  get next(): StageStep | null {
    return stageStep473;
  },
};
const stageStep473: StageStep = {
  kind: 'spawn',
  descriptor: 16,
  get next(): StageStep | null {
    return stageStep474;
  },
};
const stageStep474: StageStep = {
  kind: 'spawn',
  descriptor: 16,
  get next(): StageStep | null {
    return stageStep475;
  },
};
const stageStep475: StageStep = {
  kind: 'finishSpawnStream',
  get next(): StageStep | null {
    return null;
  },
};
export const STAGE_SCRIPTS: readonly (StageStep | null)[] = [
  null,
  stageStep0,
  stageStep33,
  stageStep88,
  stageStep157,
  stageStep225,
  stageStep266,
  stageStep292,
  stageStep322,
  stageStep370,
  stageStep432,
];
export const STAGE_DIFFICULTY_STARTS: readonly (readonly (StageStep | null)[])[] = [
  [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ],
  [
    stageStep1,
    stageStep20,
    stageStep1,
    stageStep35,
    stageStep1,
    null,
    stageStep56,
    stageStep1,
    stageStep29,
    null,
    stageStep1,
    null,
    null,
    stageStep1,
    null,
    stageStep1,
    stageStep18,
    stageStep1,
    stageStep22,
    null,
    stageStep1,
    stageStep29,
    null,
    stageStep1,
    null,
    stageStep33,
  ],
  [
    stageStep34,
    stageStep65,
    stageStep34,
    null,
    stageStep86,
    stageStep34,
    stageStep60,
    null,
    stageStep34,
    null,
    null,
    stageStep34,
    stageStep46,
    stageStep34,
    stageStep51,
    stageStep34,
    null,
    stageStep71,
    stageStep34,
    stageStep60,
    stageStep81,
    stageStep34,
    stageStep49,
    null,
  ],
  [
    stageStep89,
    stageStep117,
    stageStep145,
    stageStep89,
    stageStep116,
    stageStep143,
    stageStep89,
    null,
    null,
    stageStep89,
    stageStep103,
    stageStep89,
    stageStep108,
    stageStep89,
    stageStep111,
    stageStep129,
    stageStep89,
    stageStep116,
    stageStep140,
    stageStep89,
    stageStep106,
    null,
  ],
  [
    stageStep158,
    stageStep186,
    stageStep211,
    stageStep158,
    stageStep178,
    stageStep195,
    stageStep158,
    stageStep172,
    stageStep158,
    null,
    stageStep158,
    stageStep181,
    stageStep198,
    stageStep158,
    stageStep186,
    stageStep208,
    stageStep158,
    null,
    stageStep190,
  ],
  [
    stageStep226,
    stageStep243,
    stageStep259,
    stageStep226,
    stageStep238,
    stageStep226,
    stageStep242,
    stageStep226,
    null,
    stageStep262,
    stageStep226,
    null,
    null,
    stageStep226,
    stageStep240,
    null,
  ],
  [
    stageStep267,
    stageStep280,
    stageStep267,
    null,
    stageStep267,
    stageStep288,
    stageStep305,
    stageStep267,
    stageStep294,
    stageStep315,
    stageStep267,
    null,
    stageStep299,
  ],
  [
    stageStep293,
    stageStep309,
    stageStep293,
    stageStep313,
    stageStep332,
    stageStep293,
    null,
    null,
    stageStep293,
    stageStep307,
    null,
  ],
  [
    stageStep323,
    stageStep343,
    stageStep358,
    stageStep323,
    stageStep348,
    stageStep368,
    stageStep323,
    stageStep339,
    null,
  ],
  [stageStep371, stageStep398, stageStep418, stageStep371, stageStep388, null],
  [stageStep433, stageStep448, stageStep462],
];
export const STAGE_STEPS: readonly StageStep[] = [
  stageStep0,
  stageStep1,
  stageStep2,
  stageStep3,
  stageStep4,
  stageStep5,
  stageStep6,
  stageStep7,
  stageStep8,
  stageStep9,
  stageStep10,
  stageStep11,
  stageStep12,
  stageStep13,
  stageStep14,
  stageStep15,
  stageStep16,
  stageStep17,
  stageStep18,
  stageStep19,
  stageStep20,
  stageStep21,
  stageStep22,
  stageStep23,
  stageStep24,
  stageStep25,
  stageStep26,
  stageStep27,
  stageStep28,
  stageStep29,
  stageStep30,
  stageStep31,
  stageStep32,
  stageStep33,
  stageStep34,
  stageStep35,
  stageStep36,
  stageStep37,
  stageStep38,
  stageStep39,
  stageStep40,
  stageStep41,
  stageStep42,
  stageStep43,
  stageStep44,
  stageStep45,
  stageStep46,
  stageStep47,
  stageStep48,
  stageStep49,
  stageStep50,
  stageStep51,
  stageStep52,
  stageStep53,
  stageStep54,
  stageStep55,
  stageStep56,
  stageStep57,
  stageStep58,
  stageStep59,
  stageStep60,
  stageStep61,
  stageStep62,
  stageStep63,
  stageStep64,
  stageStep65,
  stageStep66,
  stageStep67,
  stageStep68,
  stageStep69,
  stageStep70,
  stageStep71,
  stageStep72,
  stageStep73,
  stageStep74,
  stageStep75,
  stageStep76,
  stageStep77,
  stageStep78,
  stageStep79,
  stageStep80,
  stageStep81,
  stageStep82,
  stageStep83,
  stageStep84,
  stageStep85,
  stageStep86,
  stageStep87,
  stageStep88,
  stageStep89,
  stageStep90,
  stageStep91,
  stageStep92,
  stageStep93,
  stageStep94,
  stageStep95,
  stageStep96,
  stageStep97,
  stageStep98,
  stageStep99,
  stageStep100,
  stageStep101,
  stageStep102,
  stageStep103,
  stageStep104,
  stageStep105,
  stageStep106,
  stageStep107,
  stageStep108,
  stageStep109,
  stageStep110,
  stageStep111,
  stageStep112,
  stageStep113,
  stageStep114,
  stageStep115,
  stageStep116,
  stageStep117,
  stageStep118,
  stageStep119,
  stageStep120,
  stageStep121,
  stageStep122,
  stageStep123,
  stageStep124,
  stageStep125,
  stageStep126,
  stageStep127,
  stageStep128,
  stageStep129,
  stageStep130,
  stageStep131,
  stageStep132,
  stageStep133,
  stageStep134,
  stageStep135,
  stageStep136,
  stageStep137,
  stageStep138,
  stageStep139,
  stageStep140,
  stageStep141,
  stageStep142,
  stageStep143,
  stageStep144,
  stageStep145,
  stageStep146,
  stageStep147,
  stageStep148,
  stageStep149,
  stageStep150,
  stageStep151,
  stageStep152,
  stageStep153,
  stageStep154,
  stageStep155,
  stageStep156,
  stageStep157,
  stageStep158,
  stageStep159,
  stageStep160,
  stageStep161,
  stageStep162,
  stageStep163,
  stageStep164,
  stageStep165,
  stageStep166,
  stageStep167,
  stageStep168,
  stageStep169,
  stageStep170,
  stageStep171,
  stageStep172,
  stageStep173,
  stageStep174,
  stageStep175,
  stageStep176,
  stageStep177,
  stageStep178,
  stageStep179,
  stageStep180,
  stageStep181,
  stageStep182,
  stageStep183,
  stageStep184,
  stageStep185,
  stageStep186,
  stageStep187,
  stageStep188,
  stageStep189,
  stageStep190,
  stageStep191,
  stageStep192,
  stageStep193,
  stageStep194,
  stageStep195,
  stageStep196,
  stageStep197,
  stageStep198,
  stageStep199,
  stageStep200,
  stageStep201,
  stageStep202,
  stageStep203,
  stageStep204,
  stageStep205,
  stageStep206,
  stageStep207,
  stageStep208,
  stageStep209,
  stageStep210,
  stageStep211,
  stageStep212,
  stageStep213,
  stageStep214,
  stageStep215,
  stageStep216,
  stageStep217,
  stageStep218,
  stageStep219,
  stageStep220,
  stageStep221,
  stageStep222,
  stageStep223,
  stageStep224,
  stageStep225,
  stageStep226,
  stageStep227,
  stageStep228,
  stageStep229,
  stageStep230,
  stageStep231,
  stageStep232,
  stageStep233,
  stageStep234,
  stageStep235,
  stageStep236,
  stageStep237,
  stageStep238,
  stageStep239,
  stageStep240,
  stageStep241,
  stageStep242,
  stageStep243,
  stageStep244,
  stageStep245,
  stageStep246,
  stageStep247,
  stageStep248,
  stageStep249,
  stageStep250,
  stageStep251,
  stageStep252,
  stageStep253,
  stageStep254,
  stageStep255,
  stageStep256,
  stageStep257,
  stageStep258,
  stageStep259,
  stageStep260,
  stageStep261,
  stageStep262,
  stageStep263,
  stageStep264,
  stageStep265,
  stageStep266,
  stageStep267,
  stageStep268,
  stageStep269,
  stageStep270,
  stageStep271,
  stageStep272,
  stageStep273,
  stageStep274,
  stageStep275,
  stageStep276,
  stageStep277,
  stageStep278,
  stageStep279,
  stageStep280,
  stageStep281,
  stageStep282,
  stageStep283,
  stageStep284,
  stageStep285,
  stageStep286,
  stageStep287,
  stageStep288,
  stageStep289,
  stageStep290,
  stageStep291,
  stageStep292,
  stageStep293,
  stageStep294,
  stageStep295,
  stageStep296,
  stageStep297,
  stageStep298,
  stageStep299,
  stageStep300,
  stageStep301,
  stageStep302,
  stageStep303,
  stageStep304,
  stageStep305,
  stageStep306,
  stageStep307,
  stageStep308,
  stageStep309,
  stageStep310,
  stageStep311,
  stageStep312,
  stageStep313,
  stageStep314,
  stageStep315,
  stageStep316,
  stageStep317,
  stageStep318,
  stageStep319,
  stageStep320,
  stageStep321,
  stageStep322,
  stageStep323,
  stageStep324,
  stageStep325,
  stageStep326,
  stageStep327,
  stageStep328,
  stageStep329,
  stageStep330,
  stageStep331,
  stageStep332,
  stageStep333,
  stageStep334,
  stageStep335,
  stageStep336,
  stageStep337,
  stageStep338,
  stageStep339,
  stageStep340,
  stageStep341,
  stageStep342,
  stageStep343,
  stageStep344,
  stageStep345,
  stageStep346,
  stageStep347,
  stageStep348,
  stageStep349,
  stageStep350,
  stageStep351,
  stageStep352,
  stageStep353,
  stageStep354,
  stageStep355,
  stageStep356,
  stageStep357,
  stageStep358,
  stageStep359,
  stageStep360,
  stageStep361,
  stageStep362,
  stageStep363,
  stageStep364,
  stageStep365,
  stageStep366,
  stageStep367,
  stageStep368,
  stageStep369,
  stageStep370,
  stageStep371,
  stageStep372,
  stageStep373,
  stageStep374,
  stageStep375,
  stageStep376,
  stageStep377,
  stageStep378,
  stageStep379,
  stageStep380,
  stageStep381,
  stageStep382,
  stageStep383,
  stageStep384,
  stageStep385,
  stageStep386,
  stageStep387,
  stageStep388,
  stageStep389,
  stageStep390,
  stageStep391,
  stageStep392,
  stageStep393,
  stageStep394,
  stageStep395,
  stageStep396,
  stageStep397,
  stageStep398,
  stageStep399,
  stageStep400,
  stageStep401,
  stageStep402,
  stageStep403,
  stageStep404,
  stageStep405,
  stageStep406,
  stageStep407,
  stageStep408,
  stageStep409,
  stageStep410,
  stageStep411,
  stageStep412,
  stageStep413,
  stageStep414,
  stageStep415,
  stageStep416,
  stageStep417,
  stageStep418,
  stageStep419,
  stageStep420,
  stageStep421,
  stageStep422,
  stageStep423,
  stageStep424,
  stageStep425,
  stageStep426,
  stageStep427,
  stageStep428,
  stageStep429,
  stageStep430,
  stageStep431,
  stageStep432,
  stageStep433,
  stageStep434,
  stageStep435,
  stageStep436,
  stageStep437,
  stageStep438,
  stageStep439,
  stageStep440,
  stageStep441,
  stageStep442,
  stageStep443,
  stageStep444,
  stageStep445,
  stageStep446,
  stageStep447,
  stageStep448,
  stageStep449,
  stageStep450,
  stageStep451,
  stageStep452,
  stageStep453,
  stageStep454,
  stageStep455,
  stageStep456,
  stageStep457,
  stageStep458,
  stageStep459,
  stageStep460,
  stageStep461,
  stageStep462,
  stageStep463,
  stageStep464,
  stageStep465,
  stageStep466,
  stageStep467,
  stageStep468,
  stageStep469,
  stageStep470,
  stageStep471,
  stageStep472,
  stageStep473,
  stageStep474,
  stageStep475,
];
