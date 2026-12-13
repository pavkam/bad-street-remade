/** Maintenance-only image decoding. No opaque image-bank copies enter the application. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { format } from 'prettier';
import prettierOptions from '../prettier.config.mjs';

const originals = {
  'brchr.bin': '132e78caa2cf1649b440efc8d1936db363b9c3c2',
  'brnib.dat': 'cee4395192f02474c1503c2a7bf9cd3008598cbb',
  'mindscap.pic': '05394c9411d4d62df335fc5be4c72f338330d8f3',
  'newmat.dat': 'd0c87c5d5f22b139b2e84ae4ccda8f92c374b805',
  'title.pic': 'c5d17d138e5d2eb24922ed926e3088e611246f10',
};

// Extraction is explicit and follows a build, like the other data extractors.
import { ORIGINAL_EGA_PALETTE, CGA_RGB as rgb } from '../dist/game/rendering/video-format.js';
import { EntityKind } from '../dist/game/entities/kinds.js';

/** Local filenames name content; array positions still preserve original animation frame IDs. */
function spriteName(role, localFrame) {
  const name = Object.entries(EntityKind).find(([, value]) => value === role)?.[0];

  if (typeof name !== 'string') {
    throw new Error(`Unknown sprite identity ${role}`);
  }

  const group = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const namedFrames = {
    [EntityKind.MafiosoBlade]: ['horizontal', 'diagonal'],
    [EntityKind.GorillaAttack]: ['arm-00', 'arm-01', 'banana'],
    [EntityKind.SpeechBubble]: ['exclamation', 'nice-dog', 'brute'],
    [EntityKind.Motorcyclist]: [
      'motorcyclist-00',
      'motorcyclist-01',
      'motorcyclist-02',
      'motorcyclist-03',
      'hidden',
    ],
    [EntityKind.Bomb]: ['bomb-00', 'bomb-01', 'explosion'],
  };
  const filename =
    namedFrames[role]?.[localFrame] ?? `${group}-${String(localFrame).padStart(2, '0')}`;

  return `sprites/${group}/${filename}`;
}

function spriteImportName(file) {
  const [, group, filename] = file.split('/');

  if (!group || !filename) {
    throw new Error(`Expected a named sprite path: ${file}`);
  }

  const basename = filename.replace('.bmp', '');
  const suffix = basename.startsWith(`${group}-`) ? basename.slice(group.length + 1) : basename;
  const title = `${group}-${suffix}`
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');

  return `sprite${title}`;
}

function original(name) {
  const bytes = readFileSync(`game/${name}`);
  const blob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');

  if (blob !== originals[name]) {
    throw Error(`Original artwork changed: ${name}`);
  }

  return bytes;
}

/** Ordinary indexed BMP: a BITMAPINFOHEADER, BGRA palette and bottom-up padded scanlines. */
function bitmap(name, width, height, pixels, palette) {
  const stride = Math.ceil(width / 4) * 4;
  const offset = 54 + palette.length * 4;
  const bytes = Buffer.alloc(offset + stride * height);

  bytes.write('BM');
  bytes.writeUInt32LE(bytes.length, 2);
  bytes.writeUInt32LE(offset, 10);
  bytes.writeUInt32LE(40, 14);
  bytes.writeInt32LE(width, 18);
  bytes.writeInt32LE(height, 22);
  bytes.writeUInt16LE(1, 26);
  bytes.writeUInt16LE(8, 28);
  bytes.writeUInt32LE(stride * height, 34);
  bytes.writeUInt32LE(palette.length, 46);

  palette.forEach((color, index) => bytes.writeUInt32LE(color, 54 + index * 4));

  for (let y = 0; y < height; y++) {
    bytes.set(pixels.subarray(y * width, (y + 1) * width), offset + (height - y - 1) * stride);
  }

  mkdirSync(`assets/graphics/${name.split('/').slice(0, -1).join('/')}`, { recursive: true });
  writeFileSync(`assets/graphics/${name}.bmp`, bytes);

  return { file: `${name}.bmp`, width, height, colors: palette.length };
}

function pairs(packed, pixels, destination) {
  for (let x = 0; x < 4; x++) {
    const color = (packed >>> (6 - x * 2)) & 3;

    pixels[destination + x * 2] = color;
    pixels[destination + x * 2 + 1] = color;
  }
}

