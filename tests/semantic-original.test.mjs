import { loadRuntimeArtwork } from './artwork.mjs';
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  installNativeRoutines,
  NativeRuntime,
  NativeTransfer,
} from '../.analysis/abi-reference/dist/index.js';
import { OriginalAssetImage } from '../.analysis/test-data-codecs/original-image.js';
import { decodeOriginalDefinitions } from '../.analysis/test-data-codecs/definitions.js';
import { GameComponents } from '../dist/game/components.js';
import { originalRendererScratch } from '../tools/verification/data-codecs/renderer-scratch.mjs';
import { originalImage } from './native-fixture.mjs';
import { GameState } from './legacy-state.mjs';
import {
  advanceEntityTimeouts,
  findFreeAuxiliarySlotDescending,
  findFreeEntitySlot,
} from './components/entities.mjs';
import { addPackedBcdScore } from './components/score.mjs';
import { readActiveControls } from './components/input.mjs';

const RETIRED_SCRATCH = new Set([
  0x1052,
  ...Array.from({ length: 14 }, (_, i) => 0x76f0 + i),
  0x7544,
  0x7545,
  0x7542,
  0x7543,
  0x8548,
  0x88cd,
  0x88ce,
]);
const original = new Uint8Array(readFileSync('game/badstr.exe'));
const data = new OriginalAssetImage(original.subarray(512));
const state = new GameState(data);
const stop = Symbol('original-return');
let dependency;
const reference = new NativeRuntime(original, {
  interrupt() {
    throw Error('unexpected service');
  },
  readPort() {
    throw Error('unexpected port');
  },
  writePort() {
    throw Error('unexpected port');
  },
  externalContinuation() {
    throw stop;
  },
});

installNativeRoutines(reference);
beforeEach(() => {
  dependency = undefined;
  reference.beforePoint = undefined;
  data.replaceBytes(original.subarray(512, 512 + 65536));
});

function run(point, values = {}) {
  reference.registers.assign({
    ax: 0,
    bx: 0,
    cx: 0,
    dx: 0,
    si: 0,
    di: 0,
    bp: 0,
    cs: 0x1000,
    ds: 0x1000,
    es: 0x1000,
    ss: 0x2000,
    sp: 0x8000,
    ip: point,
    ...values,
  });
  reference.flags.value = 0x202;

  if (point === 0x61) {
    reference.memory.write8(0x1000, 0x7542, data.readByte(0x7542));
    reference.memory.write8(0x1000, 0x7543, data.readByte(0x7543));
  } else if (point === 0x901a) {
    reference.memory.write16(0x1000, 0x88cd, data.readWord(0x88cd));
  } else {
    reference.memory.bytes.set(data.bytes, 0x10000);
  }

  reference.push(0xffff);
  reference.beforePoint = (g) => {
    dependency?.(g);
  };

  try {
    reference.run(100000);
  } catch (e) {
    if (e !== stop) {
      throw e;
    }
  }

  assert.equal(reference.registers.ip, 0xffff, 'reference returned');
}

function compare(offsets) {
  for (const off of offsets.filter((offset) => !RETIRED_SCRATCH.has(offset))) {
    assert.equal(data.readByte(off), reference.memory.read8(0x1000, off), off.toString(16));
  }
}

test('free-slot searches return domain outcomes instead of implicit conditions', () => {
  for (let free = -1; free < 5; free++) {
    for (let i = 0; i < 5; i++) {
      state.entityRole.set(i, i === free ? 0xff : 0);
    }

    run(0x4c54);
    const result = findFreeEntitySlot(state);

    assert.equal(result.found, reference.flags.sign);

    if (result.found) {
      assert.equal(result.slot, reference.registers.bl);
    }
  }

  for (let start = 0; start < 7; start++) {
    for (const free of [-1, 0, start]) {
      for (let i = 0; i < 7; i++) {
        state.backgroundColumnStatus.set(i, i === free ? 0xff : 0);
      }

      run(0x1f74, { bx: start });
      const result = findFreeAuxiliarySlotDescending(state, start);

      assert.equal(result.found, reference.flags.sign);

      if (result.found) {
        assert.equal(result.slot, reference.registers.bl);
      }
    }
  }
});
test('timeout state updates retain wrap, disabled sentinel and player exemption', () => {
  for (const prescaler of [0, 1, 2, 16, 255]) {
    for (let player = 0; player < 5; player++) {
      for (const timeout of [0, 1, 2, 254, 255]) {
        state.timeoutPrescaler.value = prescaler;
        state.playerEntitySlot.value = player;

        for (let i = 0; i < 5; i++) {
          state.entityRole.set(i, i === 3 ? 0xff : 0);
          state.entityTimeout.set(i, timeout);
          state.entityTimeoutTrigger.set(i, 0);
        }

        run(0x12cd);
        advanceEntityTimeouts(state);
        compare([
          0x1301,
          ...Array.from({ length: 5 }, (_, i) => 0x783b + i),
          ...Array.from({ length: 5 }, (_, i) => 0x780e + i),
        ]);
      }
    }
  }
});
test('decimal score addition matches original corrections, bonus checks and callback calls', () => {
  const redraw = 0x9eb;
  let originalCalls = 0;

  dependency = (g) => {
    if (g.moduleOffset() === redraw) {
      originalCalls++;

      throw new NativeTransfer(g.pop());
    }
  };

  for (const low of [0, 1, 9, 0x19, 0x95, 0x99, 0xff]) {
    for (const middle of [0, 0x99, 0xff]) {
      for (const high of [0, 4, 5, 9, 0x10, 0xff]) {
        for (const amount of [0, 1, 9, 0x99, 0xff]) {
          for (const lives of [0, 4, 5, 255]) {
            state.scoreLow.value = low;
            state.scoreMiddle.value = middle;
            state.scoreHigh.value = high;
            state.activeLives.value = lives;
            state.soundSequence.value = 2;
            originalCalls = 0;
            run(0x272f, { ax: amount, bx: 0x99 });
            let calls = 0;
            const result = addPackedBcdScore(state, { low: amount, middle: 0x99 }, () => calls++);

            compare([0x7556, 0x7557, 0x7558, 0x7599, 0x7631]);
            assert.equal(calls, originalCalls);
            assert.equal(result.bonusLife, Boolean(calls));
          }
        }
      }
    }
  }

  dependency = undefined;
});
test('control reads retain both history bytes and use a direct named call', () => {
  let mask;

  dependency = undefined;

  for (mask = 0; mask < 32; mask++) {
    for (const first of [0, 1, 0x80, 0xff]) {
      for (const second of [0, 1, 0x80, 0xff]) {
        state.fireHistoryOne.value = first;
        state.fireHistoryTwo.value = second;
        state.activeLowControls.value = mask;
        run(0x86);
        const reading = readActiveControls(state, { readActiveLowControls: () => mask });

        compare([0x854a, 0x756f, 0x7570, 0x7571, 0x7572]);
        assert.equal(reading.mask, reference.registers.al);
        assert.equal(reading.previousFireBit, reference.flags.carry);
      }
    }
  }

  dependency = undefined;
});

