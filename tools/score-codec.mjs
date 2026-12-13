import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Base-octave frequencies measured by the independent cue recordings.
const baseHertz = {
  C: 16.38364734761377,
  'C#': 17.36177554747131,
  D: 18.401036759819945,
  'D#': 19.44029797216858,
  E: 20.601825209499406,
  F: 21.88561847181243,
  'F#': 23.169411734125447,
  G: 24.514338008929563,
  'G#': 25.981530308715868,
  A: 27.57098863348437,
  'A#': 29.16044695825287,
  B: 30.93330432049466,
};
const stepLengths = new Set([1, 2, 3, 4, 6, 7, 8, 9, 12, 18, 24, 36, 48, 72]);
const frequencyStepHz = 0.061133012491096164;
const sustainTicks = [1, 1, 1, 1, 2, 3, 3, 4, 5, 13, 27, 43, 54, 163, 255, 255];
const identifier = /^[a-z][a-z0-9-]*$/;
const scalarSettings = [
  'gate',
  'envelopeAttack',
  'envelopeDecay',
  'envelopePhase',
  'instrumentParameter4',
  'instrumentParameter5',
  'volume',
  'noise',
  'modulation',
  'masterVolume',
  'noiseControl',
  'envelopeReset',
  'modulationParameterA',
  'modulationParameterB',
];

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

export function parseInstruments(file, text) {
  const patches = new Map();
  const ids = new Set();
  let current;
  let assigned;

  for (const { words, fail, number } of lines(file, text)) {
    if (words[0] === 'patch') {
      if (words.length !== 3) {
        fail('expected patch ID name');
      }

      const id = integer(words[1], 0, 127, fail);
      const key = name(words[2], fail);

      if (patches.has(key) || ids.has(id)) {
        fail('duplicate instrument name or ID');
      }

      ids.add(id);
      const settings = Object.fromEntries(scalarSettings.map((field) => [field, 0]));

      Object.assign(settings, {
        glideEnabled: 0,
        glideStep: 0,
        octaveOffset: 0,
        vibratoEnabled: 0,
        vibratoGated: 0,
        vibratoStep: 0,
        vibratoPeriod: 0,
      });
      current = settings;
      assigned = new Set();
      patches.set(key, { id, settings, line: number });
      continue;
    }

    if (!current) {
      fail('expected patch declaration');
    }

    for (const word of words) {
      const pair = /^([A-Za-z][A-Za-z0-9]*)=(.+)$/.exec(word);

      if (!pair) {
        fail(`expected setting=value, got ${word}`);
      }

      const [, field, value] = pair;

      if (assigned.has(field)) {
        fail(`duplicate setting ${field}`);
      }

      assigned.add(field);

      if (field === 'transpose') {
        current.octaveOffset = (integer(value, -128, 127, fail) + 256) % 256;
      } else if (field === 'glide' || field === 'vibrato') {
        // Disabled patches can store a dormant glide/vibrato depth in the original score.
        const enabled = !value.startsWith('off/');
        const parts = (enabled ? value : value.slice(4)).split('/');

        if (parts.length !== (field === 'glide' ? 1 : 2)) {
          fail(`invalid ${field}: ${value}`);
        }

        current[`${field}Enabled`] = enabled ? 255 : 0;
        current[`${field}Step`] = integer(parts[0], 0, 255, fail);

        if (field === 'vibrato') {
          current.vibratoPeriod = integer(parts[1], 0, 255, fail);
        }
      } else if (field === 'gatedVibrato') {
        if (value !== 'on' && value !== 'off') {
          fail(`invalid gatedVibrato: ${value}`);
        }

        current.vibratoGated = value === 'on' ? 255 : 0;
      } else if (scalarSettings.includes(field)) {
        current[field] = integer(value, 0, 255, fail);
      } else {
        fail(`unknown instrument setting ${field}`);
      }
    }
  }

  return patches;
}

