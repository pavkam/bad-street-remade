import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import {
  DosBios,
  installNativeRoutines,
  NativeRuntime,
} from '../.analysis/abi-reference/dist/index.js';

const original = new Uint8Array(readFileSync('game/badstr.exe'));

for (const row of JSON.parse(readFileSync(process.argv[2]))) {
  const assets = new Map(
    ['brchr.bin', 'brnib.dat', 'mindscap.pic', 'newmat.dat', 'title.pic']
      .filter((n) => n !== row.missing)
      .map((n) => [n, new Uint8Array(readFileSync(`game/${n}`))]),
  );
  const bios = new DosBios(assets, 'deterministic');
  const g = new NativeRuntime(original, bios);

  installNativeRoutines(g);
  bios.initialize(g);
  const events = [];

  bios.onPortEvent = (e) => events.push([e.port, e.width, e.value, e.tick]);

  if (!row.missing) {
    g.memory.write16(0xff0, 2, 0x1000);
  }

  let stopped = false;

  g.beforePoint = (x) => {
    if (x.moduleOffset() === row.point) {
      stopped = true;

      throw new Error('STOP');
    }
  };

  try {
    while (!stopped && g.instructionCount < 5000000) {
      g.run(20000);
    }
  } catch (e) {
    if (e.message !== 'STOP') {
      throw e;
    }
  }

  assert.ok(stopped, row.name);
  assert.equal(
    createHash('sha256').update(g.memory.bytes).digest('hex'),
    row.sha256,
    `${row.name} RAM`,
  );
  const registers = Object.fromEntries(
    Object.keys(row.registers).map((n) => [
      n,
      n === 'EFLAGS' ? g.flags.value & 0x8d5 : g.registers[n.toLowerCase()],
    ]),
  );

  assert.deepEqual(
    registers,
    { ...row.registers, EFLAGS: row.registers.EFLAGS & 0x8d5 },
    `${row.name} registers`,
  );
  assert.deepEqual(bios.messages, row.messages);
  assert.deepEqual(
    { mode: bios.mode, palette: bios.palette, background: bios.background },
    row.video,
  );
  assert.deepEqual(events, row.events);

  if (!row.missing) {
    g.beforePoint = undefined;
    g.run(100);
    assert.ok(g.halted);
  }

  console.log('Matched original platform path:', row.name);
}