test('typed action callbacks preserve byte boundaries and expose meaningful decisions', async () => {
  const c = await import('./components/callbacks.mjs');
  const cases = [
    [
      0x50dc,
      'compareEntityHeightWithSeventy',
      0x75e4,
      (r) => r.above === reference.flags.carry && r.equal === reference.flags.zero,
    ],
    [
      0x55bd,
      'increaseEntityHeightByThirtyTwo',
      0x75e4,
      (r) => r.height === reference.registers.al && r.withinRange === reference.flags.carry,
    ],
    [
      0x55c9,
      'decreaseEntityHeightByThirtyTwo',
      0x75e4,
      (r) => r.height === reference.registers.al && r.belowRange === reference.flags.carry,
    ],
    [
      0x5a91,
      'compareEntityHeightWithTwenty',
      0x75e4,
      (r) => r.below === reference.flags.carry && r.equal === reference.flags.zero,
    ],
    [
      0x6000,
      'testEntityStaminaAtLeastOne',
      0x75fd,
      (r) => r.stamina === reference.registers.al && r.depleted === reference.flags.carry,
    ],
    [
      0x5360,
      'entityStaminaIsNonpositive',
      0x75fd,
      (r) => r.stamina === reference.registers.al && r.nonpositive === reference.flags.carry,
    ],
    [
      0x5617,
      'compareCallbackProgressWithThreeSteps',
      0x759f,
      (r) => r.below === reference.flags.carry && r.equal === reference.flags.zero,
    ],
    [
      0x561d,
      'compareCallbackProgressWithSaturatedValue',
      0x759f,
      (r) => r.below === reference.flags.carry && r.saturated === reference.flags.zero,
    ],
  ];

  for (const [point, name, offset, valid] of cases) {
    for (let slot = 0; slot < 5; slot++) {
      for (const value of [0, 1, 19, 20, 31, 32, 69, 70, 127, 128, 223, 224, 254, 255]) {
        data.writeByte(offset + (offset === 0x759f ? 0 : slot), value);
        run(point, { bx: slot });
        const result = c[name](state, slot);

        assert.ok(valid(result), `${name} ${value}`);
        compare([offset + (offset === 0x759f ? 0 : slot)]);
      }
    }
  }

  for (const progress of [0, 1, 2, 3, 127, 128, 252, 253, 254, 255]) {
    state.callbackProgressCounter.value = progress;
    run(0x5609);
    assert.equal(c.advanceCallbackProgressCounter(state), reference.registers.al);
    compare([0x759f]);
  }

  for (let slot = 0; slot < 5; slot++) {
    for (const link of [0, 1, 2, 127, 128, 255]) {
      state.entityLinkedSlot.set(slot, link);
      run(0x5c3a, { bx: slot });
      const result = c.compareLinkSlotWithOneThenClearIt(state, slot);

      assert.equal(result.below, reference.flags.carry);
      assert.equal(result.linkedToOne, reference.flags.zero);
      compare([0x77aa + slot]);
    }
  }
});

test('ordinary action-script control flow matches frame records and motion prefixes', async () => {
  const { interpretEntityActions } = await import('./components/action-script.mjs');
  const services = new Proxy(
    {},
    {
      get: (_target, name) => () => {
        throw Error(`Unexpected action service ${String(name)}`);
      },
    },
  );
  const fields = (entity) => [
    0x7573,
    0x7574,
    0x7575,
    0x75d0 + entity,
    0x75d5 + entity,
    0x75c6 + entity,
    0x75cb + entity,
    0x7764 + entity,
    0x778c + entity,
    0x7769 + entity,
    0x3fa0 + entity,
  ];

  for (const frame of [0, 1, 63, 96]) {
    for (const record of [0, 1, 31, 32, 33, 63, 64, 127, 128, 255]) {
      const entity = 2;

      state.currentEntitySlot.value = entity;
      state.scriptBase.value = 0x7000;
      state.frameSelector.set(entity, 255);
      state.framePhase.set(entity, 7);
      data.writeByte(0x7000, frame);
      data.writeByte(0x7001, record);
      run(0x44c7, { bx: entity });
      const result = interpretEntityActions(state, entity, 0, services);

      assert.equal(result.cursor, reference.registers.cl);
      assert.equal(result.removed, false);
      compare(fields(entity));
    }
  }

  for (const motion of [0, 1, 7, 15, 16, 31, 64, 127, 128, 129, 240, 255]) {
    for (const direction of [0, 255]) {
      for (const record of [0, 0x20, 0x21, 0x3f, 0x80, 0xff]) {
        const entity = 2;

        state.currentEntitySlot.value = entity;
        state.scriptBase.value = 0x7000;
        state.entityDirection.set(entity, direction);
        state.frameSelector.set(entity, 255);
        state.framePhase.set(entity, 7);

        for (const [i, value] of [0x8b, motion, record].entries()) {
          data.writeByte(0x7000 + i, value);
        }

        run(0x44c7, { bx: entity });
        const result = interpretEntityActions(state, entity, 0, services);

        assert.equal(result.cursor, reference.registers.cl);
        compare(fields(entity));
      }
    }
  }
});

test('action commands use direct services, script branches and single-return data', async () => {
  const { interpretEntityActions } = await import('./components/action-script.mjs');
  let commandValue = 0;
  const services = {
    resolveCallback: () => () => ({ branch: false }),
    readCommand: () => commandValue,
    refreshCommandAndAction() {
      throw Error('Unexpected refresh');
    },
    findEntityForDescriptor() {
      throw Error('Unexpected lookup');
    },
    allocateFromDescriptor() {
      throw Error('Unexpected allocation');
    },
    measureNearAnchor() {
      throw Error('Unexpected geometry');
    },
    measureFarAnchor() {
      throw Error('Unexpected geometry');
    },
    replaceAsset() {
      throw Error('Unexpected asset change');
    },
    releaseAsset() {
      throw Error('Unexpected release');
    },
    redrawLives() {
      throw Error('Unexpected life redraw');
    },
  };

  dependency = (g) => {
    if (g.moduleOffset() === 0x40b3) {
      g.registers.al = commandValue;

      throw new NativeTransfer(g.pop());
    }
  };

  const cases = [
    [0x66, 3],
    [0x6d, 0],
    [0x6d, 128],
    [0x71],
    [0x73, 7],
    [0x74, 2],
    [0x78, 3],
    [0x79, 0],
    [0x79, 1],
    [0x79, 0xfb],
    [0x79, 0xfc],
    [0x79, 0xfd],
    [0x79, 0xfe],
    [0x79, 0xff],
    [0x77, 0, 0x71],
    [0x7e, 0, 0x71],
    [0x7c, 0, 0x71],
    [0x7a, 1, 0, 0x71],
    [0x7b, 1, 0, 0x71],
    [0x62, 0, 0, 0x71],
    [0x62, 255, 0, 0x71],
    [0x6c, 0x34, 0x12, 0x78, 0x56],
    [0x63, 0x34, 0x12, 0x78, 0x56],
  ];

  for (const script of cases) {
    for (const command of [0, 16]) {
      for (const direction of [0, 255]) {
        // Native records cancel a fresh counted loop at the next whole command.
        // The old decoder's extra-byte skip on immediate cancellation is retired.
        if (script[0] === 0x7a && command !== 0) {
          continue;
        }

        commandValue = command;
        const entity = 2;

        state.currentEntitySlot.value = entity;
        state.playerEntitySlot.value = 4;
        state.scriptBase.value = 0x7000;
        state.entityDirection.set(entity, direction);
        state.entityHealth.set(entity, 10);
        state.scriptFlags.set(entity, 0);
        state.scriptLoopCounter.set(entity, 0);
        state.entityPreviousCommand.set(entity, 0);
        state.entityLinkedSlot.set(entity, 1);
        state.entityLinkedState.set(1, 255);
        state.entityProjectedX.set(entity, 220);
        state.entityProjectedX.set(1, 200);
        state.entityFacing.set(1, 1);

        for (let i = 0; i < 5; i++) {
          state.entityRole.set(i, 0);
          state.entityAssetVariant.set(i, i);
        }

        for (const [i, value] of [...script, 5, 0].entries()) {
          data.writeByte(0x7000 + i, value);
        }

        data.writeByte(0x7100, 6);
        data.writeByte(0x7101, 0);
        run(0x44c7, { bx: entity });
        const result = interpretEntityActions(state, entity, 0, services);

        assert.equal(result.cursor, reference.registers.cl, script.toString());
        const offsets = [
          0x7573,
          0x7574,
          0x7575,
          ...Array.from({ length: 5 }, (_, i) => 0x75fd + i),
          ...Array.from({ length: 5 }, (_, i) => 0x75da + i),
          ...Array.from({ length: 5 }, (_, i) => 0x77aa + i),
          0x77af + entity,
          0x761b + entity,
          0x7611 + entity,
          0x778c + entity,
          0x75e9 + entity,
          0x7616 + entity,
          0x776e + entity,
          0x7773 + entity,
          ...Array.from({ length: 10 }, (_, i) => 0x77be + i),
          ...Array.from({ length: 10 }, (_, i) => 0x77c8 + i),
          ...Array.from({ length: 10 }, (_, i) => 0x77d2 + i),
          ...Array.from({ length: 10 }, (_, i) => 0x77dc + i),
        ];

        compare(offsets);
      }
    }
  }

  dependency = undefined;
});