function note(token, previousOctave, fail) {
  const match = /^(?:([A-G]#?)([0-7])|hold(?:@([0-7]))?)\/(\d+)(~?)$/.exec(token);

  if (!match) {
    fail(`invalid note or hold ${token}`);
  }

  const spelling = match[1] ?? 'hold';

  if (spelling !== 'hold' && !Object.hasOwn(baseHertz, spelling)) {
    fail(`unknown pitch ${spelling}`);
  }

  const steps = Number(match[4]);

  if (!stepLengths.has(steps)) {
    fail(`unsupported duration ${match[4]} steps`);
  }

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
  let id;
  let cueName;
  let block;

  for (const { words, fail } of lines(file, text)) {
    const [op, arg] = words;

    if (id === undefined) {
      if (op !== 'cue' || words.length !== 3) {
        fail('expected cue ID name');
      }

      id = integer(arg, 1, 23, fail);
      cueName = name(words[2], fail);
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
          ['cue', 'phrase', 'track', 'loop', 'repeat', 'stop'].includes(arg)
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
          const patch = patches.get(token.slice(1));

          if (!patch) {
            fail(`unknown instrument ${token}`);
          }

          block.events.push({ kind: 'instrument', instrument: patch.id });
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

  if (tracks.length !== 3 || !block?.ended) {
    throw new Error(
      `${file}:${text.trimEnd().split('\n').length}: expected three tracks ending in stop or loop`,
    );
  }

  return {
    id,
    name: cueName,
    phraseNames: [...phrases.keys()],
    definition: { tracks, patterns: [...phrases.values()].map((phrase) => phrase.events) },
  };
}

export async function readScore(directory) {
  const library = 'instruments.patches';
  const patches = parseInstruments(library, await readFile(join(directory, library), 'utf8'));
  const cues = [];
  const names = new Set();
  const ids = new Set();

  for (const file of (await readdir(directory)).filter((path) => path.endsWith('.score')).sort()) {
    const source = await readFile(join(directory, file), 'utf8');
    const cue = parseCue(file, source, patches);

    if (names.has(cue.name) || ids.has(cue.id)) {
      lines(file, source).next().value.fail('duplicate cue name or ID');
    }

    cues.push(cue);
    names.add(cue.name);
    ids.add(cue.id);
  }

  // Game actions index cues by selector; startup playback resumes by stable phrase and track order.
  for (let id = 1; id <= 23; id++) {
    if (!ids.has(id)) {
      throw new Error(`Missing game cue ${id} in ${directory}`);
    }
  }

  const instruments = [...patches.values()].sort((a, b) => a.id - b.id);

  for (const [index, patch] of instruments.entries()) {
    if (patch.id !== index) {
      throw new Error(`${library}:${patch.line}: missing instrument ID ${index}`);
    }
  }

  return { cues: cues.sort((a, b) => a.id - b.id), patches: instruments };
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

function audiblePatch({ settings: patch }) {
  return {
    transpose: patch.octaveOffset >= 128 ? patch.octaveOffset - 256 : patch.octaveOffset,
    gateOpen: patch.gate % 2 === 1,
    sustainTicks: sustainTicks[patch.volume % 16],
    glideHz: patch.glideEnabled ? patch.glideStep * frequencyStepHz : null,
    vibrato: patch.vibratoEnabled
      ? {
          stepHz: patch.vibratoStep * frequencyStepHz,
          halfCycleSteps: patch.vibratoPeriod,
          stepped: patch.vibratoGated !== 0,
        }
      : null,
  };
}

export async function compileScore(directory) {
  const { cues, patches } = await readScore(directory);

  return {
    cues: cues.map(({ name, phraseNames, definition }) => ({
      name,
      phrases: Object.fromEntries(
        definition.patterns.map((events, index) => [phraseNames[index], events.map(playbackEvent)]),
      ),
      parts: definition.tracks.map((commands) => arrangePart(commands, phraseNames)),
    })),
    instruments: patches.map(audiblePatch),
  };
}
