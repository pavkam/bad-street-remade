import { decodeActionMode, decodeCallbackStatus, decodeFacing } from '../game/game-rules.js';
import { requiredAt } from '../game/encoding.js';
import type { GameComponents } from '../game/components.js';
import type { OriginalAssetImage } from './original-image.js';

// Only the import/comparison codec retains the original period encoding.
const frequencyFromPeriod = (period: number): number =>
  period === 0 ? 0 : 1_193_181.6666666667 / period;
const periodFromFrequency = (frequency: number): number =>
  frequency === 0 ? 0 : Math.round(1_193_181.6666666667 / frequency);

/** Decode original encodings into owned component values. The bindings serialize original-format aliases at the boundary. */
export function decodeOriginalComponents(
  game: GameComponents,
  image: OriginalAssetImage,
  initialize = true,
): void {
  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).side = image.readByte(30784 + index);
    }

    image.bind(
      30784 + index,
      () => requiredAt(game.entities.items, index).side,
      (value) => {
        requiredAt(game.entities.items, index).side = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).role = image.readByte(30130 + index);
    }

    image.bind(
      30130 + index,
      () => requiredAt(game.entities.items, index).role,
      (value) => {
        requiredAt(game.entities.items, index).role = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).timeout = image.readByte(30779 + index);
    }

    image.bind(
      30779 + index,
      () => requiredAt(game.entities.items, index).timeout,
      (value) => {
        requiredAt(game.entities.items, index).timeout = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).timeoutTrigger = image.readByte(30734 + index);
    }

    image.bind(
      30734 + index,
      () => requiredAt(game.entities.items, index).timeoutTrigger,
      (value) => {
        requiredAt(game.entities.items, index).timeoutTrigger = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).health = image.readByte(30205 + index);
    }

    image.bind(
      30205 + index,
      () => requiredAt(game.entities.items, index).health,
      (value) => {
        requiredAt(game.entities.items, index).health = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).direction = image.readByte(30230 + index);
    }

    image.bind(
      30230 + index,
      () => requiredAt(game.entities.items, index).direction,
      (value) => {
        requiredAt(game.entities.items, index).direction = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).horizontalDelta = image.readByte(30225 + index);
    }

    image.bind(
      30225 + index,
      () => requiredAt(game.entities.items, index).horizontalDelta,
      (value) => {
        requiredAt(game.entities.items, index).horizontalDelta = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).actionMode = decodeActionMode(
        image.readByte(30235 + index),
      );
    }

    image.bind(
      30235 + index,
      () => requiredAt(game.entities.items, index).actionMode,
      (value) => {
        requiredAt(game.entities.items, index).actionMode = decodeActionMode(value);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).x =
        (requiredAt(game.entities.items, index).x & 65280) | (image.readByte(30140 + index) & 255);
    }

    image.bind(
      30140 + index,
      () => requiredAt(game.entities.items, index).x & 255,
      (value) => {
        requiredAt(game.entities.items, index).x =
          (requiredAt(game.entities.items, index).x & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).x =
        (requiredAt(game.entities.items, index).x & 255) |
        ((image.readByte(30145 + index) & 255) << 8);
    }

    image.bind(
      30145 + index,
      () => requiredAt(game.entities.items, index).x >>> 8,
      (value) => {
        requiredAt(game.entities.items, index).x =
          (requiredAt(game.entities.items, index).x & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).aiCommand = image.readByte(30175 + index);
    }

    image.bind(
      30175 + index,
      () => requiredAt(game.entities.items, index).aiCommand,
      (value) => {
        requiredAt(game.entities.items, index).aiCommand = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).y = image.readByte(30180 + index);
    }

    image.bind(
      30180 + index,
      () => requiredAt(game.entities.items, index).y,
      (value) => {
        requiredAt(game.entities.items, index).y = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).facing = decodeFacing(image.readByte(30185 + index));
    }

    image.bind(
      30185 + index,
      () => requiredAt(game.entities.items, index).facing,
      (value) => {
        requiredAt(game.entities.items, index).facing = decodeFacing(value);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).initialYOrYCopy = image.readByte(30200 + index);
    }

    image.bind(
      30200 + index,
      () => requiredAt(game.entities.items, index).initialYOrYCopy,
      (value) => {
        requiredAt(game.entities.items, index).initialYOrYCopy = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).assetVariant = image.readByte(30210 + index);
    }

    image.bind(
      30210 + index,
      () => requiredAt(game.entities.items, index).assetVariant,
      (value) => {
        requiredAt(game.entities.items, index).assetVariant = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).animationFrame = image.readByte(30215 + index);
    }

    image.bind(
      30215 + index,
      () => requiredAt(game.entities.items, index).animationFrame,
      (value) => {
        requiredAt(game.entities.items, index).animationFrame = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).previousCommand = image.readByte(30584 + index);
    }

    image.bind(
      30584 + index,
      () => requiredAt(game.entities.items, index).previousCommand,
      (value) => {
        requiredAt(game.entities.items, index).previousCommand = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).descriptorKind = image.readByte(30729 + index);
    }

    image.bind(
      30729 + index,
      () => requiredAt(game.entities.items, index).descriptorKind,
      (value) => {
        requiredAt(game.entities.items, index).descriptorKind = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).scriptCursor =
        (requiredAt(game.entities.items, index).scriptCursor & 65280) |
        (image.readByte(30554 + index) & 255);
    }

    image.bind(
      30554 + index,
      () => requiredAt(game.entities.items, index).scriptCursor & 255,
      (value) => {
        requiredAt(game.entities.items, index).scriptCursor =
          (requiredAt(game.entities.items, index).scriptCursor & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).scriptCursor =
        (requiredAt(game.entities.items, index).scriptCursor & 255) |
        ((image.readByte(30559 + index) & 255) << 8);
    }

    image.bind(
      30559 + index,
      () => requiredAt(game.entities.items, index).scriptCursor >>> 8,
      (value) => {
        requiredAt(game.entities.items, index).scriptCursor =
          (requiredAt(game.entities.items, index).scriptCursor & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).interruptedScript =
        (requiredAt(game.entities.items, index).interruptedScript & 65280) |
        (image.readByte(30704 + index) & 255);
    }

    image.bind(
      30704 + index,
      () => requiredAt(game.entities.items, index).interruptedScript & 255,
      (value) => {
        requiredAt(game.entities.items, index).interruptedScript =
          (requiredAt(game.entities.items, index).interruptedScript & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).returnScript =
        (requiredAt(game.entities.items, index).returnScript & 65280) |
        (image.readByte(30714 + index) & 255);
    }

    image.bind(
      30714 + index,
      () => requiredAt(game.entities.items, index).returnScript & 255,
      (value) => {
        requiredAt(game.entities.items, index).returnScript =
          (requiredAt(game.entities.items, index).returnScript & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).xFraction = image.readByte(30135 + index);
    }

    image.bind(
      30135 + index,
      () => requiredAt(game.entities.items, index).xFraction,
      (value) => {
        requiredAt(game.entities.items, index).xFraction = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).projectedX = image.readByte(30195 + index);
    }

    image.bind(
      30195 + index,
      () => requiredAt(game.entities.items, index).projectedX,
      (value) => {
        requiredAt(game.entities.items, index).projectedX = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).geometryFrame = image.readByte(30190 + index);
    }

    image.bind(
      30190 + index,
      () => requiredAt(game.entities.items, index).geometryFrame,
      (value) => {
        requiredAt(game.entities.items, index).geometryFrame = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).geometryFacing = decodeFacing(
        image.readByte(30789 + index),
      );
    }

    image.bind(
      30789 + index,
      () => requiredAt(game.entities.items, index).geometryFacing,
      (value) => {
        requiredAt(game.entities.items, index).geometryFacing = decodeFacing(value);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).renderedFrame = image.readByte(30694 + index);
    }

    image.bind(
      30694 + index,
      () => requiredAt(game.entities.items, index).renderedFrame,
      (value) => {
        requiredAt(game.entities.items, index).renderedFrame = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).pendingCommand = image.readByte(30170 + index);
    }

    image.bind(
      30170 + index,
      () => requiredAt(game.entities.items, index).pendingCommand,
      (value) => {
        requiredAt(game.entities.items, index).pendingCommand = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).actionTable =
        (requiredAt(game.entities.items, index).actionTable & 65280) |
        (image.readByte(30589 + index) & 255);
    }

    image.bind(
      30589 + index,
      () => requiredAt(game.entities.items, index).actionTable & 255,
      (value) => {
        requiredAt(game.entities.items, index).actionTable =
          (requiredAt(game.entities.items, index).actionTable & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).actionTable =
        (requiredAt(game.entities.items, index).actionTable & 255) |
        ((image.readByte(30594 + index) & 255) << 8);
    }

    image.bind(
      30594 + index,
      () => requiredAt(game.entities.items, index).actionTable >>> 8,
      (value) => {
        requiredAt(game.entities.items, index).actionTable =
          (requiredAt(game.entities.items, index).actionTable & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).linkedSlot = image.readByte(30634 + index);
    }

    image.bind(
      30634 + index,
      () => requiredAt(game.entities.items, index).linkedSlot,
      (value) => {
        requiredAt(game.entities.items, index).linkedSlot = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).linkedState = image.readByte(30639 + index);
    }

    image.bind(
      30639 + index,
      () => requiredAt(game.entities.items, index).linkedState,
      (value) => {
        requiredAt(game.entities.items, index).linkedState = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).requestKind = image.readByte(16351 + index);
    }

    image.bind(
      16351 + index,
      () => requiredAt(game.entities.items, index).requestKind,
      (value) => {
        requiredAt(game.entities.items, index).requestKind = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).actionLockTicks = image.readByte(30754 + index);
    }

    image.bind(
      30754 + index,
      () => requiredAt(game.entities.items, index).actionLockTicks,
      (value) => {
        requiredAt(game.entities.items, index).actionLockTicks = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).baseCommand = image.readByte(30759 + index);
    }

    image.bind(
      30759 + index,
      () => requiredAt(game.entities.items, index).baseCommand,
      (value) => {
        requiredAt(game.entities.items, index).baseCommand = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).storedLinkedCommand = image.readByte(30794 + index);
    }

    image.bind(
      30794 + index,
      () => requiredAt(game.entities.items, index).storedLinkedCommand,
      (value) => {
        requiredAt(game.entities.items, index).storedLinkedCommand = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).targetSlot = image.readByte(30804 + index);
    }

    image.bind(
      30804 + index,
      () => requiredAt(game.entities.items, index).targetSlot,
      (value) => {
        requiredAt(game.entities.items, index).targetSlot = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).callbackMode = image.readByte(30769 + index);
    }

    image.bind(
      30769 + index,
      () => requiredAt(game.entities.items, index).callbackMode,
      (value) => {
        requiredAt(game.entities.items, index).callbackMode = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).boundaryState = image.readByte(30774 + index);
    }

    image.bind(
      30774 + index,
      () => requiredAt(game.entities.items, index).boundaryState,
      (value) => {
        requiredAt(game.entities.items, index).boundaryState = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).scriptLoopCounter = image.readByte(30574 + index);
    }

    image.bind(
      30574 + index,
      () => requiredAt(game.entities.items, index).scriptLoopCounter,
      (value) => {
        requiredAt(game.entities.items, index).scriptLoopCounter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).scriptFlags = image.readByte(30579 + index);
    }

    image.bind(
      30579 + index,
      () => requiredAt(game.entities.items, index).scriptFlags,
      (value) => {
        requiredAt(game.entities.items, index).scriptFlags = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).motionPhase = image.readByte(30160 + index);
    }

    image.bind(
      30160 + index,
      () => requiredAt(game.entities.items, index).motionPhase,
      (value) => {
        requiredAt(game.entities.items, index).motionPhase = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).motionPacked = image.readByte(30165 + index);
    }

    image.bind(
      30165 + index,
      () => requiredAt(game.entities.items, index).motionPacked,
      (value) => {
        requiredAt(game.entities.items, index).motionPacked = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).motionRate =
        (requiredAt(game.entities.items, index).motionRate & 65280) |
        (image.readByte(30150 + index) & 255);
    }

    image.bind(
      30150 + index,
      () => requiredAt(game.entities.items, index).motionRate & 255,
      (value) => {
        requiredAt(game.entities.items, index).motionRate =
          (requiredAt(game.entities.items, index).motionRate & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).motionRate =
        (requiredAt(game.entities.items, index).motionRate & 255) |
        ((image.readByte(30155 + index) & 255) << 8);
    }

    image.bind(
      30155 + index,
      () => requiredAt(game.entities.items, index).motionRate >>> 8,
      (value) => {
        requiredAt(game.entities.items, index).motionRate =
          (requiredAt(game.entities.items, index).motionRate & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).frameSelector = image.readByte(30564 + index);
    }

    image.bind(
      30564 + index,
      () => requiredAt(game.entities.items, index).frameSelector,
      (value) => {
        requiredAt(game.entities.items, index).frameSelector = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).framePhase = image.readByte(30604 + index);
    }

    image.bind(
      30604 + index,
      () => requiredAt(game.entities.items, index).framePhase,
      (value) => {
        requiredAt(game.entities.items, index).framePhase = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).frameDuration = image.readByte(30569 + index);
    }

    image.bind(
      30569 + index,
      () => requiredAt(game.entities.items, index).frameDuration,
      (value) => {
        requiredAt(game.entities.items, index).frameDuration = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).frameDurationCopy = image.readByte(16288 + index);
    }

    image.bind(
      16288 + index,
      () => requiredAt(game.entities.items, index).frameDurationCopy,
      (value) => {
        requiredAt(game.entities.items, index).frameDurationCopy = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).callbackFlagA = decodeCallbackStatus(
        image.readByte(30644 + index),
      );
    }

    image.bind(
      30644 + index,
      () => requiredAt(game.entities.items, index).callbackFlagA,
      (value) => {
        requiredAt(game.entities.items, index).callbackFlagA = decodeCallbackStatus(value);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).callbackFlagB = decodeCallbackStatus(
        image.readByte(30649 + index),
      );
    }

    image.bind(
      30649 + index,
      () => requiredAt(game.entities.items, index).callbackFlagB,
      (value) => {
        requiredAt(game.entities.items, index).callbackFlagB = decodeCallbackStatus(value);
      },
      1,
    );
  }

  if (initialize) {
    game.entities.currentEntitySlot = image.readByte(30070);
  }

  image.bind(
    30070,
    () => game.entities.currentEntitySlot,
    (value) => {
      game.entities.currentEntitySlot = value;
    },
    1,
  );

  if (initialize) {
    game.entities.playerEntitySlot = image.readByte(30071);
  }

  image.bind(
    30071,
    () => game.entities.playerEntitySlot,
    (value) => {
      game.entities.playerEntitySlot = value;
    },
    1,
  );

  if (initialize) {
    game.entities.timeoutPrescaler = image.readByte(4865);
  }

  image.bind(
    4865,
    () => game.entities.timeoutPrescaler,
    (value) => {
      game.entities.timeoutPrescaler = value;
    },
    1,
  );

  if (initialize) {
    game.entities.callbackProgressCounter = image.readByte(30111);
  }

  image.bind(
    30111,
    () => game.entities.callbackProgressCounter,
    (value) => {
      game.entities.callbackProgressCounter = value;
    },
    1,
  );

  if (initialize) {
    game.entities.linkedCommandBypass = image.readByte(22852);
  }

  image.bind(
    22852,
    () => game.entities.linkedCommandBypass,
    (value) => {
      game.entities.linkedCommandBypass = value;
    },
    1,
  );

  if (initialize) {
    game.entities.scriptBase = image.readWord(30067);
  }

  image.bind(
    30067,
    () => game.entities.scriptBase,
    (value) => {
      game.entities.scriptBase = value;
    },
    2,
  );

  if (initialize) {
    game.entities.verticalDelta = image.readByte(30069);
  }

  image.bind(
    30069,
    () => game.entities.verticalDelta,
    (value) => {
      game.entities.verticalDelta = value;
    },
    1,
  );

  for (let index = 0; index < 4; index++) {
    if (initialize) {
      game.entities.laneBaselines[index] = image.readByte(30424 + index);
    }

    image.bind(
      30424 + index,
      () => requiredAt(game.entities.laneBaselines, index),
      (value) => {
        game.entities.laneBaselines[index] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.input.inputDeviceChoice = image.readByte(30110);
  }

  image.bind(
    30110,
    () => game.input.inputDeviceChoice,
    (value) => {
      game.input.inputDeviceChoice = value;
    },
    1,
  );

  if (initialize) {
    game.input.activeLowControls = image.readByte(34122);
  }

  image.bind(
    34122,
    () => game.input.activeLowControls,
    (value) => {
      game.input.activeLowControls = value;
    },
    1,
  );

  if (initialize) {
    game.input.cachedKey = image.readByte(30047);
  }

  image.bind(
    30047,
    () => game.input.cachedKey,
    (value) => {
      game.input.cachedKey = value;
    },
    1,
  );

  if (initialize) {
    game.input.lastKeyboardScan = image.readByte(35029);
  }

  image.bind(
    35029,
    () => game.input.lastKeyboardScan,
    (value) => {
      game.input.lastKeyboardScan = value;
    },
    1,
  );

  if (initialize) {
    game.input.demoInputCountdown = image.readByte(30243);
  }

  image.bind(
    30243,
    () => game.input.demoInputCountdown,
    (value) => {
      game.input.demoInputCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.input.demoInputMask = image.readByte(30244);
  }

  image.bind(
    30244,
    () => game.input.demoInputMask,
    (value) => {
      game.input.demoInputMask = value;
    },
    1,
  );

  if (initialize) {
    requiredAt(game.input.players, 0).fireHistory = image.readByte(30063);
  }

  image.bind(
    30063,
    () => requiredAt(game.input.players, 0).fireHistory,
    (value) => {
      requiredAt(game.input.players, 0).fireHistory = value;
    },
    1,
  );

  if (initialize) {
    requiredAt(game.input.players, 1).fireHistory = image.readByte(30064);
  }

  image.bind(
    30064,
    () => requiredAt(game.input.players, 1).fireHistory,
    (value) => {
      requiredAt(game.input.players, 1).fireHistory = value;
    },
    1,
  );

  if (initialize) {
    requiredAt(game.input.players, 0).controls = image.readByte(30065);
  }

  image.bind(
    30065,
    () => requiredAt(game.input.players, 0).controls,
    (value) => {
      requiredAt(game.input.players, 0).controls = value;
    },
    1,
  );

  if (initialize) {
    requiredAt(game.input.players, 1).controls = image.readByte(30066);
  }

  image.bind(
    30066,
    () => requiredAt(game.input.players, 1).controls,
    (value) => {
      requiredAt(game.input.players, 1).controls = value;
    },
    1,
  );

  if (initialize) {
    game.session.playerCount = image.readByte(30109);
  }

  image.bind(
    30109,
    () => game.session.playerCount,
    (value) => {
      game.session.playerCount = value;
    },
    1,
  );

  if (initialize) {
    game.session.activePlayerOrdinal = image.readByte(30108);
  }

  image.bind(
    30108,
    () => game.session.activePlayerOrdinal,
    (value) => {
      game.session.activePlayerOrdinal = value;
    },
    1,
  );

  if (initialize) {
    game.session.savedPlayerCountBeforeDemo = image.readByte(30245);
  }

  image.bind(
    30245,
    () => game.session.savedPlayerCountBeforeDemo,
    (value) => {
      game.session.savedPlayerCountBeforeDemo = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.variant = image.readByte(30089);
  }

  image.bind(
    30089,
    () => game.session.active.variant,
    (value) => {
      game.session.active.variant = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.progress = image.readByte(30254);
  }

  image.bind(
    30254,
    () => game.session.active.progress,
    (value) => {
      game.session.active.progress = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.completionCountdown = image.readByte(30104);
  }

  image.bind(
    30104,
    () => game.session.active.completionCountdown,
    (value) => {
      game.session.active.completionCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.lives = image.readByte(30105);
  }

  image.bind(
    30105,
    () => game.session.active.lives,
    (value) => {
      game.session.active.lives = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.lives = image.readByte(30117);
  }

  image.bind(
    30117,
    () => game.session.alternate.lives,
    (value) => {
      game.session.alternate.lives = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.progress = image.readByte(30122);
  }

  image.bind(
    30122,
    () => game.session.alternate.progress,
    (value) => {
      game.session.alternate.progress = value;
    },
    1,
  );

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      game.session.active.score[index] = image.readByte(30038 + index);
    }

    image.bind(
      30038 + index,
      () => requiredAt(game.session.active.score, index),
      (value) => {
        game.session.active.score[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      game.session.alternate.score[index] = image.readByte(30118 + index);
    }

    image.bind(
      30118 + index,
      () => requiredAt(game.session.alternate.score, index),
      (value) => {
        game.session.alternate.score[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      game.hud.scoreDigits[index] = image.readByte(30041 + index);
    }

    image.bind(
      30041 + index,
      () => requiredAt(game.hud.scoreDigits, index),
      (value) => {
        game.hud.scoreDigits[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 20; index++) {
    if (initialize) {
      game.session.active.spawnMemory[index] = image.readByte(30816 + index);
    }

    image.bind(
      30816 + index,
      () => requiredAt(game.session.active.spawnMemory, index),
      (value) => {
        game.session.active.spawnMemory[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 20; index++) {
    if (initialize) {
      game.session.alternate.spawnMemory[index] = image.readByte(30836 + index);
    }

    image.bind(
      30836 + index,
      () => requiredAt(game.session.alternate.spawnMemory, index),
      (value) => {
        game.session.alternate.spawnMemory[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      game.session.timeDigits[index] = image.readByte(30127 + index);
    }

    image.bind(
      30127 + index,
      () => requiredAt(game.session.timeDigits, index),
      (value) => {
        game.session.timeDigits[index] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.audio.soundSequence = image.readByte(30257);
  }

  image.bind(
    30257,
    () => game.audio.soundSequence,
    (value) => {
      game.audio.soundSequence = value;
    },
    1,
  );

  if (initialize) {
    game.audio.initializedSoundSequence = image.readByte(30258);
  }

  image.bind(
    30258,
    () => game.audio.initializedSoundSequence,
    (value) => {
      game.audio.initializedSoundSequence = value;
    },
    1,
  );

  if (initialize) {
    game.audio.soundEnabled = image.readByte(36204);
  }

  image.bind(
    36204,
    () => game.audio.soundEnabled,
    (value) => {
      game.audio.soundEnabled = value;
    },
    1,
  );

  if (initialize) {
    game.audio.musicEnabled = image.readByte(36205);
  }

  image.bind(
    36205,
    () => game.audio.musicEnabled,
    (value) => {
      game.audio.musicEnabled = value;
    },
    1,
  );

  if (initialize) {
    game.audio.soundTrackHigh = image.readByte(25586);
  }

  image.bind(
    25586,
    () => game.audio.soundTrackHigh,
    (value) => {
      game.audio.soundTrackHigh = value;
    },
    1,
  );

  if (initialize) {
    game.audio.soundTrackLow = image.readByte(25587);
  }

  image.bind(
    25587,
    () => game.audio.soundTrackLow,
    (value) => {
      game.audio.soundTrackLow = value;
    },
    1,
  );

  if (initialize) {
    game.audio.activeSoundTrackCounter = image.readByte(25585);
  }

  image.bind(
    25585,
    () => game.audio.activeSoundTrackCounter,
    (value) => {
      game.audio.activeSoundTrackCounter = value;
    },
    1,
  );

  if (initialize) {
    game.audio.speakerVoiceCursor = image.readByte(36206);
  }

  image.bind(
    36206,
    () => game.audio.speakerVoiceCursor,
    (value) => {
      game.audio.speakerVoiceCursor = value;
    },
    1,
  );

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).pitch =
        (requiredAt(game.audio.tracks, index).pitch & 65280) |
        (image.readByte(25704 + index) & 255);
    }

    image.bind(
      25704 + index,
      () => requiredAt(game.audio.tracks, index).pitch & 255,
      (value) => {
        requiredAt(game.audio.tracks, index).pitch =
          (requiredAt(game.audio.tracks, index).pitch & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).pitch =
        (requiredAt(game.audio.tracks, index).pitch & 255) |
        ((image.readByte(25710 + index) & 255) << 8);
    }

    image.bind(
      25710 + index,
      () => requiredAt(game.audio.tracks, index).pitch >>> 8,
      (value) => {
        requiredAt(game.audio.tracks, index).pitch =
          (requiredAt(game.audio.tracks, index).pitch & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).targetPitch =
        (requiredAt(game.audio.tracks, index).targetPitch & 65280) |
        (image.readByte(25716 + index) & 255);
    }

    image.bind(
      25716 + index,
      () => requiredAt(game.audio.tracks, index).targetPitch & 255,
      (value) => {
        requiredAt(game.audio.tracks, index).targetPitch =
          (requiredAt(game.audio.tracks, index).targetPitch & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).targetPitch =
        (requiredAt(game.audio.tracks, index).targetPitch & 255) |
        ((image.readByte(25722 + index) & 255) << 8);
    }

    image.bind(
      25722 + index,
      () => requiredAt(game.audio.tracks, index).targetPitch >>> 8,
      (value) => {
        requiredAt(game.audio.tracks, index).targetPitch =
          (requiredAt(game.audio.tracks, index).targetPitch & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      requiredAt(game.audio.voices, index).countdown = image.readByte(36219 + index);
    }

    image.bind(
      36219 + index,
      () => requiredAt(game.audio.voices, index).countdown,
      (value) => {
        requiredAt(game.audio.voices, index).countdown = value;
      },
      1,
    );
  }

  for (let index = 0; index < 23; index++) {
    const voiceIndex = Math.floor(index / 7);
    const fieldIndex = index % 7;
    const fields = ['attack', 'decay', 'control', 'volume', 'noise'] as const;
    const read = (): number => {
      if (index === 21) {
        return game.audio.outputEffectControl;
      }

      if (index === 22) {
        return game.audio.outputNoiseControl;
      }

      const voice = requiredAt(game.audio.synthVoices, voiceIndex);

      if (fieldIndex === 0) {
        return voice.pitch & 255;
      }

      if (fieldIndex === 1) {
        return voice.pitch >>> 8;
      }

      return voice[requiredAt(fields, fieldIndex - 2)];
    };

    const write = (value: number): void => {
      if (index === 21) {
        game.audio.outputEffectControl = value;

        return;
      }

      if (index === 22) {
        game.audio.outputNoiseControl = value;

        return;
      }

      const voice = requiredAt(game.audio.synthVoices, voiceIndex);

      if (fieldIndex === 0) {
        voice.pitch = (voice.pitch & 65280) | value;

        return;
      }

      if (fieldIndex === 1) {
        voice.pitch = (voice.pitch & 255) | (value << 8);

        return;
      }

      voice[requiredAt(fields, fieldIndex - 2)] = value;
    };

    if (initialize) {
      write(image.readByte(0x852d + index));
    }

    image.bind(0x852d + index, read, write, 1);
  }

  for (let index = 0; index < 32; index++) {
    if (initialize) {
      game.audio.sequencePriorities[index] = image.readByte(20276 + index);
    }

    image.bind(
      20276 + index,
      () => requiredAt(game.audio.sequencePriorities, index),
      (value) => {
        game.audio.sequencePriorities[index] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.background.cameraScrollStep = image.readByte(30035);
  }

  image.bind(
    30035,
    () => game.background.cameraScrollStep,
    (value) => {
      game.background.cameraScrollStep = value;
    },
    1,
  );

  if (initialize) {
    game.background.cameraTilePhase = image.readByte(30032);
  }

  image.bind(
    30032,
    () => game.background.cameraTilePhase,
    (value) => {
      game.background.cameraTilePhase = value;
    },
    1,
  );

  if (initialize) {
    game.background.tileScrollProgress = image.readByte(30856);
  }

  image.bind(
    30856,
    () => game.background.tileScrollProgress,
    (value) => {
      game.background.tileScrollProgress = value;
    },
    1,
  );

  if (initialize) {
    game.background.worldColumn = image.readWord(30052);
  }

  image.bind(
    30052,
    () => game.background.worldColumn,
    (value) => {
      game.background.worldColumn = value;
    },
    2,
  );

  if (initialize) {
    game.background.backgroundStream = image.readWord(30059);
  }

  image.bind(
    30059,
    () => game.background.backgroundStream,
    (value) => {
      game.background.backgroundStream = value;
    },
    2,
  );

  if (initialize) {
    game.background.backgroundDescriptorTable = image.readWord(30057);
  }

  image.bind(
    30057,
    () => game.background.backgroundDescriptorTable,
    (value) => {
      game.background.backgroundDescriptorTable = value;
    },
    2,
  );

  if (initialize) {
    game.background.stageLayoutSelector = image.readByte(30061);
  }

  image.bind(
    30061,
    () => game.background.stageLayoutSelector,
    (value) => {
      game.background.stageLayoutSelector = value;
    },
    1,
  );

  if (initialize) {
    game.background.backgroundProcessingMode = image.readByte(7335);
  }

  image.bind(
    7335,
    () => game.background.backgroundProcessingMode,
    (value) => {
      game.background.backgroundProcessingMode = value;
    },
    1,
  );

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).status = image.readByte(30469 + index);
    }

    image.bind(
      30469 + index,
      () => requiredAt(game.background.columns, index).status,
      (value) => {
        requiredAt(game.background.columns, index).status = value;
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).delay = image.readByte(30490 + index);
    }

    image.bind(
      30490 + index,
      () => requiredAt(game.background.columns, index).delay,
      (value) => {
        requiredAt(game.background.columns, index).delay = value;
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).height = image.readByte(30462 + index);
    }

    image.bind(
      30462 + index,
      () => requiredAt(game.background.columns, index).height,
      (value) => {
        requiredAt(game.background.columns, index).height = value;
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).sourceCursor =
        (requiredAt(game.background.columns, index).sourceCursor & 65280) |
        (image.readByte(30072 + index) & 255);
    }

    image.bind(
      30072 + index,
      () => requiredAt(game.background.columns, index).sourceCursor & 255,
      (value) => {
        requiredAt(game.background.columns, index).sourceCursor =
          (requiredAt(game.background.columns, index).sourceCursor & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).sourceCursor =
        (requiredAt(game.background.columns, index).sourceCursor & 255) |
        ((image.readByte(30079 + index) & 255) << 8);
    }

    image.bind(
      30079 + index,
      () => requiredAt(game.background.columns, index).sourceCursor >>> 8,
      (value) => {
        requiredAt(game.background.columns, index).sourceCursor =
          (requiredAt(game.background.columns, index).sourceCursor & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).destinationCell =
        (requiredAt(game.background.columns, index).destinationCell & 65280) |
        (image.readByte(30434 + index) & 255);
    }

    image.bind(
      30434 + index,
      () => requiredAt(game.background.columns, index).destinationCell & 255,
      (value) => {
        requiredAt(game.background.columns, index).destinationCell =
          (requiredAt(game.background.columns, index).destinationCell & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).destinationCell =
        (requiredAt(game.background.columns, index).destinationCell & 255) |
        ((image.readByte(30441 + index) & 255) << 8);
    }

    image.bind(
      30441 + index,
      () => requiredAt(game.background.columns, index).destinationCell >>> 8,
      (value) => {
        requiredAt(game.background.columns, index).destinationCell =
          (requiredAt(game.background.columns, index).destinationCell & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.background.overlays, index).status = image.readByte(30504 + index);
    }

    image.bind(
      30504 + index,
      () => requiredAt(game.background.overlays, index).status,
      (value) => {
        requiredAt(game.background.overlays, index).status = value;
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.background.overlays, index).tileCursor =
        (requiredAt(game.background.overlays, index).tileCursor & 65280) |
        (image.readByte(30524 + index) & 255);
    }

    image.bind(
      30524 + index,
      () => requiredAt(game.background.overlays, index).tileCursor & 255,
      (value) => {
        requiredAt(game.background.overlays, index).tileCursor =
          (requiredAt(game.background.overlays, index).tileCursor & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.background.overlays, index).tileCursor =
        (requiredAt(game.background.overlays, index).tileCursor & 255) |
        ((image.readByte(30514 + index) & 255) << 8);
    }

    image.bind(
      30514 + index,
      () => requiredAt(game.background.overlays, index).tileCursor >>> 8,
      (value) => {
        requiredAt(game.background.overlays, index).tileCursor =
          (requiredAt(game.background.overlays, index).tileCursor & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.background.overlays, index).heightIndex = image.readByte(30544 + index);
    }

    image.bind(
      30544 + index,
      () => requiredAt(game.background.overlays, index).heightIndex,
      (value) => {
        requiredAt(game.background.overlays, index).heightIndex = value;
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.background.overlays, index).fill = image.readByte(30534 + index);
    }

    image.bind(
      30534 + index,
      () => requiredAt(game.background.overlays, index).fill,
      (value) => {
        requiredAt(game.background.overlays, index).fill = value;
      },
      1,
    );
  }

  if (initialize) {
    game.renderer.videoMode = image.readByte(34160);
  }

  image.bind(
    34160,
    () => game.renderer.videoMode,
    (value) => {
      game.renderer.videoMode = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.clipLeft = image.readByte(34141);
  }

  image.bind(
    34141,
    () => game.renderer.clipLeft,
    (value) => {
      game.renderer.clipLeft = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.clipRight = image.readByte(34142);
  }

  image.bind(
    34142,
    () => game.renderer.clipRight,
    (value) => {
      game.renderer.clipRight = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.clipTop = image.readByte(34143);
  }

  image.bind(
    34143,
    () => game.renderer.clipTop,
    (value) => {
      game.renderer.clipTop = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.clipBottom = image.readByte(34144);
  }

  image.bind(
    34144,
    () => game.renderer.clipBottom,
    (value) => {
      game.renderer.clipBottom = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererResponseCount = image.readByte(30246);
  }

  image.bind(
    30246,
    () => game.renderer.rendererResponseCount,
    (value) => {
      game.renderer.rendererResponseCount = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererResponsePhase = image.readByte(30247);
  }

  image.bind(
    30247,
    () => game.renderer.rendererResponsePhase,
    (value) => {
      game.renderer.rendererResponsePhase = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererCombinedPhase = image.readByte(30248);
  }

  image.bind(
    30248,
    () => game.renderer.rendererCombinedPhase,
    (value) => {
      game.renderer.rendererCombinedPhase = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.sceneCallbackFlag = image.readByte(30249);
  }

  image.bind(
    30249,
    () => game.renderer.sceneCallbackFlag,
    (value) => {
      game.renderer.sceneCallbackFlag = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererFlags = image.readByte(34065);
  }

  image.bind(
    34065,
    () => game.renderer.rendererFlags,
    (value) => {
      game.renderer.rendererFlags = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererActiveRegions = image.readByte(34064);
  }

  image.bind(
    34064,
    () => game.renderer.rendererActiveRegions,
    (value) => {
      game.renderer.rendererActiveRegions = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererDirtyRegions = image.readByte(34067);
  }

  image.bind(
    34067,
    () => game.renderer.rendererDirtyRegions,
    (value) => {
      game.renderer.rendererDirtyRegions = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererControl = image.readByte(34069);
  }

  image.bind(
    34069,
    () => game.renderer.rendererControl,
    (value) => {
      game.renderer.rendererControl = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererModeFlags = image.readByte(34070);
  }

  image.bind(
    34070,
    () => game.renderer.rendererModeFlags,
    (value) => {
      game.renderer.rendererModeFlags = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.rendererPhaseAndFlags = image.readByte(34068);
  }

  image.bind(
    34068,
    () => game.renderer.rendererPhaseAndFlags,
    (value) => {
      game.renderer.rendererPhaseAndFlags = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.hardwareProfile = image.readByte(35023);
  }

  image.bind(
    35023,
    () => game.renderer.hardwareProfile,
    (value) => {
      game.renderer.hardwareProfile = value;
    },
    1,
  );

  if (initialize) {
    game.timing.lastClockTick = image.readWord(32609);
  }

  image.bind(
    32609,
    () => game.timing.lastClockTick,
    (value) => {
      game.timing.lastClockTick = value;
    },
    2,
  );

  if (initialize) {
    game.timing.elapsedTickAccumulator = image.readWord(32611);
  }

  image.bind(
    32611,
    () => game.timing.elapsedTickAccumulator,
    (value) => {
      game.timing.elapsedTickAccumulator = value;
    },
    2,
  );

  if (initialize) {
    game.timing.gameFrameCounter = image.readWord(32613);
  }

  image.bind(
    32613,
    () => game.timing.gameFrameCounter,
    (value) => {
      game.timing.gameFrameCounter = value;
    },
    2,
  );

  if (initialize) {
    game.highScores.highScoreNameCursor = image.readByte(30812);
  }

  image.bind(
    30812,
    () => game.highScores.highScoreNameCursor,
    (value) => {
      game.highScores.highScoreNameCursor = value;
    },
    1,
  );

  if (initialize) {
    game.highScores.highScoreNameByteOffset = image.readByte(30813);
  }

  image.bind(
    30813,
    () => game.highScores.highScoreNameByteOffset,
    (value) => {
      game.highScores.highScoreNameByteOffset = value;
    },
    1,
  );

  if (initialize) {
    game.highScores.highScoreEntryTimeout = image.readWord(30814);
  }

  image.bind(
    30814,
    () => game.highScores.highScoreEntryTimeout,
    (value) => {
      game.highScores.highScoreEntryTimeout = value;
    },
    2,
  );

  for (let index = 0; index < 66; index++) {
    const entry = requiredAt(game.highScores.entries, Math.floor(index / 6));
    const fields = index % 6 < 3 ? entry.score : entry.name;
    const field = index % 3;

    if (initialize) {
      fields[field] = image.readByte(9000 + index);
    }

    image.bind(
      9000 + index,
      () => {
        const current = requiredAt(game.highScores.entries, Math.floor(index / 6));

        return requiredAt(index % 6 < 3 ? current.score : current.name, field);
      },
      (value) => {
        const current = requiredAt(game.highScores.entries, Math.floor(index / 6));

        (index % 6 < 3 ? current.score : current.name)[field] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.stage.stageScriptCursor = image.readWord(30099);
  }

  image.bind(
    30099,
    () => game.stage.stageScriptCursor,
    (value) => {
      game.stage.stageScriptCursor = value;
    },
    2,
  );

  if (initialize) {
    game.session.stageTimerTickCountdown = image.readByte(30250);
  }

  image.bind(
    30250,
    () => game.session.stageTimerTickCountdown,
    (value) => {
      game.session.stageTimerTickCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.resources.assetDestinationOffset = image.readWord(35030);
  }

  image.bind(
    35030,
    () => game.resources.assetDestinationOffset,
    (value) => {
      game.resources.assetDestinationOffset = value;
    },
    2,
  );

  for (let index = 0; index < 32; index++) {
    if (initialize) {
      game.resources.filenameCharacters[index] = image.readByte(35053 + index);
    }

    image.bind(
      35053 + index,
      () => requiredAt(game.resources.filenameCharacters, index),
      (value) => {
        game.resources.filenameCharacters[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 16; index++) {
    if (initialize) {
      game.input.directionConflicts[index] = image.readByte(16765 + index);
    }

    image.bind(
      16765 + index,
      () => requiredAt(game.input.directionConflicts, index),
      (value) => {
        game.input.directionConflicts[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 4; index++) {
    if (initialize) {
      game.renderer.workspace.temporaryValues[index] = image.readByte(30028 + index);
    }

    image.bind(
      30028 + index,
      () => requiredAt(game.renderer.workspace.temporaryValues, index),
      (value) => {
        game.renderer.workspace.temporaryValues[index] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.renderer.workspace.tileIndex = image.readWord(30016);
  }

  image.bind(
    30016,
    () => game.renderer.workspace.tileIndex,
    (value) => {
      game.renderer.workspace.tileIndex = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.workspace.sourceOrOverlay = image.readWord(30020);
  }

  image.bind(
    30020,
    () => game.renderer.workspace.sourceOrOverlay,
    (value) => {
      game.renderer.workspace.sourceOrOverlay = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.workspace.tileCursor = image.readWord(30024);
  }

  image.bind(
    30024,
    () => game.renderer.workspace.tileCursor,
    (value) => {
      game.renderer.workspace.tileCursor = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.workspace.cursorCopy = image.readWord(30026);
  }

  image.bind(
    30026,
    () => game.renderer.workspace.cursorCopy,
    (value) => {
      game.renderer.workspace.cursorCopy = value;
    },
    2,
  );

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).actionAuxiliary = image.readByte(30599 + index);
    }

    image.bind(
      30599 + index,
      () => requiredAt(game.entities.items, index).actionAuxiliary,
      (value) => {
        requiredAt(game.entities.items, index).actionAuxiliary = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).renderMode = image.readByte(30609 + index);
    }

    image.bind(
      30609 + index,
      () => requiredAt(game.entities.items, index).renderMode,
      (value) => {
        requiredAt(game.entities.items, index).renderMode = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).workspaceCell = image.readByte(30614 + index);
    }

    image.bind(
      30614 + index,
      () => requiredAt(game.entities.items, index).workspaceCell,
      (value) => {
        requiredAt(game.entities.items, index).workspaceCell = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).actionParameter = image.readByte(30619 + index);
    }

    image.bind(
      30619 + index,
      () => requiredAt(game.entities.items, index).actionParameter,
      (value) => {
        requiredAt(game.entities.items, index).actionParameter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).actionCounter = image.readByte(30624 + index);
    }

    image.bind(
      30624 + index,
      () => requiredAt(game.entities.items, index).actionCounter,
      (value) => {
        requiredAt(game.entities.items, index).actionCounter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).commandRefresh = image.readByte(30629 + index);
    }

    image.bind(
      30629 + index,
      () => requiredAt(game.entities.items, index).commandRefresh,
      (value) => {
        requiredAt(game.entities.items, index).commandRefresh = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).previousAssetVariant = image.readByte(30699 + index);
    }

    image.bind(
      30699 + index,
      () => requiredAt(game.entities.items, index).previousAssetVariant,
      (value) => {
        requiredAt(game.entities.items, index).previousAssetVariant = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).interruptedScript =
        (requiredAt(game.entities.items, index).interruptedScript & 255) |
        ((image.readByte(30709 + index) & 255) << 8);
    }

    image.bind(
      30709 + index,
      () => requiredAt(game.entities.items, index).interruptedScript >>> 8,
      (value) => {
        requiredAt(game.entities.items, index).interruptedScript =
          (requiredAt(game.entities.items, index).interruptedScript & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).returnScript =
        (requiredAt(game.entities.items, index).returnScript & 255) |
        ((image.readByte(30719 + index) & 255) << 8);
    }

    image.bind(
      30719 + index,
      () => requiredAt(game.entities.items, index).returnScript >>> 8,
      (value) => {
        requiredAt(game.entities.items, index).returnScript =
          (requiredAt(game.entities.items, index).returnScript & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).interactionDescriptor = image.readByte(30724 + index);
    }

    image.bind(
      30724 + index,
      () => requiredAt(game.entities.items, index).interactionDescriptor,
      (value) => {
        requiredAt(game.entities.items, index).interactionDescriptor = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).linkedAnchorDelta = image.readByte(30739 + index);
    }

    image.bind(
      30739 + index,
      () => requiredAt(game.entities.items, index).linkedAnchorDelta,
      (value) => {
        requiredAt(game.entities.items, index).linkedAnchorDelta = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).linkedAnchorX = image.readByte(30744 + index);
    }

    image.bind(
      30744 + index,
      () => requiredAt(game.entities.items, index).linkedAnchorX,
      (value) => {
        requiredAt(game.entities.items, index).linkedAnchorX = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).commandInterrupt = image.readByte(30749 + index);
    }

    image.bind(
      30749 + index,
      () => requiredAt(game.entities.items, index).commandInterrupt,
      (value) => {
        requiredAt(game.entities.items, index).commandInterrupt = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).interruptedCommand = image.readByte(30764 + index);
    }

    image.bind(
      30764 + index,
      () => requiredAt(game.entities.items, index).interruptedCommand,
      (value) => {
        requiredAt(game.entities.items, index).interruptedCommand = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).callbackParameter = image.readByte(30799 + index);
    }

    image.bind(
      30799 + index,
      () => requiredAt(game.entities.items, index).callbackParameter,
      (value) => {
        requiredAt(game.entities.items, index).callbackParameter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).retainedAssetVariant = image.readByte(22649 + index);
    }

    image.bind(
      22649 + index,
      () => requiredAt(game.entities.items, index).retainedAssetVariant,
      (value) => {
        requiredAt(game.entities.items, index).retainedAssetVariant = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.entities.items, index).heightSnapshot = image.readByte(11171 + index);
    }

    image.bind(
      11171 + index,
      () => requiredAt(game.entities.items, index).heightSnapshot,
      (value) => {
        requiredAt(game.entities.items, index).heightSnapshot = value;
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.entities.callbackBanks, index).token =
        (requiredAt(game.entities.callbackBanks, index).token & 65280) |
        (image.readByte(30654 + index) & 255);
    }

    image.bind(
      30654 + index,
      () => requiredAt(game.entities.callbackBanks, index).token & 255,
      (value) => {
        requiredAt(game.entities.callbackBanks, index).token =
          (requiredAt(game.entities.callbackBanks, index).token & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.entities.callbackBanks, index).token =
        (requiredAt(game.entities.callbackBanks, index).token & 255) |
        ((image.readByte(30664 + index) & 255) << 8);
    }

    image.bind(
      30664 + index,
      () => requiredAt(game.entities.callbackBanks, index).token >>> 8,
      (value) => {
        requiredAt(game.entities.callbackBanks, index).token =
          (requiredAt(game.entities.callbackBanks, index).token & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.entities.callbackBanks, index).replacement =
        (requiredAt(game.entities.callbackBanks, index).replacement & 65280) |
        (image.readByte(30674 + index) & 255);
    }

    image.bind(
      30674 + index,
      () => requiredAt(game.entities.callbackBanks, index).replacement & 255,
      (value) => {
        requiredAt(game.entities.callbackBanks, index).replacement =
          (requiredAt(game.entities.callbackBanks, index).replacement & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 10; index++) {
    if (initialize) {
      requiredAt(game.entities.callbackBanks, index).replacement =
        (requiredAt(game.entities.callbackBanks, index).replacement & 255) |
        ((image.readByte(30684 + index) & 255) << 8);
    }

    image.bind(
      30684 + index,
      () => requiredAt(game.entities.callbackBanks, index).replacement >>> 8,
      (value) => {
        requiredAt(game.entities.callbackBanks, index).replacement =
          (requiredAt(game.entities.callbackBanks, index).replacement & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).hold = image.readByte(30476 + index);
    }

    image.bind(
      30476 + index,
      () => requiredAt(game.background.columns, index).hold,
      (value) => {
        requiredAt(game.background.columns, index).hold = value;
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).repeat = image.readByte(30483 + index);
    }

    image.bind(
      30483 + index,
      () => requiredAt(game.background.columns, index).repeat,
      (value) => {
        requiredAt(game.background.columns, index).repeat = value;
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).pending = image.readByte(30497 + index);
    }

    image.bind(
      30497 + index,
      () => requiredAt(game.background.columns, index).pending,
      (value) => {
        requiredAt(game.background.columns, index).pending = value;
      },
      1,
    );
  }

  for (let index = 0; index < 26; index++) {
    if (initialize) {
      requiredAt(game.renderer.ownerCells, index).savedOffset = image.readByte(30259 + index);
    }

    image.bind(
      30259 + index,
      () => requiredAt(game.renderer.ownerCells, index).savedOffset,
      (value) => {
        requiredAt(game.renderer.ownerCells, index).savedOffset = value;
      },
      1,
    );
  }

  for (let index = 0; index < 26; index++) {
    if (initialize) {
      requiredAt(game.renderer.ownerCells, index).savedOwner = image.readByte(30285 + index);
    }

    image.bind(
      30285 + index,
      () => requiredAt(game.renderer.ownerCells, index).savedOwner,
      (value) => {
        requiredAt(game.renderer.ownerCells, index).savedOwner = value;
      },
      1,
    );
  }

  for (let index = 0; index < 26; index++) {
    if (initialize) {
      requiredAt(game.renderer.ownerCells, index).owner = image.readByte(30319 + index);
    }

    image.bind(
      30319 + index,
      () => requiredAt(game.renderer.ownerCells, index).owner,
      (value) => {
        requiredAt(game.renderer.ownerCells, index).owner = value;
      },
      1,
    );
  }

  for (let index = 0; index < 26; index++) {
    if (initialize) {
      requiredAt(game.renderer.ownerCells, index).offset = image.readByte(30345 + index);
    }

    image.bind(
      30345 + index,
      () => requiredAt(game.renderer.ownerCells, index).offset,
      (value) => {
        requiredAt(game.renderer.ownerCells, index).offset = value;
      },
      1,
    );
  }

  for (let index = 0; index < 26; index++) {
    if (initialize) {
      requiredAt(game.renderer.ownerCells, index).tile = image.readByte(30371 + index);
    }

    image.bind(
      30371 + index,
      () => requiredAt(game.renderer.ownerCells, index).tile,
      (value) => {
        requiredAt(game.renderer.ownerCells, index).tile = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).originCorrection = image.readByte(32619 + index);
    }

    image.bind(
      32619 + index,
      () => requiredAt(game.renderer.entityViews, index).originCorrection,
      (value) => {
        requiredAt(game.renderer.entityViews, index).originCorrection = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).left = image.readByte(32624 + index);
    }

    image.bind(
      32624 + index,
      () => requiredAt(game.renderer.entityViews, index).left,
      (value) => {
        requiredAt(game.renderer.entityViews, index).left = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).right = image.readByte(32629 + index);
    }

    image.bind(
      32629 + index,
      () => requiredAt(game.renderer.entityViews, index).right,
      (value) => {
        requiredAt(game.renderer.entityViews, index).right = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).top = image.readByte(32634 + index);
    }

    image.bind(
      32634 + index,
      () => requiredAt(game.renderer.entityViews, index).top,
      (value) => {
        requiredAt(game.renderer.entityViews, index).top = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).bottom = image.readByte(32639 + index);
    }

    image.bind(
      32639 + index,
      () => requiredAt(game.renderer.entityViews, index).bottom,
      (value) => {
        requiredAt(game.renderer.entityViews, index).bottom = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).previousRole = image.readByte(32655 + index);
    }

    image.bind(
      32655 + index,
      () => requiredAt(game.renderer.entityViews, index).previousRole,
      (value) => {
        requiredAt(game.renderer.entityViews, index).previousRole = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).previousProjectedX = image.readByte(
        32660 + index,
      );
    }

    image.bind(
      32660 + index,
      () => requiredAt(game.renderer.entityViews, index).previousProjectedX,
      (value) => {
        requiredAt(game.renderer.entityViews, index).previousProjectedX = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).previousY = image.readByte(32665 + index);
    }

    image.bind(
      32665 + index,
      () => requiredAt(game.renderer.entityViews, index).previousY,
      (value) => {
        requiredAt(game.renderer.entityViews, index).previousY = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).previousFacing = decodeFacing(
        image.readByte(32670 + index),
      );
    }

    image.bind(
      32670 + index,
      () => requiredAt(game.renderer.entityViews, index).previousFacing,
      (value) => {
        requiredAt(game.renderer.entityViews, index).previousFacing = decodeFacing(value);
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).frame = image.readByte(32675 + index);
    }

    image.bind(
      32675 + index,
      () => requiredAt(game.renderer.entityViews, index).frame,
      (value) => {
        requiredAt(game.renderer.entityViews, index).frame = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).dirty = image.readByte(32680 + index);
    }

    image.bind(
      32680 + index,
      () => requiredAt(game.renderer.entityViews, index).dirty,
      (value) => {
        requiredAt(game.renderer.entityViews, index).dirty = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).dirtyLeft = image.readByte(32685 + index);
    }

    image.bind(
      32685 + index,
      () => requiredAt(game.renderer.entityViews, index).dirtyLeft,
      (value) => {
        requiredAt(game.renderer.entityViews, index).dirtyLeft = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).dirtyRight = image.readByte(32690 + index);
    }

    image.bind(
      32690 + index,
      () => requiredAt(game.renderer.entityViews, index).dirtyRight,
      (value) => {
        requiredAt(game.renderer.entityViews, index).dirtyRight = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).dirtyTop = image.readByte(32695 + index);
    }

    image.bind(
      32695 + index,
      () => requiredAt(game.renderer.entityViews, index).dirtyTop,
      (value) => {
        requiredAt(game.renderer.entityViews, index).dirtyTop = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      requiredAt(game.renderer.entityViews, index).dirtyBottom = image.readByte(32700 + index);
    }

    image.bind(
      32700 + index,
      () => requiredAt(game.renderer.entityViews, index).dirtyBottom,
      (value) => {
        requiredAt(game.renderer.entityViews, index).dirtyBottom = value;
      },
      1,
    );
  }

  for (let index = 0; index < 5; index++) {
    if (initialize) {
      game.renderer.drawOrder[index] = image.readByte(32896 + index);
    }

    image.bind(
      32896 + index,
      () => requiredAt(game.renderer.drawOrder, index),
      (value) => {
        game.renderer.drawOrder[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 8; index++) {
    if (initialize) {
      requiredAt(game.renderer.regions, index).x = image.readByte(34048 + index * 2);
    }

    image.bind(
      34048 + index * 2,
      () => requiredAt(game.renderer.regions, index).x,
      (value) => {
        requiredAt(game.renderer.regions, index).x = value;
      },
      1,
    );
  }

  for (let index = 0; index < 8; index++) {
    if (initialize) {
      requiredAt(game.renderer.regions, index).y = image.readByte(34049 + index * 2);
    }

    image.bind(
      34049 + index * 2,
      () => requiredAt(game.renderer.regions, index).y,
      (value) => {
        requiredAt(game.renderer.regions, index).y = value;
      },
      1,
    );
  }

  for (let index = 0; index < 200; index++) {
    if (initialize) {
      game.renderer.rowAddresses[index] = image.readWord(34621 + index * 2);
    }

    image.bind(
      34621 + index * 2,
      () => requiredAt(game.renderer.rowAddresses, index),
      (value) => {
        game.renderer.rowAddresses[index] = value;
      },
      2,
    );
  }

  for (let index = 0; index < 320; index++) {
    if (initialize) {
      game.renderer.palettes[index] = image.readByte(34245 + index);
    }

    image.bind(
      34245 + index,
      () => requiredAt(game.renderer.palettes, index),
      (value) => {
        game.renderer.palettes[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 40; index++) {
    if (initialize) {
      game.renderer.tileColorModes[index] = image.readByte(34565 + index);
    }

    image.bind(
      34565 + index,
      () => requiredAt(game.renderer.tileColorModes, index),
      (value) => {
        game.renderer.tileColorModes[index] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.stage.localCursor = image.readByte(4178);
  }

  image.bind(
    4178,
    () => game.stage.localCursor,
    (value) => {
      game.stage.localCursor = value;
    },
    1,
  );

  if (initialize) {
    game.stage.savedReturn = image.readWord(4179);
  }

  image.bind(
    4179,
    () => game.stage.savedReturn,
    (value) => {
      game.stage.savedReturn = value;
    },
    2,
  );

  if (initialize) {
    game.stage.blockingSpawn = image.readByte(4181);
  }

  image.bind(
    4181,
    () => game.stage.blockingSpawn,
    (value) => {
      game.stage.blockingSpawn = value;
    },
    1,
  );

  if (initialize) {
    game.stage.spawnPosition = image.readByte(4182);
  }

  image.bind(
    4182,
    () => game.stage.spawnPosition,
    (value) => {
      game.stage.spawnPosition = value;
    },
    1,
  );

  if (initialize) {
    game.stage.pendingDescriptor = image.readByte(4183);
  }

  image.bind(
    4183,
    () => game.stage.pendingDescriptor,
    (value) => {
      game.stage.pendingDescriptor = value;
    },
    1,
  );

  if (initialize) {
    game.stage.progressSnapshot = image.readByte(4389);
  }

  image.bind(
    4389,
    () => game.stage.progressSnapshot,
    (value) => {
      game.stage.progressSnapshot = value;
    },
    1,
  );

  if (initialize) {
    game.stage.streamMarker = image.readByte(30088);
  }

  image.bind(
    30088,
    () => game.stage.streamMarker,
    (value) => {
      game.stage.streamMarker = value;
    },
    1,
  );

  if (initialize) {
    game.stage.finished = image.readByte(30103);
  }

  image.bind(
    30103,
    () => game.stage.finished,
    (value) => {
      game.stage.finished = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.difficulty = image.readByte(30240);
  }

  image.bind(
    30240,
    () => game.session.active.difficulty,
    (value) => {
      game.session.active.difficulty = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.difficulty = image.readByte(30241);
  }

  image.bind(
    30241,
    () => game.session.alternate.difficulty,
    (value) => {
      game.session.alternate.difficulty = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.bonusCounter = image.readByte(30112);
  }

  image.bind(
    30112,
    () => game.session.active.bonusCounter,
    (value) => {
      game.session.active.bonusCounter = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.bonusCounter = image.readByte(30113);
  }

  image.bind(
    30113,
    () => game.session.alternate.bonusCounter,
    (value) => {
      game.session.alternate.bonusCounter = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.rewardCounter = image.readByte(30251);
  }

  image.bind(
    30251,
    () => game.session.active.rewardCounter,
    (value) => {
      game.session.active.rewardCounter = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.rewardCounter = image.readByte(30252);
  }

  image.bind(
    30252,
    () => game.session.alternate.rewardCounter,
    (value) => {
      game.session.alternate.rewardCounter = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.completionCountdown = image.readByte(30121);
  }

  image.bind(
    30121,
    () => game.session.alternate.completionCountdown,
    (value) => {
      game.session.alternate.completionCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.variant = image.readByte(30116);
  }

  image.bind(
    30116,
    () => game.session.alternate.variant,
    (value) => {
      game.session.alternate.variant = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.stageTens = image.readByte(30114);
  }

  image.bind(
    30114,
    () => game.session.alternate.stageTens,
    (value) => {
      game.session.alternate.stageTens = value;
    },
    1,
  );

  if (initialize) {
    game.session.alternate.stageOnes = image.readByte(30115);
  }

  image.bind(
    30115,
    () => game.session.alternate.stageOnes,
    (value) => {
      game.session.alternate.stageOnes = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.stageTens = image.readByte(4136);
  }

  image.bind(
    4136,
    () => game.session.active.stageTens,
    (value) => {
      game.session.active.stageTens = value;
    },
    1,
  );

  if (initialize) {
    game.session.active.stageOnes = image.readByte(4137);
  }

  image.bind(
    4137,
    () => game.session.active.stageOnes,
    (value) => {
      game.session.active.stageOnes = value;
    },
    1,
  );

  if (initialize) {
    game.session.furthestVariant = image.readByte(30255);
  }

  image.bind(
    30255,
    () => game.session.furthestVariant,
    (value) => {
      game.session.furthestVariant = value;
    },
    1,
  );

  if (initialize) {
    game.session.stageEntryDepth = image.readByte(30256);
  }

  image.bind(
    30256,
    () => game.session.stageEntryDepth,
    (value) => {
      game.session.stageEntryDepth = value;
    },
    1,
  );

  if (initialize) {
    game.session.attractCountdown = image.readByte(30242);
  }

  image.bind(
    30242,
    () => game.session.attractCountdown,
    (value) => {
      game.session.attractCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.session.menuStageCharacter = image.readByte(3899);
  }

  image.bind(
    3899,
    () => game.session.menuStageCharacter,
    (value) => {
      game.session.menuStageCharacter = value;
    },
    1,
  );

  if (initialize) {
    game.session.menuPlayerMarker = image.readByte(3904);
  }

  image.bind(
    3904,
    () => game.session.menuPlayerMarker,
    (value) => {
      game.session.menuPlayerMarker = value;
    },
    1,
  );

  if (initialize) {
    game.session.menuDeviceMarker = image.readByte(3912);
  }

  image.bind(
    3912,
    () => game.session.menuDeviceMarker,
    (value) => {
      game.session.menuDeviceMarker = value;
    },
    1,
  );

  if (initialize) {
    game.hud.warningCountdown = image.readByte(2538);
  }

  image.bind(
    2538,
    () => game.hud.warningCountdown,
    (value) => {
      game.hud.warningCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.hud.opponentCountdown = image.readByte(2584);
  }

  image.bind(
    2584,
    () => game.hud.opponentCountdown,
    (value) => {
      game.hud.opponentCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.hud.opponentSlot = image.readByte(30096);
  }

  image.bind(
    30096,
    () => game.hud.opponentSlot,
    (value) => {
      game.hud.opponentSlot = value;
    },
    1,
  );

  if (initialize) {
    game.hud.previousOpponentSlot = image.readByte(30097);
  }

  image.bind(
    30097,
    () => game.hud.previousOpponentSlot,
    (value) => {
      game.hud.previousOpponentSlot = value;
    },
    1,
  );

  if (initialize) {
    game.hud.opponentPanelStatus = image.readByte(30098);
  }

  image.bind(
    30098,
    () => game.hud.opponentPanelStatus,
    (value) => {
      game.hud.opponentPanelStatus = value;
    },
    1,
  );

  if (initialize) {
    game.hud.playerTurnCharacter = image.readByte(4088);
  }

  image.bind(
    4088,
    () => game.hud.playerTurnCharacter,
    (value) => {
      game.hud.playerTurnCharacter = value;
    },
    1,
  );

  if (initialize) {
    game.hud.stageLabelTens = image.readByte(4133);
  }

  image.bind(
    4133,
    () => game.hud.stageLabelTens,
    (value) => {
      game.hud.stageLabelTens = value;
    },
    1,
  );

  if (initialize) {
    game.hud.stageLabelOnes = image.readByte(4134);
  }

  image.bind(
    4134,
    () => game.hud.stageLabelOnes,
    (value) => {
      game.hud.stageLabelOnes = value;
    },
    1,
  );

  if (initialize) {
    game.background.firstWorldColumn = image.readByte(7456);
  }

  image.bind(
    7456,
    () => game.background.firstWorldColumn,
    (value) => {
      game.background.firstWorldColumn = value;
    },
    1,
  );

  if (initialize) {
    game.background.setupEndColumn = image.readByte(7621);
  }

  image.bind(
    7621,
    () => game.background.setupEndColumn,
    (value) => {
      game.background.setupEndColumn = value;
    },
    1,
  );

  if (initialize) {
    game.background.scrollThreshold = image.readByte(30034);
  }

  image.bind(
    30034,
    () => game.background.scrollThreshold,
    (value) => {
      game.background.scrollThreshold = value;
    },
    1,
  );

  if (initialize) {
    game.background.accumulatedScroll = image.readByte(30036);
  }

  image.bind(
    30036,
    () => game.background.accumulatedScroll,
    (value) => {
      game.background.accumulatedScroll = value;
    },
    1,
  );

  if (initialize) {
    game.background.scrollPaused = image.readByte(30050);
  }

  image.bind(
    30050,
    () => game.background.scrollPaused,
    (value) => {
      game.background.scrollPaused = value;
    },
    1,
  );

  if (initialize) {
    game.background.pendingScroll = image.readByte(30051);
  }

  image.bind(
    30051,
    () => game.background.pendingScroll,
    (value) => {
      game.background.pendingScroll = value;
    },
    1,
  );

  if (initialize) {
    game.background.savedThreshold = image.readByte(30124);
  }

  image.bind(
    30124,
    () => game.background.savedThreshold,
    (value) => {
      game.background.savedThreshold = value;
    },
    1,
  );

  if (initialize) {
    game.background.scrollBoundary = image.readByte(30125);
  }

  image.bind(
    30125,
    () => game.background.scrollBoundary,
    (value) => {
      game.background.scrollBoundary = value;
    },
    1,
  );

  if (initialize) {
    game.background.titleTileCount = image.readByte(30090);
  }

  image.bind(
    30090,
    () => game.background.titleTileCount,
    (value) => {
      game.background.titleTileCount = value;
    },
    1,
  );

  if (initialize) {
    game.background.savedScrollParameter = image.readByte(6282);
  }

  image.bind(
    6282,
    () => game.background.savedScrollParameter,
    (value) => {
      game.background.savedScrollParameter = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.sceneMode = image.readByte(30033);
  }

  image.bind(
    30033,
    () => game.renderer.sceneMode,
    (value) => {
      game.renderer.sceneMode = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.sceneParameter = image.readByte(30126);
  }

  image.bind(
    30126,
    () => game.renderer.sceneParameter,
    (value) => {
      game.renderer.sceneParameter = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.backgroundColor = image.readByte(30086);
  }

  image.bind(
    30086,
    () => game.renderer.backgroundColor,
    (value) => {
      game.renderer.backgroundColor = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.foregroundColorA = image.readByte(30092);
  }

  image.bind(
    30092,
    () => game.renderer.foregroundColorA,
    (value) => {
      game.renderer.foregroundColorA = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.foregroundColorB = image.readByte(30093);
  }

  image.bind(
    30093,
    () => game.renderer.foregroundColorB,
    (value) => {
      game.renderer.foregroundColorB = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.configurationCountdown = image.readByte(30087);
  }

  image.bind(
    30087,
    () => game.renderer.configurationCountdown,
    (value) => {
      game.renderer.configurationCountdown = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.bandBottom = image.readByte(34066);
  }

  image.bind(
    34066,
    () => game.renderer.bandBottom,
    (value) => {
      game.renderer.bandBottom = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.renderParameter = image.readByte(34073);
  }

  image.bind(
    34073,
    () => game.renderer.renderParameter,
    (value) => {
      game.renderer.renderParameter = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionParameter = image.readByte(34074);
  }

  image.bind(
    34074,
    () => game.renderer.regionParameter,
    (value) => {
      game.renderer.regionParameter = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.wideRegions = image.readByte(34075);
  }

  image.bind(
    34075,
    () => game.renderer.wideRegions,
    (value) => {
      game.renderer.wideRegions = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.overlayParameter = image.readByte(34078);
  }

  image.bind(
    34078,
    () => game.renderer.overlayParameter,
    (value) => {
      game.renderer.overlayParameter = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.paletteBackground = image.readByte(34079);
  }

  image.bind(
    34079,
    () => game.renderer.paletteBackground,
    (value) => {
      game.renderer.paletteBackground = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.paletteForegroundA = image.readByte(34080);
  }

  image.bind(
    34080,
    () => game.renderer.paletteForegroundA,
    (value) => {
      game.renderer.paletteForegroundA = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.paletteForegroundB = image.readByte(34081);
  }

  image.bind(
    34081,
    () => game.renderer.paletteForegroundB,
    (value) => {
      game.renderer.paletteForegroundB = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.paletteParameter = image.readByte(34083);
  }

  image.bind(
    34083,
    () => game.renderer.paletteParameter,
    (value) => {
      game.renderer.paletteParameter = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionCount = image.readByte(34084);
  }

  image.bind(
    34084,
    () => game.renderer.regionCount,
    (value) => {
      game.renderer.regionCount = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.tilePlane = image.readByte(34138);
  }

  image.bind(
    34138,
    () => game.renderer.tilePlane,
    (value) => {
      game.renderer.tilePlane = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.tilePlanePage = image.readByte(34157);
  }

  image.bind(
    34157,
    () => game.renderer.tilePlanePage,
    (value) => {
      game.renderer.tilePlanePage = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.tileLine = image.readByte(34175);
  }

  image.bind(
    34175,
    () => game.renderer.tileLine,
    (value) => {
      game.renderer.tileLine = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.firstTileColumn = image.readByte(34173);
  }

  image.bind(
    34173,
    () => game.renderer.firstTileColumn,
    (value) => {
      game.renderer.firstTileColumn = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.lastTileColumn = image.readByte(34174);
  }

  image.bind(
    34174,
    () => game.renderer.lastTileColumn,
    (value) => {
      game.renderer.lastTileColumn = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionWidth = image.readByte(34180);
  }

  image.bind(
    34180,
    () => game.renderer.regionWidth,
    (value) => {
      game.renderer.regionWidth = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionHeight = image.readByte(34181);
  }

  image.bind(
    34181,
    () => game.renderer.regionHeight,
    (value) => {
      game.renderer.regionHeight = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.requestedRegions = image.readByte(34182);
  }

  image.bind(
    34182,
    () => game.renderer.requestedRegions,
    (value) => {
      game.renderer.requestedRegions = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.currentRegionMask = image.readByte(34184);
  }

  image.bind(
    34184,
    () => game.renderer.currentRegionMask,
    (value) => {
      game.renderer.currentRegionMask = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionLeft = image.readByte(34153);
  }

  image.bind(
    34153,
    () => game.renderer.regionLeft,
    (value) => {
      game.renderer.regionLeft = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionRight = image.readByte(34154);
  }

  image.bind(
    34154,
    () => game.renderer.regionRight,
    (value) => {
      game.renderer.regionRight = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionTop = image.readByte(34155);
  }

  image.bind(
    34155,
    () => game.renderer.regionTop,
    (value) => {
      game.renderer.regionTop = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.regionBottom = image.readByte(34156);
  }

  image.bind(
    34156,
    () => game.renderer.regionBottom,
    (value) => {
      game.renderer.regionBottom = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.cacheMode = image.readByte(34618);
  }

  image.bind(
    34618,
    () => game.renderer.cacheMode,
    (value) => {
      game.renderer.cacheMode = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.leftByteOffset = image.readWord(38706);
  }

  image.bind(
    38706,
    () => game.renderer.leftByteOffset,
    (value) => {
      game.renderer.leftByteOffset = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.egaLeftByteOffset = image.readWord(41312);
  }

  image.bind(
    41312,
    () => game.renderer.egaLeftByteOffset,
    (value) => {
      game.renderer.egaLeftByteOffset = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.savedMode = image.readByte(6284);
  }

  image.bind(
    6284,
    () => game.renderer.savedMode,
    (value) => {
      game.renderer.savedMode = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.savedPhase = image.readByte(6286);
  }

  image.bind(
    6286,
    () => game.renderer.savedPhase,
    (value) => {
      game.renderer.savedPhase = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.baseHeight = image.readByte(30399);
  }

  image.bind(
    30399,
    () => game.renderer.baseHeight,
    (value) => {
      game.renderer.baseHeight = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.firstBandHeight = image.readByte(30400);
  }

  image.bind(
    30400,
    () => game.renderer.firstBandHeight,
    (value) => {
      game.renderer.firstBandHeight = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.secondBandHeight = image.readByte(30401);
  }

  image.bind(
    30401,
    () => game.renderer.secondBandHeight,
    (value) => {
      game.renderer.secondBandHeight = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.thirdBandHeight = image.readByte(30402);
  }

  image.bind(
    30402,
    () => game.renderer.thirdBandHeight,
    (value) => {
      game.renderer.thirdBandHeight = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.bandX = image.readByte(30403);
  }

  image.bind(
    30403,
    () => game.renderer.bandX,
    (value) => {
      game.renderer.bandX = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.firstBandX = image.readByte(30428);
  }

  image.bind(
    30428,
    () => game.renderer.firstBandX,
    (value) => {
      game.renderer.firstBandX = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.firstBandY = image.readByte(30429);
  }

  image.bind(
    30429,
    () => game.renderer.firstBandY,
    (value) => {
      game.renderer.firstBandY = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.framePulse = image.readByte(32654);
  }

  image.bind(
    32654,
    () => game.renderer.framePulse,
    (value) => {
      game.renderer.framePulse = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.copyBottom = image.readByte(32710);
  }

  image.bind(
    32710,
    () => game.renderer.copyBottom,
    (value) => {
      game.renderer.copyBottom = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.copyTop = image.readByte(32711);
  }

  image.bind(
    32711,
    () => game.renderer.copyTop,
    (value) => {
      game.renderer.copyTop = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.initialBandEnd = image.readByte(725);
  }

  image.bind(
    725,
    () => game.renderer.initialBandEnd,
    (value) => {
      game.renderer.initialBandEnd = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.firstBandEnd = image.readByte(726);
  }

  image.bind(
    726,
    () => game.renderer.firstBandEnd,
    (value) => {
      game.renderer.firstBandEnd = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.secondBandEnd = image.readByte(727);
  }

  image.bind(
    727,
    () => game.renderer.secondBandEnd,
    (value) => {
      game.renderer.secondBandEnd = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.thirdBandEnd = image.readByte(728);
  }

  image.bind(
    728,
    () => game.renderer.thirdBandEnd,
    (value) => {
      game.renderer.thirdBandEnd = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.restoredBandEnd = image.readByte(729);
  }

  image.bind(
    729,
    () => game.renderer.restoredBandEnd,
    (value) => {
      game.renderer.restoredBandEnd = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.firstTransitionEnd = image.readByte(730);
  }

  image.bind(
    730,
    () => game.renderer.firstTransitionEnd,
    (value) => {
      game.renderer.firstTransitionEnd = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.secondTransitionEnd = image.readByte(731);
  }

  image.bind(
    731,
    () => game.renderer.secondTransitionEnd,
    (value) => {
      game.renderer.secondTransitionEnd = value;
    },
    1,
  );

  if (initialize) {
    game.entities.framesPending = image.readByte(30062);
  }

  image.bind(
    30062,
    () => game.entities.framesPending,
    (value) => {
      game.entities.framesPending = value;
    },
    1,
  );

  if (initialize) {
    game.entities.requestedAssetVariant = image.readByte(30095);
  }

  image.bind(
    30095,
    () => game.entities.requestedAssetVariant,
    (value) => {
      game.entities.requestedAssetVariant = value;
    },
    1,
  );

  if (initialize) {
    game.entities.interactionNear = image.readByte(30101);
  }

  image.bind(
    30101,
    () => game.entities.interactionNear,
    (value) => {
      game.entities.interactionNear = value;
    },
    1,
  );

  if (initialize) {
    game.entities.interactionFar = image.readByte(30102);
  }

  image.bind(
    30102,
    () => game.entities.interactionFar,
    (value) => {
      game.entities.interactionFar = value;
    },
    1,
  );

  if (initialize) {
    game.entities.callbackResult = image.readByte(30107);
  }

  image.bind(
    30107,
    () => game.entities.callbackResult,
    (value) => {
      game.entities.callbackResult = value;
    },
    1,
  );

  if (initialize) {
    game.entities.playerAnchorCorrection = image.readByte(11170);
  }

  image.bind(
    11170,
    () => game.entities.playerAnchorCorrection,
    (value) => {
      game.entities.playerAnchorCorrection = value;
    },
    1,
  );

  if (initialize) {
    game.entities.callbackProbeA = image.readByte(21682);
  }

  image.bind(
    21682,
    () => game.entities.callbackProbeA,
    (value) => {
      game.entities.callbackProbeA = value;
    },
    1,
  );

  if (initialize) {
    game.entities.callbackProbeB = image.readByte(22338);
  }

  image.bind(
    22338,
    () => game.entities.callbackProbeB,
    (value) => {
      game.entities.callbackProbeB = value;
    },
    1,
  );

  if (initialize) {
    game.entities.verticalPhase = image.readByte(23155);
  }

  image.bind(
    23155,
    () => game.entities.verticalPhase,
    (value) => {
      game.entities.verticalPhase = value;
    },
    1,
  );

  if (initialize) {
    game.entities.rewardProbe = image.readByte(23731);
  }

  image.bind(
    23731,
    () => game.entities.rewardProbe,
    (value) => {
      game.entities.rewardProbe = value;
    },
    1,
  );

  if (initialize) {
    game.entities.facingSnapshot = decodeFacing(image.readByte(24538));
    game.entities.recovery.x = image.readWord(24535);
    const counter = image.readByte(24537);

    game.entities.recovery.ticksRemaining = counter === 0 ? 0 : 256 - counter;
  }

  image.bind(
    24538,
    () => game.entities.facingSnapshot,
    (value) => {
      game.entities.facingSnapshot = decodeFacing(value);
    },
    1,
  );
  image.bind(
    24535,
    () => game.entities.recovery.x,
    (value) => {
      game.entities.recovery.x = value;
    },
    2,
  );
  image.bind(
    24537,
    () => (256 - game.entities.recovery.ticksRemaining) % 256,
    (value) => {
      game.entities.recovery.ticksRemaining = value === 0 ? 0 : 256 - value;
    },
    1,
  );

  if (initialize) {
    game.entities.callbackDecision = image.readByte(19637);
  }

  image.bind(
    19637,
    () => game.entities.callbackDecision,
    (value) => {
      game.entities.callbackDecision = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.workspace.descriptorPointer = image.readWord(30022);
  }

  image.bind(
    30022,
    () => game.renderer.workspace.descriptorPointer,
    (value) => {
      game.renderer.workspace.descriptorPointer = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.workspace.motionCalculation = image.readWord(30048);
  }

  image.bind(
    30048,
    () => game.renderer.workspace.motionCalculation,
    (value) => {
      game.renderer.workspace.motionCalculation = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.workspace.spriteBank = image.readWord(12405);
  }

  image.bind(
    12405,
    () => game.renderer.workspace.spriteBank,
    (value) => {
      game.renderer.workspace.spriteBank = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.workspace.assetColumns = image.readByte(10846);
  }

  image.bind(
    10846,
    () => game.renderer.workspace.assetColumns,
    (value) => {
      game.renderer.workspace.assetColumns = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.workspace.assetRow = image.readByte(10847);
  }

  image.bind(
    10847,
    () => game.renderer.workspace.assetRow,
    (value) => {
      game.renderer.workspace.assetRow = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.workspace.assetColumn = image.readByte(10848);
  }

  image.bind(
    10848,
    () => game.renderer.workspace.assetColumn,
    (value) => {
      game.renderer.workspace.assetColumn = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.workspace.assetParameter = image.readByte(10849);
  }

  image.bind(
    10849,
    () => game.renderer.workspace.assetParameter,
    (value) => {
      game.renderer.workspace.assetParameter = value;
    },
    1,
  );

  if (initialize) {
    game.audio.currentCommandStream = image.readWord(25236);
  }

  image.bind(
    25236,
    () => game.audio.currentCommandStream,
    (value) => {
      game.audio.currentCommandStream = value;
    },
    2,
  );

  if (initialize) {
    game.audio.currentPattern = image.readWord(25238);
  }

  image.bind(
    25238,
    () => game.audio.currentPattern,
    (value) => {
      game.audio.currentPattern = value;
    },
    2,
  );

  if (initialize) {
    game.audio.currentInstrument = image.readWord(25240);
  }

  image.bind(
    25240,
    () => game.audio.currentInstrument,
    (value) => {
      game.audio.currentInstrument = value;
    },
    2,
  );

  if (initialize) {
    game.audio.modulationControl = image.readByte(25576);
  }

  image.bind(
    25576,
    () => game.audio.modulationControl,
    (value) => {
      game.audio.modulationControl = value;
    },
    1,
  );

  if (initialize) {
    game.audio.masterVolume = image.readByte(25577);
  }

  image.bind(
    25577,
    () => game.audio.masterVolume,
    (value) => {
      game.audio.masterVolume = value;
    },
    1,
  );

  if (initialize) {
    game.audio.noiseControl = image.readByte(25578);
  }

  image.bind(
    25578,
    () => game.audio.noiseControl,
    (value) => {
      game.audio.noiseControl = value;
    },
    1,
  );

  if (initialize) {
    game.audio.envelopeReset = image.readByte(25579);
  }

  image.bind(
    25579,
    () => game.audio.envelopeReset,
    (value) => {
      game.audio.envelopeReset = value;
    },
    1,
  );

  if (initialize) {
    game.audio.modulationParameterA = image.readByte(25580);
  }

  image.bind(
    25580,
    () => game.audio.modulationParameterA,
    (value) => {
      game.audio.modulationParameterA = value;
    },
    1,
  );

  if (initialize) {
    game.audio.modulationParameterB = image.readByte(25581);
  }

  image.bind(
    25581,
    () => game.audio.modulationParameterB,
    (value) => {
      game.audio.modulationParameterB = value;
    },
    1,
  );

  if (initialize) {
    game.audio.musicInitialized = image.readByte(25582);
  }

  image.bind(
    25582,
    () => game.audio.musicInitialized,
    (value) => {
      game.audio.musicInitialized = value;
    },
    1,
  );

  if (initialize) {
    game.audio.fadeCounter = image.readByte(25583);
  }

  image.bind(
    25583,
    () => game.audio.fadeCounter,
    (value) => {
      game.audio.fadeCounter = value;
    },
    1,
  );

  if (initialize) {
    game.audio.effectControl = image.readByte(25584);
  }

  image.bind(
    25584,
    () => game.audio.effectControl,
    (value) => {
      game.audio.effectControl = value;
    },
    1,
  );

  if (initialize) {
    game.audio.tickReload = image.readByte(25672);
  }

  image.bind(
    25672,
    () => game.audio.tickReload,
    (value) => {
      game.audio.tickReload = value;
    },
    1,
  );

  if (initialize) {
    game.audio.glideHigh = image.readByte(25673);
  }

  image.bind(
    25673,
    () => game.audio.glideHigh,
    (value) => {
      game.audio.glideHigh = value;
    },
    1,
  );

  if (initialize) {
    game.audio.glideLow = image.readByte(25674);
  }

  image.bind(
    25674,
    () => game.audio.glideLow,
    (value) => {
      game.audio.glideLow = value;
    },
    1,
  );

  if (initialize) {
    game.audio.patternBase = image.readWord(27469);
  }

  image.bind(
    27469,
    () => game.audio.patternBase,
    (value) => {
      game.audio.patternBase = value;
    },
    2,
  );

  if (initialize) {
    game.audio.patternDirectoryLow = image.readWord(26498);
  }

  image.bind(
    26498,
    () => game.audio.patternDirectoryLow,
    (value) => {
      game.audio.patternDirectoryLow = value;
    },
    2,
  );

  if (initialize) {
    game.audio.patternDirectoryHigh = image.readWord(26527);
  }

  image.bind(
    26527,
    () => game.audio.patternDirectoryHigh,
    (value) => {
      game.audio.patternDirectoryHigh = value;
    },
    2,
  );

  if (initialize) {
    game.audio.outputModulation = image.readByte(34116);
  }

  image.bind(
    34116,
    () => game.audio.outputModulation,
    (value) => {
      game.audio.outputModulation = value;
    },
    1,
  );

  if (initialize) {
    game.audio.outputVolume = image.readByte(34117);
  }

  image.bind(
    34117,
    () => game.audio.outputVolume,
    (value) => {
      game.audio.outputVolume = value;
    },
    1,
  );

  if (initialize) {
    game.input.pollingParameterA = image.readByte(34124);
  }

  image.bind(
    34124,
    () => game.input.pollingParameterA,
    (value) => {
      game.input.pollingParameterA = value;
    },
    1,
  );

  if (initialize) {
    game.input.pollingParameterB = image.readByte(34125);
  }

  image.bind(
    34125,
    () => game.input.pollingParameterB,
    (value) => {
      game.input.pollingParameterB = value;
    },
    1,
  );

  if (initialize) {
    game.highScores.blinkCharacter = image.readByte(9757);
  }

  image.bind(
    9757,
    () => game.highScores.blinkCharacter,
    (value) => {
      game.highScores.blinkCharacter = value;
    },
    1,
  );

  if (initialize) {
    game.highScores.highlightAddress = image.readWord(9312);
  }

  image.bind(
    9312,
    () => game.highScores.highlightAddress,
    (value) => {
      game.highScores.highlightAddress = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.colorRow = image.readWord(34161);
  }

  image.bind(
    34161,
    () => game.renderer.colorRow,
    (value) => {
      game.renderer.colorRow = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.tileRow = image.readWord(34165);
  }

  image.bind(
    34165,
    () => game.renderer.tileRow,
    (value) => {
      game.renderer.tileRow = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.tilePixels = image.readWord(34167);
  }

  image.bind(
    34167,
    () => game.renderer.tilePixels,
    (value) => {
      game.renderer.tilePixels = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.destinationRow = image.readWord(34169);
  }

  image.bind(
    34169,
    () => game.renderer.destinationRow,
    (value) => {
      game.renderer.destinationRow = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.rectangleWords = image.readWord(34171);
  }

  image.bind(
    34171,
    () => game.renderer.rectangleWords,
    (value) => {
      game.renderer.rectangleWords = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.tileBankEnd = image.readWord(34178);
  }

  image.bind(
    34178,
    () => game.renderer.tileBankEnd,
    (value) => {
      game.renderer.tileBankEnd = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.rectangleWidth = image.readWord(34241);
  }

  image.bind(
    34241,
    () => game.renderer.rectangleWidth,
    (value) => {
      game.renderer.rectangleWidth = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.paletteRow = image.readWord(34243);
  }

  image.bind(
    34243,
    () => game.renderer.paletteRow,
    (value) => {
      game.renderer.paletteRow = value;
    },
    2,
  );

  if (initialize) {
    game.renderer.monoPalette = image.readWord(38704);
  }

  image.bind(
    38704,
    () => game.renderer.monoPalette,
    (value) => {
      game.renderer.monoPalette = value;
    },
    2,
  );

  for (let index = 0; index < 16; index++) {
    if (initialize) {
      game.renderer.derivedX[index] = image.readByte(30404 + index);
    }

    image.bind(
      30404 + index,
      () => requiredAt(game.renderer.derivedX, index),
      (value) => {
        game.renderer.derivedX[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 4; index++) {
    if (initialize) {
      game.renderer.derivedMasks[index] = image.readByte(30420 + index);
    }

    image.bind(
      30420 + index,
      () => requiredAt(game.renderer.derivedMasks, index),
      (value) => {
        game.renderer.derivedMasks[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 8; index++) {
    if (initialize) {
      game.renderer.spriteChoices[index] = image.readByte(34085 + index);
    }

    image.bind(
      34085 + index,
      () => requiredAt(game.renderer.spriteChoices, index),
      (value) => {
        game.renderer.spriteChoices[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 8; index++) {
    if (initialize) {
      game.renderer.monoColors[index] = image.readByte(34186 + index);
    }

    image.bind(
      34186 + index,
      () => requiredAt(game.renderer.monoColors, index),
      (value) => {
        game.renderer.monoColors[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      game.audio.savedPatternBank[index] = image.readWord(27471 + index * 2);
    }

    image.bind(
      27471 + index * 2,
      () => requiredAt(game.audio.savedPatternBank, index),
      (value) => {
        game.audio.savedPatternBank[index] = value;
      },
      2,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      game.renderer.workspace.savedScore[index] = image.readByte(30809 + index);
    }

    image.bind(
      30809 + index,
      () => requiredAt(game.renderer.workspace.savedScore, index),
      (value) => {
        game.renderer.workspace.savedScore[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).gate = image.readByte(25486 + index);
    }

    image.bind(
      25486 + index,
      () => requiredAt(game.audio.tracks, index).gate,
      (value) => {
        requiredAt(game.audio.tracks, index).gate = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).envelopeAttack = image.readByte(25492 + index);
    }

    image.bind(
      25492 + index,
      () => requiredAt(game.audio.tracks, index).envelopeAttack,
      (value) => {
        requiredAt(game.audio.tracks, index).envelopeAttack = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).envelopeDecay = image.readByte(25498 + index);
    }

    image.bind(
      25498 + index,
      () => requiredAt(game.audio.tracks, index).envelopeDecay,
      (value) => {
        requiredAt(game.audio.tracks, index).envelopeDecay = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).envelopePhase = image.readByte(25504 + index);
    }

    image.bind(
      25504 + index,
      () => requiredAt(game.audio.tracks, index).envelopePhase,
      (value) => {
        requiredAt(game.audio.tracks, index).envelopePhase = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).instrumentParameter4 = image.readByte(25510 + index);
    }

    image.bind(
      25510 + index,
      () => requiredAt(game.audio.tracks, index).instrumentParameter4,
      (value) => {
        requiredAt(game.audio.tracks, index).instrumentParameter4 = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).instrumentParameter5 = image.readByte(25516 + index);
    }

    image.bind(
      25516 + index,
      () => requiredAt(game.audio.tracks, index).instrumentParameter5,
      (value) => {
        requiredAt(game.audio.tracks, index).instrumentParameter5 = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).volume = image.readByte(25522 + index);
    }

    image.bind(
      25522 + index,
      () => requiredAt(game.audio.tracks, index).volume,
      (value) => {
        requiredAt(game.audio.tracks, index).volume = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).noise = image.readByte(25528 + index);
    }

    image.bind(
      25528 + index,
      () => requiredAt(game.audio.tracks, index).noise,
      (value) => {
        requiredAt(game.audio.tracks, index).noise = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).glideEnabled = image.readByte(25534 + index);
    }

    image.bind(
      25534 + index,
      () => requiredAt(game.audio.tracks, index).glideEnabled,
      (value) => {
        requiredAt(game.audio.tracks, index).glideEnabled = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).glideStep =
        (requiredAt(game.audio.tracks, index).glideStep & 65280) |
        (image.readByte(25540 + index) & 255);
    }

    image.bind(
      25540 + index,
      () => requiredAt(game.audio.tracks, index).glideStep & 255,
      (value) => {
        requiredAt(game.audio.tracks, index).glideStep =
          (requiredAt(game.audio.tracks, index).glideStep & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).octaveOffset = image.readByte(25546 + index);
    }

    image.bind(
      25546 + index,
      () => requiredAt(game.audio.tracks, index).octaveOffset,
      (value) => {
        requiredAt(game.audio.tracks, index).octaveOffset = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoEnabled = image.readByte(25552 + index);
    }

    image.bind(
      25552 + index,
      () => requiredAt(game.audio.tracks, index).vibratoEnabled,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoEnabled = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoGated = image.readByte(25558 + index);
    }

    image.bind(
      25558 + index,
      () => requiredAt(game.audio.tracks, index).vibratoGated,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoGated = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoStep = image.readByte(25564 + index);
    }

    image.bind(
      25564 + index,
      () => requiredAt(game.audio.tracks, index).vibratoStep,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoStep = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoPeriod = image.readByte(25570 + index);
    }

    image.bind(
      25570 + index,
      () => requiredAt(game.audio.tracks, index).vibratoPeriod,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoPeriod = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).status = image.readByte(25588 + index);
    }

    image.bind(
      25588 + index,
      () => requiredAt(game.audio.tracks, index).status,
      (value) => {
        requiredAt(game.audio.tracks, index).status = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).commandCursor = image.readByte(25618 + index);
    }

    image.bind(
      25618 + index,
      () => requiredAt(game.audio.tracks, index).commandCursor,
      (value) => {
        requiredAt(game.audio.tracks, index).commandCursor = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).patternPending = image.readByte(25624 + index);
    }

    image.bind(
      25624 + index,
      () => requiredAt(game.audio.tracks, index).patternPending,
      (value) => {
        requiredAt(game.audio.tracks, index).patternPending = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).patternCursor = image.readByte(25630 + index);
    }

    image.bind(
      25630 + index,
      () => requiredAt(game.audio.tracks, index).patternCursor,
      (value) => {
        requiredAt(game.audio.tracks, index).patternCursor = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).noteTicks = image.readByte(25636 + index);
    }

    image.bind(
      25636 + index,
      () => requiredAt(game.audio.tracks, index).noteTicks,
      (value) => {
        requiredAt(game.audio.tracks, index).noteTicks = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).releaseTicks = image.readByte(25642 + index);
    }

    image.bind(
      25642 + index,
      () => requiredAt(game.audio.tracks, index).releaseTicks,
      (value) => {
        requiredAt(game.audio.tracks, index).releaseTicks = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).noteFlags = image.readByte(25648 + index);
    }

    image.bind(
      25648 + index,
      () => requiredAt(game.audio.tracks, index).noteFlags,
      (value) => {
        requiredAt(game.audio.tracks, index).noteFlags = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).octave = image.readByte(25654 + index);
    }

    image.bind(
      25654 + index,
      () => requiredAt(game.audio.tracks, index).octave,
      (value) => {
        requiredAt(game.audio.tracks, index).octave = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).note = image.readByte(25660 + index);
    }

    image.bind(
      25660 + index,
      () => requiredAt(game.audio.tracks, index).note,
      (value) => {
        requiredAt(game.audio.tracks, index).note = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).tickCountdown = image.readByte(25666 + index);
    }

    image.bind(
      25666 + index,
      () => requiredAt(game.audio.tracks, index).tickCountdown,
      (value) => {
        requiredAt(game.audio.tracks, index).tickCountdown = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).envelopeCounter = image.readByte(25681 + index);
    }

    image.bind(
      25681 + index,
      () => requiredAt(game.audio.tracks, index).envelopeCounter,
      (value) => {
        requiredAt(game.audio.tracks, index).envelopeCounter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).volumeCounter = image.readByte(25686 + index);
    }

    image.bind(
      25686 + index,
      () => requiredAt(game.audio.tracks, index).volumeCounter,
      (value) => {
        requiredAt(game.audio.tracks, index).volumeCounter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).attackCounter = image.readByte(25692 + index);
    }

    image.bind(
      25692 + index,
      () => requiredAt(game.audio.tracks, index).attackCounter,
      (value) => {
        requiredAt(game.audio.tracks, index).attackCounter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).decayCounter = image.readByte(25698 + index);
    }

    image.bind(
      25698 + index,
      () => requiredAt(game.audio.tracks, index).decayCounter,
      (value) => {
        requiredAt(game.audio.tracks, index).decayCounter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).glideStep =
        (requiredAt(game.audio.tracks, index).glideStep & 255) |
        ((image.readByte(25728 + index) & 255) << 8);
    }

    image.bind(
      25728 + index,
      () => requiredAt(game.audio.tracks, index).glideStep >>> 8,
      (value) => {
        requiredAt(game.audio.tracks, index).glideStep =
          (requiredAt(game.audio.tracks, index).glideStep & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).loopCounter = image.readByte(25734 + index);
    }

    image.bind(
      25734 + index,
      () => requiredAt(game.audio.tracks, index).loopCounter,
      (value) => {
        requiredAt(game.audio.tracks, index).loopCounter = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoDirection = image.readByte(27692 + index);
    }

    image.bind(
      27692 + index,
      () => requiredAt(game.audio.tracks, index).vibratoDirection,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoDirection = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoRestart = image.readByte(27698 + index);
    }

    image.bind(
      27698 + index,
      () => requiredAt(game.audio.tracks, index).vibratoRestart,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoRestart = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).lastTargetLow = image.readByte(27704 + index);
    }

    image.bind(
      27704 + index,
      () => requiredAt(game.audio.tracks, index).lastTargetLow,
      (value) => {
        requiredAt(game.audio.tracks, index).lastTargetLow = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoPitch =
        (requiredAt(game.audio.tracks, index).vibratoPitch & 65280) |
        (image.readByte(27710 + index) & 255);
    }

    image.bind(
      27710 + index,
      () => requiredAt(game.audio.tracks, index).vibratoPitch & 255,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoPitch =
          (requiredAt(game.audio.tracks, index).vibratoPitch & 65280) | (value & 255);
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoPitch =
        (requiredAt(game.audio.tracks, index).vibratoPitch & 255) |
        ((image.readByte(27716 + index) & 255) << 8);
    }

    image.bind(
      27716 + index,
      () => requiredAt(game.audio.tracks, index).vibratoPitch >>> 8,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoPitch =
          (requiredAt(game.audio.tracks, index).vibratoPitch & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).vibratoTicks = image.readByte(27722 + index);
    }

    image.bind(
      27722 + index,
      () => requiredAt(game.audio.tracks, index).vibratoTicks,
      (value) => {
        requiredAt(game.audio.tracks, index).vibratoTicks = value;
      },
      1,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).commandStream = image.readWord(25594 + index * 2);
    }

    image.bind(
      25594 + index * 2,
      () => requiredAt(game.audio.tracks, index).commandStream,
      (value) => {
        requiredAt(game.audio.tracks, index).commandStream = value;
      },
      2,
    );
  }

  for (let index = 0; index < 6; index++) {
    if (initialize) {
      requiredAt(game.audio.tracks, index).pattern = image.readWord(25606 + index * 2);
    }

    image.bind(
      25606 + index * 2,
      () => requiredAt(game.audio.tracks, index).pattern,
      (value) => {
        requiredAt(game.audio.tracks, index).pattern = value;
      },
      2,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      requiredAt(game.audio.voices, index).cachedPitch =
        (requiredAt(game.audio.voices, index).cachedPitch & 255) |
        ((image.readByte(36213 + index) & 255) << 8);
    }

    image.bind(
      36213 + index,
      () => requiredAt(game.audio.voices, index).cachedPitch >>> 8,
      (value) => {
        requiredAt(game.audio.voices, index).cachedPitch =
          (requiredAt(game.audio.voices, index).cachedPitch & 255) | ((value & 255) << 8);
      },
      1,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      requiredAt(game.audio.voices, index).cachedPitch =
        (requiredAt(game.audio.voices, index).cachedPitch & 65280) |
        (image.readByte(36216 + index) & 255);
    }

    image.bind(
      36216 + index,
      () => requiredAt(game.audio.voices, index).cachedPitch & 255,
      (value) => {
        requiredAt(game.audio.voices, index).cachedPitch =
          (requiredAt(game.audio.voices, index).cachedPitch & 65280) | (value & 255);
      },
      1,
    );
  }

  if(initialize){  game.resources.framePixels.set(image.bytes.subarray(49152, 49152 + 5120));}
  image.bindBuffer(49152, game.resources.framePixels);
  if(initialize){  game.resources.primaryTiles.set(image.bytes.subarray(54272, 54272 + 1024));}
  image.bindBuffer(54272, game.resources.primaryTiles);
  if(initialize){  game.resources.tilePatterns.set(image.bytes.subarray(55296, 55296 + 4096));}
  image.bindBuffer(55296, game.resources.tilePatterns);
  if(initialize){  game.resources.overlayTiles.set(image.bytes.subarray(59392, 59392 + 1024));}
  image.bindBuffer(59392, game.resources.overlayTiles);
  if(initialize){  game.resources.resourceTail.set(image.bytes.subarray(60416, 60416 + 5120));}
  image.bindBuffer(60416, game.resources.resourceTail);

  if (initialize) {
    game.timing.waitCountdown = image.readByte(30037);
  }

  image.bind(
    30037,
    () => game.timing.waitCountdown,
    (value) => {
      game.timing.waitCountdown = value;
    },
    1,
  );

  for (let index = 0; index < 16; index++) {
    if (initialize) {
      game.entities.stageActionLookup[index] = image.readByte(16995 + index);
    }

    image.bind(
      16995 + index,
      () => requiredAt(game.entities.stageActionLookup, index),
      (value) => {
        game.entities.stageActionLookup[index] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.background.active = image.readByte(6230);
  }

  image.bind(
    6230,
    () => game.background.active,
    (value) => {
      game.background.active = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.defaultForegroundColor = image.readByte(30091);
  }

  image.bind(
    30091,
    () => game.renderer.defaultForegroundColor,
    (value) => {
      game.renderer.defaultForegroundColor = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.adapterParameterA = image.readByte(34136);
  }

  image.bind(
    34136,
    () => game.renderer.adapterParameterA,
    (value) => {
      game.renderer.adapterParameterA = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.adapterParameterB = image.readByte(34137);
  }

  image.bind(
    34137,
    () => game.renderer.adapterParameterB,
    (value) => {
      game.renderer.adapterParameterB = value;
    },
    1,
  );

  for (let index = 0; index < 4; index++) {
    if (initialize) {
      game.background.responses[index] = image.readByte(8193 + index);
    }

    image.bind(
      8193 + index,
      () => requiredAt(game.background.responses, index),
      (value) => {
        game.background.responses[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).initialDestinationLow = image.readByte(
        30448 + index,
      );
    }

    image.bind(
      30448 + index,
      () => requiredAt(game.background.columns, index).initialDestinationLow,
      (value) => {
        requiredAt(game.background.columns, index).initialDestinationLow = value;
      },
      1,
    );
  }

  for (let index = 0; index < 7; index++) {
    if (initialize) {
      requiredAt(game.background.columns, index).initialDestinationHigh = image.readByte(
        30455 + index,
      );
    }

    image.bind(
      30455 + index,
      () => requiredAt(game.background.columns, index).initialDestinationHigh,
      (value) => {
        requiredAt(game.background.columns, index).initialDestinationHigh = value;
      },
      1,
    );
  }

  if (initialize) {
    game.entities.boundaryMeasurement = image.readByte(30253);
  }

  image.bind(
    30253,
    () => game.entities.boundaryMeasurement,
    (value) => {
      game.entities.boundaryMeasurement = value;
    },
    1,
  );

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      game.hud.leaderName[index] = image.readByte(4080 + index);
    }

    image.bind(
      4080 + index,
      () => requiredAt(game.hud.leaderName, index),
      (value) => {
        game.hud.leaderName[index] = value;
      },
      1,
    );
  }

  if (initialize) {
    game.renderer.pendingBounds.left = image.readByte(32615);
  }

  image.bind(
    32615,
    () => game.renderer.pendingBounds.left,
    (value) => {
      game.renderer.pendingBounds.left = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.pendingBounds.right = image.readByte(32616);
  }

  image.bind(
    32616,
    () => game.renderer.pendingBounds.right,
    (value) => {
      game.renderer.pendingBounds.right = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.pendingBounds.top = image.readByte(32617);
  }

  image.bind(
    32617,
    () => game.renderer.pendingBounds.top,
    (value) => {
      game.renderer.pendingBounds.top = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.pendingBounds.bottom = image.readByte(32618);
  }

  image.bind(
    32618,
    () => game.renderer.pendingBounds.bottom,
    (value) => {
      game.renderer.pendingBounds.bottom = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.flushBounds.left = image.readByte(32705);
  }

  image.bind(
    32705,
    () => game.renderer.flushBounds.left,
    (value) => {
      game.renderer.flushBounds.left = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.flushBounds.right = image.readByte(32706);
  }

  image.bind(
    32706,
    () => game.renderer.flushBounds.right,
    (value) => {
      game.renderer.flushBounds.right = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.flushBounds.top = image.readByte(32707);
  }

  image.bind(
    32707,
    () => game.renderer.flushBounds.top,
    (value) => {
      game.renderer.flushBounds.top = value;
    },
    1,
  );

  if (initialize) {
    game.renderer.flushBounds.bottom = image.readByte(32708);
  }

  image.bind(
    32708,
    () => game.renderer.flushBounds.bottom,
    (value) => {
      game.renderer.flushBounds.bottom = value;
    },
    1,
  );

  for (let index = 0; index < 8; index++) {
    if (initialize) {
      game.renderer.spriteActions[index] = image.readByte(0x7667 + index);
    }

    image.bind(
      0x7667 + index,
      () => requiredAt(game.renderer.spriteActions, index),
      (value) => {
        game.renderer.spriteActions[index] = value;
      },
      1,
    );
  }

  for (let index = 0; index < 3; index++) {
    if (initialize) {
      const period = image.readByte(36207 + index) | (image.readByte(36210 + index) << 8);

      requiredAt(game.audio.voices, index).frequencyHz = frequencyFromPeriod(period);
    }

    image.bind(
      36207 + index,
      () => periodFromFrequency(requiredAt(game.audio.voices, index).frequencyHz) & 255,
      (value) => {
        const voice = requiredAt(game.audio.voices, index);

        voice.frequencyHz = frequencyFromPeriod(
          (periodFromFrequency(voice.frequencyHz) & 65280) | value,
        );
      },
      1,
    );
    image.bind(
      36210 + index,
      () => periodFromFrequency(requiredAt(game.audio.voices, index).frequencyHz) >>> 8,
      (value) => {
        const voice = requiredAt(game.audio.voices, index);

        voice.frequencyHz = frequencyFromPeriod(
          (periodFromFrequency(voice.frequencyHz) & 255) | (value << 8),
        );
      },
      1,
    );
  }
}