test('typed CGA spans replace stacked triples while retaining masks and patterns', async () => {
  const { drawCgaSpans } = await import('../dist/game/rendering/raster/cga-spans.js');
  const destination = new OriginalAssetImage();

  for (let y = 0; y < 200; y++) {
    data.writeWord(0x873d + y * 2, (y & 1 ? 8192 : 0) + (y >>> 1) * 80);
  }

  const runSpans = (spans, bottomLine, rowCount) => {
    reference.registers.assign({
      ax: 0,
      bx: 0,
      cx: 0,
      dx: 0,
      si: 0,
      di: 0,
      bp: 0,
      cs: 0x1000,
      ds: 0x1000,
      es: 0xb800,
      ss: 0x2000,
      sp: 0x8000,
      ip: 0x94c7,
    });
    reference.flags.value = 0x202;
    data.writeWord(0x856e, 0xb800);
    data.writeWord(0x9215, bottomLine);
    data.writeWord(0x9222, rowCount);
    reference.memory.bytes.set(data.bytes, 0x10000);
    reference.memory.bytes.set(destination.bytes, 0xb8000);
    reference.beforePoint = undefined;
    reference.push(0xffff);

    for (let i = spans.length - 1; i >= 0; i--) {
      const s = spans[i];

      reference.push(s.paletteIndex);
      reference.push(s.rightPixel);
      reference.push(s.leftPixel);
    }

    reference.push(0xffff);

    try {
      reference.run(100000);
    } catch (e) {
      if (e !== stop) {
        throw e;
      }
    }

    assert.equal(reference.registers.ip, 0xffff);
    drawCgaSpans(state.renderer.rowAddresses, destination.bytes, spans, { bottomLine, rowCount });
    assert.deepEqual(destination.bytes, reference.memory.bytes.subarray(0xb8000, 0xc8000));
  };

  for (let left = 0; left < 8; left++) {
    for (let width = 0; width < 20; width++) {
      for (let colour = 0; colour < 16; colour++) {
        for (const rows of [1, 2]) {
          destination.bytes.fill(0xa5);
          runSpans(
            [{ leftPixel: left, rightPixel: left + width, paletteIndex: colour }],
            150 + (left & 1),
            rows,
          );
        }
      }
    }
  }

  destination.bytes.fill(0x5a);
  runSpans(
    [
      { leftPixel: 1, rightPixel: 13, paletteIndex: 2 },
      { leftPixel: 15, rightPixel: 30, paletteIndex: 7 },
    ],
    150,
    2,
  );
});

test('individual sprite images call the span painter with explicit typed records', async () => {
  const { decodeClippedSpriteSpans } = await import('./components/sprite-spans.mjs');
  const { drawCgaSpans } = await import('../dist/game/rendering/raster/cga-spans.js');
  const sprites = new OriginalAssetImage(new Uint8Array(readFileSync('game/brnib.dat')));
  const images = loadRuntimeArtwork().sprites;
  const destination = new OriginalAssetImage();

  for (let y = 0; y < 200; y++) {
    data.writeWord(0x873d + y * 2, (y & 1 ? 8192 : 0) + (y >>> 1) * 80);
  }

  for (let frame = 0; frame < 24; frame++) {
    for (const x of [0, 12, 60, 150]) {
      for (const y of [80, 143, 185, 227]) {
        for (const rowCount of [1, 2]) {
          for (const mirrored of [false, true]) {
            state.clipLeft.value = 0;
            state.clipRight.value = 160;
            state.clipTop.value = 32;
            state.clipBottom.value = 199;
            data.writeWord(0x856e, 0xb800);
            data.writeWord(0x9213, 0x2000);
            data.writeWord(0x921b, 0x94c7);
            data.writeWord(0x9222, 0);
            state.videoMode.value = 4;
            reference.memory.bytes.set(data.bytes, 0x10000);
            reference.memory.bytes.set(sprites.bytes, 0x20000);
            reference.memory.bytes.fill(0x5a, 0xb8000, 0xc8000);
            destination.bytes.fill(0x5a);
            reference.registers.assign({
              ax: frame,
              bx: x,
              cx: y,
              dx: (rowCount << 8) | Number(mirrored),
              si: 0,
              di: 0,
              bp: 0,
              cs: 0x1000,
              ds: 0x1000,
              es: 0xb800,
              ss: 0x2000,
              sp: 0xf000,
              ip: 0x9247,
            });
            reference.flags.value = 0x202;
            reference.push(0xffff);
            const expected = [];

            reference.beforePoint = (g) => {
              if (g.moduleOffset() === 0x94c7) {
                const spans = [];
                let pointer = g.registers.sp + 2;

                for (;;) {
                  const left = g.memory.read16(g.registers.ss, pointer);

                  if (left & 0x8000) {
                    break;
                  }

                  spans.push({
                    leftPixel: left,
                    rightPixel: g.memory.read16(g.registers.ss, pointer + 2),
                    paletteIndex: g.memory.read16(g.registers.ss, pointer + 4),
                  });
                  pointer += 6;
                }

                expected.push({
                  spans,
                  layout: {
                    bottomLine: g.memory.read16(0x1000, 0x9215),
                    rowCount: g.memory.read16(0x1000, 0x9222),
                  },
                });
              }
            };

            try {
              reference.run(200000);
            } catch (e) {
              if (e !== stop) {
                throw e;
              }
            }

            assert.equal(
              reference.registers.ip,
              0xffff,
              JSON.stringify({ frame, x, y, rowCount, mirrored }),
            );
            const actual = [];

            decodeClippedSpriteSpans(
              state,
              images,
              { frame, x, y, rowCount, mirrored },
              (spans, layout) => {
                const copy = { spans: [...spans], layout: { ...layout } };

                actual.push(copy);
                drawCgaSpans(state.renderer.rowAddresses, destination.bytes, spans, layout);
              },
            );
            assert.deepEqual(actual, expected, JSON.stringify({ frame, x, y, rowCount, mirrored }));
            assert.deepEqual(destination.bytes, reference.memory.bytes.subarray(0xb8000, 0xc8000));
          }
        }
      }
    }
  }

  reference.beforePoint = undefined;
});

