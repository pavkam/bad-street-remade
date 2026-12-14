// Beam search for an input-only route through one level, run against the original. Usage:
//   TAG_ROOT=<built tag checkout> node tools/reference/route-search/beam.mjs LEVEL SEED WIDTH HOLD MAXF
// LEVEL is the content variant, entered from its opening (the first-entry writes of 'opening-N').
// The goal is the first frame on which the content variant changes with no life lost. Each step
// holds one of 12 key combinations for HOLD frames. Nodes are ranked by lives, stamina (weight
// HPW, default 25), world column and score minus ENW times the opponents' health; losing a life
// prunes the node. Writes beam-LEVEL-SEED.json (edges as [frame, key, pressed]). When FAIL_OUT is set and
// the whole beam is lost, the best node before that is written there instead (a deep death prefix).
// Level 4 (the committed clear-4 tape): HPW=60 ... beam.mjs 4 3 8 4 2300.
import { Sim } from './sim.mjs';
import { writeFileSync } from 'node:fs';
const level = +process.argv[2] || 4,
  seed = +process.argv[3] || 1,
  B = +process.argv[4] || 6,
  K = +process.argv[5] || 4,
  maxF = +process.argv[6] || 2300;
function rng(s) {
  s = s >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const rand = rng(seed * 104729 + 7);
const dirs = [[], ['ArrowLeft'], ['ArrowRight']];
const mods = [[], ['Enter'], ['ArrowUp', 'Enter']];
const actions = [];
for (const d of dirs) for (const m of mods) actions.push([...d, ...m]);
actions.push(['ArrowUp', 'ArrowRight'], ['ArrowUp', 'ArrowLeft'], ['ArrowDown']);
if (process.env.FULL) {
  // Every direction with every vertical key and attack: running jumps, jump kicks, low attacks.
  actions.length = 0;
  for (const d of dirs) {
    for (const v of [[], ['ArrowUp'], ['ArrowDown']]) {
      for (const e of [[], ['Enter']]) {
        actions.push([...d, ...v, ...e]);
      }
    }
  }
}
const bcd = (b) => (b >> 4) * 10 + (b & 15);
function fitness(f, start) {
  const lives = f[2],
    pl = f[12];
  const hp = pl ? pl[1] : 0;
  const col = f[11];
  const score = bcd(f[5]) + 100 * bcd(f[6]) + 10000 * bcd(f[7]);
  if (f[0] !== level) return 1e9;
  const en = f
    .slice(13)
    .filter((a) => a)
    .reduce((s, a) => s + a[1], 0);
  return (
    3000 * lives +
    (+process.env.HPW || 25) * hp +
    40 * col +
    score * 0.2 -
    (+process.env.ENW || 0) * en +
    heartBonus(f) +
    rand() * 3
  );
}
// Stamina pick-ups: while hurt, being close to a flying heart (role 16) is worth HEARTW per unit.
function heartBonus(f) {
  const me = f[12];
  const weight = +process.env.HEARTW || 0;
  if (!weight || !me || me[1] >= 10) {
    return 0;
  }
  let best = 0;
  for (const a of f.slice(13)) {
    if (a && a[0] === 16) {
      best = Math.max(best, 256 - Math.abs(((a[2] - me[2] + 768) % 512) - 256));
    }
  }
  return weight * (10 - me[1]) * best;
}
const sim = new Sim({ scenario: { level, checkpoint: 0 }, graphics: 'cga' });
let f0 = sim.step([]);
const start = { lives: f0[2] };
let beam = [{ snap: sim.snapshot(), held: new Set(), inputs: [], f: f0, fit: 0 }];
const t0 = Date.now();
let best = null;
for (let step = 0; sim.frame < maxF; step++) {
  const next = [];
  for (const node of beam) {
    for (const act of actions) {
      sim.restore(node.snap);
      const want = new Set(act);
      let edges = [];
      const held = new Set(node.held);
      for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Enter']) {
        const on = want.has(k),
          was = held.has(k);
        if (on && !was) {
          edges.push([k, true]);
          held.add(k);
        }
        if (!on && was) {
          edges.push([k, false]);
          held.delete(k);
        }
      }
      const frame0 = sim.frame;
      const rec = edges.map(([k, p]) => [frame0, k, p]);
      let f;
      let dead = false;
      for (let i = 0; i < K; i++) {
        f = sim.step(i === 0 ? edges : []);
        if (f[2] < start.lives) {
          dead = true;
          break;
        }
        if (f[0] !== level) break;
      }
      if (dead) continue;
      next.push({
        enemies: f
          .slice(13)
          .filter((a) => a)
          .reduce((s, a) => s + a[1], 0),
        sim: null,
        held,
        inputs: node.inputs.concat(rec),
        f,
        fit: fitness(f),
        frame: sim.frame,
        snap: sim.snapshot(),
      });
      if (f[0] !== level) {
        best = next.at(-1);
        break;
      }
    }
    if (best) break;
  }
  if (best) break;
  if (!next.length) {
    console.log('beam died at', sim.frame);
    if (process.env.FAIL_OUT) {
      // The best node before every child lost a life: the prefix of a deep death tape (death.mjs PREFIX_TAPE).
      writeFileSync(
        process.env.FAIL_OUT,
        JSON.stringify({ level, seed, B, K, frames: beam[0].frame, inputs: beam[0].inputs }),
      );
    }
    break;
  }
  next.sort((a, b) => b.fit - a.fit);
  beam = next.slice(0, B);
  if (process.env.DIV) {
    // Keep half the beam by fitness and half by progress against the opponents (least health left),
    // so a fight that costs stamina before it pays off is not pruned in favour of waiting.
    const keep = Math.ceil(B / 2);
    const rest = next.slice(keep).sort((a, b) => a.enemies - b.enemies || b.f[12][1] - a.f[12][1]);
    beam = [...next.slice(0, keep), ...rest.slice(0, B - keep)];
  }
  if (step % 10 === 0) {
    const n = beam[0];
    console.log(
      'frame',
      n.frame,
      'col',
      n.f[11],
      'hp',
      n.f[12]?.[1],
      'lives',
      n.f[2],
      'actors',
      JSON.stringify(n.f.slice(12).map((a) => a && [a[0], a[1], a[2], a[3], a[4]])),
      'fit',
      n.fit.toFixed(0),
      't',
      ((Date.now() - t0) / 1000).toFixed(0) + 's',
    );
  }
  // keep sim.frame consistent for loop condition
  sim.frame = beam[0].frame;
}
if (best) {
  writeFileSync(
    process.env.OUT || `beam-${level}-${seed}.json`,
    JSON.stringify({ level, seed, B, K, frames: best.frame, inputs: best.inputs }),
  );
  console.log(
    'WIN at frame',
    best.frame,
    'inputs',
    best.inputs.length,
    'secs',
    (Date.now() - t0) / 1000,
  );
} else console.log('no win; best frame', beam[0]?.frame);
