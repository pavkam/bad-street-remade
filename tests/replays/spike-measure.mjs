// Spike: plays every tape and writes what the game holds at every frame, with the random requests it made.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { replay } from './controller.mjs';
import { scenarios } from './scenarios.mjs';
import { frameState } from './game-state.mjs';

const random = JSON.parse(readFileSync(new URL('./random.json', import.meta.url), 'utf8'));
const hash = (value) => createHash('md5').update(JSON.stringify(value)).digest('base64').slice(0, 10);
const out = {};

for (const scenario of scenarios) {
  const tape = random[scenario.id];
  let draws = 0;
  let firstMismatch = null;
  const frames = [];
  let end = null;
  let error = null;

  try {
    await replay(
      scenario,
      (frame, limit) => {
        const next = tape[draws++];

        if ((!next || next[0] !== frame || next[1] !== limit) && firstMismatch === null) {
          firstMismatch = { draw: draws, frame };
        }

        return next ? next[2] % limit : 0;
      },
      () => {},
      (frame, components) => {
        const state = frameState(components);
        const play = {
          ...state,
          actors: state.actors.map(({ pose, onFloorRow, ...rest }) => rest),
        };
        const places = state.actors.map(({ slot, kind }) => [slot, kind]);
        const poses = state.actors.map(({ pose, onFloorRow }) => [pose, onFloorRow]);

        frames.push([hash(play), hash(poses), hash(places)]);
        end = {
          frame,
          street: state.street,
          checkpoint: state.checkpoint,
          lives: state.lives,
          score: state.score,
          column: state.worldColumn,
        };
      },
      undefined,
      undefined,
      { pictures: false },
    );
  } catch (thrown) {
    error = String(thrown?.message ?? thrown).slice(0, 200);
  }

  out[scenario.id] = { frames, firstMismatch, draws, tapeDraws: tape.length, end, error };
}

writeFileSync(process.argv[2], JSON.stringify(out));
