import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

// The original-content hashes use byte-era note and duration codes. The browser only
// receives named pitches, hertz, gate lengths and arranged bars from the build.
export async function originalScoreRecords(root) {
  const { readScore } = await import(pathToFileURL(resolve(root, 'tools/score-codec.mjs')));
  const { cues, patches } = await readScore(resolve(root, 'assets/music'));
  const spellings = ['hold', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const durationCode = new Map([
    [3, 0],
    [6, 1],
    [9, 2],
    [12, 3],
    [18, 4],
    [24, 5],
    [36, 6],
    [48, 7],
    [72, 8],
    [4, 10],
    [8, 11],
    [7, 12],
    [1, 14],
    [2, 15],
  ]);
  const SOUND_SEQUENCES = cues.map(({ definition }) => ({
    tracks: definition.tracks,
    patterns: definition.patterns.map((events) =>
      events.map((event) =>
        event.kind === 'instrument'
          ? event
          : {
              kind: 'note',
              note: spellings.indexOf(event.spelling),
              octave: event.octave,
              duration: durationCode.get(event.steps),
              articulation: event.legato ? 64 : 0,
            },
      ),
    ),
  }));

  return {
    SOUND_SEQUENCES,
    NOTE_PATTERNS: SOUND_SEQUENCES.flatMap((c) => c.patterns),
    SOUND_TRACKS: SOUND_SEQUENCES.flatMap((c) => c.tracks),
    INSTRUMENTS: patches.map((p) => p.settings),
  };
}

export async function catalog(root) {
  const module = (name) => import(pathToFileURL(resolve(root, 'dist', name)));
  const { NOTE_PATTERNS, SOUND_TRACKS, SOUND_SEQUENCES, INSTRUMENTS } =
    await originalScoreRecords(root);
  const NOTE_DURATIONS = [2, 5, 8, 11, 17, 23, 35, 47, 71, 1, 3, 7, 6, 4, 1, 1];
  const { GameComponents } = await module('game/components.js');
  const actors = [
    'bulldog',
    'combat',
    'gorilla',
    'granny',
    'mafioso',
    'motorcyclist',
    'player',
    'recovery',
    'thrown-object',
  ];
  const uses = Array.from({ length: 24 }, () => []);

  uses[1].push('title/session/scene and effect return');
  uses[4].push('extra life award');

  for (const family of actors) {
    const { ANIMATION_CONTENT } = await module(`data/actor-animations/${family}.js`);

    for (const [action, animation] of Object.entries(ANIMATION_CONTENT)) {
      for (const selection of new Set(animation.sounds)) {
        uses[selection % 128].push(`${family}.${action}`);
      }
    }
  }

  const priorities = new GameComponents().audio.sequencePriorities;
  const patterns = NOTE_PATTERNS.map((events, pattern) => ({
    pattern,
    steps: events.reduce(
      (steps, event) =>
        event.kind === 'note'
          ? steps + NOTE_DURATIONS[event.duration] + Number(event.duration !== 14)
          : steps,
      0,
    ),
    instruments: events
      .filter((event) => event.kind === 'instrument')
      .map((event) => event.instrument),
  }));
  const cues = SOUND_SEQUENCES.map((sequence, index) => ({
    cue: index + 1,
    requests: uses[index + 1],
    priority: priorities[index + 1],
    tracks: sequence.tracks.map((commands, voice) => ({
      track: SOUND_TRACKS.indexOf(commands),
      voice,
      commands: commands.map((command) => {
        if (command.kind === 'playPattern') {
          return NOTE_PATTERNS.indexOf(sequence.patterns[command.pattern]);
        }

        return command;
      }),
    })),
  }));

  return { cues, patterns, instruments: INSTRUMENTS };
}