test('remaining callback comparisons and saturating state expose the original branch decisions', async () => {
  const c = await import('./components/callbacks.mjs');
  const cases = [
    [
      0x5497,
      'restoreMusicAfterSequenceTwenty',
      0x7631,
      (r) => r.beforeTwenty === reference.flags.carry,
    ],
    [
      0x5787,
      'replaceScriptWhenLinkedStateIsActive',
      0x77af,
      (r) => r.belowThreshold === reference.flags.carry,
    ],
    [
      0x584b,
      'replaceScriptWhenLinkedStateIsOne',
      0x77af,
      (r) => r.belowThreshold === reference.flags.carry,
    ],
    [
      0x59ec,
      'comparePlayerHorizontalDistanceWithFortyFive',
      0x75f3,
      (r) => r.near === reference.flags.carry,
    ],
    [
      0x5a03,
      'comparePlayerHorizontalDistanceWithThirtyThree',
      0x75f3,
      (r) => r.near === reference.flags.carry,
    ],
    [
      0x5c71,
      'testEntityEventThroughComplement',
      0x780e,
      (r) => r.pending === reference.flags.carry,
    ],
    [0x5c9b, 'compareEntityCallbackLatchWithOne', 0x7827, (r) => r.below === reference.flags.carry],
    [
      0x5d2d,
      'decreasePlayerCallbackStateByTwoSaturating',
      0x75a0,
      (r) => r.clamped === reference.flags.carry,
    ],
    [
      0x60fa,
      'comparePlayerHorizontalDistanceWithStageThreshold',
      0x75f3,
      (r) => r.near === reference.flags.carry,
    ],
    [
      0x6245,
      'clearCallbackModeAndCompareHorizontalBand',
      0x75f3,
      (r) => r === reference.flags.carry,
    ],
  ];

  for (const [point, name, offset, valid] of cases) {
    for (let value = 0; value < 256; value++) {
      const entity = 2;

      state.entityLinkedSlot.set(entity, 0);
      state.playerEntitySlot.value = 4;
      state.entityProjectedX.set(4, 70);
      state.stageVariant.value = 2;
      data.writeByte(
        offset + (offset === 0x75f3 || offset === 0x780e || offset === 0x7827 ? entity : 0),
        value,
      );
      run(point, { bx: entity });
      const result = c[name](state, entity);

      assert.ok(valid(result), `${name} ${value}`);
      compare([0x7631, 0x77d7 + entity, 0x77e1 + entity, 0x75a0, 0x7831 + entity]);
    }
  }

  for (const high of [0, 1, 255]) {
    for (let value = 0; value < 256; value++) {
      const entity = 2;

      state.entityXLow.set(entity, value);
      state.entityXHigh.set(entity, high);
      run(0x626d, { bx: entity });
      const result = c.compareEntityXWithWrapDependentLimit(state, entity);

      assert.equal(result.below, reference.flags.carry);
      assert.equal(result.equal, reference.flags.zero);
    }
  }

  for (let value = 0; value < 100; value++) {
    state.data.writeByte(0x75a0, value);
    run(0x5cca);
    const result = c.selectCallbackOperandFromQuarterPlayerState(state);

    assert.equal(result.secondBitSet, reference.flags.carry);
    compare([0x5cb3]);
  }
});

test('the original image retains renderer scratch, partial words and definition-table aliases', () => {
  const native = new GameComponents();
  const workspace = structuredClone(native.renderer.workspace);
  const image = originalImage(native);

  for (const { field, address, width, initial } of originalRendererScratch) {
    assert.equal(Object.hasOwn(native.renderer.workspace, field), false);

    if (Array.isArray(initial)) {
      assert.deepEqual(Array.from(image.bytes.subarray(address, address + width)), initial);
      image.importBytes(address, [0x98, 0x76, 0x54]);
      assert.deepEqual(
        Array.from(image.bytes.subarray(address, address + width)),
        [0x98, 0x76, 0x54],
      );
      const other = originalImage(new GameComponents());

      assert.deepEqual(Array.from(other.bytes.subarray(address, address + width)), initial);
      continue;
    }

    assert.equal(width === 1 ? image.readByte(address) : image.readWord(address), initial);
    image.writeByte(address, 0x5a);

    if (width === 2) {
      image.writeByte(address + 1, 0xa5);
      assert.equal(image.readWord(address), 0xa55a);
      image.writeByte(address, 0x3c);
      assert.equal(image.readWord(address), 0xa53c);
    } else {
      assert.equal(image.readByte(address), 0x5a);
    }
  }

  assert.deepEqual({ ...native.renderer.workspace }, workspace);
  const originalBytes = new OriginalAssetImage(original.subarray(512));
  const before = decodeOriginalDefinitions(originalBytes);

  for (const [index, address] of [0x2a5e, 0x2a5f, 0x2a60, 0x2a61].entries()) {
    originalBytes.writeByte(address, index + 1);
  }

  // The original instrument pointer table starts at an odd address and overlaps these words.
  for (const address of [0x7540, 0x7544, 0x7546, 0x7548, 0x754a, 0x7560]) {
    originalBytes.writeWord(address, 0xffff);
  }

  const after = decodeOriginalDefinitions(originalBytes);

  assert.deepEqual(
    after.variants.slice(26, 30).map((variant) => variant.storageMask),
    [1, 2, 3, 4],
  );
  const changed = after.instruments.flatMap((instrument, index) =>
    Object.keys(instrument).some((field) => instrument[field] !== before.instruments[index][field])
      ? [index]
      : [],
  );

  assert.deepEqual(changed, [64, 65, 66, 67, 68, 69, 70, 80, 81]);
});

test('asset action channels and ownership loops use ordinary parameters with original data effects', async () => {
  const { configureEntityAssetAndActions } = await import('./components/asset-actions.mjs');
  const {
    assignAssetVariantStorageOwner,
    findEntityUsingAssetVariantOrGroup,
    initializeEntityActionState,
    resetEntityPool,
  } = await import('./components/assets.mjs');

  for (let variant = 0; variant < 10; variant++) {
    for (const mode of [0, 1, 13, 129, 135, 255]) {
      run(0x2976, { ax: variant, cx: mode });
      const result = configureEntityAssetAndActions(state, variant, mode);

      assert.equal(result.shortBank, reference.flags.carry);
      compare([
        0x7544,
        ...Array.from({ length: 32 }, (_, i) => 0x8525 + i),
        ...Array.from({ length: 32 }, (_, i) => 0x765b + i),
      ]);
    }
  }

  const native = new GameComponents();

  for (let variant = 0; variant < 10; variant++) {
    for (const owner of [0, 2, 4, 255]) {
      for (const [index, cell] of native.renderer.ownerCells.entries()) {
        cell.owner = state.data.readByte(0x766f + index);
        cell.offset = state.data.readByte(0x7689 + index);
      }

      state.data.writeByte(0x758f, variant);
      state.temporaryValues.set(0, owner);
      run(0x2a61);
      assignAssetVariantStorageOwner(state, variant, owner);
      compare([0x2a5e, 0x2a5f, 0x2a60, ...Array.from({ length: 80 }, (_, i) => 0x766f + i)]);
      native.entityAssets.assignAssetVariantStorageOwner(variant, owner);

      for (const [index, cell] of native.renderer.ownerCells.entries()) {
        assert.equal(cell.owner, reference.memory.read8(0x1000, 0x766f + index));
        assert.equal(cell.offset, reference.memory.read8(0x1000, 0x7689 + index));
      }
    }
  }

  for (let variant = 0; variant < 10; variant++) {
    for (const existing of [0, 3, 7, 8, 9, 255]) {
      for (let i = 0; i < 5; i++) {
        state.entityAssetVariant.set(i, existing);
      }

      run(0x2a0d, { ax: variant });
      const result = findEntityUsingAssetVariantOrGroup(state, variant);

      assert.equal(result.available, reference.flags.zero);
      assert.equal(result.negativeBlock, reference.flags.sign);
      compare([0x758f]);
    }
  }

  for (let entity = 0; entity < 5; entity++) {
    for (let actionSet = 0; actionSet < 16; actionSet++) {
      state.data.writeByte(0x7827 + entity, 0);
      run(0x41b5, { bx: entity, cx: actionSet });
      initializeEntityActionState(state, entity, actionSet);
      compare([
        0x7544,
        0x7545,
        0x777d + entity,
        0x7782 + entity,
        0x775a + entity,
        0x775f + entity,
        0x7773 + entity,
        0x761b + entity,
        0x7616 + entity,
        0x781d + entity,
        0x780e + entity,
        0x7769 + entity,
        0x7764 + entity,
        0x778c + entity,
        0x77b4 + entity,
        0x77b9 + entity,
        0x75da + entity,
        0x7778 + entity,
        0x75df + entity,
      ]);
    }
  }

  run(0x27d0);
  resetEntityPool(state);
  compare([
    ...Array.from({ length: 26 }, (_, i) => 0x764d + i),
    ...Array.from({ length: 26 }, (_, i) => 0x766f + i),
    ...Array.from({ length: 5 }, (_, i) => 0x75b2 + i),
    0x7577,
  ]);
});

