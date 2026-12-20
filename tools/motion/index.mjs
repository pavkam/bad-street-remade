import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { PNG } from 'pngjs';
import artwork from '../../dist/compiled-artwork.js';
import { surface } from '../../dist/rendering/surface.js';
import { encodeIndexedPng } from '../build/indexed-png.mjs';
import { authoredContent } from '../build/page-bundle.mjs';
import { pictureFolder } from '../build/picture-folder.mjs';
import { pngImport } from '../build/png-import.mjs';
import { capture } from './capture.mjs';

const { values } = parseArgs({
  options: {
    unit: { type: 'string' },
    family: { type: 'string' },
    move: { type: 'string' },
    poses: { type: 'string' },
    speed: { type: 'string' },
    hold: { type: 'string' },
    out: { type: 'string', default: 'test-results/motion' },
    extract: { type: 'boolean' },
    help: { type: 'boolean' },
  },
});

if (values.help) {
  console.log(`npm run motion -- [--unit player] [--out test-results/motion]
  --family path/to/unit.ts      Load a local exported family and its PNG imports
  --move name                   Run a finite, zero-argument generator on the unit
  --poses Stand,Walk            Preview a list of pose keys in order
  --hold 167 --speed 54         Milliseconds per pose and world units/sec with --poses
  --extract                     Write transparent PNG samples and source drawings`);
} else {
  await run();
}

// Use the game's PNG loaders, including badstr:pictures: imports in an author's module.
async function familyFrom(path, name) {
  const { outputFiles } = await build({
    entryPoints: [resolve(path)],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    plugins: [pngImport, pictureFolder(), authoredContent],
  });
  const module = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  );
  const candidates = Object.values(module).filter((value) => value?.kinds && value?.spawns);
  const family = name
    ? candidates.find((value) => Object.hasOwn(value.kinds, name))
    : candidates[0];

  if (!family || (!name && candidates.length !== 1)) {
    throw new Error(
      `Choose an exported family with --unit. Found in ${path}: ${candidates.flatMap((f) => Object.keys(f.kinds)).join(', ')}`,
    );
  }
  return family;
}

function png(picture) {
  return PNG.sync.write({
    width: picture.width,
    height: picture.height,
    data: Buffer.from(picture.rgbaBytes()),
  });
}

// Preserve the original indexed file for the shipped cast. An imported family
// supplies decoded images, so reconstruct a legal palette from its RGBA bytes.
async function drawing(name, picture) {
  if (artwork.sprites.get(name) === picture) {
    return readFile(join('assets/graphics/sprites', name + '.png'));
  }
  const { width, height } = picture;
  const data = picture.rgbaBytes();
  const colors = new Map();
  const pixels = new Uint8Array(width * height);
  for (let i = 0; i < pixels.length; i++) {
    const p = i * 4;
    const rgb = data[p + 3] ? (data[p] << 16) | (data[p + 1] << 8) | data[p + 2] : null;
    if (!colors.has(rgb)) {
      colors.set(rgb, colors.size);
    }
    pixels[i] = colors.get(rgb);
  }
  if (colors.size > 256) {
    throw new RangeError(`${name} needs more than 256 palette entries`);
  }
  return encodeIndexedPng({
    width,
    height,
    pixels,
    palette: Array.from(colors.keys(), (color) => color ?? 0),
    transparent: colors.get(null),
  });
}

function bounds(frames) {
  const visible = frames.filter((f) => f.image);
  if (!visible.length) {
    return { left: 0, top: 0, width: 64, height: 64 };
  }
  const left = Math.floor(Math.min(...visible.map((f) => f.left))) - 6;
  const top = Math.floor(Math.min(...visible.map((f) => f.top))) - 6;
  const width = Math.ceil(Math.max(...visible.map((f) => f.left + f.width))) - left + 6;
  const height = Math.ceil(Math.max(...visible.map((f) => f.top + f.height))) - top + 6;
  return { left, top, width, height };
}

// A contact sheet records the first sample of every drawing, including repeats.
// Frame exports instead use a fixed crop for the whole clip so travel is retained.
async function writeClip(clip, pictures, dir) {
  const { frames, changes, bounds } = clip;
  const width = clip.tracked.width;
  const cells = changes.filter((i) => i < frames.length - 1);
  const columns = Math.min(8, cells.length);
  const sheet = surface({
    width: columns * width,
    height: Math.ceil(cells.length / columns) * bounds.height,
  });
  sheet.pixels.fill(0);
  for (const [i, index] of cells.entries()) {
    const frame = frames[index];
    if (frame.image) {
      const left =
        (i % columns) * width +
        frame.left -
        (clip.travel * frame.ms) / frames.at(-1).ms -
        clip.tracked.left;
      const top = Math.floor(i / columns) * bounds.height + frame.top - bounds.top;
      sheet
        .view({ left: 0, top: 0, width: sheet.width, height: sheet.height })
        .draw(left, top, pictures.get(frame.image), frame);
    }
  }
  await writeFile(join(dir, clip.sheet), png(sheet));
  if (values.extract) {
    await mkdir(join(dir, clip.id), { recursive: true });
    for (const [index, frame] of frames.entries()) {
      const target = surface({ width: bounds.width, height: bounds.height });
      target.pixels.fill(0);
      if (frame.image) {
        target.view(bounds).draw(frame.left, frame.top, pictures.get(frame.image), frame);
      }
      frame.file = `${clip.id}/${String(index).padStart(4, '0')}.png`;
      await writeFile(join(dir, frame.file), png(target));
    }
  }
}

