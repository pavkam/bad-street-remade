import { readdir, readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

// The speaker's pitch unit, its smallest change of pitch, in hertz at octave zero. Every pitch the speaker can make, and
// every glide and vibrato rate, is a whole number of these units.
const frequencyUnitHz = 0.061133012491096164;
// Base-octave pitches in frequency units, as measured by the independent cue recordings.
const baseUnits = {
  C: 268,
  'C#': 284,
  D: 301,
  'D#': 318,
  E: 337,
  F: 358,
  'F#': 379,
  G: 401,
  'G#': 425,
  A: 451,
  'A#': 477,
  B: 506,
};
const baseHertz = Object.fromEntries(
  Object.entries(baseUnits).map(([spelling, units]) => [spelling, units * frequencyUnitHz]),
);
const identifier = /^[a-z][a-z0-9-]*$/;

function* lines(file, text) {
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const line = raw.split(';')[0].trim();

    if (line) {
      yield {
        words: line.split(/\s+/),
        number: index + 1,
        fail(message) {
          throw new Error(`${file}:${index + 1}: ${message}`);
        },
      };
    }
  }
}

function integer(value, low, high, fail) {
  if (!/^-?\d+$/.test(value) || Number(value) < low || Number(value) > high) {
    fail(`expected integer ${low}..${high}, got ${value}`);
  }

  return Number(value);
}

function name(value, fail) {
  if (typeof value !== 'string' || !identifier.test(value)) {
    fail(`invalid name ${value}`);
  }

  return value;
}

/** A pitch change as `4units` (whole pitch units, the speaker's smallest change) or `0.5Hz`. */
function hertz(value, fail) {
  const units = /^(\d+)units$/.exec(value);

  if (units) {
    return Number(units[1]) * frequencyUnitHz;
  }

  const match = /^(\d+(?:\.\d+)?)Hz$/.exec(value);

  if (!match || !Number.isFinite(Number(match[1]))) {
    fail(`expected a frequency in units or Hz, got ${value}`);
  }

  return Number(match[1]);
}

export function parseInstruments(file, text) {
  const patches = new Map();
  let current;
  let assigned;

  for (const { words, fail } of lines(file, text)) {
    if (words[0] === 'patch') {
      if (words.length !== 2) {
        fail('expected patch name');
      }

      const key = name(words[1], fail);

      if (patches.has(key)) {
        fail(`duplicate instrument ${key}`);
      }

      current = { transpose: 0, gateOpen: false, glideHz: null, vibrato: null };
      assigned = new Set();
      patches.set(key, current);
      continue;
    }

    if (!current) {
      fail('expected patch declaration');
    }

    for (const word of words) {
      const pair = /^([a-z]+)=(.+)$/.exec(word);

      if (!pair) {
        fail(`expected setting=value, got ${word}`);
      }

      const [, field, value] = pair;

      if (assigned.has(field)) {
        fail(`duplicate setting ${field}`);
      }

      assigned.add(field);

      if (field === 'gate') {
        if (value !== 'open' && value !== 'closed') {
          fail(`expected open or closed gate, got ${value}`);
        }

        current.gateOpen = value === 'open';
      } else if (field === 'transpose') {
        if (!/^-?\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
          fail(`expected a whole number of octaves, got ${value}`);
        }

        current.transpose = Number(value);
      } else if (field === 'glide') {
        current.glideHz = hertz(value, fail);
      } else if (field === 'vibrato') {
        const wave = /^([^/]+)\/([1-9]\d*)steps(\/stepped)?$/.exec(value);

        if (!wave || !Number.isSafeInteger(Number(wave[2]))) {
          fail(`expected vibrato Hz/steps with optional /stepped, got ${value}`);
        }

        current.vibrato = {
          stepHz: hertz(wave[1], fail),
          halfCycleSteps: Number(wave[2]),
          stepped: wave[3] !== undefined,
        };
      } else {
        fail(`unknown instrument setting ${field}`);
      }
    }
  }

  return patches;
}

