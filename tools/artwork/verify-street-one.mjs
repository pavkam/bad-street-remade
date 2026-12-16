import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { openArchive, sweep } from './original-street.mjs';
import {
  crop,
  fileColours,
  gameIndices,
  project,
  readStreet,
  street,
  writeImage,
} from './png-image.mjs';

const { values } = parseArgs({
  options: {
    archive: { type: 'string' },
    bake: { type: 'boolean' },
    record: { type: 'string' },
  },
});
assert.ok(values.archive, 'Supply --archive <prepared dos-verification-v1 checkout>');
const create = await openArchive(resolve(values.archive));
const observations = {};
const entries = [street.entries.opening, street.entries['second-encounter']];

function bake(profile) {
  const { width, height } = street.size;
  for (const [checkpoint, entry] of entries.entries()) {
    const pixels = Buffer.alloc(width * height);
    let previous = entry.firstColumn;
    for (const frame of sweep(create, profile, 1, checkpoint)) {
      if (frame.column === previous) {
        continue;
      }
      assert.equal(frame.column, ++previous);
      // At the right edge only eight new pixels enter each scanline.
      const strip = crop(frame.passive, 320, 312, 0, 8, height);
      for (let y = 0; y < height; y++) {
        pixels.set(strip.subarray(y * 8, y * 8 + 8), y * width + (previous - 1) * 8);
      }
    }
    assert.equal(previous, street.endColumn);
    if (entry.patch) {
      const p = entry.patch;
      writeImage(
        p.image,
        p.width,
        p.height,
        gameIndices(crop(pixels, width, p.x, p.y, p.width, p.height)),
      );
    } else {
      writeImage(street.image, width, height, gameIndices(pixels));
    }
  }
}