export async function extractArtwork(executableBytes) {
  if (!(executableBytes instanceof Uint8Array)) {
    throw new TypeError('Artwork extraction requires the original executable byte array');
  }

  mkdirSync('assets/graphics', { recursive: true });
  const images = { tiles: [], sprites: [] };
  const mixedTiles = original('brchr.bin');
  const pairPalette = [rgb[0], rgb[3], rgb[5], rgb[7]];
  const glyphName = (glyph) => {
    if (glyph === 0) {
      return 'glyphs/blank';
    }

    if (glyph >= 1 && glyph <= 10) {
      return `glyphs/digit-${glyph - 1}`;
    }

    if (glyph >= 18 && glyph <= 43) {
      return `glyphs/upper-${String.fromCharCode(65 + glyph - 18).toLowerCase()}`;
    }

    const interfaceNames = {
      11: 'stamina-body',
      12: 'stamina-end',
      13: 'life-mark',
      14: 'life-end',
    };

    return `interface/${interfaceNames[glyph] ?? `mark-${String(glyph).padStart(3, '0')}`}`;
  };

  for (let tile = 0; tile < mixedTiles.length / 8; tile++) {
    const city = tile < 256;
    const pixels = new Uint8Array(64);

    for (let row = 0; row < 8; row++) {
      const packed = mixedTiles[tile * 8 + row];

      if (city) {
        pairs(packed, pixels, row * 8);
      } else {
        for (let x = 0; x < 8; x++) {
          pixels[row * 8 + x] = (packed >>> (7 - x)) & 1;
        }
      }
    }

    const name = city ? `city/tile-${String(tile).padStart(3, '0')}` : glyphName(tile - 256);

    images.tiles.push(bitmap(name, 8, 8, pixels, city ? pairPalette : [rgb[0], rgb[15]]).file);
  }

  const splash = original('mindscap.pic');
  const splashPixels = new Uint8Array(640 * 200);

  for (let y = 0; y < 200; y++) {
    for (let x = 0; x < 640; x++) {
      const source = Math.floor(y / 2) * 80 + (y % 2) * 8192 + Math.floor(x / 8);

      splashPixels[y * 640 + x] = (splash[source] >>> (7 - (x % 8))) & 1;
    }
  }

  for (const offset of [8000, 16192]) {
    if (splash.subarray(offset, offset + 192).some((value) => value !== 0)) {
      throw Error('Unexpected non-image data in splash padding');
    }
  }

  images.splash = bitmap('splash', 640, 200, splashPixels, [rgb[0], rgb[15]]).file;
  const intro = original('title.pic');
  const introPixels = new Uint8Array(320 * 200);
  const introCells = [];

  for (let cell = 0; cell < 1000; cell++) {
    const tileX = (cell % 40) * 8;
    const tileY = Math.floor(cell / 40) * 8;

    for (let row = 0; row < 8; row++) {
      pairs(intro[cell * 8 + row], introPixels, (tileY + row) * 320 + tileX);
    }

    introCells.push([intro[8000 + cell] >>> 4, intro[8000 + cell] & 15, intro[9000 + cell]]);
  }

  images.intro = bitmap('intro', 320, 200, introPixels, pairPalette).file;
  const sprites = original('brnib.dat');
  const spritePalette = Array.from({ length: 16 }, (_, color) => {
    const entry = ORIGINAL_EGA_PALETTE[executableBytes[0x96f1 + color] & 15];

    return rgb[(entry & 7) | ((entry >>> 1) & 8)];
  });
  const firstFrames = Array.from({ length: 20 }, (_, role) => executableBytes[0x3c61 + role]);

  for (let frame = 0; frame < 142; frame++) {
    const source = sprites.readUInt16LE(frame * 2);
    const width = sprites.readUInt16LE(source);
    const height = sprites.readUInt16LE(source + 2);
    const spritePixels = new Uint8Array(width * height);
    let cursor = source + 6;

    if (width > 48 || height > 64 || sprites.readUInt16LE(source + 4) !== 0) {
      throw Error(`Unexpected sprite header: ${frame}`);
    }

    for (let row = 0; row < height; row++) {
      const next = (cursor + 2 - sprites.readUInt16LE(cursor)) % 65536;
      const end = next < 0 ? next + 65536 : next;
      let position = 0;
      let previousColor = -1;

      cursor += 2;

      while (cursor < end) {
        const encoded = sprites[cursor++];
        const color = encoded >>> 4;
        const length = encoded & 15 || sprites[cursor++];

        if (length === 0 || color === previousColor || position + length > width) {
          throw Error(`Noncanonical sprite row: ${frame}/${row}`);
        }

        spritePixels.fill(color, row * width + position, row * width + position + length);
        position += length;
        previousColor = color;
      }

      cursor = end;
    }

    const role = firstFrames.findLastIndex((first) => first <= frame);

    images.sprites.push(
      bitmap(
        spriteName(role, frame - firstFrames[role]),
        width,
        height,
        spritePixels,
        spritePalette,
      ).file,
    );
  }

  const stage = original('newmat.dat');
  const stageBlocks = [];

  const origins = JSON.parse(readFileSync('analysis/native-data-origins.json', 'utf8'));
  const { BACKGROUND_COLUMNS } = await import('../dist/data/backgrounds.js');

  for (const [index, block] of BACKGROUND_COLUMNS.slice(1).entries()) {
    const columns = [];
    const start = origins.backgrounds.columns[index + 1] - 0xb000;

    for (let column = 0; column <= block.columns; column++) {
      columns.push([
        ...stage.subarray(start + column * block.height, start + (column + 1) * block.height),
      ]);
    }

    stageBlocks.push(columns);
  }

  const metadata = `/** Individual image imports and non-image level data. Regenerate with npm run extract:data. */
export type IntroCell = readonly [primaryColor:number,secondaryColor:number,foregroundColor:number];
export const ARTWORK_COUNTS = {tiles:${images.tiles.length},sprites:${images.sprites.length}} as const;
export const INTRO_CELLS = ${JSON.stringify(introCells)} as const satisfies readonly IntroCell[];
export const INTRO_BACKGROUND = ${intro[10000]};
/** Columns of tile IDs form level layouts; they do not locate pixels inside a sprite sheet. */
export const STAGE_TILE_BLOCKS = ${JSON.stringify(stageBlocks)} as const;
`;

  const imports = [];
  const names = {};

  for (const [kind, paths] of Object.entries(images)) {
    const files = Array.isArray(paths) ? paths : [paths];
    const variables = files.map((file, index) => {
      const variable = kind === 'sprites' ? spriteImportName(file) : `${kind}${index}`;

      imports.push(`import ${variable} from '../assets/graphics/${file}';`);

      return variable;
    });

    names[kind] = Array.isArray(paths) ? `[${variables.join(',')}]` : variables[0];
  }

  const generatedArtwork = `// BEGIN GENERATED ARTWORK
/** Generated static imports: every sprite and tile is an independent BMP. */
${imports.join('\n')}

export const BUNDLED_ARTWORK = {${Object.entries(names)
    .map(([key, value]) => `${key}:${value}`)
    .join(',')}} satisfies EmbeddedArtwork;
// END GENERATED ARTWORK`;
  const resources = readFileSync('src/resources.ts', 'utf8');
  const generatedSection = /\/\/ BEGIN GENERATED ARTWORK[\s\S]*?\/\/ END GENERATED ARTWORK/g;

  if ([...resources.matchAll(generatedSection)].length !== 1) {
    throw new Error('Expected one generated artwork section in src/resources.ts');
  }

  writeFileSync(
    'src/resources.ts',
    await format(
      resources.replace(generatedSection, () => generatedArtwork),
      {
        ...prettierOptions,
        parser: 'typescript',
      },
    ),
  );

  writeFileSync(
    'src/data/artwork.ts',
    await format(metadata, { ...prettierOptions, parser: 'typescript' }),
  );
  writeFileSync(
    'analysis/artwork.json',
    `${JSON.stringify({ images, cityTiles: 256, glyphs: 37, interfaceTiles: 39, spriteFrames: images.sprites.length, introCells: introCells.length, stageBlocks: stageBlocks.length, stageTileIds: stage.length }, null, 2)}\n`,
  );
}
