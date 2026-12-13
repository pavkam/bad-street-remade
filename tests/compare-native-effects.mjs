import { createReadStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import assert from 'node:assert/strict';
import { NativeRuntime, NativeYield } from '../.analysis/abi-reference/dist/game/native-runtime.js';
import { installNativeRoutines } from '../.analysis/abi-reference/dist/game/native-registry.js';

let writes = [];
let events = [];
const platform = {
  interrupt(n, g) {
    g.registers.ax = (n << 8) | 0x55;
    g.flags.carry = false;
  },
  readPort(p, w) {
    return w === 1 ? 0xa6 : 0xa6a6;
  },
  writePort(p, w, v) {
    events.push([p, w, v]);
  },
};
const game = new NativeRuntime(new Uint8Array(readFileSync('game/badstr.exe')), platform);

installNativeRoutines(game);

for (let i = 0; i < game.memory.bytes.length; i++) {
  game.memory.bytes[i] = (i * 17 + 3) & 255;
}

game.memory.loadModule(new Uint8Array(readFileSync('game/badstr.exe')), 0x1000);
const baseline = game.memory.bytes.slice();
let count = 0;

for await (const line of createInterface({
  input: createReadStream(process.argv[2]),
  crlfDelay: Infinity,
})) {
  const c = JSON.parse(line);

  game.memory.onWrite = undefined;

  for (const [a, v] of c.data) {
    game.memory.bytes.set(Buffer.from(v, 'hex'), a);
  }

  for (const [n, v] of Object.entries(c.initial)) {
    if (n === 'EFLAGS') {
      game.flags.value = v;
    } else {
      game.registers[n.toLowerCase()] = v;
    }
  }

  writes = [];
  events = [];
  game.memory.onWrite = (e) => writes.push([e.address, e.width, e.value]);
  const bytes = baseline.subarray(0x10000 + c.module_offset, 0x10000 + c.module_offset + 4);
  const repeated = bytes[0] === 0xf3 || bytes[0] === 0xf2;

  game.remainingBudget = repeated ? Math.max(1, c.initial.CX + 1) : 1;

  try {
    game.step();
  } catch (e) {
    if (!(e instanceof NativeYield)) {
      throw e;
    }
  }

  const expected = { ...c.expected, EFLAGS: c.expected.EFLAGS & c.mask };
  const actual = Object.fromEntries(
    Object.keys(c.expected).map((n) => [
      n,
      n === 'EFLAGS' ? game.flags.value & c.mask : game.registers[n.toLowerCase()],
    ]),
  );

  try {
    assert.deepEqual(
      { registers: actual, writes, events },
      { registers: expected, writes: c.writes, events: c.events },
    );
  } catch (e) {
    console.error('Effect', count, c.module_offset.toString(16), c.initial);

    throw e;
  }

  game.memory.onWrite = undefined;

  for (const [a, w] of writes) {
    game.memory.bytes.set(baseline.subarray(a, a + w), a);
  }

  for (const [a, v] of c.data) {
    game.memory.bytes.set(baseline.subarray(a, a + v.length / 2), a);
  }

  count++;
}

console.log('Passed', count, 'native instruction-effect comparisons');