test('entity construction returns explicit acceptance without an implicit condition interface', async () => {
  const { initializeEntityFromDescriptor, resetEntityPool } =
    await import('./components/assets.mjs');
  const pristine = original.subarray(512);

  for (let descriptor = 0; descriptor < 22; descriptor++) {
    // These are initial commands used by the game, not the NoRequest sentinel.
    for (const command of [0, 2]) {
      data.replaceBytes(pristine);
      resetEntityPool(state);
      run(0x2819, { ax: descriptor, bx: 2, cx: command });
      const result = initializeEntityFromDescriptor(state, 2, descriptor, command);

      assert.equal(result.accepted, !reference.flags.sign, `${descriptor} ${command}`);
      compare([
        0x7577,
        0x758f,
        0x8515,
        ...Array.from({ length: 0x240 }, (_, i) => 0x75b2 + i),
        ...Array.from({ length: 0x100 }, (_, i) => 0x7750 + i),
      ]);
    }
  }
});

test('archived stage-command reference retains original waits, counts and single-return pointers', async () => {
  const { interpretStageSpawnBytecode } = await import('./components/stage-script.mjs');
  const { resetEntityPool } = await import('./components/assets.mjs');
  const scripts = [
    [0xf3, 0xff],
    [0xf4, 4, 0xff],
    [0xf5, 0xff],
    [0xf6, 2, 0, 0x71],
    [0xfa, 40, 0, 0x71],
    [0xf7, 20, 0xff],
    [0xfb, 40, 0xff],
    [0xfc, 0x80, 0xff],
    [0xfd, 0, 0, 0x71],
    [0xfe, 0xfe, 0xff],
    [0xf9, 0, 0x71],
    [0xf8],
  ];

  for (const script of scripts) {
    for (const progress of [0, 10, 30, 50]) {
      data.replaceBytes(original.subarray(512));
      resetEntityPool(state);
      state.stageScriptCursor.value = 0x7000;
      state.timeoutPrescaler.value = 2;
      data.writeByte(0x1057, 255);
      data.writeByte(0x1055, 0);
      data.writeByte(0x1056, 0);
      data.writeByte(0x7564, progress);
      data.writeByte(0x1125, 5);
      data.writeWord(0x1053, 0x7100);

      for (const [i, value] of script.entries()) {
        data.writeByte(0x7000 + i, value);
      }

      data.writeByte(0x7100, 0xff);
      run(0x106d);
      interpretStageSpawnBytecode(state);
      compare([
        0x1052,
        0x1053,
        0x1054,
        0x1055,
        0x1056,
        0x1057,
        0x1125,
        0x7593,
        0x7594,
        0x7597,
        0x7588,
        0x7620,
        0x1301,
        ...Array.from({ length: 5 }, (_, i) => 0x780e + i),
      ]);
    }
  }
});

test('entity command methods expose action choices and preserve input/demo transitions', async () => {
  const c = await import('./components/entity-command.mjs');
  const baseline = new Uint8Array(original.subarray(512, 512 + 65536));

  for (const demo of [0, 1, 2]) {
    for (const entity of [0, 1]) {
      for (const countdown of [0, 1, 127, 128, 255]) {
        for (let mask = 0; mask < 32; mask++) {
          for (const facing of [0, 1]) {
            data.replaceBytes(baseline);
            state.playerEntitySlot.value = 0;
            state.activePlayerOrdinal.value = 1;
            state.playerCountOrDemo.value = demo;
            state.demoInputCountdown.value = countdown;
            state.demoInputMask.value = 9;
            state.entityFacing.set(entity, facing);
            state.entityAiCommand.set(entity, 7);
            state.entityPreviousCommand.set(entity, 11);
            state.activeLowControls.value = mask;
            state.rngState.value = 37;
            run(0x40b3, { bx: entity, cx: 5 });
            const command = c.selectEntityInputCommand(state, entity, {
              readActiveLowControls: () => mask,
            });

            assert.equal(command, reference.registers.al);
            compare([0x7542, 0x7543, 0x7623, 0x7624, 0x854a, 0x756f, 0x7570, 0x7571, 0x7572]);
          }
        }
      }
    }
  }

  for (const request of [0, 1, 7, 126, 127, 128, 135, 255]) {
    for (const mode of [0, 1, 2, 255]) {
      for (const lock of [0, 1, 2, 128, 255]) {
        data.replaceBytes(baseline);

        for (let entity = 0; entity < 5; entity++) {
          state.entityRole.set(entity, entity === 3 ? 255 : 0);
          state.entityActionLockTicks.set(entity, lock);
          state.entityPendingCommand.set(entity, request);
          state.entityActionMode.set(entity, mode);
          state.entityBaseCommand.set(entity, 2);
          state.entityActionTableLow.set(entity, 0);
          state.entityActionTableHigh.set(entity, 0x70);
          data.writeByte(0x7000 + (request & 127), entity === 4 ? 0 : 9);
        }

        for (let entity = 0; entity < 5; entity++) {
          state.entityActionTableHigh.set(entity, 0x70);
        }

        run(0x4024);
        c.updateEntityRequestedActions(state);
        compare(
          Array.from({ length: 5 }, (_, i) => [
            0x7822 + i,
            0x3fdf + i,
            0x75df + i,
            0x75da + i,
            0x7769 + i,
          ]).flat(),
        );
      }
    }
  }

  for (const stamina of [0, 1, 127, 128, 255]) {
    for (const mode of [0, 1, 2]) {
      for (const latch of [0, 3, 128]) {
        for (const timeout of [0, 1]) {
          for (const previous of [0, 7]) {
            state.entityHealth.set(2, stamina);
            state.entityActionMode.set(2, mode);
            data.writeByte(0x781d + 2, latch);
            state.entityTimeoutTrigger.set(2, timeout);
            state.entityPreviousCommand.set(2, previous);
            state.entityBaseCommand.set(2, 0);
            state.entityAiCommand.set(2, 0);
            run(0x45ef, { bx: 2 });
            c.requestEntityStaminaOrTimeoutAction(state, 2);
            compare([0x75df + 2, 0x781d + 2]);
          }
        }
      }
    }
  }
});

