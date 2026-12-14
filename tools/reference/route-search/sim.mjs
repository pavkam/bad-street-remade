// Route search support: steps the ORIGINAL game one stage frame at a time and can snapshot and
// restore its complete state, so a search can branch without replaying prefixes. Needs a built
// dos-verification-v1 checkout in TAG_ROOT. Output tapes must still be recorded by
// observations/capture.mjs; nothing here is an expectation.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const EVR = process.env.TAG_ROOT;
if (!EVR) {
  throw new Error('Set TAG_ROOT to a built dos-verification-v1 checkout');
}

const tagged = (path) => import(pathToFileURL(join(EVR, path)).href);
const { createSceneReference } = await tagged('tests/scene-reference.mjs');
const { entryState } = await tagged('tests/replays/scenarios.mjs');
const originalFiles = [
  'badstr.exe',
  'brchr.bin',
  'brnib.dat',
  'mindscap.pic',
  'newmat.dat',
  'title.pic',
];
const assets = new Map(
  originalFiles.map((n) => [n, new Uint8Array(readFileSync(EVR + '/game/' + n))]),
);
const keys = {
  Enter: [0x1c, 13],
  ArrowRight: [0x4d, 0],
  ArrowUp: [0x48, 0],
  ArrowDown: [0x50, 0],
  ArrowLeft: [0x4b, 0],
};
const P = {
  menuReady: 0xe84,
  stageSetup: 0x5b9,
  randomAccepted: 0x82,
  render: 0x7ae7,
  afterStageFrame: 0x658,
};
const DS = 0x1000;
function setEntry(game, entry) {
  const s = game.state;
  if (entry.variant !== undefined) s.stageVariant.value = entry.variant;
  if (entry.progress !== undefined) s.stageProgress.value = entry.progress;
  if (entry.completionCountdown !== undefined)
    s.stageCompletionCountdown.value = entry.completionCountdown;
  if (entry.difficulty !== undefined) game.memory.write8(DS, 0x7620, entry.difficulty);
  if (entry.stageTens !== undefined) game.memory.write8(DS, 0x1028, entry.stageTens);
  if (entry.stageOnes !== undefined) game.memory.write8(DS, 0x1029, entry.stageOnes);
}

// Generic in-place snapshot of an object graph's data (typed arrays, arrays, maps, primitives).
function capture(root) {
  const seen = new Map();
  const order = [];
  (function walk(o) {
    if (o === null || typeof o !== 'object' || seen.has(o)) return;
    let rec;
    if (ArrayBuffer.isView(o)) {
      rec = { o, kind: 'ta', data: o.slice() };
      seen.set(o, rec);
      order.push(rec);
      return;
    }
    if (o instanceof Map) {
      rec = { o, kind: 'map', data: [...o.entries()] };
      seen.set(o, rec);
      order.push(rec);
      for (const [k, v] of rec.data) {
        walk(k);
        walk(v);
      }
      return;
    }
    if (o instanceof Set) {
      rec = { o, kind: 'set', data: [...o] };
      seen.set(o, rec);
      order.push(rec);
      for (const v of rec.data) walk(v);
      return;
    }
    if (Array.isArray(o)) {
      rec = { o, kind: 'arr', data: o.slice() };
      seen.set(o, rec);
      order.push(rec);
      for (const v of rec.data) walk(v);
      return;
    }
    const props = {};
    for (const k of Object.keys(o)) {
      const v = o[k];
      if (typeof v === 'function') continue;
      props[k] = v;
    }
    rec = { o, kind: 'obj', data: props };
    seen.set(o, rec);
    order.push(rec);
    for (const v of Object.values(props)) walk(v);
  })(root);
  return order;
}
function restore(order) {
  for (const { o, kind, data } of order) {
    if (kind === 'ta') {
      o.set(data);
    } else if (kind === 'map') {
      o.clear();
      for (const [k, v] of data) o.set(k, v);
    } else if (kind === 'set') {
      o.clear();
      for (const v of data) o.add(v);
    } else if (kind === 'arr') {
      o.length = data.length;
      for (let i = 0; i < data.length; i++) o[i] = data[i];
    } else {
      for (const k of Object.keys(data)) o[k] = data[k];
      for (const k of Object.keys(o)) {
        if (!(k in data) && typeof o[k] !== 'function') delete o[k];
      }
    }
  }
}
const PAUSE = { pause: true };
export function fields(game) {
  const s = game.state;
  const actors = Array.from({ length: 5 }, (_, slot) => {
    const role = s.entityRole.get(slot);
    if (role === 255) return null;
    return [
      role,
      s.entityHealth.get(slot),
      s.entityXLow.get(slot) | (s.entityXHigh.get(slot) << 8),
      s.entityY.get(slot),
      s.entityFacing.get(slot),
      s.entityAnimationFrame.get(slot),
      s.entityRenderedFrame.get(slot),
    ];
  });
  return [
    s.stageVariant.value,
    game.memory.read8(DS, 0x7620),
    s.activeLives.value,
    s.stageCompletionCountdown.value,
    s.activePlayerOrdinal.value,
    ...[0, 1, 2].map((i) => s.scoreBytes.get(i)),
    ...[0, 1, 2].map((i) => s.stageTimeDigits.get(i)),
    s.worldColumn.value,
    ...actors,
  ];
}

