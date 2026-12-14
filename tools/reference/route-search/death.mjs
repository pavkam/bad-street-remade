// Finds a short input-only route on which the player loses a life in a level and the street restarts.
// Usage: TAG_ROOT=<built tag checkout> [PREFIX_AT=<frame>] node tools/reference/route-search/death.mjs LEVEL [MAXF] [OUT]
// LEVEL is the content variant, entered from its opening like beam.mjs. A few fixed policies are tried
// on the original through a state snapshot (no search is needed: opponents reach a player who does not
// defend): each holds its keys for the whole run. The first policy on which the lives drop wins. The
// route continues until the street restarts with the player's stamina refilled, then 30 frames more.
// With PREFIX_AT the route first plays the committed clear-LEVEL tape up to that stage frame, then
// releases every key and applies the policy (PREFIX_TAPE=<file> plays the edges and frame count of a beam.mjs FAIL_OUT file instead of a committed tape, for a death deep in a level that no input-only route clears), so the life is lost after a checkpoint and the street
// restarts from it. Writes OUT (default death-LEVEL.json) with the edges as [frame, key, pressed],
// the frame count, the frame the life was lost and the checkpoint the street restarted at.
import { readFileSync, writeFileSync } from 'node:fs';
import { openingClearRoutes } from '../../../tests/replays/ending-routes.mjs';
import { Sim } from './sim.mjs';

const level = +process.argv[2];
const maxFrames = +process.argv[3] || 2400;
const out = process.argv[4] || `death-${level}.json`;
const prefixTape = process.env.PREFIX_TAPE
  ? JSON.parse(readFileSync(process.env.PREFIX_TAPE, 'utf8'))
  : undefined;
const prefixAt = prefixTape ? prefixTape.frames : +process.env.PREFIX_AT || 0;
const FULL_STAMINA = 10;
const TAIL_FRAMES = 30;
const policies = [
  { name: 'stand still', keys: [] },
  { name: 'walk right', keys: ['ArrowRight'] },
  { name: 'walk left', keys: ['ArrowLeft'] },
  { name: 'crouch', keys: ['ArrowDown'] },
  { name: 'walk right, hold attack', keys: ['ArrowRight', 'Enter'] },
];
const prefixEdges = new Map();

if (prefixAt) {
  const source = prefixTape ?? openingClearRoutes.find((route) => route.level === level);

  for (const [frame, key, pressed] of source.inputs) {
    if (frame <= prefixAt) {
      prefixEdges.set(frame, [...(prefixEdges.get(frame) ?? []), [key, pressed]]);
    }
  }
}

for (const policy of policies) {
  const sim = new Sim({ scenario: { level, checkpoint: 0 }, graphics: 'cga' });
  const first = sim.step([]);
  const startLives = first[2];
  const inputs = [];
  const held = new Set();
  let lostAt;
  let restartedAt;
  let restartCheckpoint;
  let frames;

  for (let frame = 1; frame <= maxFrames; frame++) {
    let edges = prefixEdges.get(sim.frame) ?? [];

    if (sim.frame === prefixAt + 1) {
      edges = [...held].map((key) => [key, false]);
    }

    if (sim.frame === (prefixAt ? prefixAt + 1 : 1)) {
      edges = [...edges, ...policy.keys.map((key) => [key, true])];
    }

    for (const [key, pressed] of edges) {
      inputs.push([sim.frame, key, pressed]);

      if (pressed) {
        held.add(key);
      } else {
        held.delete(key);
      }
    }

    const state = sim.step(edges);

    if (state[0] !== level) {
      break;
    }

    if (lostAt === undefined && state[2] < startLives) {
      lostAt = sim.frame;
    }

    if (
      lostAt !== undefined &&
      state[12] &&
      state[12][0] === 0 &&
      state[12][1] >= FULL_STAMINA &&
      sim.frame > lostAt
    ) {
      restartedAt ??= sim.frame;
      restartCheckpoint ??= state[1];
    }

    if (restartedAt !== undefined && sim.frame >= restartedAt + TAIL_FRAMES) {
      frames = sim.frame;
      break;
    }
  }

  console.log(policy.name, 'lostAt', lostAt, 'restartedAt', restartedAt, 'frames', frames);

  if (frames !== undefined) {
    writeFileSync(
      out,
      JSON.stringify({
        level,
        policy: policy.name,
        lostAt,
        restartedAt,
        restartCheckpoint,
        frames,
        inputs,
      }),
    );
    break;
  }
}
