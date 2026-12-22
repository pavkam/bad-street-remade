import { readdirSync, readFileSync } from 'node:fs';
import { inRoot } from './page-bundle.mjs';

/** Where the recordings of the effects are kept, one WAV file for each cue, by its name. */
export const RECORDINGS = 'assets/sounds';

/** Every recording as base64 text, by the name of its cue: the page carries them, so none can be late. */
export function recordings() {
  return Object.fromEntries(
    readdirSync(inRoot(RECORDINGS))
      .filter((file) => file.endsWith('.wav'))
      .sort()
      .map((file) => [
        file.slice(0, -'.wav'.length),
        readFileSync(inRoot(`${RECORDINGS}/${file}`)).toString('base64'),
      ]),
  );
}
