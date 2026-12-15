// Packs decoded pictures into one blob of pixel bytes and a small index, and serves them to esbuild
// as a module: `import pictures from '<module>'` is the index with a `data` field that is the blob
// (esbuild's binary loader embeds it), so no picture is decoded again in the page.

/** Collects the pixels of pictures into one blob, and their palettes without repeats. */
export class PicturePacker {
  #chunks = [];
  #length = 0;
  #palettes = [];

  /** Add a picture; the entry says where its pixels are and which palette it has. */
  add({ width, height, pixels, palette }) {
    const offset = this.#length;

    this.#chunks.push(pixels);
    this.#length += pixels.length;

    return { width, height, palette: this.#paletteId(palette), offset };
  }

  /** Add pixels that are not a picture (the splash's black and white pixels): their offset and count. */
  addPixels(pixels) {
    const offset = this.#length;

    this.#chunks.push(pixels);
    this.#length += pixels.length;

    return { offset, length: pixels.length };
  }

  #paletteId(palette) {
    const key = JSON.stringify(palette);
    const found = this.#palettes.findIndex((known) => JSON.stringify(known) === key);

    if (found >= 0) {
      return found;
    }

    this.#palettes.push(palette);

    return this.#palettes.length - 1;
  }

  /** The blob and the palettes, for the module that serves them. */
  finish() {
    const data = new Uint8Array(this.#length);
    let at = 0;

    for (const chunk of this.#chunks) {
      data.set(chunk, at);
      at += chunk.length;
    }

    return { data, palettes: this.#palettes };
  }
}

/**
 * An esbuild plugin that serves `module`: `load()` resolves to `{ data, fields }`, the blob and the
 * other fields (plain data, as JSON); the module's default export is the fields with `data` as a
 * Uint8Array.
 */
export function picturesModule(module, load) {
  const blob = `${module}:data`;
  const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let loaded;
  const once = () => (loaded ??= load());

  return {
    name: `pictures-${module}`,
    setup(builder) {
      builder.onResolve({ filter: new RegExp(`^${escaped(module)}$`) }, () => ({
        path: module,
        namespace: 'built-pictures',
      }));
      builder.onResolve({ filter: new RegExp(`^${escaped(blob)}$`) }, () => ({
        path: blob,
        namespace: 'built-pictures-data',
      }));
      builder.onLoad({ filter: /.*/, namespace: 'built-pictures' }, async (args) => {
        if (args.path !== module) {
          return undefined;
        }

        const { fields } = await once();

        return {
          contents: `import data from ${JSON.stringify(blob)};\nexport default { data, ...${JSON.stringify(fields)} };\n`,
          loader: 'js',
          resolveDir: '.',
        };
      });
      builder.onLoad({ filter: /.*/, namespace: 'built-pictures-data' }, async (args) => {
        if (args.path !== blob) {
          return undefined;
        }

        return { contents: (await once()).data, loader: 'binary' };
      });
    },
  };
}
