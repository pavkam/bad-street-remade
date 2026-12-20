import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { build } from 'esbuild';
import { PNG } from 'pngjs';
import artwork from '../../dist/compiled-artwork.js';
import { surface } from '../../dist/rendering/surface.js';
import { encodeIndexedPng } from '../build/indexed-png.mjs';
import { authoredContent } from '../build/page-bundle.mjs';
import { pictureFolder } from '../build/picture-folder.mjs';
import { pngImport } from '../build/png-import.mjs';
import { capture, catalogue } from './capture.mjs';

const help = `npm run --silent motion -- [options]
  --list                         List unit names, preview moves and pose keys without writing
  --unit player                  Select a unit. With --list, include PNGs and generator names
  --family path/to/unit.ts       Load a trusted local family and its companions
  --move walk                    Run a preview or a finite zero-argument generator
  --poses Stand,Walk             Play a sequence of pose keys
  --hold 167 --speed 54          Milliseconds per pose and world units/sec with --poses
  --out test-results/motion      Directory for summary.json, motion.json and contact sheets
  --at 500                       Extract the nearest sample and its neighbors in both directions
  --extract                      Export all transparent samples and source drawings
  --compare test-results/before  Compare the same selection with a previous run
  --viewer                       Also generate an offline HTML viewer

Outputs one JSON document. After building, node tools/motion/index.mjs accepts the same flags.`;