function describe(clip) {
  const { unit, label, direction, frames } = clip;
  const id = [unit, label, direction].join('-').replaceAll(/[^a-zA-Z0-9_-]/g, '-');
  const changes = [];
  let reverse = 0;
  let rise = 0;
  for (const [index, f] of frames.entries()) {
    const previous = frames[index - 1];
    if (
      !previous ||
      f.image !== previous.image ||
      f.mirrored !== previous.mirrored ||
      f.pose !== previous.pose
    ) {
      changes.push(index);
    }
    if (previous?.image && f.image) {
      const step = (f.center - previous.center) * (direction === 'right' ? 1 : -1);
      reverse = Math.max(reverse, -step);
      rise = Math.max(rise, previous.highest - f.highest);
    }
  }
  const last = frames.at(-1);
  const travel =
    label !== 'pose sheet' && frames[0].image && last.image ? last.center - frames[0].center : 0;
  const tracked = bounds(frames.map((f) => ({ ...f, left: f.left - (travel * f.ms) / last.ms })));
  return {
    id,
    unit,
    label,
    direction,
    bounds: bounds(frames),
    tracked,
    changes,
    reverse,
    rise,
    travel,
    sheet: id + '.png',
    frames,
  };
}

async function run() {
  const { unit, family: path, out, move, poses, speed, hold } = values;
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'string' && !value.trim()) {
      throw new TypeError(`--${key} needs a value`);
    }
  }
  if (poses !== undefined && move !== undefined) {
    throw new Error('Choose either --move or --poses');
  }
  if ((speed !== undefined || hold !== undefined) && !poses) {
    throw new Error('--speed and --hold require --poses');
  }
  if ((move !== undefined || poses !== undefined) && !unit && !path) {
    throw new Error('Choose a --unit or --family first');
  }
  const family = path ? await familyFrom(path, unit) : undefined;
  const result = capture({
    unit: unit ?? family?.name,
    family,
    method: move,
    poses: poses?.split(',').map((name) => name.trim()),
    speed: speed === undefined ? 0 : Number(speed),
    hold: hold === undefined ? undefined : Number(hold),
  });
  const clips = result.clips.map(describe);
  const images = {};
  await mkdir(out, { recursive: true });
  for (const clip of clips) {
    for (const { image } of clip.frames) {
      if (!image || Object.hasOwn(images, image)) {
        continue;
      }
      const bytes = await drawing(image, result.pictures.get(image));
      images[image] = bytes.toString('base64');
      if (values.extract) {
        const name = image.split('/');
        if (name.some((part) => !part || !/^[a-zA-Z0-9_-]+$/.test(part))) {
          throw new Error(`Cannot export the drawing ${image}`);
        }
        await mkdir(join(out, 'drawings', ...name.slice(0, -1)), { recursive: true });
        await writeFile(join(out, 'drawings', image + '.png'), bytes);
      }
    }
    await writeClip(clip, result.pictures, out);
    if (clip.label !== 'pose sheet') {
      console.log(
        `${clip.id}   ${clip.frames.length} samples   max backward ${clip.reverse.toFixed(1)}   max rise ${clip.rise.toFixed(1)}`,
      );
    }
  }
  const json = JSON.stringify({ clips }, (_, value) =>
    typeof value === 'number' ? Math.round(value * 10000) / 10000 : value,
  );
  await writeFile(join(out, 'motion.json'), json + '\n');
  const [template, script] = await Promise.all(
    ['viewer.html', 'viewer.js'].map((file) => readFile(new URL(file, import.meta.url), 'utf8')),
  );
  const payload = JSON.stringify({ clips: JSON.parse(json).clips, images }).replaceAll(
    '<',
    '\\u003c',
  );
  const page = template
    .replace('<!-- data -->', () => payload)
    .replace('<!-- script -->', () => script);
  await writeFile(join(out, 'index.html'), page);
  console.log(
    `${clips.length} clips, ${Object.keys(images).length} drawings. Open ${resolve(out, 'index.html')}`,
  );
}
