import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const revision = '30da342def0e045a49adff4ea7f76b03e1b8fe8d';
const ds = 0x1000;

export async function openArchive(directory) {
  const git = (...args) => execFileSync('git', ['-C', directory, ...args]);
  for (const ref of ['HEAD', 'refs/tags/dos-verification-v1^{commit}']) {
    assert.equal(git('rev-parse', ref).toString().trim(), revision, ref);
  }
  const tagged = (name) => git('show', `${revision}:${name}`);
  const manifest = JSON.parse(tagged('decompiled/executable.json'));
  assert.equal(manifest.files.length, 7);
  const files = new Map();
  for (const { name, sha256 } of manifest.files) {
    const bytes = readFileSync(join(directory, 'game', name));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, name);
    files.set(name, bytes);
  }
  for (const name of ['tests/scene-reference.mjs', 'tests/ega-reference.mjs']) {
    assert.ok(readFileSync(join(directory, name)).equals(tagged(name)), name);
  }
  // Ignored build products are outside Git. Pin their executable content too.
  // This digest also matched a fresh build from the tag and its package lock.
  const runner = join(directory, '.analysis/abi-reference/dist');
  const modules = readdirSync(runner, { recursive: true })
    .filter((name) => name.endsWith('.js'))
    .sort();
  const bundle = createHash('sha256');
  for (const name of modules) {
    bundle
      .update(name.replaceAll('\\', '/'))
      .update('\0')
      .update(readFileSync(join(runner, name)))
      .update('\0');
  }
  assert.equal(
    bundle.digest('hex'),
    'dd435edc2d53ac43ebc8e393750f14adbf55cf052202e66805e4f63fc85b2c52',
    'rebuild the archived instruction runner from the pinned tag',
  );
  const { createSceneReference } = await import(
    pathToFileURL(join(directory, 'tests/scene-reference.mjs'))
  );
  return (profile) => createSceneReference(files, profile);
}

function displayedPalette(bios) {
  if (bios.mode === 13) {
    return bios.bus.palette.map((entry) => (entry & 7) | ((entry >> 1) & 8));
  }
  assert.equal(bios.mode, 4);
  const bright = bios.palette & 16 ? 8 : 0;
  const inks = bios.palette & 1 ? [3, 5, 7] : [2, 4, 6];
  return [bios.background & 15, ...inks.map((ink) => ink + bright)];
}

// Read the actual display banks or the original rolling underlay row directory.
// The two buffers have different strides and CGA display odd lines start at 2000h.
export function surface({ game, bios, readVideo }, underlay) {
  const firstY = underlay ? 32 : 0;
  const pixels = Buffer.alloc((200 - firstY) * 320);
  const ega = bios.mode === 13;
  const palette = displayedPalette(bios);
  const segment = game.memory.read16(ds, 0x873b);
  let bytes;
  if (!underlay) {
    bytes = readVideo();
  } else if (ega) {
    bytes = bios.bus.pixels((segment - 0xa000) * 16, 0x2000);
  } else {
    bytes = game.memory.bytes.subarray(segment * 16);
  }
  for (let y = firstY; y < 200; y++) {
    const row = underlay
      ? game.memory.read16(ds, 0x873d + 2 * y)
      : ega
        ? y * 40
        : (y >> 1) * 80 + (y & 1) * 8192;
    for (let x = 0; x < 320; x++) {
      const index = ega ? bytes[row * 8 + x] : (bytes[row + (x >> 2)] >> (6 - 2 * (x & 3))) & 3;
      pixels[(y - firstY) * 320 + x] = palette[index];
    }
  }
  return pixels;
}

function selectEntry(game, level, checkpoint) {
  if (checkpoint) {
    game.state.stageVariant.value = level;
    game.state.stageCompletionCountdown.value = 250;
    game.state.stageProgress.value = 48 + level;
    game.memory.write8(ds, 0x7620, 1);
    game.memory.write8(ds, 0x1029, 48 + level);
  } else if (level === 6) {
    game.state.stageVariant.value = 5;
    game.memory.write8(ds, 0x1029, 53);
  }
}

// Under two diagnostic inks the original span decoder, clipping, ordering, cache
// restore and final video copies still execute. Their differential is the exact
// silhouette, including covered pixels whose normal ink matches the backdrop.
export function* sweep(create, profile, level, checkpoint, diagnostic = 'original') {
  const machine = create(profile);
  const { game, bios } = machine;
  const { state, registers } = game;
  const sample = Symbol('original frame complete');
  const glyphRows = new Set();
  const playableColumn = checkpoint ? 80 : 40;
  let carryIn;
  let held = 0;
  let resume = false;
  let samples = 0;
  let misses = 0;
  game.beforePoint = () => {
    const ip = registers.ip;
    if (ip === 0xe84) {
      bios.keys.push(0x0534); // Start from the original menu.
    } else if (ip === 0x5b9) {
      selectEntry(game, level, checkpoint);
    } else if (ip === 0x1da6 && !carryIn) {
      assert.equal(state.stageVariant.value, level);
      assert.equal(state.worldColumn.value, checkpoint ? 40 : 0);
      carryIn = surface(machine, true);
      if (diagnostic === 'low-ink' || diagnostic === 'high-ink') {
        const base = profile === 'ega' ? 0x96f1 : 0x9701;
        const length = profile === 'ega' ? 16 : 32;
        for (let i = 0; i < length; i++) {
          game.memory.write8(ds, base + i, diagnostic === 'low-ink' ? 0 : 255);
        }
      }
    } else if (carryIn && ip === (profile === 'ega' ? 0xa2c8 : 0x98a1)) {
      // AL just read a pattern byte from DS:SI. Only glyph 255 aliases
      // D400h + cells 1016..1023. City tile 255 has a different address.
      if ((registers.si & 0xfff8) === 0xd7f8) {
        glyphRows.add(state.clipTop.value);
        if (diagnostic === 'invert-glyph') {
          registers.al ^= 255;
        }
      }
    } else if (ip === 0x1db1) {
      if (resume) {
        resume = false;
        return;
      }
      throw sample;
    }
  };

  while (samples < 1000 && misses < 200 && !game.halted) {
    try {
      game.run(5000000);
      misses++;
      continue;
    } catch (error) {
      if (error !== sample) {
        throw error;
      }
    }
    samples++;
    const column = state.worldColumn.value;
    const phase = state.cameraTilePhase.value;
    const gateHeld = game.memory.read8(ds, 0x7588) === 255;
    yield {
      column,
      phase,
      gateHeld,
      carryIn,
      glyphRows,
      visible: surface(machine, false),
      passive: diagnostic === 'original' ? surface(machine, true) : undefined,
      logical:
        diagnostic === 'original' && phase === 7
          ? createHash('sha256')
              .update(game.memory.bytes.subarray(ds * 16 + 0xd4a0, ds * 16 + 0xd7e8))
              .update(game.memory.bytes.subarray(ds * 16 + 0xe8a0, ds * 16 + 0xebe8))
              .digest('hex')
          : null,
    };
    if (gateHeld && ++held === 2) {
      return;
    }
    if (column >= playableColumn) {
      // The first 40 presentations ran with the genuine entry setup. Keep
      // using its scene loop, but let the original scenery stream find its own
      // end and move one unit per frame to visit every intermediate phase.
      game.memory.write8(ds, 0x1dc5, 255);
      state.cameraScrollStep.value = 1;
    }
    resume = true;
  }
  throw new Error(`Original sweep exhausted at column ${state.worldColumn.value}`);
}