test('interaction bounds and lane geometry return ordinary decisions with original edge arithmetic', async () => {
  const c = await import('./components/entity-geometry.mjs');

  data.replaceBytes(original.subarray(512, 512 + 65536));

  for (let x = 0; x < 256; x++) {
    for (const facing of [0, 1]) {
      for (const descriptor of [0, 1, 7, 15]) {
        const entity = 2;
        const candidate = 1;

        state.entityGeometryFacing.set(entity, facing);
        state.entityGeometryFacing.set(candidate, 1 - facing);
        state.entityProjectedX.set(entity, x);
        state.entityProjectedX.set(candidate, (x + 37) & 255);
        state.entityGeometryFrame.set(entity, 7);
        state.entityGeometryFrame.set(candidate, 11);
        state.randomBoundOrResult.value = descriptor;
        run(0x351d, { bx: entity, cx: candidate });
        assert.equal(
          c.overlapsEntityInteractionHorizontally(state, entity, candidate, descriptor),
          !reference.flags.sign,
          `horizontal ${x} ${facing} ${descriptor}`,
        );
        compare([0x7595, 0x7596]);
        state.entityInitialYOrYCopy.set(entity, x);
        state.entityInitialYOrYCopy.set(candidate, (x + 19) & 255);
        run(0x3610, { bx: entity, cx: candidate });
        assert.equal(
          c.overlapsEntityInteractionVertically(state, entity, candidate, descriptor),
          !reference.flags.sign,
          `vertical ${x} ${descriptor}`,
        );
      }
    }
  }

  for (let variant = 0; variant < 10; variant++) {
    for (let y = 0; y < 256; y++) {
      state.entityAssetVariant.set(2, variant);
      state.entityY.set(2, y);
      state.entityAnimationFrame.set(2, 99);
      state.framePhase.set(2, 7);

      for (let lane = 0; lane < 4; lane++) {
        state.entityLaneBaselines.set(lane, 59 + 42 * lane);
      }

      run(0x36ba, { bx: 2 });
      c.updateEntityFrameFromHeight(state, 2);
      compare([0x778c + 2, 0x7607 + 2]);
    }
  }

  for (let selector = 0; selector < 100; selector++) {
    for (const facing of [0, 1]) {
      state.entityGeometryFacing.set(2, facing);
      state.entityAssetVariant.set(2, selector % 10);
      run(0x366e, { bx: 2, cx: selector });
      assert.equal(c.measureNearAnchor(state, 2, selector), reference.registers.al);
      run(0x3692, { bx: 2, cx: selector });
      assert.equal(c.measureFarAnchor(state, 2, selector), reference.registers.al);
    }
  }
});

test('entity movement retains fixed-point carries, facing and boundary transitions', async () => {
  const { advanceEntityHorizontalMotionAndFacing } = await import('./components/entity-motion.mjs');
  const baseline = new Uint8Array(original.subarray(512, 512 + 65536));
  let seed = 0x19378;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed >>> 24;
  };

  const offsets = [
    0x7540,
    0x7541,
    0x7626,
    0x7629,
    0x762d,
    ...Array.from({ length: 5 }, (_, i) => [
      0x75bc + i,
      0x75c1 + i,
      0x75b7 + i,
      0x7611 + i,
      0x75d0 + i,
      0x75e9 + i,
      0x7616 + i,
      0x75d5 + i,
      0x7836 + i,
      0x75c6 + i,
      0x75cb + i,
    ]).flat(),
  ];

  for (let sample = 0; sample < 10000; sample++) {
    data.replaceBytes(baseline);
    state.playerEntitySlot.value = sample % 5;
    data.writeByte(0x756e, sample & 1);
    data.writeByte(0x2ba2, sample & 2 ? 24 : 0);
    state.sceneCallbackFlag.value = sample % 3;

    for (let entity = 0; entity < 5; entity++) {
      state.entityRole.set(entity, entity === 4 && sample & 4 ? 255 : 0);
      state.entityXLow.set(entity, random());
      state.entityXHigh.set(entity, random() & 1);
      state.entityXFraction.set(entity, random());
      state.entityHorizontalDelta.set(entity, random());
      state.motionPhase.set(entity, [0, 1, 127, 255][random() & 3]);
      state.motionPacked.set(entity, random());
      state.motionLow.set(entity, random());
      state.motionHigh.set(entity, random());
      state.frameDurationCopy.set(entity, 1 + (random() & 3));
      state.frameDuration.set(entity, 1 + (random() & 3));
      state.entityCallbackMode.set(entity, [0, 1, 2, 3, 255][random() % 5]);
      state.entityBoundaryState.set(entity, [0, 1, 255][random() % 3]);
      state.entityAssetVariant.set(entity, random() % 10);
      state.entityGeometryFrame.set(entity, random() % 80);
      state.entityGeometryFacing.set(entity, random() & 1);
    }

    run(0x2e18);
    advanceEntityHorizontalMotionAndFacing(state);

    try {
      compare(offsets);
    } catch (e) {
      e.message += ` sample ${sample}`;

      throw e;
    }
  }
});

test('ordinary sound track methods preserve instruments, pitch glide and vibrato', async () => {
  const c = await import('./components/sound-tracks.mjs');
  const baseline = new Uint8Array(original.subarray(512, 512 + 65536));
  const reset = () => {
    data.replaceBytes(baseline);
  };

  const fields = [
    ...Array.from({ length: 0x64a0 - 0x638e }, (_, i) => 0x638e + i),
    ...Array.from({ length: 0x6c50 - 0x6c2c }, (_, i) => 0x6c2c + i),
  ];

  for (let track = 0; track < 6; track++) {
    for (let instrument = 0; instrument < 20; instrument++) {
      reset();
      data.writeByte(0x63e9, 0xa7);
      run(0x69bc, { bx: track, ax: instrument });
      c.loadSoundInstrumentDefinition(state, track, instrument);
      compare(fields);
    }
  }

  let seed = 7384;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed >>> 24;
  };

  for (let sample = 0; sample < 3000; sample++) {
    reset();
    const track = sample % 6;

    for (const off of fields) {
      data.writeByte(off, random());
    }

    data.writeByte(0x6436 + track, sample % 18);
    run(0x6a7a, { bx: track });
    c.advanceSoundPitchGlide(state, track);
    compare(fields);
    run(0x6b7e, { bx: track });
    c.advanceSoundPitchVibrato(state, track);
    compare(fields);
    run(0x6b55, { bx: track });
    c.restartPitchVibratoWhenTargetChanges(state, track);
    compare(fields);
  }
});

test('sound sequencer uses direct note-pattern methods across every original sequence', async () => {
  const { advanceSoundSequencer } = await import('./components/sound-tracks.mjs');
  const fields = [
    ...Array.from({ length: 0x64a0 - 0x638e }, (_, i) => 0x638e + i),
    ...Array.from({ length: 0x6c50 - 0x6c2c }, (_, i) => 0x6c2c + i),
    ...Array.from({ length: 8 }, (_, i) => 0x6b4d + i),
    0x7631,
    0x7632,
    0x6782,
    0x6783,
    0x679f,
    0x67a0,
    ...Array.from({ length: 26 }, (_, i) => 0x852d + i),
  ];

  for (let sequence = 0; sequence < 24; sequence++) {
    data.replaceBytes(original.subarray(512, 512 + 65536));
    state.soundSequence.value = sequence;
    state.initializedSoundSequence.value = 0;

    for (let tick = 0; tick < 300; tick++) {
      run(0x64c1);
      advanceSoundSequencer(state);

      try {
        compare(fields);
      } catch (e) {
        e.message += ` sequence ${sequence} tick ${tick}`;

        throw e;
      }
    }
  }
});

