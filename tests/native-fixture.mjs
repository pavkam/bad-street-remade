import { originalKeyChange, originalMenuValue, originalScans } from './components/keyboard.mjs';
import { installReferenceActors } from './actor-reference.mjs';
import { createOriginalRendererScratch } from '../tools/verification/data-codecs/renderer-scratch.mjs';

const actorDefaults = JSON.parse(readFileSync('tools/verification/actors/actor-defaults.json'));

import { StageDirector as NativeStageDirector } from '../dist/game/world/stage.js';
import { installReferenceStage } from './stage-reference.mjs';
import { decodeProgramFixture } from './program-fixture.mjs';
import { levelOriginalContinuation } from './level-projection.mjs';
/** Original-address projection is verification-only. Production owns typed values and references. */
import { readFileSync } from 'node:fs';
import { GameComponents as NativeComponents } from '../dist/game/components.js';
import { GameResources } from '../.analysis/test-data-codecs/resource-reference.js';
import { decodeOriginalComponents } from '../.analysis/test-data-codecs/original-components.js';
import { decodeOriginalDefinitions } from '../.analysis/test-data-codecs/definitions.js';
import { createGameDataImage } from '../.analysis/test-data-codecs/game-data.js';
import { ACTION_STEPS } from '../.analysis/test-data-codecs/actors-action-programs.js';
import { STAGE_STEPS } from '../.analysis/test-data-codecs/stage-programs.js';
import { COMMAND_ACTIONS } from '../.analysis/test-data-codecs/actors-command-actions.js';
import { BACKGROUND_COLUMNS, BACKGROUND_LAYOUTS } from '../dist/data/backgrounds.js';
import { NOTE_PATTERNS, SOUND_SEQUENCES, SOUND_TRACKS } from '../dist/data/music.js';
import { SOUND_SEQUENCES as originalSequences } from '../.analysis/test-data-codecs/data-music.js';

const origins = JSON.parse(readFileSync('analysis/native-data-origins.json'));
const actionByAddress = new Map(
  origins.actions.map((address, index) => [address, ACTION_STEPS[index]]),
);
const stageByAddress = new Map(
  origins.stages.map((address, index) => [address, STAGE_STEPS[index]]),
);
const actionAddresses = new Map(ACTION_STEPS.map((node, index) => [node, origins.actions[index]]));
const stageAddresses = new Map(STAGE_STEPS.map((node, index) => [node, origins.stages[index]]));
const callbacks = new Map(
  Object.entries(origins.callbacks).map(([address, name]) => [name, Number(address)]),
);
const images = new WeakMap();
const fixtures = new WeakMap();
const dynamicAddresses = new WeakMap();
const dynamicPrograms = new WeakMap();

export function actionAt(address, image) {
  if (!address) {
    return null;
  }

  if (actionByAddress.has(address)) {
    return actionByAddress.get(address);
  }

  if (!image) {
    return null;
  }

  let cache = dynamicPrograms.get(image);

  if (!cache) {
    cache = new Map();
    dynamicPrograms.set(image, cache);
  }

  const key = `action:${address}`;

  if (cache.has(key)) {
    return cache.get(key);
  }

  const node = decodeProgramFixture(
    image,
    address,
    false,
    (a) => actionAt(a, image),
    (n, a) => {
      cache.set(key, n);
      dynamicAddresses.set(n, a);
    },
    (value) => origins.callbacks[value] ?? value,
  );

  cache.set(key, node);
  dynamicAddresses.set(node, address);

  return node;
}

export function stageAt(address, image) {
  if (!address) {
    return null;
  }

  if (stageByAddress.has(address)) {
    return stageByAddress.get(address);
  }

  if (!image) {
    return null;
  }

  let cache = dynamicPrograms.get(image);

  if (!cache) {
    cache = new Map();
    dynamicPrograms.set(image, cache);
  }

  const key = `stage:${address}`;

  if (cache.has(key)) {
    return cache.get(key);
  }

  const node = decodeProgramFixture(
    image,
    address,
    true,
    (a) => stageAt(a, image),
    (n, a) => {
      cache.set(key, n);
      dynamicAddresses.set(n, a);
    },
    (value) => value,
  );

  cache.set(key, node);
  dynamicAddresses.set(node, address);

  return node;
}

export const actionAddress = (step) => actionAddresses.get(step) ?? dynamicAddresses.get(step) ?? 0;
export const stageAddress = (step) => stageAddresses.get(step) ?? dynamicAddresses.get(step) ?? 0;

