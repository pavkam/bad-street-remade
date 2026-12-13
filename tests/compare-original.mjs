import { createReadStream, readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import assert from 'node:assert/strict';
import { NativeRuntime } from '../.analysis/abi-reference/dist/game/native-runtime.js';
import { installNativeRoutines } from '../.analysis/abi-reference/dist/game/native-registry.js';

const executable = new Uint8Array(readFileSync(new URL('../game/badstr.exe', import.meta.url)));
let game;
let count = 0;

for await (const line of createInterface({
  input: createReadStream(process.argv[2]),
  crlfDelay: Infinity,
})) {
  const entry = JSON.parse(line);
  const events = [];
  const writes = [];
  const dependencies = [];
  const platform = {
    interrupt() {
      throw new Error('Unexpected INT');
    },
    readPort(port) {
      assert.equal(port, 0x61);

      return entry.portValue;
    },
    writePort(port, width, value) {
      events.push(['out', port, width, value]);
    },
  };

  if (entry.reset) {
    game = new NativeRuntime(executable, platform);
    installNativeRoutines(game);
  }

  game.platform = platform;
  game.memory.onWrite = undefined;

  for (const [offset, data] of entry.data) {
    game.memory.bytes.set(Buffer.from(data, 'hex'), 0x10000 + offset);
  }

  for (const [name, value] of Object.entries(entry.registers)) {
    if (name === 'EFLAGS') {
      game.flags.value = value;
    } else {
      game.registers[name.toLowerCase()] = value;
    }
  }

  game.registers.sp = 0xff00;
  game.registers.ip = entry.offset;
  game.memory.write16(game.registers.ss, 0xff00, 0xfff0);
  game.memory.onWrite = ({ address, width, value }) => {
    const stack = game.registers.ss << 4;

    if (address < stack || address >= stack + 65536) {
      writes.push([address, width, value]);
    }
  };

  game.nativeRoutines.set(0x7ae0, (g) => {
    dependencies.push(['rectangle', [0, 1, 2, 3].map((i) => g.state.readByte(0x855d + i))]);
    g.registers.assign({
      ax: 0x1234,
      bx: entry.routine === 'drawBcdScore' ? (entry.registers.BX & 0xff00) | 0xff : 0xbcde,
      cx: 0xbeef,
      si: 0x9876,
    });
    g.flags.value = 0x8d7;

    return g.pop();
  });
  game.nativeRoutines.set(0x09eb, (g) => {
    dependencies.push(['lives', g.state.activeLives.value]);

    return g.pop();
  });
  game.nativeRoutines.set(0x8eb6, (g) => {
    dependencies.push(['key']);
    g.registers.ax = 0xf123;
    g.flags.value = 0x243;

    return g.pop();
  });
  game.nativeRoutines.set(0x8000, (g) => {
    dependencies.push(['callback', g.registers.cl]);
    g.registers.assign({ ax: 0xbeef, bx: 0xaa55, cx: 0xbe66 });
    g.flags.value = 0xa83;

    return g.pop();
  });

  try {
    let budget = 200000;

    while (
      game.registers.ip !== 0xfff0 &&
      !(entry.routine === 'selectSoundSequence' && game.registers.ip === 0x44c7)
    ) {
      assert.ok(budget-- > 0);
      game.step();
    }

    const actual = {
      registers: Object.fromEntries(
        Object.keys(entry.expected.registers).map((n) => [n, game.registers[n.toLowerCase()]]),
      ),
      flags: game.flags.value & entry.flagsMask,
      writes,
      events,
      dependencies,
    };

    assert.deepEqual(actual, entry.expected);
  } catch (error) {
    console.error(`Native case ${count}: ${entry.routine}`, entry.registers, entry.data);

    throw error;
  }

  count++;
}

console.log(
  `Compared ${count.toLocaleString()} compiled native cases against original instructions`,
);
