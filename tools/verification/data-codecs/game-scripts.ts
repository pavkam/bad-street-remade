import {
  ACTION_INSTRUCTIONS,
  type ActionInstruction,
  STAGE_INSTRUCTIONS,
  type StageInstruction,
} from '../data/scripts.js';
import type { OriginalAssetImage } from './original-image.js';

/** Compatibility serialization preserves byte cursor wrap and overlapping data labels. */
export function encodeGameScripts(image: OriginalAssetImage): void {
  const actions: readonly ActionInstruction[] = ACTION_INSTRUCTIONS;
  const stages: readonly StageInstruction[] = STAGE_INSTRUCTIONS;

  for (const instruction of actions) {
    let cursor: number = instruction.address;
    const emit = (value: number): void => {
      image.writeByte(cursor++, value);
    };

    const prefix = 'motion' in instruction ? 128 : 0;
    // A motion prefix inserts its operand immediately after the opcode.
    const emitOpcode = (opcode: number): void => {
      emit(opcode | prefix);

      if ('motion' in instruction) {
        emit(instruction.motion);
      }
    };

    switch (instruction.kind) {
      case 'frame':
        emitOpcode(instruction.frame);
        emit(((instruction.duration & 3) << 6) | instruction.verticalDisplacement);
        break;
      case 'selectSoundPriority':
        emitOpcode(97);
        emit(instruction.selection);
        break;
      case 'randomBranch':
        emitOpcode(98);
        emit(instruction.threshold);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'installCallbackB':
        emitOpcode(99);
        emit(instruction.callback);
        emit(instruction.callback >>> 8);
        emit(instruction.replacement);
        emit(instruction.replacement >>> 8);
        break;
      case 'adjustLinkedGeometry':
        emitOpcode(100);
        break;
      case 'addBcdScore':
        emitOpcode(101);
        emit(instruction.scoreLow);
        emit(instruction.scoreMiddle);
        break;
      case 'subtractHealth':
        emitOpcode(102);
        emit(instruction.damage);
        break;
      case 'removeEntity':
        emitOpcode(103);
        break;
      case 'replaceAssetOrBranch':
        emitOpcode(104);
        emit(instruction.variant);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'restoreInterruptedScript':
        emitOpcode(105);
        break;
      case 'callScriptSingleReturn':
        emitOpcode(106);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'returnScriptSingleReturn':
        emitOpcode(107);
        break;
      case 'installCallbackA':
        emitOpcode(108);
        emit(instruction.callback);
        emit(instruction.callback >>> 8);
        emit(instruction.replacement);
        emit(instruction.replacement >>> 8);
        break;
      case 'disableCallbackBank':
        emitOpcode(109);
        emit(instruction.bank);
        break;
      case 'branchOnSavedCallbackDecision':
        emitOpcode(110);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'callCallbackAndBranch':
        emitOpcode(111);
        emit(instruction.callback);
        emit(instruction.callback >>> 8);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'callCallback':
        emitOpcode(112);
        emit(instruction.callback);
        emit(instruction.callback >>> 8);
        break;
      case 'clearLinkState':
        emitOpcode(113);
        break;
      case 'branchOnLinkedState':
        emitOpcode(114);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'broadcastLinkCommand':
        emitOpcode(115);
        emit(instruction.command);
        break;
      case 'setActionMode':
        emitOpcode(116);
        emit(instruction.mode);
        break;
      case 'spawnLinkedEntity':
        emitOpcode(117);
        emit(instruction.descriptor);
        emit(instruction.variant);
        emit(instruction.horizontal);
        emit(instruction.vertical);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'linkSelectedEntity':
        emitOpcode(118);
        emit(instruction.descriptor);
        emit(instruction.anchorDelta);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'branchIfCommandEqual':
        emitOpcode(119);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'addFacingRelativeHorizontalDelta':
        emitOpcode(120);
        emit(instruction.delta);
        break;
      case 'setFacingMode':
        emitOpcode(121);
        emit(instruction.facing);
        break;
      case 'countedBranchWhileCommandEqual':
        emitOpcode(122);
        emit(instruction.count);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'countedBranch':
        emitOpcode(123);
        emit(instruction.count);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'jumpScript':
        emitOpcode(124);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'continueIfCommandEqual':
        emitOpcode(125);
        break;
      case 'branchIfFire':
        emitOpcode(126);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'refreshCommandAction':
        emitOpcode(127);
        break;
    }
  }

  for (const instruction of stages) {
    let cursor: number = instruction.address;
    const emit = (value: number): void => {
      image.writeByte(cursor++, value);
    };

    switch (instruction.kind) {
      case 'spawn':
        emit(instruction.descriptor);
        break;
      case 'incrementDifficulty':
        emit(243);
        break;
      case 'setSpawnPosition':
        emit(244);
        emit(instruction.position);
        break;
      case 'snapshotProgress':
        emit(245);
        break;
      case 'relativeProgressBranch':
        emit(246);
        emit(instruction.threshold);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'relativeProgressWait':
        emit(247);
        emit(instruction.threshold);
        break;
      case 'returnSavedStageStream':
        emit(248);
        break;
      case 'callStageStream':
        emit(249);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'absoluteProgressBranch':
        emit(250);
        emit(instruction.threshold);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'absoluteProgressWait':
        emit(251);
        emit(instruction.threshold);
        break;
      case 'triggerEntityKind':
        emit(252);
        emit(instruction.descriptor);
        break;
      case 'branchWhileEntitiesRemain':
        emit(253);
        emit(instruction.descriptor);
        emit(instruction.target);
        emit(instruction.target >>> 8);
        break;
      case 'setStageStreamMarker':
        emit(254);
        emit(instruction.marker);
        break;
      case 'finishSpawnStream':
        emit(255);
        break;
    }
  }
}
