import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { openArchive } from '../../artwork/original-street.mjs';
import { originalPixels } from './projection.mjs';

const archive = process.argv[2];
assert.ok(archive, 'Supply the prepared dos-verification-v1 checkout');
const create = await openArchive(resolve(archive));
const expected = JSON.parse(
  readFileSync(new URL('../../../tests/browser-e2e/baseline.json', import.meta.url)),
);
const waitForKeyOrTime = 0x8336;

function monochromePixels(memory) {
  const video = memory.bytes.subarray(0xb8000, 0xbc000);
  const rgba = Buffer.alloc(640 * 200 * 4, 255);

  for (let y = 0; y < 200; y++) {
    const row = (y % 2) * 8192 + Math.floor(y / 2) * 80;
    for (let x = 0; x < 640; x++) {
      const index = (y * 640 + x) * 4;
      const color = video[row + Math.floor(x / 8)] & (128 >> (x % 8)) ? 255 : 0;
      rgba.fill(color, index, index + 3);
    }
  }
  return rgba;
}

for (const profile of ['cga', 'ega']) {
  const { game, bios, readVideo } = create(profile);
  const finished = Symbol('both opening pictures');
  let count = 0;
  game.beforePoint = () => {
    if (game.registers.ip !== waitForKeyOrTime) {
      return;
    }
    const splash = count === 0;
    assert.equal(bios.mode, splash ? 6 : profile === 'cga' ? 4 : 13);
    const rgba = splash
      ? monochromePixels(game.memory)
      : originalPixels(readVideo(), bios, Buffer.alloc(320 * 200 * 4));
    assert.equal(
      createHash('sha256').update(rgba).digest('hex'),
      splash ? expected.splash : expected[profile].title,
      `${profile} original ${splash ? 'splash' : 'title'}`,
    );
    count++;
    if (count === 2) {
      throw finished;
    }
  };
  assert.throws(
    () => game.run(5000000),
    (result) => result === finished,
  );
  assert.equal(count, 2);
  console.log(`${profile}: DOS splash and title pixels matched the Chromium recordings`);
}
