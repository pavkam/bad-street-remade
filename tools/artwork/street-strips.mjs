import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { crop, readImage, writeImage } from './png-image.mjs';

const directory = new URL('../../assets/graphics/panoramas/', import.meta.url);
const width = 320;
const height = 168;
const columnWidth = 8;
const profiles = ['cga', 'ega'];
/** The pictures of streets 2 to 5, named for what they show (street 1's is in png-image.mjs). */
export const PICTURE_NAMES = {
  2: 'brick-rowhouses',
  3: 'park-fence',
  4: 'brick-shopfronts',
  5: 'poster-walls',
};

/** The manifest keys of a street's entries, by the checkpoint they open. */
export const ENTRY_NAMES = ['opening', 'checkpoint', 'checkpoint2'];

/** What a checkpoint's patch picture is called in its file name; the manifest key stays as it is. */
const PATCH_FILE_PARTS = { checkpoint: 'first-checkpoint', checkpoint2: 'second-checkpoint' };

/** The file name of the patch picture of one entry of a street's manifest, for one profile. */
export function patchImageName(prefix, entryName, profile) {
  const part = PATCH_FILE_PARTS[entryName];

  assert.ok(part, `entry ${entryName} has no patch picture`);

  return `${prefix}-${part}-${profile}.png`;
}

export class StreetStrips {
  constructor(level, checkpoint, profile, origin, previous) {
    Object.assign(this, { level, checkpoint, profile, origin, column: origin, previous });
    this.strips = [];
  }

  advance(column, underlay) {
    const label = `level ${this.level} checkpoint ${this.checkpoint} ${this.profile} column ${column}`;
    if (column === this.column) {
      assert.ok(this.previous.equals(underlay), label);
      return;
    }
    assert.equal(column, this.column + 1, label);
    // The entire old view, including the stage announcement during prefill,
    // moves eight pixels left. Only the new right edge belongs to this strip.
    for (let y = 0; y < height; y++) {
      const old = this.previous.subarray(y * width + columnWidth, (y + 1) * width);
      const now = underlay.subarray(y * width, (y + 1) * width - columnWidth);
      assert.ok(old.equals(now), `${label} row ${y}`);
    }
    this.strips.push(crop(underlay, width, width - columnWidth, 0, columnWidth, height));
    this.previous = underlay;
    this.column = column;
  }

  picture() {
    const stride = this.strips.length * columnWidth;
    const pixels = Buffer.alloc(stride * height);
    for (const [index, strip] of this.strips.entries()) {
      for (let y = 0; y < height; y++) {
        strip.copy(
          pixels,
          y * stride + index * columnWidth,
          y * columnWidth,
          (y + 1) * columnWidth,
        );
      }
    }
    return { pixels, width: stride, height, x: this.origin * columnWidth };
  }
}

function changedBounds(openings, entries) {
  let left = Infinity;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (const profile of profiles) {
    const opening = openings[profile];
    const entry = entries[profile];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < entry.width; x++) {
        const worldX = entry.x + x;
        if (entry.pixels[y * entry.width + x] !== opening.pixels[y * opening.width + worldX]) {
          left = Math.min(left, worldX);
          right = Math.max(right, worldX);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y);
        }
      }
    }
  }
  if (right < 0) {
    return undefined;
  }
  return { x: left, y: top, width: right + 1 - left, height: bottom + 1 - top };
}

function pictures(runs, checkpoint) {
  return Object.fromEntries(
    profiles.map((profile) => {
      const route = runs.find((run) => run.checkpoint === checkpoint && run.profile === profile);
      return [profile, route.picture()];
    }),
  );
}

function checkImage(filename, bounds, pixels, bake) {
  if (bake) {
    writeImage(filename, bounds.width, bounds.height, pixels);
  }
  assert.ok(readImage(filename, bounds).equals(pixels), filename);
}

export function verifyStreetArtwork(runs, bake = false) {
  for (let level = 2; level <= 5; level++) {
    const prefix = PICTURE_NAMES[level];
    const routes = runs.filter((route) => route.level === level);
    for (const route of routes) {
      const twin = runs.find(
        (run) =>
          run.level === level + 5 &&
          run.checkpoint === route.checkpoint &&
          run.profile === route.profile,
      );
      assert.equal(twin.origin, route.origin);
      assert.equal(twin.column, route.column);
      assert.ok(
        twin.picture().pixels.equals(route.picture().pixels),
        `paired level ${level}/${level + 5}, ${route.profile}, checkpoint ${route.checkpoint}`,
      );
    }
    const opening = pictures(routes, 0);
    const size = { width: opening.cga.width, height };
    const images = {};
    const entries = {};
    for (const profile of profiles) {
      const filename = `${prefix}-${profile}.png`;
      images[profile] = filename;
      checkImage(filename, size, opening[profile].pixels, bake);
    }
    for (const route of routes.filter(({ profile }) => profile === 'cga')) {
      const { origin, checkpoint } = route;
      const name = ENTRY_NAMES[checkpoint];
      const entry = { firstColumn: origin, playableColumn: origin + width / columnWidth };
      entries[name] = entry;
      if (route.column !== size.width / columnWidth) {
        entry.endColumn = route.column;
      }
      if (checkpoint === 0) {
        continue;
      }
      const captured = pictures(routes, checkpoint);
      const region = changedBounds(opening, captured);
      if (region) {
        const art = {};
        entry.patch = { ...region, images: art };
        for (const profile of profiles) {
          const filename = patchImageName(prefix, name, profile);
          art[profile] = filename;
          const picture = captured[profile];
          const pixels = crop(
            picture.pixels,
            picture.width,
            region.x - picture.x,
            region.y,
            region.width,
            region.height,
          );
          checkImage(filename, region, pixels, bake);
        }
      }
    }
    const manifest = {
      origin: { x: 0, y: 32 },
      size,
      viewport: { width, height },
      columnWidth,
      endColumn: size.width / columnWidth,
      images,
      entries,
    };
    const path = new URL(`${prefix}.json`, directory);
    if (bake) {
      writeFileSync(path, JSON.stringify(manifest, null, 2) + '\n');
    }
    assert.deepEqual(JSON.parse(readFileSync(path)), manifest, prefix);
    console.log(
      `${prefix}: ${size.width} × ${height}, ${routes.length} routes plus their paired variants`,
    );
  }
}