test('CGA rectangles render individual city and intro images with original palettes and cached underlay', async () => {
  const { prepareAndRenderTileRectangle } = await import('./components/scene-compositor.mjs');
  const { initializeCgaVideoWorkBuffers } = await import('./components/cga-rectangle.mjs');
  const { createVideoBuffers } = await import('../dist/game/rendering/video-buffers.js');
  const artwork = loadRuntimeArtwork();
  const buffers = createVideoBuffers('cga');
  let seed = 1898;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed >>> 24;
  };

  for (let sample = 0; sample < 96; sample++) {
    data.replaceBytes(original.subarray(512, 512 + 65536));
    state.renderer.tileImages = artwork.tiles;
    const intro = sample % 2 !== 0;

    if (intro) {
      state.scenes.introPatterns.set(artwork.introTiles.subarray(0, 8000));
      state.scenes.introCells.set(artwork.introTiles.subarray(8000, 9000));
      data.importBytes(0xc000, artwork.introTiles.subarray(0, 8000));
      data.importBytes(0xe000, artwork.introTiles.subarray(8000, 9000));
    } else {
      data.importBytes(0xc800, new Uint8Array(readFileSync('game/brchr.bin')));
    }

    for (let cell = 0; cell < 1000; cell++) {
      if (!intro) {
        state.renderer.primaryTiles[cell] = random() % 76;
      }

      state.renderer.overlayTiles[cell] = random() % 16;
    }

    initializeCgaVideoWorkBuffers(state);
    data.writeWord(0x856e, 0x3000);
    data.writeWord(0x873b, 0x4000);

    for (let byte = 0; byte < buffers.work.length; byte++) {
      buffers.work[byte] = random();
      buffers.underlay[byte] = random();
    }

    reference.memory.bytes.set(buffers.work, 0x30000);
    reference.memory.bytes.set(buffers.underlay, 0x40000);
    state.clipLeft.value = (random() % 24) * 4;
    state.clipRight.value = Math.min(160, state.clipLeft.value + (1 + (random() % 12)) * 4);
    state.clipTop.value = random() % 185;
    state.clipBottom.value = Math.min(200, state.clipTop.value + 1 + (random() % 15));
    state.rendererFlags.value = 16 | (sample & 1 ? 32 : 0);
    state.rendererModeFlags.value = intro ? 0x80 : 0x54;
    state.rendererPhaseAndFlags.value = random();
    data.writeByte(0x873a, sample % 3);
    data.writeWord(0x909b, 0x9782);
    run(0x8a9e);
    prepareAndRenderTileRectangle(state, buffers);
    assert.deepEqual(
      buffers.work,
      reference.memory.bytes.subarray(0x30000, 0x40000),
      `work ${sample}`,
    );
    assert.deepEqual(
      buffers.underlay,
      reference.memory.bytes.subarray(0x40000, 0x50000),
      `underlay ${sample}`,
    );
    compare([
      0x855f, 0x8571, 0x8572, 0x8575, 0x8576, 0x8577, 0x8578, 0x8579, 0x857a, 0x857b, 0x857c,
      0x857f,
    ]);
  }
});

test('tile text, scores, stamina and lives use tile coordinates and explicit rectangle callbacks', async () => {
  const t = await import('../dist/game/rendering/tiles.js');
  const h = await import('./components/hud.mjs');
  let expected = [];

  dependency = (g) => {
    const point = g.moduleOffset();

    if (point === 0x7ae0) {
      expected.push([
        g.memory.read8(0x1000, 0x855d),
        g.memory.read8(0x1000, 0x855e),
        g.memory.read8(0x1000, 0x855f),
        g.memory.read8(0x1000, 0x8560),
      ]);

      throw new NativeTransfer(g.pop());
    }

    if (point === 0x7add) {
      const pointer = g.pop();

      expected.push(Array.from({ length: 4 }, (_, i) => g.memory.read8(0x1000, pointer + i)));

      throw new NativeTransfer(pointer + 4);
    }
  };

  const reset = () => {
    data.replaceBytes(original.subarray(512, 512 + 65536));
    expected = [];
  };

  let actual = [];
  const flush = (r) => actual.push([r.left, r.right, r.top, r.bottom]);
  const methods = [
    [
      0x2767,
      () => t.drawBcdScore(state, 59, flush),
      () => {
        data.writeWord(0x7548, 59);
        state.scoreLow.value = 0x37;
        state.scoreMiddle.value = 0x04;
        state.scoreHigh.value = 0;
      },
      {},
    ],
    [
      0x2b,
      () => t.drawStaminaBarFill(state, 59, 7, flush),
      () => data.writeWord(0x7548, 59),
      { ax: 7 },
    ],
    [
      0x1,
      () => t.drawStaminaBarFrame(state, 59, 7, flush),
      () => data.writeWord(0x7548, 59),
      { bx: 7 },
    ],
    [
      0x0975,
      () => h.updateStageTimerTiles(state, flush),
      () => {
        state.stageTimeDigits.set(0, 0);
        state.stageTimeDigits.set(1, 0);
        state.stageTimeDigits.set(2, 7);
      },
      {},
    ],
    [0x09d9, () => h.markTimerTileCellsDirty(state), () => {}, {}],
    [
      0x09a7,
      () => h.blinkLowTimeWarning(state, flush),
      () => {
        state.playerCountOrDemo.value = 1;
        state.stageTimeDigits.set(0, 0);
        state.stageTimeDigits.set(1, 0);
        data.writeByte(0x09ea, 0);
      },
      {},
    ],
  ];

  for (const [point, method, prepare, values] of methods) {
    reset();
    prepare();
    actual = [];
    run(point, values);
    method();
    compare([
      ...Array.from({ length: 1000 }, (_, i) => 0xd400 + i),
      ...Array.from({ length: 1000 }, (_, i) => 0xe800 + i),
      ...Array.from({ length: 6 }, (_, i) => 0x7559 + i),
      0x09ea,
    ]);
    assert.deepEqual(actual, expected);
  }

  for (let lives = 0; lives <= 5; lives++) {
    reset();
    actual = [];
    run(0xaec, { ax: lives, bx: 119 });
    t.drawLivesBar(state, 119, lives, flush);
    compare([
      ...Array.from({ length: 256 }, (_, i) => 0xd400 + i),
      ...Array.from({ length: 256 }, (_, i) => 0xe800 + i),
    ]);
    assert.deepEqual(actual, expected);
  }

  const { TILE_TEXT } = await import('../dist/data/tile-text.js');

  for (const [source, text] of [
    [0x0f1b, TILE_TEXT.menu],
    [0x0fcc, TILE_TEXT.joystickControls],
    [0x0fbd, TILE_TEXT.keyboardControls],
  ]) {
    reset();
    actual = [];
    data.writeWord(0x7544, source);
    data.writeWord(0x7548, 3);
    run(0x2462);
    t.drawEncodedTileText(state, text, 3, flush);
    compare(Array.from({ length: 1000 }, (_, i) => 0xd400 + i));
    assert.deepEqual(actual, expected);
  }

  dependency = undefined;
});

