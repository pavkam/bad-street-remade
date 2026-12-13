import { loadRuntimeArtwork } from './artwork.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installNativeRoutines, NativeRuntime } from '../.analysis/abi-reference/dist/index.js';
import { OriginalAssetImage } from '../.analysis/test-data-codecs/original-image.js';
import { GameState } from './legacy-state.mjs';
import { createVideoBuffers } from '../dist/game/rendering/video-buffers.js';
import { drawEgaSpans, initializeEgaVideoWorkBuffers } from './components/ega-renderer.mjs';
import {
  flushCurrentRectangle,
  prepareAndRenderTileRectangle,
  scrollVideoWorkBufferRowAddresses,
} from './components/scene-compositor.mjs';
import { ORIGINAL_EGA_PALETTE } from '../dist/game/rendering/video-format.js';
import { decodeEgaFrame } from '../dist/game/rendering/display.js';
import { EgaBus } from './ega-reference.mjs';

const original = new Uint8Array(readFileSync('game/badstr.exe'));
const returned = Symbol('return');
let seed = 0x1841;

function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

  return seed >>> 16;
}

function fixture() {
  const data = new OriginalAssetImage(original.subarray(512));
  const state = new GameState(data);
  const buffers = createVideoBuffers('ega');
  const bus = new EgaBus();
  const reference = new NativeRuntime(original, {
    interrupt(number, g) {
      assert.equal(number, 0x10);
      assert.equal(g.registers.ax, 0x1000);
      bus.palette[g.registers.bl] = g.registers.bh;
    },
    readPort() {
      assert.fail('unexpected read');
    },
    writePort(port, width, value) {
      bus.port(port, width, value);
    },
    externalContinuation() {
      throw returned;
    },
  });

  installNativeRoutines(reference);
  bus.attach(reference.memory);
  initializeEgaVideoWorkBuffers(state, buffers);

  function run(point, values = {}, stack = []) {
    data.writeWord(0x909b, 0xa201);
    reference.memory.bytes.set(data.bytes, 0x10000);
    reference.memory.write16(0x1000, 0x856e, 0xa200);
    reference.memory.write16(0x1000, 0x873b, 0xa400);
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

    for (const value of stack.toReversed()) {
      reference.push(value);
    }

    reference.push(0xffff);

    try {
      reference.run(2000000);
    } catch (error) {
      if (error !== returned) {
        throw error;
      }
    }

    assert.equal(reference.registers.ip, 0xffff, 'routine returned');
  }

  function seedSurfaces() {
    for (const [surface, base] of [
      [buffers.work, 0x2000],
      [buffers.underlay, 0x4000],
      [buffers.video, 0],
    ]) {
      for (let pixel = 0; pixel < 8192 * 8; pixel++) {
        surface[pixel] = random() & 15;
      }

      bus.seedPixels(base, surface.subarray(0, 8192 * 8));
    }
  }

  function compareSurfaces(label) {
    for (const [surface, base] of [
      [buffers.work, 0x2000],
      [buffers.underlay, 0x4000],
      [buffers.video, 0],
    ]) {
      assert.deepEqual(
        surface.subarray(0, 8192 * 8),
        bus.pixels(base, 8192),
        `${label} ${base.toString(16)}`,
      );
    }
  }

  return { data, state, buffers, bus, reference, run, seedSurfaces, compareSurfaces };
}

test('EGA initialization preserves original palette calls and row addresses; mode 0Dh displays RGBI', () => {
  const { data, bus, reference, run } = fixture();

  run(0xa162);
  assert.deepEqual(Array.from(bus.palette), ORIGINAL_EGA_PALETTE);

  for (let row = 0; row < 200; row++) {
    assert.equal(
      data.readWord(0x873d + row * 2),
      reference.memory.read16(0x1000, 0x873d + row * 2),
    );
  }

  const pixels = new Uint8Array(64000);

  for (let color = 0; color < 16; color++) {
    pixels[color] = color;
  }

  const frame = decodeEgaFrame(pixels);

  assert.deepEqual([frame.width, frame.height], [320, 200]);
  // Original palette positions 1/2/9 are white, red and brown on the 200-line RGBI interface.
  assert.deepEqual(Array.from(frame.pixels.subarray(4, 8)), [255, 255, 255, 255]);
  assert.deepEqual(Array.from(frame.pixels.subarray(8, 12)), [170, 0, 0, 255]);
  assert.deepEqual(Array.from(frame.pixels.subarray(36, 40)), [170, 85, 0, 255]);
});

