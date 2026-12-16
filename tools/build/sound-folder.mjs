import { fileURLToPath } from 'node:url';
import { compileSoundFolder } from './score-codec.mjs';

const SHIPPED_MUSIC = fileURLToPath(new URL('../../assets/music', import.meta.url));

/**
 * A family's sounds for Node: the cues of every `.score` file in its folder and the instruments of its
 * `instruments.patches`, compiled as the shipped score is (`{ cues, instruments }`). A file that
 * does not compile stops with its name and line.
 */
export function readSoundFolder(directory) {
  return compileSoundFolder(directory, SHIPPED_MUSIC);
}

/**
 * An esbuild plugin that gives the page a family's sounds: `import sounds from
 * 'badstr:sounds:<name>'` is what `readSoundFolder` makes of `directory`, compiled when the page is built
 * (the folder is the whole list: adding a score file adds the cue).
 */
export function soundFolder(name, directory) {
  const module = `badstr:sounds:${name}`;

  return {
    name: `sounds-${module}`,
    setup(builder) {
      builder.onResolve({ filter: new RegExp(`^${module}$`) }, () => ({
        path: module,
        namespace: 'built-sounds',
      }));
      builder.onLoad({ filter: /.*/, namespace: 'built-sounds' }, async () => ({
        contents: `export default ${JSON.stringify(await readSoundFolder(directory))};\n`,
        loader: 'js',
        resolveDir: '.',
      }));
    },
  };
}