const projectedFields = new Set([
  'stageScriptCursor',
  'savedReturn',
  'scriptCursor',
  'interruptedScript',
  'returnScript',
  'scriptBase',
  'replacement',
  'token',
  'actionTable',
  'patternBase',
  'patternDirectoryHigh',
  'patternDirectoryLow',
  'savedPatternBank',
  'currentCommandStream',
  'commandStream',
  'currentPattern',
  'pattern',
  'commandCursor',
  'patternCursor',
  'currentInstrument',
  'backgroundStream',
  'backgroundDescriptorTable',
  'sourceCursor',
  'destinationCell',
  'initialDestinationHigh',
  'tileCursor',
  'colorRow',
  'paletteRow',
  'highlightAddress',
  'tileRow',
  'tileBankEnd',
  'tilePixels',
  'tilePlanePage',
  'monoPalette',
]);

function project(game, image) {
  const cache = new WeakMap();
  const raw = new Map();
  const extraActorGlobals = structuredClone(actorDefaults.globals);
  const extraActorItems = structuredClone(actorDefaults.items);
  const rendererScratch = createOriginalRendererScratch();
  // Both supported browser profiles use the original PC-speaker title-music path.
  const originalMachine = { hardwareProfile: 0xfe };
  const extraResources = {
    assetDestinationOffset: 0,
    filenameCharacters: Array(32).fill(0),
    framePixels: new Uint8Array(5120),
    tilePatterns: new Uint8Array(4096),
    resourceTail: new Uint8Array(5120),
  };
  const sequenceIndex = (patterns) =>
    SOUND_SEQUENCES.findIndex((sequence) => sequence.patterns === patterns);
  const bankValue = (index, part) => {
    const sequence = originalSequences[index];

    return !sequence
      ? 0
      : part === 'patternBase'
        ? sequence.patternBase
        : sequence.patternDirectory + Number(part === 'patternDirectoryHigh');
  };

  const pointers = (path) =>
    /entities\.items\.\d+\.(scriptCursor|interruptedScript|returnScript)$|entities\.scriptBase$|entities\.callbackBanks\.\d+\.replacement$/.test(
      path,
    );

  function encode(path, inputValue) {
    if (path === 'input.cachedKey') {
      return originalMenuValue(inputValue);
    }

    if (path === 'input.lastKeyboardScan') {
      const change = game.keyboard.lastChange;

      return change ? originalScans[change.key] | (change.pressed ? 0 : 0x80) : 0;
    }

    const motion = path.match(/^entities\.items\.(\d+)\.motionPacked$/);
    const item = motion ? game.entities.items[Number(motion[1])] : null;
    const value =
      item && !Object.hasOwn(item, 'motionPacked') ? Number(item.movingLeft) * 128 : inputValue;

    if (!projectedFields.has(path.slice(path.lastIndexOf('.') + 1))) {
      return value;
    }

    if (pointers(path)) {
      return actionAddress(value);
    }

    if (path === 'stage.stageScriptCursor' && game.stage.level) {
      return stageAddress(levelOriginalContinuation(game.stage.level));
    }

    if (/stage\.(stageScriptCursor|savedReturn)$/.test(path)) {
      return stageAddress(value);
    }

    if (/callbackBanks\.\d+\.token$/.test(path)) {
      return callbacks.get(value) ?? (typeof value === 'number' ? value : 0);
    }

    if (/entities\.items\.\d+\.actionTable$/.test(path)) {
      return origins.commandActions[COMMAND_ACTIONS.indexOf(value)] ?? raw.get(path) ?? 0;
    }

    if (/audio\.(patternBase|patternDirectoryHigh|patternDirectoryLow)$/.test(path)) {
      return bankValue(sequenceIndex(game.audio.patterns), path.split('.').at(-1));
    }

    if (path === 'audio.savedPatternBank') {
      return ['patternBase', 'patternDirectoryHigh', 'patternDirectoryLow'].map((part) =>
        bankValue(sequenceIndex(game.audio.savedPatterns), part),
      );
    }

    if (/audio\.(currentCommandStream|tracks\.\d+\.commandStream)$/.test(path)) {
      return origins.music.streams[SOUND_TRACKS.indexOf(value)]?.address ?? raw.get(path) ?? 0;
    }

    if (/audio\.(currentPattern|tracks\.\d+\.pattern)$/.test(path)) {
      return origins.music.patterns[NOTE_PATTERNS.indexOf(value)]?.address ?? raw.get(path) ?? 0;
    }

    if (/audio\.tracks\.\d+\.commandCursor$/.test(path)) {
      const track = game.audio.tracks[Number(path.split('.')[2])];

      return (
        origins.music.streams[SOUND_TRACKS.indexOf(track.commandStream)]?.positions[value] ?? value
      );
    }

    if (/audio\.tracks\.\d+\.patternCursor$/.test(path)) {
      const track = game.audio.tracks[Number(path.split('.')[2])];

      return (
        track.pattern
          .slice(0, value)
          .reduce((size, event) => size + (event.kind === 'note' ? 2 : 1), 0) +
        Number(track.pattern[value]?.kind === 'note')
      );
    }

    if (path === 'audio.currentInstrument') {
      return 0x718c + value * 21;
    }

    if (path === 'background.backgroundStream') {
      return (
        origins.backgrounds.streams[BACKGROUND_LAYOUTS.indexOf(game.background.layout)]?.[value] ??
        (raw.get(path) ?? 0) + value * 2
      );
    }

    if (path === 'background.backgroundDescriptorTable') {
      return game.background.layout.length ? 0x227c : 0;
    }

    if (/background\.columns\.\d+\.sourceCursor$/.test(path)) {
      const column = game.background.columns[Number(path.split('.')[2])];
      const index = BACKGROUND_COLUMNS.indexOf(column.source);

      return index < 0 ? 0 : origins.backgrounds.columns[index] + value * column.height;
    }

    if (/background\.columns\.\d+\.destinationCell$/.test(path)) {
      return value || (raw.get(path) ?? 0) >= 0xd400 ? value + 0xd400 : 0;
    }

    if (/background\.columns\.\d+\.initialDestinationHigh$/.test(path)) {
      return value ? value + 0xd4 : 0;
    }

    if (/background\.overlays\.\d+\.tileCursor$/.test(path)) {
      return value || (raw.get(path) ?? 0) >= 0xe800 ? value + 0xe800 : 0;
    }

    const offsets = {
      'renderer.colorRow': 0xe800,
      'renderer.paletteRow': 0x85c5,
      'highScores.highlightAddress': 0xe800,
    };

    if (path in offsets) {
      return value + offsets[path];
    }

    if (['renderer.tileRow', 'renderer.tileBankEnd'].includes(path)) {
      return value + (game.renderer.patternBank === 'intro' ? 0xe000 : 0xd400);
    }

    if (path === 'renderer.tilePixels') {
      return value + { intro: 0xc000, city: 0xc800, glyphs: 0xd000 }[game.renderer.patternBank];
    }

    if (path === 'renderer.tilePlanePage') {
      return 0xc0;
    }

    if (path === 'renderer.monoPalette') {
      return 0x8589 + value;
    }

    return value;
  }

  function decode(path, value, target) {
    if (path === 'input.cachedKey') {
      return value ? String.fromCharCode(value) : undefined;
    }

    if (!projectedFields.has(path.slice(path.lastIndexOf('.') + 1))) {
      return value;
    }

    raw.set(path, value);

    if (pointers(path)) {
      return actionAt(value, image);
    }

    if (/stage\.(stageScriptCursor|savedReturn)$/.test(path)) {
      return stageAt(value, image);
    }

    if (/callbackBanks\.\d+\.token$/.test(path)) {
      return origins.callbacks[value] ?? null;
    }

    if (/entities\.items\.\d+\.actionTable$/.test(path)) {
      return (
        COMMAND_ACTIONS[origins.commandActions.indexOf(value)] ?? {
          commands: Array.from({ length: 128 }, (_, i) => image.readByte(value + i)),
          fallback: image.readByte(value + 255),
        }
      );
    }

    if (/audio\.(patternBase|patternDirectoryHigh|patternDirectoryLow)$/.test(path)) {
      const key = path.split('.').at(-1);
      const index = originalSequences.findIndex(
        (sequence) =>
          value ===
          (key === 'patternBase'
            ? sequence.patternBase
            : sequence.patternDirectory + Number(key === 'patternDirectoryHigh')),
      );

      if (index >= 0) {
        target.patterns = SOUND_SEQUENCES[index].patterns;
      }

      return value;
    }

    if (/audio\.(currentCommandStream|tracks\.\d+\.commandStream)$/.test(path)) {
      return (
        SOUND_TRACKS[origins.music.streams.findIndex((stream) => stream.address === value)] ?? []
      );
    }

    if (/audio\.(currentPattern|tracks\.\d+\.pattern)$/.test(path)) {
      return (
        NOTE_PATTERNS[origins.music.patterns.findIndex((pattern) => pattern.address === value)] ??
        []
      );
    }

    if (/audio\.tracks\.\d+\.commandCursor$/.test(path)) {
      const record = origins.music.streams[SOUND_TRACKS.indexOf(target.commandStream)];

      const index = record?.positions.indexOf(value) ?? -1;

      return index < 0 ? value : index;
    }

    if (/audio\.tracks\.\d+\.patternCursor$/.test(path)) {
      let position = 0;
      let index = 0;

      while (index < target.pattern.length) {
        const size = target.pattern[index].kind === 'note' ? 2 : 1;

        if (position + size > value) {
          break;
        }

        position += size;
        index++;
      }

      return index;
    }

    if (path === 'audio.currentInstrument') {
      return (value - 0x718c) / 21;
    }

    if (path === 'background.backgroundStream') {
      for (const [index, stream] of origins.backgrounds.streams.entries()) {
        const cursor = stream.indexOf(value);

        if (cursor >= 0) {
          game.background.layout = BACKGROUND_LAYOUTS[index];

          return cursor;
        }
      }

      return 0;
    }

    if (/background\.columns\.\d+\.sourceCursor$/.test(path)) {
      const index = origins.backgrounds.columns.findLastIndex((start) => start <= value);

      if (index >= 0) {
        target.source = BACKGROUND_COLUMNS[index];

        return Math.floor((value - origins.backgrounds.columns[index]) / (target.height || 1));
      }

      return 0;
    }

    if (/background\.columns\.\d+\.destinationCell$/.test(path)) {
      return value >= 0xd400 ? value - 0xd400 : 0;
    }

    if (/background\.columns\.\d+\.initialDestinationHigh$/.test(path)) {
      return value >= 0xd4 ? value - 0xd4 : 0;
    }

    if (/background\.overlays\.\d+\.tileCursor$/.test(path)) {
      return value >= 0xe800 ? value - 0xe800 : 0;
    }

    const offsets = {
      'renderer.colorRow': 0xe800,
      'renderer.paletteRow': 0x85c5,
      'highScores.highlightAddress': 0xe800,
      'renderer.monoPalette': 0x8589,
    };

    if (path in offsets) {
      return value - offsets[path];
    }

    if (['renderer.tileRow', 'renderer.tileBankEnd'].includes(path)) {
      return value - (game.renderer.patternBank === 'intro' ? 0xe000 : 0xd400);
    }

    if (path === 'renderer.tilePixels') {
      return value - { intro: 0xc000, city: 0xc800, glyphs: 0xd000 }[game.renderer.patternBank];
    }

    return value;
  }

  function wrap(target, path = '') {
    if (!target || typeof target !== 'object' || ArrayBuffer.isView(target)) {
      return target;
    }

    if (cache.has(target)) {
      return cache.get(target);
    }

    // Frozen actor methods operate on their historical workspace. On native games
    // the original image owns the retired words, including byte writes to either half.
    const storage = (key) => {
      if (Object.hasOwn(target, key)) {
        return target;
      }

      if (path === 'renderer' && key === 'hardwareProfile') {
        return originalMachine;
      }

      return path === 'renderer.workspace' && Object.hasOwn(rendererScratch, key)
        ? rendererScratch
        : target;
    };

    const proxy = new Proxy(target, {
      get(object, key) {
        const name = `${path}${path ? '.' : ''}${String(key)}`;
        const actual =
          key === 'callbackMode'
            ? 'boundaryMode'
            : key === 'callbackProgressCounter'
              ? 'jumpMomentum'
              : key === 'callbackProbeB'
                ? 'facingAdjustedCommand'
                : key === 'callbackProbeA'
                  ? 'interactionDamage'
                  : key === 'rewardProbe'
                    ? 'rewardThreshold'
                    : key === 'actionTable'
                      ? 'commandActions'
                      : key === 'highlightAddress'
                        ? 'highlightCell'
                        : key;
        let value = Reflect.get(storage(actual), actual);

        if (value === undefined && path === 'entities' && actual in extraActorGlobals) {
          value = extraActorGlobals[actual];
        }

        const actorSlot = path.match(/^entities\.items\.(\d+)$/);

        if (value === undefined && actorSlot && actual in extraActorItems[Number(actorSlot[1])]) {
          value = extraActorItems[Number(actorSlot[1])][actual];
        }

        if (path === 'resources' && key in extraResources) {
          value = extraResources[key];
        }

        value = encode(name, value);

        if (
          value === undefined &&
          (name === 'stage.localCursor' || name === 'background.backgroundDescriptorTable')
        ) {
          return raw.get(name) ?? 0;
        }

        return typeof value === 'function' ? value.bind(object) : wrap(value, name);
      },
      set(object, key, value) {
        if (path === 'input' && key === 'lastKeyboardScan') {
          game.keyboard.lastChange = originalKeyChange(value);

          return true;
        }

        const name = `${path}${path ? '.' : ''}${String(key)}`;
        const actual =
          key === 'callbackMode'
            ? 'boundaryMode'
            : key === 'callbackProgressCounter'
              ? 'jumpMomentum'
              : key === 'callbackProbeB'
                ? 'facingAdjustedCommand'
                : key === 'callbackProbeA'
                  ? 'interactionDamage'
                  : key === 'rewardProbe'
                    ? 'rewardThreshold'
                    : key === 'actionTable'
                      ? 'commandActions'
                      : key === 'highlightAddress'
                        ? 'highlightCell'
                        : key;

        return Reflect.set(storage(actual), actual, decode(name, value, object));
      },
    });

    cache.set(target, proxy);

    return proxy;
  }

  return wrap(game);
}

