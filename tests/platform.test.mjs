import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { GameContext, NativeRuntime, VideoMemory } from '../.analysis/abi-reference/dist/index.js';

const original = new Uint8Array(readFileSync(new URL('../game/badstr.exe', import.meta.url)));

test('named views and B800 writes share their original bytes', () => {
  const game = new GameContext(original);
  const video = new VideoMemory(game.memory);

  game.state.scratch.sourceOrOverlay.value = 0xcafe;
  assert.equal(game.state.scratch.leadingScoreDigit.value, 0xfe);
  game.state.scratch.leadingScoreDigit.value = 0x11;
  assert.equal(game.state.scratch.sourceOrOverlay.value, 0xca11);
  video.writeWord(0x123, 0xbeef);
  assert.equal(video.readByte(0x123), 0xef);
  assert.equal(game.memory.read16(0xb800, 0x123), 0xbeef);
});
test('an unclassified platform or continuation fails explicitly', () => {
  const game = new NativeRuntime(original, {
    interrupt() {
      throw new Error('Unmapped platform service');
    },
    readPort() {
      throw new Error('Unmapped port');
    },
    writePort() {
      throw new Error('Unmapped port');
    },
  });

  game.registers.ip = 0xffff;
  assert.throws(() => game.step(), /Unmapped native entry/);
});

test('keyboard press/release reaches the original menu and exit paths', async () => {
  const { DosBios, installNativeRoutines } =
    await import('../.analysis/abi-reference/dist/index.js');
  const assets = new Map(
    ['brchr.bin', 'brnib.dat', 'mindscap.pic', 'newmat.dat', 'title.pic'].map((name) => [
      name,
      new Uint8Array(readFileSync(new URL(`../game/${name}`, import.meta.url))),
    ]),
  );
  const bios = new DosBios(assets, 'deterministic');
  const game = new NativeRuntime(original, bios);

  installNativeRoutines(game);
  bios.initialize(game);

  function until(point) {
    let stopped = false;
    const limit = game.instructionCount + 5000000;

    game.beforePoint = (g) => {
      if (g.moduleOffset() === point) {
        stopped = true;

        throw new Error('test boundary');
      }
    };

    try {
      while (!stopped && game.instructionCount < limit) {
        game.run(20000);
      }
    } catch (error) {
      if (error.message !== 'test boundary') {
        throw error;
      }
    }

    assert.ok(stopped, 'original boundary reached');
    game.beforePoint = undefined;
  }

  until(0x0e84);
  bios.hardwareKeys.push({ scan: 5, ascii: 52 }, { scan: 0x85, ascii: 0 });
  until(0x0658);
  assert.equal(game.state.playerCountOrDemo.value, 1);
  assert.equal(game.state.activeLives.value, 5);
  bios.hardwareKeys.push(
    { scan: 0x1d, ascii: 0 },
    { scan: 0x2d, ascii: 0x18 },
    { scan: 0xad, ascii: 0 },
    { scan: 0x9d, ascii: 0 },
  );
  const limit = game.instructionCount + 500000;

  while (!game.halted && game.instructionCount < limit) {
    game.run(20000);
  }

  assert.ok(game.halted, 'Ctrl-X follows original DOS exit');
  assert.equal(bios.mode, 2); // Original exit explicitly requests BIOS text mode2.
});

test('CGA decoding preserves banks, pixel order and the original palette', async () => {
  const { decodeCgaFrame } = await import('../dist/game/rendering/display.js');
  const video = new Uint8Array(16384);

  video[0] = 0x1b;
  video[0x2000] = 0xe4;
  const frame = decodeCgaFrame(video, 4, 1, 0);
  const rgb = (x, y) => [...frame.pixels.subarray((y * 320 + x) * 4, (y * 320 + x) * 4 + 3)];

  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 0)),
    [
      [0, 0, 0],
      [0, 170, 170],
      [170, 0, 170],
      [170, 170, 170],
    ],
  );
  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 1)),
    [
      [170, 170, 170],
      [170, 0, 170],
      [0, 170, 170],
      [0, 0, 0],
    ],
  );
  video[0] = 0x80;
  const mono = decodeCgaFrame(video, 6, 1, 0);

  assert.equal(mono.width, 640);
  assert.deepEqual([...mono.pixels.subarray(0, 8)], [255, 255, 255, 255, 0, 0, 0, 255]);
});

test('DOS messages retain delimiter and register/flag effects', async () => {
  const { DosBios } = await import('../.analysis/abi-reference/dist/index.js');
  const bios = new DosBios(new Map(), 'deterministic');
  const game = new NativeRuntime(original, bios);

  bios.initialize(game);
  const text = 'Original error\r\n$ignored';

  game.registers.ds = 0x1000;
  game.registers.dx = 0x6000;
  game.registers.ax = 0x0900;
  game.flags.value = 0xa83;

  for (let i = 0; i < text.length; i++) {
    game.memory.write8(0x1000, 0x6000 + i, text.charCodeAt(i));
  }

  bios.interrupt(0x21, game);
  assert.deepEqual(bios.messages, ['Original error\r\n']);
  assert.equal(game.registers.ax, 0x0900);
  assert.equal(game.flags.value, 0xa83);
});
