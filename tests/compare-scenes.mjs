import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { NativeRuntime } from '../.analysis/abi-reference/dist/game/native-runtime.js';
import { installNativeRoutines } from '../.analysis/abi-reference/dist/game/native-registry.js';
import { DosBios } from '../.analysis/abi-reference/dist/platform/dos-bios.js';

const assets = new Map(
  ['brchr.bin', 'brnib.dat', 'mindscap.pic', 'newmat.dat', 'title.pic'].map((n) => [
    n,
    new Uint8Array(readFileSync(`game/${n}`)),
  ]),
);
const manifest = JSON.parse(readFileSync(process.argv[2]));

for (const s of manifest) {
  const bios = new DosBios(assets, 'deterministic');
  const g = new NativeRuntime(new Uint8Array(readFileSync('game/badstr.exe')), bios);

  installNativeRoutines(g);
  bios.initialize(g);
  bios.timerInterrupts = true;
  const events = [];

  bios.onPortEvent = (e) => events.push([e.port, e.width, e.value, e.tick]);

  function until(point, limit = 5000000) {
    let stopped = false;
    const start = g.instructionCount;

    g.beforePoint = (x) => {
      if (x.moduleOffset() === point) {
        stopped = true;

        throw new Error('STOP');
      }
    };

    try {
      while (!stopped && g.instructionCount - start < limit) {
        g.run(Math.min(20000, limit - (g.instructionCount - start)));
      }
    } catch (e) {
      if (e.message !== 'STOP') {
        throw e;
      }
    }

    assert.ok(stopped, `Boundary ${point.toString(16)} reached`);

    return stopped;
  }

  until(0x0e84);

  for (const [off, v] of s.seed) {
    g.memory.write8(0x1000, off, v);
  }

  bios.keys.push(0x0534);
  until(0x0658);

  for (const frame of s.scenes) {
    if (frame.frame) {
      for (const [scan, ascii] of s.inputs[String(frame.frame)] || []) {
        bios.hardwareKeys.push({ scan, ascii });
      }

      for (const [off, v] of s.mutations?.[String(frame.frame)] || []) {
        const offset = off === 'player-health' ? 0x75fd + g.state.playerEntitySlot.value : off;

        g.memory.write8(0x1000, offset, v);
      }

      g.beforePoint = undefined;
      g.remainingBudget = Infinity;
      g.step();
      until(frame.registers.IP, 10000000);
    }

    const hash = createHash('sha256').update(g.memory.bytes).digest('hex');
    const registers = Object.fromEntries(
      Object.keys(frame.registers).map((n) => [
        n,
        n === 'EFLAGS' ? g.flags.value & 0x8d5 : g.registers[n.toLowerCase()],
      ]),
    );
    const expected = { ...frame.registers, EFLAGS: frame.registers.EFLAGS & 0x8d5 };

    assert.equal(hash, frame.sha256, `${s.name} frame${frame.frame} RAM`);
    assert.deepEqual(registers, expected, `${s.name} frame${frame.frame} registers`);
    assert.deepEqual(
      { mode: bios.mode, palette: bios.palette, background: bios.background },
      frame.video,
      `${s.name} video`,
    );
    assert.deepEqual(bios.messages, frame.messages, `${s.name} DOS messages`);
  }

  if (s.entered_name) {
    assert.deepEqual([...g.memory.bytes.subarray(0x1232b, 0x1232e)], [18, 19, 21]);
  }

  if (s.exit) {
    g.beforePoint = undefined;
    g.run(100);
    assert.ok(g.halted);
    assert.equal(bios.mode, 2);
  }

  assert.deepEqual(events, s.events, `${s.name} sound ports`);
  console.log('Matched', s.name, s.scenes.length, 'checkpoints', events.length, 'port writes');
}