export function originalImage(game, imported) {
  if (images.has(game)) {
    return images.get(game);
  }

  const image = imported ?? createGameDataImage();

  images.set(game, image);
  const proxy = project(game, image);

  fixtures.set(game, proxy);
  decodeOriginalComponents(proxy, image, Boolean(imported));

  return image;
}

const originalResources = new WeakMap();

Object.defineProperty(NativeComponents.prototype, 'resources', {
  configurable: true,
  get() {
    if (!originalResources.has(this)) {
      const resources = new GameResources(this);

      for (const key of ['primaryTiles', 'overlayTiles', 'tileImages']) {
        Object.defineProperty(resources, key, {
          get: () => this.renderer[key],
          set: (value) => {
            this.renderer[key] = value;
          },
        });
      }

      for (const key of ['introPatterns', 'introCells', 'introColors', 'introBackground']) {
        Object.defineProperty(resources, key, {
          get: () => this.scenes[key],
          set: (value) => {
            this.scenes[key] = value;
          },
        });
      }

      Object.defineProperty(resources, 'original', { get: () => originalImage(this) });
      originalResources.set(this, resources);
    }

    return originalResources.get(this);
  },
});

/** Historical names and byte encodings are projected only at this verification boundary. */
const stageEvidence = new WeakMap();