try {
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
      list: { type: 'boolean' },
      at: { type: 'string' },
      compare: { type: 'string' },
      viewer: { type: 'boolean' },
      help: { type: 'boolean' },
    },
  });
  console.log(values.help ? help : await run(values));
} catch (error) {
  console.error(JSON.stringify({ error: error.message }));
  process.exitCode = 1;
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
  if (candidates.length === 1) {
    return candidates[0];
  }
  const family = name && candidates.find((value) => Object.hasOwn(value.kinds, name));

  if (!family) {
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
async function writeClip(clip, pictures, dir, samples) {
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
  if (samples.length) {
    await mkdir(join(dir, clip.id), { recursive: true });
    for (const index of samples) {
      const frame = frames[index];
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
  const peaks = { reverse: { value: 0 }, rise: { value: 0 }, floorChange: { value: 0 } };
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
      const differences = {
        reverse: -step,
        rise: previous.highest - f.highest,
        floorChange: Math.abs(f.lowest - previous.lowest),
      };
      for (const [key, value] of Object.entries(differences)) {
        if (value > peaks[key].value) {
          peaks[key] = { value, index, ms: f.ms, from: previous.image, to: f.image };
        }
      }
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
    peaks,
    reverse: peaks.reverse.value,
    rise: peaks.rise.value,
    travel,
    sheet: id + '.png',
    frames,
  };
}

function json(value) {
  return JSON.stringify(value, (_, field) =>
    typeof field === 'number' ? Math.round(field * 10000) / 10000 : field,
  );
}

// A timestamp is relative to the beginning of a specific move. Keep the two
// adjacent samples even when one is blank or uses the same drawing.
function nearby(clip, ms) {
  const { frames } = clip;
  const end = frames.at(-1).ms;
  if (!Number.isFinite(ms) || ms < 0 || ms > Math.ceil(end)) {
    throw new RangeError(`--at must be between 0 and ${Math.ceil(end)} ms for ${clip.id}`);
  }
  const i = Math.round((ms / end) * (frames.length - 1));
  return [i - 1, i, i + 1].filter((index) => index >= 0 && index < frames.length);
}

function compare(report, before) {
  if (
    before.version !== report.version ||
    !isDeepStrictEqual(before.selection, report.selection) ||
    !Array.isArray(before.clips) ||
    before.clips.length !== report.clips.length
  ) {
    throw new Error(
      '--compare needs the same unit, move or poses, speed and hold as the earlier run',
    );
  }
  for (const clip of report.clips) {
    const old = before.clips.find((candidate) => candidate.id === clip.id);
    if (!old) {
      throw new Error(`--compare missing clip ${clip.id}`);
    }
    clip.delta = {
      durationMs: clip.durationMs - old.durationMs,
      travel: clip.travel - old.travel,
    };
    for (const [key, peak] of Object.entries(clip.peaks)) {
      clip.delta[key] = peak.value - old.peaks[key].value;
    }
  }
}

async function writeViewer(out, clips, images) {
  const [template, script] = await Promise.all(
    ['viewer.html', 'viewer.js'].map((file) => readFile(new URL(file, import.meta.url), 'utf8')),
  );
  const payload = JSON.stringify({ clips, images }).replaceAll('<', '\\u003c');
  const page = template
    .replace('<!-- data -->', () => payload)
    .replace('<!-- script -->', () => script);
  await writeFile(join(out, 'index.html'), page);
}

async function run(values) {
  const {
    unit,
    family: path,
    out,
    move,
    poses,
    speed,
    hold,
    compare: prior,
    at,
    extract,
    viewer,
  } = values;
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === 'string' && !value.trim()) {
      throw new TypeError(`--${key} needs a value`);
    }
  }
  if (values.list && (move || poses || at || extract || viewer || prior)) {
    throw new Error('--list accepts --unit and --family for discovery');
  }
  if (poses && move) {
    throw new Error('Choose either --move or --poses');
  }
  if ((speed || hold) && !poses) {
    throw new Error('--speed and --hold require --poses');
  }
  if ((move || poses) && !unit && !path) {
    throw new Error('Choose a --unit or --family first');
  }
  if (at && !move && !poses) {
    throw new Error('--at requires --move or --poses');
  }
  if (prior && resolve(prior) === resolve(out)) {
    throw new Error('Use different directories for --compare and --out');
  }
  const family = path ? await familyFrom(path, unit) : undefined;
  if (values.list) {
    return json({ units: catalogue({ family, unit }) });
  }
  const selection = {
    unit: unit ?? family?.name,
    method: move,
    poses: poses?.split(',').map((name) => name.trim()),
    speed: speed === undefined ? 0 : Number(speed),
    hold: hold === undefined ? undefined : Number(hold),
  };
  const { clips: recordings, pictures } = capture({ ...selection, family });
  const clips = recordings.map(describe);
  const samples = clips.map((clip) => (at ? nearby(clip, Number(at)) : []));
  const report = {
    version: 1,
    selection: JSON.parse(JSON.stringify(selection)),
    out,
    manifest: 'motion.json',
    viewer: viewer ? 'index.html' : undefined,
    comparedWith: prior,
    clips: clips.map(({ id, sheet, frames, travel, peaks }) => ({
      id,
      sheet,
      samples: frames.length,
      durationMs: frames.at(-1).ms,
      travel,
      peaks,
    })),
  };
  if (prior) {
    compare(report, JSON.parse(await readFile(join(prior, 'summary.json'), 'utf8')));
  }

  const images = {};
  const exported = new Set();
  await mkdir(out, { recursive: true });
  for (const [i, clip] of clips.entries()) {
    const indices = extract ? [...clip.frames.keys()] : samples[i];
    for (const index of indices) {
      const { image } = clip.frames[index];
      if (!image || exported.has(image)) {
        continue;
      }
      const name = image.split('/');
      if (name.some((part) => !part || !/^[a-zA-Z0-9_-]+$/.test(part))) {
        throw new Error(`Cannot export the drawing ${image}`);
      }
      const bytes = await drawing(image, pictures.get(image));
      await mkdir(join(out, 'drawings', ...name.slice(0, -1)), { recursive: true });
      await writeFile(join(out, 'drawings', image + '.png'), bytes);
      exported.add(image);
    }
    await writeClip(clip, pictures, out, indices);
    if (at) {
      report.clips[i].context = samples[i].map((index) => {
        const { image, file, ms, pose, center, highest, lowest, contacts } = clip.frames[index];
        return {
          index,
          ms,
          pose,
          image,
          file,
          drawing: image && `drawings/${image}.png`,
          center,
          highest,
          lowest,
          contacts,
        };
      });
    }
  }
  const manifest = json({ clips });
  await writeFile(join(out, report.manifest), manifest + '\n');
  if (viewer) {
    for (const clip of clips) {
      for (const { image } of clip.frames) {
        if (image && !Object.hasOwn(images, image)) {
          images[image] = (await drawing(image, pictures.get(image))).toString('base64');
        }
      }
    }
    await writeViewer(out, JSON.parse(manifest).clips, images);
  }
  const summary = json(report);
  await writeFile(join(out, 'summary.json'), summary + '\n');
  return summary;
}