// A note is any whole number of steps. (The original's duration field had fourteen lengths; the
// shipped scores use exactly those, and the compiled scores are the same.)
const MOST_STEPS_A_NOTE = 1 << 16;

function note(token, previousOctave, fail) {
  const match = /^(?:([A-G]#?)([0-7])|sustain(?:@([0-7]))?)\/(\d+)(~?)$/.exec(token);

  if (!match) {
    fail(`invalid note or sustain ${token}`);
  }

  // A sustain stays `hold` in the compiled score: what the player reads is the original's word for it.
  const spelling = match[1] ?? 'hold';

  if (spelling !== 'hold' && !Object.hasOwn(baseHertz, spelling)) {
    fail(`unknown pitch ${spelling}`);
  }

  const steps = integer(match[4], 1, MOST_STEPS_A_NOTE, fail);

  return {
    kind: 'note',
    spelling,
    octave: Number(match[2] ?? match[3] ?? previousOctave),
    steps,
    legato: match[5] === '~',
  };
}

export function parseCue(file, text, patches) {
  const phrases = new Map();
  const tracks = [];
  const trackNames = new Set();
  const timedPatterns = new Set();
  let cueName;
  let enterAfterSteps = 0;
  let block;

  for (const { words, fail } of lines(file, text)) {
    const [op, arg] = words;

    if (cueName === undefined) {
      if (op !== 'cue' || words.length !== 2) {
        fail('expected cue name');
      }

      cueName = name(arg, fail);

      if (`${cueName}.score` !== basename(file)) {
        fail('the cue name must be the file name');
      }

      continue;
    }

    if (op === 'enter') {
      if (phrases.size > 0 || words.length !== 3 || words[1] !== 'after') {
        fail('expected enter after <steps>, before the phrases');
      }

      enterAfterSteps = integer(words[2], 1, 1 << 20, fail);

      continue;
    }

    if (op === 'phrase' || op === 'track') {
      if (words.length !== 2) {
        fail(`expected ${op} name`);
      }

      if (block?.type === 'track' && !block.ended) {
        fail('previous track has no stop or loop');
      }

      if (op === 'phrase') {
        name(arg, fail);

        if (
          phrases.has(arg) ||
          ['cue', 'enter', 'phrase', 'track', 'loop', 'repeat', 'stop'].includes(arg)
        ) {
          fail(`duplicate or reserved phrase ${arg}`);
        }

        if (tracks.length) {
          fail('declare phrases before tracks');
        }

        block = { type: 'phrase', index: phrases.size, events: [], octave: 0 };
        phrases.set(arg, { index: phrases.size, events: block.events });
      } else {
        name(arg, fail);

        if (trackNames.has(arg) || tracks.length >= 3) {
          fail(`duplicate or excess track ${arg}`);
        }

        trackNames.add(arg);

        block = { type: 'track', commands: [], labels: new Map(), ended: false };
        tracks.push(block.commands);
      }

      continue;
    }

    if (!block) {
      fail('expected phrase or track');
    }

    if (block.type === 'phrase') {
      for (const token of words) {
        if (token.startsWith('@')) {
          const patch = token.slice(1);

          if (!patches.has(patch)) {
            fail(`unknown instrument ${token}`);
          }

          block.events.push({ kind: 'instrument', instrument: patch });
        } else {
          const event = note(token, block.octave, fail);

          block.octave = event.octave;
          block.events.push(event);
          timedPatterns.add(block.index);
        }
      }

      continue;
    }

    if (block.commands.length >= 256) {
      fail('track exceeds 256 command positions');
    }

    if (block.ended) {
      fail('unreachable command after stop or loop');
    }

    if (op.startsWith(':')) {
      const label = name(op.slice(1), fail);

      if (words.length !== 1 || block.labels.has(label)) {
        fail(`invalid or duplicate label ${label}`);
      }

      block.labels.set(label, block.commands.length);
    } else if (op === 'stop') {
      if (words.length !== 1) {
        fail('stop takes no arguments');
      }

      block.commands.push({ kind: 'stop' });
      block.ended = true;
    } else if (op === 'loop' || op === 'repeat') {
      if (words.length !== (op === 'repeat' ? 3 : 2)) {
        fail(`invalid ${op} command`);
      }

      const label = words.at(-1);
      const cursor = block.labels.get(label);

      if (cursor === undefined) {
        fail(`unknown backward label ${label}`);
      }

      const body = block.commands.slice(cursor);

      if (!body.some((cmd) => cmd.kind === 'playPattern' && timedPatterns.has(cmd.pattern))) {
        fail(`empty or zero-duration ${op} ${label}`);
      }

      if (op === 'repeat') {
        if (body.some((cmd) => cmd.kind === 'repeat')) {
          fail('nested repeats share a single counter');
        }

        block.commands.push({ kind: 'repeat', cursor, count: integer(arg, 1, 255, fail) });
      } else {
        block.commands.push({ kind: 'jump', cursor });
        block.ended = true;
      }
    } else {
      for (const phraseName of words) {
        const phrase = phrases.get(phraseName);

        if (!phrase) {
          fail(`unknown phrase ${phraseName}`);
        }

        block.commands.push({ kind: 'playPattern', pattern: phrase.index });
      }
    }
  }

  if (tracks.length < 1 || tracks.length > 3 || !block?.ended) {
    throw new Error(
      `${file}:${text.trimEnd().split('\n').length}: expected one to three tracks ending in stop or loop`,
    );
  }

  const patterns = [...phrases.values()].map((phrase) => phrase.events);
  const hasNotes = (commands) =>
    commands.some(
      (command) =>
        command.kind === 'playPattern' &&
        patterns[command.pattern].some(
          (event) => event.kind === 'note' && event.spelling !== 'hold',
        ),
    );

  // The speaker plays the first and the third voice; a cue written on the second alone would be silent.
  if (tracks.length > 1 && hasNotes(tracks[1]) && !tracks.some((t, i) => i !== 1 && hasNotes(t))) {
    throw new Error(
      `${file}: only the second track has notes, and the speaker never plays the second track: write them on the first or the third`,
    );
  }

  // The voices a cue does not write are silent: the first track is the first voice, and so on.
  for (let voice = tracks.length; voice < 3; voice += 1) {
    tracks.push([{ kind: 'stop' }]);
    trackNames.add(`silent-${String(voice + 1)}`);
  }

  return {
    name: cueName,
    enterAfterSteps,
    phraseNames: [...phrases.keys()],
    trackNames: [...trackNames],
    definition: { tracks, patterns: [...phrases.values()].map((phrase) => phrase.events) },
  };
}

/** The names of the cues an actor can request, which are the names of their score files (silence has no score). */
export function cueNames(soundCueId) {
  return Object.values(soundCueId).filter((name) => name !== soundCueId.Silence);
}

/**
 * Reads every cue of a score directory. `names` are the cues the game requests (`cueNames`), so a
 * file is known only by its cue. Cues in the
 * `unreachableDirectory` are ones no actor requests; they are test evidence, read so the recordings
 * of the original can still be compared, and flagged so the browser build leaves them out.
 */
export async function readScore(directory, names, unreachableDirectory) {
  const library = 'instruments.patches';
  const patches = parseInstruments(library, await readFile(join(directory, library), 'utf8'));
  const cues = [];

  for (const [folder, shipped] of [
    [directory, true],
    [unreachableDirectory, false],
  ]) {
    for (const file of (await readdir(folder)).filter((path) => path.endsWith('.score')).sort()) {
      const source = await readFile(join(folder, file), 'utf8');
      const cue = parseCue(file, source, patches);

      if (shipped && !names.includes(cue.name)) {
        lines(file, source).next().value.fail('no sound cue has this name');
      }

      cues.push({ ...cue, shipped });
    }
  }

  const missing = names.filter((name) => !cues.some((cue) => cue.name === name));

  if (missing.length > 0) {
    throw new Error(`Missing game cues ${missing.join(', ')} in ${directory}`);
  }

  return {
    cues: cues.sort((a, b) => a.name.localeCompare(b.name)),
    patches: Object.fromEntries(patches),
  };
}

function arrangePart(commands, names) {
  const bars = [];
  const entrances = new Map();
  let position = 0;
  let repeatsLeft = 0;

  for (;;) {
    const command = commands[position];

    if (!entrances.has(position)) {
      entrances.set(position, bars.length);
    }

    switch (command.kind) {
      case 'playPattern':
        bars.push(names[command.pattern]);
        position++;
        break;
      case 'stop':
        return { bars, loopFrom: null };
      case 'jump':
        return { bars, loopFrom: entrances.get(command.cursor) };
      case 'repeat':
        if (repeatsLeft === 0) {
          repeatsLeft = command.count;
          position = command.cursor;
        } else {
          repeatsLeft--;
          position = repeatsLeft === 0 ? position + 1 : command.cursor;
        }

        break;
      default:
        throw new Error(`Invalid arrangement command ${command.kind}`);
    }
  }
}

function playbackEvent(event) {
  if (event.kind === 'instrument') {
    return event;
  }

  const { steps, legato } = event;

  if (event.spelling === 'hold') {
    return { kind: 'hold', steps, legato };
  }

  return {
    kind: 'tone',
    name: event.spelling,
    frequencyHz: baseHertz[event.spelling] * 2 ** event.octave,
    octave: event.octave,
    steps,
    legato,
  };
}

/** The playable score, with every cue keyed by its name; `shippedOnly` leaves out unreachable cues. */
export async function compileScore(directory, names, unreachableDirectory, { shippedOnly }) {
  const { cues, patches } = await readScore(directory, names, unreachableDirectory);

  return {
    frequencyUnitHz,
    cues: Object.fromEntries(
      cues
        .filter(({ shipped }) => shipped || !shippedOnly)
        .map((cue) => [cue.name, playableCue(cue)]),
    ),
    instruments: patches,
  };
}

/** A parsed cue as the player reads it. */
function playableCue({ name, enterAfterSteps, phraseNames, trackNames, definition }) {
  return {
    name,
    enterAfterSteps,
    phrases: Object.fromEntries(
      definition.patterns.map((events, index) => [phraseNames[index], events.map(playbackEvent)]),
    ),
    parts: definition.tracks.map((commands, index) => ({
      name: trackNames[index],
      ...arrangePart(commands, phraseNames),
    })),
  };
}

/**
 * The sounds of a family's folder: every `.score` file in it is a cue named like the file, written
 * with the shipped instruments (in `shippedDirectory`) and the ones of an `instruments.patches`
 * beside the scores, which are returned as `instruments`. A patch of the folder may not take a
 * shipped patch's name.
 */
export async function compileSoundFolder(directory, shippedDirectory) {
  const library = 'instruments.patches';
  const shipped = parseInstruments(
    library,
    await readFile(join(shippedDirectory, library), 'utf8'),
  );
  const own = (await readdir(directory)).includes(library)
    ? parseInstruments(join(directory, library), await readFile(join(directory, library), 'utf8'))
    : new Map();

  for (const name of own.keys()) {
    if (shipped.has(name)) {
      throw new Error(`${join(directory, library)}: the instrument ${name} is a shipped one`);
    }
  }

  const patches = new Map([...shipped, ...own]);
  const files = (await readdir(directory)).filter((path) => path.endsWith('.score')).sort();
  const cues = [];

  for (const file of files) {
    const cue = parseCue(file, await readFile(join(directory, file), 'utf8'), patches);

    cues.push([cue.name, playableCue(cue)]);
  }

  return { cues: Object.fromEntries(cues), instruments: Object.fromEntries(own) };
}