test('EGA tile expansion, cached underlay, palette rows, dirty copies and shake offsets match original instructions', () => {
  const f = fixture();

  for (let sample = 0; sample < 96; sample++) {
    const artwork = loadRuntimeArtwork();

    f.state.renderer.tileImages = artwork.tiles;
    const intro = sample % 2 !== 0;

    if (intro) {
      f.state.scenes.introPatterns.set(artwork.introTiles.subarray(0, 8000));
      f.state.scenes.introCells.set(artwork.introTiles.subarray(8000, 9000));
      f.data.importBytes(0xc000, artwork.introTiles.subarray(0, 8000));
      f.data.importBytes(0xe000, artwork.introTiles.subarray(8000, 9000));
    } else {
      f.data.importBytes(0xc800, new Uint8Array(readFileSync('game/brchr.bin')));
    }

    for (let cell = 0; cell < 1000; cell++) {
      if (!intro) {
        f.state.renderer.primaryTiles[cell] = random() % 76;
      }

      f.state.renderer.overlayTiles[cell] = random() % 16;
    }

    initializeEgaVideoWorkBuffers(f.state, f.buffers);
    f.seedSurfaces();
    f.state.clipLeft.value = (random() % 24) * 4;
    f.state.clipRight.value = Math.min(160, f.state.clipLeft.value + (1 + (random() % 12)) * 4);
    f.state.clipTop.value = random() % 185;
    f.state.clipBottom.value = Math.min(200, f.state.clipTop.value + 1 + (random() % 15));
    f.state.rendererFlags.value = 16 | (sample & 1 ? 32 : 0);
    f.data.writeByte(0x873a, sample % 3);
    f.state.rendererModeFlags.value = intro ? 0x80 : 0x54;
    f.state.rendererPhaseAndFlags.value = random() & 255;
    const top = f.state.clipTop.value;

    f.run(0x8a9e);
    prepareAndRenderTileRectangle(f.state, f.buffers);
    f.compareSurfaces(`render ${sample}`);

    for (const address of [
      0x855f, 0x8571, 0x8572, 0x8575, 0x8576, 0x8577, 0x8578, 0x8579, 0x857a, 0x857b, 0x857c,
      0x857f,
    ]) {
      assert.equal(
        f.data.readByte(address),
        f.reference.memory.read8(0x1000, address),
        `${sample} state ${address.toString(16)}`,
      );
    }

    f.state.clipTop.value = top;
    const offset = sample % 2 ? 4 : 0;

    f.run(0xa486, { ax: offset });
    flushCurrentRectangle(f.state, f.buffers, offset);
    f.compareSurfaces(`copy ${sample}`);
  }
});

test('EGA span edges, sprite color lookup and repeated rows match the original masked drawing', () => {
  const f = fixture();

  for (let sample = 0; sample < 384; sample++) {
    f.seedSurfaces();
    const left = sample % 16;
    const right = left + 1 + (random() % 280);
    const color = 1 + (random() % 15);
    const bottomLine = 3 + (random() % 195);
    const rowCount = 1 + (sample % 3);

    f.data.writeWord(0x9215, bottomLine);
    f.data.writeWord(0x9222, rowCount);
    f.bus.graphics[5] = 2;
    f.bus.graphics[8] = 255;
    f.run(0x9583, {}, [left, right, color, 0xffff]);
    drawEgaSpans(
      f.state,
      f.buffers.work,
      [{ leftPixel: left, rightPixel: right, paletteIndex: color }],
      { bottomLine, rowCount },
    );
    f.compareSurfaces(`span ${sample}`);
  }
});

test('EGA scroll compaction preserves the original row table and both cached surfaces', () => {
  const f = fixture();

  f.seedSurfaces();

  for (let line = 32; line < 200; line++) {
    f.data.writeWord(0x873d + line * 2, line % 2 ? 7999 : 8000);
  }

  f.run(0x8107);
  scrollVideoWorkBufferRowAddresses(f.state, f.buffers);
  f.compareSurfaces('scroll');

  for (let line = 32; line < 200; line++) {
    assert.equal(
      f.data.readWord(0x873d + line * 2),
      f.reference.memory.read16(0x1000, 0x873d + line * 2),
    );
  }
});
