import type { GameDefinitions } from '../data/definitions.js';
import type { OriginalAssetImage } from './original-image.js';

/** Verification/import boundary. Oversized tables retain original out-of-range probe behavior. */
export function decodeOriginalDefinitions(image: OriginalAssetImage): GameDefinitions {
  const byte = (address: number): number => image.readByte(address);
  const word = (address: number): number => image.readWord(address);

  return {
    stages: Array.from({ length: 256 }, (_, index) => ({
      nextVariant: byte(0xc19 + index),
      timeTens: byte(0x790 + index),
      timeOnes: byte(0x79b + index),
      backgroundColor: byte(0x1029 + index),
      foregroundColorA: byte(0x1033 + index),
      foregroundColorB: byte(0x103d + index),
      backdrop: byte(0x1047 + index),
      spawnDifficultyBase: byte(0x1353 + index),
      spawnStream: word(0x1378 + index * 2),
    })),
    variants: Array.from({ length: 256 }, (_, index) => ({
      storageMask: byte(0x2a44 + index),
      firstCell: byte(0x2ab9 + index),
      rows: byte(0x2ac3 + index),
      columns: byte(0x2acd + index),
      cellStride: byte(0x2ad7 + index),
      width: byte(0x2ae1 + index),
      heightLane: byte(0x36b0 + index),
      spawnLane: byte(0x4706 + index),
      linkedAnchorWidth: byte(0x46fc + index),
    })),
    roles: Array.from({ length: 256 }, (_, index) => ({
      assetVariant: byte(0x3c39 + index),
      defaultAction: byte(0x3c4d + index),
      firstFrame: byte(0x3c61 + index),
      tileBank: byte(0x379d + index) | (byte(0x37b1 + index) << 8),
    })),
    descriptors: Array.from({ length: 64 }, (_, index) => {
      const address = 0x3be1 + index * 4;

      return {
        role: byte(address) & 31,
        health: 3 + (byte(address) >>> 5),
        actionSet: byte(address + 1),
        baseCommand: byte(address + 2),
        startingX: byte(address + 3),
      };
    }),
    frames: Array.from({ length: 256 }, (_, index) => ({
      anchor: byte(0x3ead + index),
      collisionNear: byte(0x3c75 + index * 2),
      collisionFar: byte(0x3c76 + index * 2),
      collisionTop: byte(0x3d91 + index * 2),
      collisionBottom: byte(0x3d92 + index * 2),
      bearing: byte(0x7890 + index),
      width: byte(0x791e + index),
      top: byte(0x79ac + index),
      bottom: byte(0x7a3a + index),
    })),
    interactions: Array.from({ length: 256 }, (_, index) => ({
      height: byte(0x3f3b + index),
      near: byte(0x3f58 + index * 2),
      far: byte(0x3f59 + index * 2),
      action: byte(0x4427 + index),
    })),
    keys: Array.from({ length: 6 }, (_, index) => ({
      scan: byte(0x8fbc + index * 2),
      mask: byte(0x8fbd + index * 2),
    })),
    demoInputs: Array.from({ length: 16 }, (_, index) => ({
      controls: byte(0x4152 + index),
      duration: byte(0x4162 + index),
    })),
    instruments: Array.from({ length: 128 }, (_, index) => {
      const address = (word(0x74bf + ((index * 2) & 255)) + 0x718c) & 65535;

      return {
        gate: byte(address),
        envelopeAttack: byte(address + 1),
        envelopeDecay: byte(address + 2),
        envelopePhase: byte(address + 3),
        instrumentParameter4: byte(address + 4),
        instrumentParameter5: byte(address + 5),
        volume: byte(address + 6),
        noise: byte(address + 7),
        glideEnabled: byte(address + 8),
        glideStep: byte(address + 9),
        octaveOffset: byte(address + 10),
        vibratoEnabled: byte(address + 11),
        vibratoGated: byte(address + 12),
        vibratoStep: byte(address + 13),
        vibratoPeriod: byte(address + 14),
        modulation: byte(address + 15),
        masterVolume: byte(address + 16),
        noiseControl: byte(address + 17),
        envelopeReset: byte(address + 18),
        modulationParameterA: byte(address + 19),
        modulationParameterB: byte(address + 20),
      };
    }),
  };
}
