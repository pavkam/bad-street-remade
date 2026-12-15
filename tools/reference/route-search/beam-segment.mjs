// Segment-wise beam search for an input-only route through one level, run against the original.
// Same moves, fitness and output as beam.mjs, with four additions that made the Level 8 clear possible:
//  - lazy snapshots: children are only scored, and just the BEAM-WIDTH chosen ones are re-run and
//    snapshotted (about twice as fast); states that repeat (same lives, world column, actors, keys) are dropped;
//  - PREFIX=<json> [PREFIX_FRAMES=n]: replay the first n frames of an earlier run's inputs (a
//    PROGRESS_OUT, FAIL_OUT or OUT file) and search on from that state, so a segment can be searched
//    on its own while the random stream stays continuous from the opening;
//  - COLCAP=n caps the progress reward at world column n (stop the beam rushing past a fight);
//  - scalper/heart rewards: HEARTPRES (a flying heart is on screen), BOMBPEN (a bomb is), SCALPW.
//  ALLOWLOSS=1 accepts a life lost inside the prefix (the respawn restarts the clock at full stamina).
//  STOPCP=n ends the search (a win) at the first node whose checkpoint is n: searches one fight on its own.
//  PROGRESS_OUT=<file> keeps the best node's inputs up to date; LOGEVERY=n sets the log interval.
// Level 8 (the committed clear-8 tape), three segments: HPW=60 ENW=40 DIV=1 FULL=1 beam 8 1 12 2 to the
// final karate trio; then PREFIX at frame 440 with HPW=100 ENW=40 COLCAP=141 HEARTPRES=3000 BOMBPEN=300
// DIV=1 (beam 8 63 16 2) to arrive at the scalper with stamina 7; then PREFIX at the trio with HPW=100
// ENW=60 DIV=1 (beam 8 71 20 2).
// Usage: TAG_ROOT=<built tag checkout> node tools/reference/route-search/beam-segment.mjs LEVEL SEED WIDTH HOLD MAXF
import { Sim } from './sim.mjs';
import { writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
  const col = process.env.COLCAP ? Math.min(f[11], +process.env.COLCAP) : f[11];
  let scal = 0;
  {
    const sc = f.slice(13).find((a) => a && a[0] === 18);
    if (sc && pl && +process.env.SCALPW)
      scal = -+process.env.SCALPW * (256 - Math.abs(((sc[2] - pl[2] + 768) % 512) - 256)) * -1 - 0;
    if (f.slice(13).some((a) => a && a[0] === 16)) scal += +process.env.HEARTPRES || 0;
    if (f.slice(13).some((a) => a && a[0] === 19)) scal -= +process.env.BOMBPEN || 0;
  }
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
    (+process.env.CPW || 0) * f[1] +
    drawBonus() +
    heartBonus(f) +
    scal +
    rand() * 3
  );
}
// DRAWW: the original's bound-200 random results follow a doubling chain that only depends on how many
// requests came before, so a scalper's heart (a roll of at least 150) needs a given number of requests
// first. Rewards each bound-200 request since the start of the search, up to DRAWMAX.
let drawsStart = 0;
function drawBonus() {
  const weight = +process.env.DRAWW || 0;
  if (!weight) {
    return 0;
  }
  const n = sim.random.slice(drawsStart).filter((r) => r[1] === 200).length;
  return weight * Math.min(n, +process.env.DRAWMAX || 4);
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

const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Enter'];
const sim = new Sim({ scenario: { level, checkpoint: 0 }, graphics: 'cga' });
let f0 = sim.step([]);
const start = { lives: f0[2] };
let beam = [{ snap: sim.snapshot(), held: new Set(), inputs: [], f: f0, fit: 0, frame: sim.frame }];
// PREFIX: a json {inputs:[[frame,key,pressed]...], frames} replayed first (segment-wise search).
if (process.env.PREFIX) {
  const p = JSON.parse(readFileSync(process.env.PREFIX, 'utf8'));
  const ed = new Map();
  for (const [fr, k, pr] of p.inputs) {
    if (!ed.has(fr)) ed.set(fr, []);
    ed.get(fr).push([k, pr]);
  }
  const held = new Set();
  let f = f0;
  const stop = +process.env.PREFIX_FRAMES || p.frames;
  while (sim.frame < stop) {
    const e = ed.get(sim.frame) || [];
    for (const [k, pr] of e) {
      if (pr) held.add(k);
      else held.delete(k);
    }
    f = sim.step(e);
    if (f[2] < start.lives) {
      if (!process.env.ALLOWLOSS) {
        console.log('prefix died at', sim.frame);
        process.exit(1);
      }
      // ALLOWLOSS: a life lost inside the prefix restarts the stage (fresh clock, full stamina); search on from it.
      start.lives = f[2];
    }
  }
  beam = [
    {
      snap: sim.snapshot(),
      held,
      inputs: p.inputs.filter((x) => x[0] < sim.frame),
      f,
      fit: 0,
      frame: sim.frame,
    },
  ];
  console.log('prefix to frame', sim.frame, 'col', f[11], 'hp', f[12]?.[1]);
}
function edgesFor(held0, act) {
  const want = new Set(act),
    edges = [],
    held = new Set(held0);
  for (const k of KEYS) {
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
  return { edges, held };
}
function run(node, act) {
  sim.restore(node.snap);
  const { edges, held } = edgesFor(node.held, act);
  const frame0 = sim.frame;
  let f,
    dead = false;
  for (let i = 0; i < K; i++) {
    f = sim.step(i === 0 ? edges : []);
    if (f[2] < start.lives) {
      dead = true;
      break;
    }
    if (f[0] !== level) break;
  }
  return { dead, f, held, rec: edges.map(([k, p]) => [frame0, k, p]) };
}
drawsStart = sim.random.length;
const t0 = Date.now();
let best = null;
const baseFrame = beam[0].frame;
for (let step = 0; sim.frame < maxF; step++) {
  const cand = [];
  const seen = new Set();
  for (const node of beam) {
    for (const act of actions) {
      const r = run(node, act);
      if (r.dead) continue;
      const key = JSON.stringify([r.f.slice(2, 3), r.f.slice(11), [...r.held]]);
      if (seen.has(key)) continue;
      seen.add(key);
      const enemies = r.f
        .slice(13)
        .filter((a) => a)
        .reduce((s, a) => s + a[1], 0);
      cand.push({ node, act, enemies, f: r.f, fit: fitness(r.f), frame: node.frame + K });
      if (r.f[0] !== level || (+process.env.STOPCP && r.f[1] >= +process.env.STOPCP)) {
        best = cand.at(-1);
        break;
      }
    }
    if (best) break;
  }
  let chosen;
  if (best) chosen = [best];
  else {
    if (!cand.length) {
      console.log('beam died at', beam[0].frame);
      if (process.env.FAIL_OUT)
        writeFileSync(
          process.env.FAIL_OUT,
          JSON.stringify({ level, seed, B, K, frames: beam[0].frame, inputs: beam[0].inputs }),
        );
      break;
    }
    cand.sort((a, b) => b.fit - a.fit);
    chosen = cand.slice(0, B);
    if (process.env.DIV) {
      const keep = Math.ceil(B / 2);
      const rest = cand
        .slice(keep)
        .sort((a, b) => a.enemies - b.enemies || b.f[12][1] - a.f[12][1]);
      chosen = [...cand.slice(0, keep), ...rest.slice(0, B - keep)];
    }
  }
  const nb = [];
  for (const c of chosen) {
    const r = run(c.node, c.act);
    nb.push({
      snap: sim.snapshot(),
      held: r.held,
      inputs: c.node.inputs.concat(r.rec),
      f: r.f,
      fit: c.fit,
      frame: sim.frame,
      enemies: c.enemies,
    });
  }
  if (best) {
    best = nb[0];
    break;
  }
  beam = nb;
  if (step % (+process.env.LOGEVERY || 10) === 0) {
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
    if (process.env.PROGRESS_OUT)
      writeFileSync(
        process.env.PROGRESS_OUT,
        JSON.stringify({ level, seed, B, K, frames: n.frame, inputs: n.inputs }),
      );
  }
}
if (best) {
  writeFileSync(
    process.env.OUT || join(tmpdir(), `beam-${level}-${seed}.json`),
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
