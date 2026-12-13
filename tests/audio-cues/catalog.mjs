import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export async function catalog(root) {
  const module = (name) => import(pathToFileURL(resolve(root, 'dist', name)));
  const { NOTE_PATTERNS, SOUND_TRACKS, SOUND_SEQUENCES } = await module('data/music.js');
  const { INSTRUMENTS } = await module('data/instruments.js');
  const { NOTE_DURATIONS } = await module('data/sound-tables.js');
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