function historicalStage(stage) {
  if (!stageEvidence.has(stage)) {
    stageEvidence.set(stage, { cursor: null, savedReturn: null, progressSnapshot: 0 });
  }

  return stageEvidence.get(stage);
}

Object.defineProperties(NativeStageDirector.prototype, {
  stageScriptCursor: {
    get() {
      return this.level ? levelOriginalContinuation(this.level) : historicalStage(this).cursor;
    },
    set(value) {
      this.reset();
      historicalStage(this).cursor = value;
    },
  },
  savedReturn: {
    get() {
      return historicalStage(this).savedReturn;
    },
    set(value) {
      historicalStage(this).savedReturn = value;
    },
  },
  progressSnapshot: {
    get() {
      return historicalStage(this).progressSnapshot;
    },
    set(value) {
      historicalStage(this).progressSnapshot = value;
    },
  },
  pendingDescriptor: {
    get() {
      return this.encounter.initialPlayerPending ? 0 : 255;
    },
    set(value) {
      this.encounter.initialPlayerPending = value < 128;
    },
  },
  spawnPosition: {
    get() {
      return this.encounter.spawnCommand;
    },
    set(value) {
      this.encounter.spawnCommand = value;
    },
  },
  blockingSpawn: {
    get() {
      return this.encounter.unavailableSpawn === 'skip' ? 255 : 0;
    },
    set(value) {
      this.encounter.unavailableSpawn = value === 0 ? 'retry' : 'skip';
    },
  },
  streamMarker: {
    get() {
      return this.encounter.scrollGate === 'background-held'
        ? 255
        : this.encounter.scrollGate === 'encounter-paused'
          ? 1
          : 0;
    },
    set(value) {
      this.encounter.scrollGate =
        value === 255 ? 'background-held' : value === 1 ? 'encounter-paused' : 'scrolling';
    },
  },
  finished: {
    get() {
      return this.encounter.finished ? 255 : 0;
    },
    set(value) {
      this.encounter.finished = value >= 128;
    },
  },
});
const resetNativeStage = NativeStageDirector.prototype.reset;

NativeStageDirector.prototype.reset = function () {
  resetNativeStage.call(this);
  historicalStage(this).cursor = null;
};

export class GameComponents extends NativeComponents {
  constructor(image, random) {
    const definitions = image ? decodeOriginalDefinitions(image) : undefined;

    if (definitions) {
      for (const stage of definitions.stages) {
        stage.spawnStream = stageAt(stage.spawnStream);
      }
    }

    super(definitions, random);
    installReferenceActors(this);
    installReferenceStage(this);
    originalImage(this, image);
  }
}