function checkRoute(profile, level, checkpoint, entry, openingLogical) {
  const art = fileColours(readStreet(entry));
  const opening = fileColours(readStreet(street.entries.opening));
  const trueInk = sweep(create, profile, level, checkpoint);
  const lowInk = sweep(create, profile, level, checkpoint, 'low-ink');
  const highInk = sweep(create, profile, level, checkpoint, 'high-ink');
  const glyphProbe = sweep(create, profile, level, checkpoint, 'invert-glyph');
  const visible = createHash('sha256');
  const prefill = createHash('sha256');
  const playable = createHash('sha256');
  const coverage = createHash('sha256');
  const differingCrops = new Set();
  const differingLogical = new Set();
  const glyphEffect = new Set();
  const phases = new Map();
  let frameCount = 0;
  let covered = 0;
  let sameColor = 0;
  let leftEdge = 0;
  let rightEdge = 0;
  let glyphRows;
  for (const frame of trueInk) {
    const { column, phase, passive } = frame;
    const where = `level ${level} ${profile} entry ${checkpoint}, column ${column} phase ${phase}`;
    const other = [lowInk, highInk, glyphProbe].map((run) => {
      const sample = run.next().value;
      assert.ok(
        sample &&
          sample.column === column &&
          sample.phase === phase &&
          sample.gateHeld === frame.gateHeld,
        where,
      );
      return sample.visible;
    });
    const [dark, light, inverted] = other;
    const projected = project(art, entry, column, frame.carryIn);
    if (!projected.equals(passive)) {
      const i = projected.findIndex((value, i) => value !== passive[i]);
      throw new Error(
        `${where}: at ${i % 320},${32 + Math.floor(i / 320)} the PNG shows RGBI ${projected[i]}, original underlay ${passive[i]}`,
      );
    }
    if (frame.gateHeld) {
      assert.equal(column, street.endColumn, where);
    }
    // The glyph test perturbs only the byte returned by its real raster lookup.
    // Include the HUD in this comparison so its effect cannot go unnoticed.
    for (let i = 0; i < inverted.length; i++) {
      if (inverted[i] !== frame.visible[i]) {
        glyphEffect.add(Math.floor(i / 320));
      }
    }
    glyphRows = frame.glyphRows;
    const mask = Buffer.alloc(passive.length);
    for (let i = 0; i < mask.length; i++) {
      const j = 32 * 320 + i;
      if (dark[j] !== light[j]) {
        mask[i] = 1;
        covered++;
        if (frame.visible[j] === passive[i]) {
          sameColor++;
        }
        if (i % 320 === 0) {
          leftEdge++;
        } else if (i % 320 === 319) {
          rightEdge++;
        }
      } else if (projected[i] !== frame.visible[j]) {
        throw new Error(`${where}: exposed pixel ${i % 320},${32 + Math.floor(i / 320)} differs`);
      }
    }
    coverage.update(mask);
    visible.update(frame.visible);
    if (frameCount < 40) {
      prefill.update(frame.visible);
    }
    if (column >= entry.playableColumn) {
      const seen = phases.get(column) ?? [];
      seen.push(phase);
      phases.set(column, seen);
      playable.update(passive);
      if (checkpoint && !project(opening, entry, column).equals(passive)) {
        differingCrops.add(column);
      }
    }
    if (frame.logical && !checkpoint) {
      openingLogical.set(column, frame.logical);
    } else if (
      frame.logical &&
      column >= entry.playableColumn &&
      frame.logical !== openingLogical.get(column)
    ) {
      differingLogical.add(column);
    }
    frameCount++;
  }
  for (const run of [lowInk, highInk, glyphProbe]) {
    assert.ok(run.next().done);
  }
  assert.equal(phases.size, 117 - entry.playableColumn);
  for (let column = entry.playableColumn; column < 116; column++) {
    assert.deepEqual(phases.get(column), [7, 6, 5, 4, 3, 2, 1, 0]);
  }
  assert.deepEqual(phases.get(116), [7, 7, 7]); // Last advance followed by two held frames.
  assert.deepEqual([...differingCrops], checkpoint ? [80, 81, 82, 83] : []);
  assert.deepEqual([...differingLogical], checkpoint ? [80, 81, 82, 83, 84, 85, 86] : []);
  const scanlines = [...glyphRows].sort((a, b) => a - b);
  assert.deepEqual(scanlines, [24, 25, 26, 27, 28, 29, 30, 31]);
  const changedRows = [...glyphEffect].sort((a, b) => a - b);
  assert.ok(changedRows.every((y) => scanlines.includes(y)));
  assert.ok(
    covered > 0 && leftEdge > 0 && rightEdge > 0,
    `sprite coverage at edges: ${leftEdge} left, ${rightEdge} right`,
  );
  return {
    frames: frameCount,
    prefillDisplay: prefill.digest('hex'),
    sweepDisplay: visible.digest('hex'),
    playableUnderlay: playable.digest('hex'),
    spriteCoverage: coverage.digest('hex'),
    coveredPixels: covered,
    coveredSameColor: sameColor,
    coveredAtLeftEdge: leftEdge,
    coveredAtRightEdge: rightEdge,
    glyphPatternReadRows: scanlines,
    glyphInversionChangedRows: changedRows,
  };
}

// The game has one look, the original's EGA one; the file keeps what was recorded of CGA.
for (const profile of ['ega']) {
  if (values.bake) {
    bake(profile);
  }
  // Streets 1 and 6 draw the grey stoops.
  for (const level of [1, 6]) {
    const openingLogical = new Map();
    for (const [checkpoint, entry] of entries.entries()) {
      const name = `${profile}-${level}-${checkpoint}`;
      observations[name] = checkRoute(profile, level, checkpoint, entry, openingLogical);
      console.log(`${name}: ${observations[name].frames} original projections matched`);
    }
  }
}
if (values.record) {
  writeFileSync(values.record, JSON.stringify(observations, null, 2) + '\n');
} else {
  const recorded = JSON.parse(
    readFileSync(new URL('street-one-observations.json', import.meta.url)),
  );
  const ega = Object.entries(recorded).filter(([name]) => name.startsWith('ega-'));

  assert.equal(ega.length, 4);
  assert.deepEqual(observations, Object.fromEntries(ega));
}