export class Sim {
  constructor({ scenario, graphics }) {
    this.graphics = graphics;
    const ref = createSceneReference(assets, graphics);
    this.game = ref.game;
    this.bios = ref.bios;
    this.ref = ref;
    this.frame = 0;
    this.random = [];
    this.initialized = false;
    this.rendered = false;
    this.menuSteps = scenario.checkpoint === 0 && scenario.level <= 3 ? scenario.level - 1 : 0;
    this.entry = entryState(scenario);
    const g = this.game,
      bios = this.bios;
    g.beforePoint = () => {
      const a = g.moduleOffset();
      switch (a) {
        case P.menuReady:
          if (this.menuSteps > 0) {
            this.menuSteps--;
            bios.keys.push(0x0231);
          } else bios.keys.push(0x0534);
          break;
        case P.stageSetup:
          if (!this.initialized) {
            this.initialized = true;
            setEntry(g, this.entry);
          }
          break;
        case P.randomAccepted:
          this.random.push([this.frame, g.state.randomBoundOrResult.value, g.registers.al]);
          break;
        case P.render:
          this.rendered = true;
          break;
        case P.afterStageFrame:
          if (!this.rendered) break;
          this.rendered = false;
          this.frame++;
          throw PAUSE;
      }
    };
    this.vars = ['frame', 'random', 'initialized', 'rendered', 'menuSteps'];
  }
  // apply edges, run to the next stage frame, return fields
  step(edges = []) {
    for (const [code, pressed] of edges) {
      const [scan, ascii] = keys[code];
      this.bios.hardwareKeys.push({
        scan: pressed ? scan : scan | 0x80,
        ascii: pressed ? ascii : 0,
      });
    }
    try {
      for (let i = 0; i < 5000; i++) this.game.run(100000);
    } catch (e) {
      if (e !== PAUSE) throw e;
      return fields(this.game);
    }
    throw new Error('no frame');
  }
  snapshot() {
    return {
      g: capture(this.game),
      b: capture(this.bios),
      bus: this.ref.bus ? capture(this.ref.bus) : null,
      frame: this.frame,
      random: this.random.length,
      v: { initialized: this.initialized, rendered: this.rendered, menuSteps: this.menuSteps },
    };
  }
  restore(s) {
    restore(s.g);
    restore(s.b);
    if (s.bus) restore(s.bus);
    this.frame = s.frame;
    this.random.length = s.random;
    Object.assign(this, s.v);
  }
}
