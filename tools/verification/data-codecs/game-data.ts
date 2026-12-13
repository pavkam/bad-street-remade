/** Serialize typed definitions only for original-format script and alias consumers. */
import { DIFFICULTY_TIME_PENALTIES, STAGES } from '../data/stages.js';
import {
  ASSET_VARIANTS,
  ENTITY_DESCRIPTORS,
  ENTITY_ROLES,
  FRAME_GEOMETRY,
  INTERACTIONS,
  UNINITIALIZED_FRAME_ANCHOR,
} from '../data/entities.js';
import { DEMO_INPUTS, KEY_MAPPINGS } from '../data/input.js';
import { INSTRUMENTS } from '../data/instruments.js';
import { TABLES } from '../data/tables.js';
import { encodeGameScripts } from './game-scripts.js';
import { encodeMusicData } from './game-music.js';
import { encodeBackgroundData } from './game-backgrounds.js';
import { OriginalAssetImage } from './original-image.js';

export function createGameDataImage(): OriginalAssetImage {
  const image = new OriginalAssetImage();

  encodeGameScripts(image);
  encodeMusicData(image);
  encodeBackgroundData(image);
  image.writeByte(0x3fac, UNINITIALIZED_FRAME_ANCHOR);

  for (const [index, record] of STAGES.entries()) {
    image.writeByte(3097 + index, record.nextVariant);
    image.writeByte(1936 + index, record.timeTens);
    image.writeByte(1947 + index, record.timeOnes);
    image.writeByte(4137 + index, record.backgroundColor);
    image.writeByte(4147 + index, record.foregroundColorA);
    image.writeByte(4157 + index, record.foregroundColorB);
    image.writeByte(4167 + index, record.backdrop);
    image.writeByte(4947 + index, record.spawnDifficultyBase);
  }

  for (const [index, record] of ASSET_VARIANTS.entries()) {
    image.writeByte(10820 + index, record.storageMask);
    image.writeByte(10937 + index, record.firstCell);
    image.writeByte(10947 + index, record.rows);
    image.writeByte(10957 + index, record.columns);
    image.writeByte(10967 + index, record.cellStride);
    image.writeByte(10977 + index, record.width);
    image.writeByte(14000 + index, record.heightLane);
    image.writeByte(18182 + index, record.spawnLane);
    image.writeByte(18172 + index, record.linkedAnchorWidth);
  }

  for (const [index, record] of ENTITY_ROLES.entries()) {
    image.writeByte(15417 + index, record.assetVariant);
    image.writeByte(15437 + index, record.defaultAction);
    image.writeByte(15457 + index, record.firstFrame);
  }

  for (const [index, record] of FRAME_GEOMETRY.entries()) {
    image.writeByte(16045 + index, record.anchor);
    image.writeByte(30864 + index, record.bearing);
    image.writeByte(31006 + index, record.width);
    image.writeByte(31148 + index, record.top);
    image.writeByte(31290 + index, record.bottom);
  }

  for (const [index, record] of INTERACTIONS.entries()) {
    image.writeByte(16187 + index, record.height);
    image.writeByte(17447 + index, record.action);
  }

  for (const [index, record] of STAGES.entries()) {
    image.writeWord(0x1378 + index * 2, record.spawnStream);
  }

  for (const [index, record] of ENTITY_ROLES.entries()) {
    image.writeByte(0x379d + index, record.tileBank);
    image.writeByte(0x37b1 + index, record.tileBank >>> 8);
  }

  for (const [index, record] of ENTITY_DESCRIPTORS.entries()) {
    image.writeByte(0x3be1 + index * 4, record.role | ((record.health - 3) << 5));
    image.writeByte(0x3be2 + index * 4, record.actionSet);
    image.writeByte(0x3be3 + index * 4, record.baseCommand);
    image.writeByte(0x3be4 + index * 4, record.startingX);
  }

  for (const [index, record] of FRAME_GEOMETRY.entries()) {
    image.writeByte(0x3c75 + index * 2, record.collisionNear);
    image.writeByte(0x3c76 + index * 2, record.collisionFar);
    image.writeByte(0x3d91 + index * 2, record.collisionTop);
    image.writeByte(0x3d92 + index * 2, record.collisionBottom);
  }

  for (const [index, record] of INTERACTIONS.entries()) {
    image.writeByte(0x3f58 + index * 2, record.near);
    image.writeByte(0x3f59 + index * 2, record.far);
  }

  for (const [index, record] of KEY_MAPPINGS.entries()) {
    image.writeByte(0x8fbc + index * 2, record.scan);
    image.writeByte(0x8fbd + index * 2, record.mask);
  }

  for (const [index, record] of DEMO_INPUTS.entries()) {
    image.writeByte(0x4152 + index, record.controls);
    image.writeByte(0x4162 + index, record.duration);
  }

  for (const [index, record] of INSTRUMENTS.entries()) {
    image.writeWord(0x74bf + index * 2, index * 21);
    image.writeByte(0x718c + index * 21 + 0, record.gate);
    image.writeByte(0x718c + index * 21 + 1, record.envelopeAttack);
    image.writeByte(0x718c + index * 21 + 2, record.envelopeDecay);
    image.writeByte(0x718c + index * 21 + 3, record.envelopePhase);
    image.writeByte(0x718c + index * 21 + 4, record.instrumentParameter4);
    image.writeByte(0x718c + index * 21 + 5, record.instrumentParameter5);
    image.writeByte(0x718c + index * 21 + 6, record.volume);
    image.writeByte(0x718c + index * 21 + 7, record.noise);
    image.writeByte(0x718c + index * 21 + 8, record.glideEnabled);
    image.writeByte(0x718c + index * 21 + 9, record.glideStep);
    image.writeByte(0x718c + index * 21 + 10, record.octaveOffset);
    image.writeByte(0x718c + index * 21 + 11, record.vibratoEnabled);
    image.writeByte(0x718c + index * 21 + 12, record.vibratoGated);
    image.writeByte(0x718c + index * 21 + 13, record.vibratoStep);
    image.writeByte(0x718c + index * 21 + 14, record.vibratoPeriod);
    image.writeByte(0x718c + index * 21 + 15, record.modulation);
    image.writeByte(0x718c + index * 21 + 16, record.masterVolume);
    image.writeByte(0x718c + index * 21 + 17, record.noiseControl);
    image.writeByte(0x718c + index * 21 + 18, record.envelopeReset);
    image.writeByte(0x718c + index * 21 + 19, record.modulationParameterA);
    image.writeByte(0x718c + index * 21 + 20, record.modulationParameterB);
  }

  for (const [index, value] of DIFFICULTY_TIME_PENALTIES.entries()) {
    image.writeByte(0x7a6 + index, value);
  }

  for (const [index, value] of TABLES.hudPlayerDestinations.entries()) {
    image.writeByte(2068 + index, value);
  }

  for (const [index, value] of TABLES.scoreDestinations.entries()) {
    image.writeByte(2322 + index, value);
  }

  for (const [index, value] of TABLES.opponentDestinations.entries()) {
    image.writeByte(2559 + index, value);
  }

  for (const [index, value] of TABLES.stagePanelDestinations.entries()) {
    image.writeByte(3161 + index, value);
  }

  for (let index = 0; index < TABLES.menuText.length; index++) {
    image.writeByte(3864 + index, TABLES.menuText.charCodeAt(index));
  }

  for (const [index, value] of TABLES.spawnDifficultySkips.entries()) {
    image.writeByte(4958 + index, value);
  }

  for (let index = 0; index < TABLES.hudTemplate.length; index++) {
    image.writeByte(5946 + index, TABLES.hudTemplate.charCodeAt(index));
  }

  for (let index = 0; index < TABLES.introTileText.length; index++) {
    image.writeByte(6242 + index, TABLES.introTileText.charCodeAt(index));
  }

  for (const [index, value] of TABLES.backgroundRowHigh.entries()) {
    image.writeByte(8242 + index, value);
  }

  for (const [index, value] of TABLES.backgroundRowLow.entries()) {
    image.writeByte(8267 + index, value);
  }

  for (const [index, value] of TABLES.backgroundDirectories.entries()) {
    image.writeWord(8292 + index * 2, value);
  }

  for (const [index, value] of TABLES.backgroundDifficultyOffsets.entries()) {
    image.writeByte(8302 + index, value);
  }

  for (let index = 0; index < TABLES.highScoreLabels.length; index++) {
    image.writeByte(9547 + index, TABLES.highScoreLabels.charCodeAt(index));
  }

  for (const [index, value] of TABLES.heightLaneOffsets.entries()) {
    image.writeByte(10699 + index, value);
  }

  for (const [row, values] of TABLES.assetActionChannels.entries()) {
    for (const [column, value] of values.entries()) {
      image.writeByte(10703 + row * 4 + column, value);
    }
  }

  for (const [index, value] of TABLES.assetFallbackVariants.entries()) {
    image.writeByte(10828 + index, value);
  }

  for (const [index, value] of TABLES.assetConflictMasks.entries()) {
    image.writeByte(10838 + index, value);
  }

  for (const [index, value] of TABLES.assetColumnOffsets.entries()) {
    image.writeByte(10933 + index, value);
  }

  for (const [index, value] of TABLES.frameCellOffsets.entries()) {
    image.writeByte(10987 + index, value);
  }

  for (const [index, value] of TABLES.frameBorderMasks.entries()) {
    image.writeByte(11150 + index, value);
  }

  for (const [index, value] of TABLES.actionSetDirectory.entries()) {
    image.writeWord(16945 + index * 2, value);
  }

  for (const [index, value] of TABLES.actionCommandTables.entries()) {
    image.writeByte(16979 + index, value);
  }

  for (const [index, value] of TABLES.variantAnchorWidths.entries()) {
    image.writeByte(18172 + index, value);
  }

  for (const [index, value] of TABLES.facingRelativeOffsets.entries()) {
    image.writeByte(19157 + index, value);
  }

  for (const [index, value] of TABLES.actionDirectory.entries()) {
    image.writeWord(20304 + index * 2, value);
  }

  for (const [index, value] of TABLES.interactionCallbackOperands.entries()) {
    image.writeByte(21705 + index, value);
  }

  for (const [index, value] of TABLES.verticalMotionSteps.entries()) {
    image.writeByte(23181 + index, value);
  }

  for (const [index, value] of TABLES.rewardOperands.entries()) {
    image.writeByte(23773 + index, value);
  }

  for (const [index, value] of TABLES.variantTimers.entries()) {
    image.writeByte(24857 + index, value);
  }

  for (const [index, value] of TABLES.modulationClearMasks.entries()) {
    image.writeByte(25740 + index, value);
  }

  for (const [index, value] of TABLES.modulationSetMasks.entries()) {
    image.writeByte(25748 + index, value);
  }

  for (const [index, value] of TABLES.notePitches.entries()) {
    image.writeByte(25756 + index, value);
  }

  for (const [index, value] of TABLES.noteDurations.entries()) {
    image.writeByte(25769 + index, value);
  }

  for (const [index, value] of TABLES.variantFrameBottoms.entries()) {
    image.writeByte(32644 + index, value);
  }

  for (const [index, value] of TABLES.renderRegionMasks.entries()) {
    image.writeByte(34145 + index, value);
  }

  for (const [index, value] of TABLES.speakerVoiceSources.entries()) {
    image.writeByte(36222 + index, value);
  }

  for (const [index, value] of TABLES.speakerVolumeDelays.entries()) {
    image.writeByte(36225 + index, value);
  }

  for (const [index, value] of TABLES.spanEdgeMasks.entries()) {
    image.writeByte(38633 + index, value);
  }

  for (const [index, value] of TABLES.egaSpriteColors.entries()) {
    image.writeByte(38641 + index, value);
  }

  for (const [index, value] of TABLES.cgaSpanPatterns.entries()) {
    image.writeByte(38657 + index, value);
  }

  for (const [index, value] of TABLES.cgaColorLookup.entries()) {
    image.writeByte(39567 + index, value);
  }

  for (const [index, value] of TABLES.cgaPixelLookup.entries()) {
    image.writeByte(39759 + index, value);
  }

  return image;
}
