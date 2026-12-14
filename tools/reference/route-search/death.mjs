// Finds a short input-only route on which the player loses a life in a level and the street restarts.
// Usage: TAG_ROOT=<built tag checkout> node tools/reference/route-search/death.mjs LEVEL [MAXF] [OUT]
// LEVEL is the content variant, entered from its opening like beam.mjs. A few fixed policies are tried
// on the original through a state snapshot (no search is needed: opponents reach a player who does not
// defend): each holds its keys for the whole run. The first policy on which the lives drop wins. The
// route continues until the street restarts with the player's stamina refilled, then 30 frames more.
// Writes OUT (default death-LEVEL.json) with the edges as [frame, key, pressed] and the frame count.
import { writeFileSync } from 'node:fs';
import { Sim } from './sim.mjs';

const level = +process.argv[2];
const maxFrames = +process.argv[3] || 2400;
const out = process.argv[4] || `death-${level}.json`;
const FULL_STAMINA = 10;
const TAIL_FRAMES = 30;
const policies = [
  { name: 'stand still', keys: [] },
  { name: 'walk right', keys: ['ArrowRight'] },
  { name: 'walk left', keys: ['ArrowLeft'] },
  { name: 'crouch', keys: ['ArrowDown'] },
  { name: 'walk right, hold attack', keys: ['ArrowRight', 'Enter'] },
];

for (const policy of policies) {
  const sim = new Sim({ scenario: { level, checkpoint: 0 }, graphics: 'cga' });
  const first = sim.step([]);
  const startLives = first[2];
  const inputs = [];
  let edges = policy.keys.map((key) => [key, true]);
  let lostAt;
  let restartedAt;
  let frames;

  for (let frame = 1; frame <= maxFrames; frame++) {
    for (const [key, pressed] of edges) {
      inputs.push([sim.frame, key, pressed]);
    }

    const state = sim.step(edges);

    edges = [];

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
      JSON.stringify({ level, policy: policy.name, lostAt, restartedAt, frames, inputs }),
    );
    break;
  }
}