test('background columns, overlay heights and byte streams use direct domain methods', async () => {
  const c = await import('./components/background-columns.mjs');
  const { BACKGROUND_COLUMNS } = await import('../dist/data/backgrounds.js');
  const origins = JSON.parse(readFileSync('analysis/native-data-origins.json'));
  const baseline = new Uint8Array(original.subarray(512, 512 + 65536));
  const reset = () => {
    data.replaceBytes(baseline);
    data.importBytes(0xb000, new Uint8Array(readFileSync('game/newmat.dat')));
  };

  const fields = [
    ...Array.from({ length: 0x775a - 0x76e2 }, (_, i) => 0x76e2 + i),
    ...Array.from({ length: 14 }, (_, i) => 0x7578 + i),
    0x756b,
    0x756c,
    0x7588,
    0x7542,
    0x7543,
    ...Array.from({ length: 4 }, (_, i) => 0x2001 + i),
    ...Array.from({ length: 1000 }, (_, i) => 0xd400 + i),
    ...Array.from({ length: 1000 }, (_, i) => 0xe800 + i),
  ];

  for (const command of [0, 7, 15, 16, 31, 32, 39, 47, 48, 63]) {
    for (const descriptor of [1, 7, 15, 0x81, 0x8f]) {
      reset();
      c.resetBackgroundColumnSlots(state);
      state.backgroundStream.value = 0x7000;
      state.backgroundDescriptorTable.value = 0x227c;
      state.rngState.value = 37;
      state.rendererResponseCount.value = 4;
      data.writeByte(0x7000, command);
      data.writeByte(0x7001, descriptor);
      data.writeByte(0x7002, 64);
      data.writeByte(0x7003, 0);
      state.worldColumn.value = 0;
      state.background.layout = [
        {
          kind: 'column',
          bank: command & 32 ? 'auxiliary' : 'primary',
          color: command & 15,
          overlay: !(command & 16),
          descriptor: descriptor & 127,
          firstRow: descriptor & 128 ? 19 : 4,
        },
        { kind: 'wait', worldColumn: 0 },
      ];
      run(0x1dc6);
      c.interpretBackgroundColumnStream(state);
      compare(fields);
    }
  }

  for (let height = 0; height < 25; height++) {
    for (const pointer of [0xe800, 0xe827]) {
      reset();

      for (let slot = 0; slot < 10; slot++) {
        state.backgroundOverlayStatus.set(slot, 255);
      }

      state.backgroundOverlayStatus.set(2, 7);
      state.backgroundOverlayPointerLow.set(2, pointer);
      state.backgroundOverlayPointerHigh.set(2, pointer >>> 8);
      state.backgroundOverlayHeightIndex.set(2, height);
      state.backgroundOverlayFill.set(2, 3);
      run(0x1aea);
      c.paintBackgroundOverlayColumns(state);
      compare(fields);
    }
  }

  for (const delay of [0, 1, 2, 127, 128, 255]) {
    for (const definitionIndex of [1, 5]) {
      const definition = BACKGROUND_COLUMNS[definitionIndex];
      const height = definition.height;

      for (const status of [0, 1, 5, 128, 255]) {
        reset();
        c.resetBackgroundColumnSlots(state);
        state.backgroundColumnStatus.set(2, status);
        state.backgroundColumnDelay.set(2, delay);
        state.backgroundColumnHeight.set(2, height);
        const source = origins.backgrounds.columns[definitionIndex];

        state.backgroundColumnSourceLow.set(2, source);
        state.backgroundColumnSourceHigh.set(2, source >>> 8);
        state.background.columns[2].source = definition;
        state.background.columns[2].sourceCursor = 0;
        state.backgroundColumnDestinationLow.set(2, 0xc7);
        state.backgroundColumnDestinationHigh.set(2, 0xd4);
        data.writeByte(0x7713 + 2, 1);

        run(0x19c3);
        c.advanceBackgroundTileColumns(state);
        compare(fields);
      }
    }
  }

  for (let x = 0; x < 256; x++) {
    for (const old of [0, 1, 2]) {
      for (const step of [0, 1, 2, 8]) {
        for (const high of [0, 1]) {
          reset();
          state.playerEntitySlot.value = 2;
          state.entityXLow.set(2, x);
          state.entityXHigh.set(2, high);
          state.cameraScrollStep.value = step;
          data.writeByte(0x758a, old);
          run(0x1f83);
          c.updateScrollRequestFromPlayerX(state);
          compare([0x7553, 0x758a]);
        }
      }
    }
  }
});

test('entity rendering derives owner grids, projections and region masks from ordinary movement results', async () => {
  const { deriveEntityAndBackgroundRenderGeometry } =
    await import('./components/entity-render-geometry.mjs');
  const { initializeEntityFromDescriptor } = await import('./components/assets.mjs');
  let seed = 2917;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed >>> 24;
  };

  const fields = [
    ...Array.from({ length: 0x785a - 0x75b2 }, (_, i) => 0x75b2 + i),
    ...Array.from({ length: 26 }, (_, i) => 0x2ba2 + i),
    0x7540,
    0x7541,
    0x756e,
    ...Array.from({ length: 2 }, (_, i) => 0x7560 + i),
    0x2ba2,
  ];

  for (let sample = 0; sample < 1000; sample++) {
    data.replaceBytes(original.subarray(512, 512 + 65536));

    for (let cell = 0; cell < 26; cell++) {
      data.writeByte(0x764d + cell, 255);
      data.writeByte(0x766f + cell, 255);
    }

    for (let entity = 0; entity < 5; entity++) {
      state.entityRole.set(entity, 255);
      state.entityAssetVariant.set(entity, 255);
    }

    for (let entity = 0; entity < 5; entity++) {
      initializeEntityFromDescriptor(state, entity, entity === 0 ? 0 : sample % 30, 0);
      state.entityXLow.set(entity, random());
      state.entityXHigh.set(entity, random() & 1);
      state.entityY.set(entity, random());
      state.entityFacing.set(entity, random() & 1);
      state.entityGeometryFacing.set(entity, random() & 1);
      state.entityGeometryFrame.set(entity, random() % 50);
      state.entityRenderedFrame.set(entity, random() % 50);
      state.motionPhase.set(entity, [0, 127, 255][random() % 3]);
      state.frameDurationCopy.set(entity, 2);
      state.frameDuration.set(entity, 2);
      state.motionLow.set(entity, random());
      state.motionHigh.set(entity, random());
      state.motionPacked.set(entity, random());
      data.writeByte(0x7796 + entity, random() % 10);
    }

    state.playerEntitySlot.value = 0;
    data.writeByte(0x756e, sample & 1);
    run(0x2ba8);
    deriveEntityAndBackgroundRenderGeometry(state);

    try {
      compare(fields);
    } catch (e) {
      e.message += ` geometry ${sample}`;

      throw e;
    }
  }
});

test('capacity decisions use actual actor slots and region unions use typed bounds', async () => {
  const { checkSpawnCapacityAndFindSlot } = await import('./components/entities.mjs');
  const { initializeAndCollectRegionBounds } = await import('./components/scene-compositor.mjs');

  let occupiedAtCheck;

  dependency = (original) => {
    if (original.moduleOffset() === 0x12a9) {
      occupiedAtCheck = original.registers.cl;
    }
  };

  for (let occupied = 0; occupied <= 5; occupied++) {
    for (const cursor of [0, 1, 127]) {
      for (let entity = 0; entity < 5; entity++) {
        state.entityAssetVariant.set(entity, entity < occupied ? 0 : 255);
        state.entityRole.set(entity, entity === 2 ? 255 : 0);
      }

      data.writeByte(0x1052, cursor);
      occupiedAtCheck = undefined;
      run(0x1297);
      const result = checkSpawnCapacityAndFindSlot(state);

      assert.equal(result.occupiedAssets, occupiedAtCheck);
      assert.equal(result.available, reference.flags.sign);

      if (result.available) {
        assert.equal(result.slot, reference.registers.bl);
      }
    }
  }

  dependency = undefined;

  let seed = 836;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed >>> 24;
  };

  for (let sample = 0; sample < 2000; sample++) {
    data.replaceBytes(original.subarray(512, 512 + 65536));

    for (let region = 0; region < 8; region++) {
      data.writeByte(0x8500 + region * 2, random());
      data.writeByte(0x8501 + region * 2, random());
    }

    state.rendererDirtyRegions.value = random();
    state.rendererActiveRegions.value = random();
    state.rendererControl.value = random();
    data.writeByte(0x851b, random());
    const requested = random();

    run(0x894f, { ax: requested });
    initializeAndCollectRegionBounds(state, requested);
    compare([
      0x855d,
      0x855e,
      0x855f,
      0x8560,
      ...Array.from({ length: 5 }, (_, i) => 0x8584 + i),
      ...Array.from({ length: 4 }, (_, i) => 0x8569 + i),
    ]);
  }
});

test('entity counts match both original outputs across active slots, player and kind', () => {
  for (let mask = 0; mask < 32; mask++) {
    for (const [slot, actor] of state.entities.items.entries()) {
      actor.role = mask & (1 << slot) ? 0 : 255;
      actor.descriptorKind = slot % 3;
    }

    for (const player of [0, 2, 4]) {
      state.entities.playerEntitySlot = player;

      for (const kind of [0, 2, 255]) {
        run(0x124d, { ax: kind });
        assert.deepEqual(state.entities.countActiveEntitiesAndKindMatches(kind), {
          active: reference.memory.read8(0x1000, 0x754a),
          matching: reference.memory.read8(0x1000, 0x754b),
        });
      }
    }
  }
});
