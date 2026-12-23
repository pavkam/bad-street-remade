// The shipped game on small streets of its own, with a listener on its Web Audio graph. It notes every cue
// the game asks for, meters the nodes that the sink makes for each one and records what reaches the output.
// Built by tools/build/build-page.mjs for live-sound.spec.mjs: nothing here is part of the game.
import { browserGame } from 'badstr/browser-game.js';
import { fromLeft, fromRight, street } from 'badstr/streets/engine/index.js';
import { SHIPPED_STREETS } from 'badstr/streets/shipped-streets.js';
import { granny, purseProgress } from 'badstr/units/enemies/granny.js';
import { thug } from 'badstr/units/enemies/thug.js';
import { unitPoses } from 'badstr/units/families.js';
import * as sounds from 'badstr/sounds/index.js';

const PURSE_PROGRESS = 27;
const scene = new URLSearchParams(globalThis.location.search).get('scene') ?? 'brawl';
const CASTS = {
  granny: [[granny, fromRight]],
  grannyBrawl: [
    [granny, fromRight],
    [thug, fromLeft],
  ],
  brawl: [
    [thug, fromRight],
    [thug, fromLeft],
    [granny, fromRight],
  ],
  spin: [
    [thug, fromRight],
    [thug, fromLeft],
  ],
  jump: [
    [thug, fromRight],
    [thug, fromLeft],
  ],
  solo: [],
  showOff: [[granny, fromRight]],
};

/** Cues and instances as they happen, in seconds of the audio clock. */
const live = {
  requests: [],
  instances: [],
  stops: [],
  ticks: [],
  chunks: [],
  /** The levels the sink leaves the music and each rank at, over time. */
  ducks: [],
  /** Oscillators running now, and the most at once. */
  oscillators: { running: 0, most: 0 },
  /** How often the granny's purse has swung back. */
  swings: 0,
  roads: new Set(),
  music: undefined,
  context: undefined,
  game: undefined,
  ready: undefined,
};

globalThis.liveSound = live;
live.sounds = sounds;

const METER = `
  class Meter extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.tap = options.processorOptions.tap; this.blocks = 0; this.sum = 0; this.held = [];
      this.last = 0; this.quiet = 0;
    }
    /** Report each time the sound goes silent, with the size of its last sample before that. */
    watchEnd(samples) {
      for (let index = 0; index < 128; index++) {
        const size = Math.abs(samples?.[index] ?? 0);
        if (size > 1e-4) { this.last = size; this.quiet = 0; }
        else if (this.last && ++this.quiet === 64) {
          this.port.postMessage({ end: currentTime + (index - 64) / sampleRate, last: this.last });
          this.last = 0;
        }
      }
    }
    process(inputs) {
      const samples = inputs[0]?.[0];
      if (this.tap) {
        this.held.push(samples ? samples.slice() : new Float32Array(128));
        if (this.held.length === 32) { this.port.postMessage({ t: currentTime, held: this.held }); this.held = []; }
        return true;
      }
      this.watchEnd(samples);
      if (samples) for (const value of samples) this.sum += value * value;
      if (++this.blocks === 4) {
        const rms = Math.sqrt(this.sum / 512);
        if (rms > 1e-4) this.port.postMessage({ t: currentTime, rms });
        this.blocks = 0; this.sum = 0;
      }
      return true;
    }
  }
  registerProcessor('meter', Meter);
`;

/** The cue that the sink is being asked for now, which owns the nodes it makes. */
let making;
const NativeContext = globalThis.AudioContext;

function openMeter(context, tap) {
  const worklet = new globalThis.AudioWorkletNode(context, 'meter', { processorOptions: { tap } });

  worklet.connect(context.destination);

  return worklet;
}

/** Meters already running. A new one takes a while to start and would miss the first moment of a cue. */
const spare = [];
const SPARE_METERS = 16;

function meter(context, node, tap, heard) {
  const worklet = (tap ? undefined : spare.shift()) ?? openMeter(context, tap);

  worklet.port.onmessage = (event) => heard(event.data);
  // Past the tracking: a meter is not where the sink connected the node.
  globalThis.AudioNode.prototype.connect.call(node, worklet);

  while (!tap && spare.length < SPARE_METERS) {
    spare.push(openMeter(context, false));
  }
}

/** Remembers where a node was connected, which `AudioNode` does not say. */
function tracked(node) {
  const connect = node.connect.bind(node);

  node.connect = (target, ...rest) => {
    node.into ??= target;

    return connect(target, ...rest);
  };

  return node;
}

globalThis.AudioContext = class extends NativeContext {
  constructor(...args) {
    super(...args);
    live.context = this;
    live.ready = this.audioWorklet
      .addModule(
        globalThis.URL.createObjectURL(new globalThis.Blob([METER], { type: 'text/javascript' })),
      )
      .then(() => {
        spare.push(...Array.from({ length: SPARE_METERS }, () => openMeter(this, false)));
      });

    const gain = this.createGain.bind(this);
    const source = this.createBufferSource.bind(this);
    const oscillator = this.createOscillator.bind(this);
    const shaper = this.createWaveShaper.bind(this);
    let gains = 0;

    this.createGain = () => {
      const node = tracked(gain());

      // The sink's second gain is the one that turns the music down.
      if (++gains === 2) {
        live.music = node;
      }

      // The first gain that the sink makes for a cue carries all of it.
      if (making && !making.gain) {
        making.gain = node;
        follow(making);
      }

      return node;
    };

    this.createBufferSource = () => {
      const node = tracked(source());

      if (making) {
        making.source = node;
      }

      return node;
    };

    this.createOscillator = () => {
      const node = tracked(oscillator());

      live.oscillators.running++;
      live.oscillators.most = Math.max(live.oscillators.most, live.oscillators.running);
      node.addEventListener('ended', () => live.oscillators.running--);

      return node;
    };

    // The limiter is the last node before the speaker: record there.
    this.createWaveShaper = () => {
      const node = shaper();

      live.ready.then(() =>
        meter(this, node, true, ({ t, held }) => live.chunks.push({ t, held })),
      );

      return node;
    };
  }
};

/**
 * Listen to the gain that carries all of one cue. This has to happen before its recording starts, or a busy
 * machine lets the first moment pass unheard. What the gain plays into is the road of the cue's rank, which
 * turns it down.
 */
function follow(instance) {
  const listen = ({ t, rms, end, last }) => {
    if (end === undefined) {
      instance.levels.push([t, rms, instance.gain.into.gain.value]);
    } else {
      instance.ends.push({ at: end, last });
    }
  };

  if (spare.length) {
    meter(live.context, instance.gain, false, listen);
  } else {
    // The meters load just after the sound opens: only a cue of the demo can come before them.
    live.ready.then(() => meter(live.context, instance.gain, false, listen));
  }
}

const names = new Map();

for (const [name, sound] of Object.entries(sounds)) {
  names.set(sound.cue ?? sound, name);
}

const now = () => live.context?.currentTime ?? 0;

/** Note each cue the sink starts. */
function listen(speaker) {
  /** What plays a cue, with a watch on the source it makes. */
  const watched =
    (start, cueOf) =>
    (...asked) => {
      const instance = { name: names.get(cueOf(...asked)), at: now(), levels: [], ends: [] };

      live.instances.push(instance);
      making = instance;
      start(...asked);
      making = undefined;

      if (instance.gain) {
        live.roads.add(instance.gain.into);
      }
    };

  speaker.play = watched(speaker.play, (cue) => cue);
  speaker.playNoise = watched(speaker.playNoise, ({ cue }) => cue);
}

function watch(game) {
  live.game = game;
  const { play, stop, tick, playNoise } = game.audio;
  const { boundary } = game;

  // Every turn, for a page that falls behind plays several in a row and a timer would miss some.
  game.boundary = (name) => {
    boundary(name);

    if (name === 'frame.after') {
      watchSwings();
    }
  };

  game.audio.play = (cue, reason) => {
    live.requests.push({ name: names.get(cue), at: now() });
    play(cue, reason);
  };

  game.audio.stop = (cue) => {
    live.stops.push({ name: names.get(cue), at: now() });
    stop(cue);
  };

  game.audio.playNoise = (noise) => {
    live.requests.push({ name: 'streetShake', at: now() });
    playNoise(noise);
  };

  game.audio.tick = (beat) => {
    live.ticks.push(now());
    tick(beat);
  };
}

/** Keeps the player on his feet and the granny eager, so that a scene lasts as long as it is watched. */
function sustain() {
  const { game } = live;

  if (!game || game.session.isDemo || !live.playing) {
    return;
  }

  const player = game.playfield.units.player;

  if (player) {
    player.health = 12;
  }

  game.session.active.unitProgress(purseProgress).progress = PURSE_PROGRESS;
}

const arena = street({
  units: [thug, granny],
  timeLimitSeconds: 999,
  enemyReach: 64,
  fastMomentum: false,
  attacks: SHIPPED_STREETS[3].attacks,
  panorama: SHIPPED_STREETS[0].panorama,
  marks: [{ id: 'end', percent: 90 }],
  checkpoints: [
    {
      *play(encounter) {
        live.playing = true;

        for (const [cast, side] of CASTS[scene] ?? []) {
          yield* encounter.spawn(cast, `${cast.name} ${side.from}`, side);
        }

        // Whoever leaves is replaced, one at a time.
        for (;;) {
          for (const [cast, side] of CASTS[scene] ?? []) {
            yield* encounter.spawn(cast, `${cast.name} ${side.from}`, side);
          }

          yield encounter.waitPast('end');
        }
      },
    },
  ],
});

/** The units whose purse was back when last looked. */
const back = new WeakSet();

function watchSwings() {
  for (const { state } of live.game?.playfield.units.present() ?? []) {
    if (state.role !== granny.name) {
      continue;
    }

    const isBack = state.shownPose === unitPoses.granny.poses.PurseSwingBack;

    if (isBack && !back.has(state) && live.playing) {
      live.swings++;
    }

    back[isBack ? 'add' : 'delete'](state);
  }
}

/**
 * She shows off once in ten thousand laps. For that scene her first roll for it lands, the second
 * does not and she never turns to throw.
 */
function eagerToShowOff() {
  const random = Math.random;
  let rolls = 0;

  Math.random = () => {
    const { stack } = new Error();

    if (stack.includes('rewardCheck') && stack.includes('chance')) {
      return rolls++ % 2 === 0 ? 0.999 : 0;
    }

    return stack.includes('chance') && stack.includes('patrol') ? 0 : random();
  };
}

function watchDucks() {
  if (live.music) {
    live.ducks.push([
      now(),
      live.music.gain.value,
      ...[...live.roads].map((road) => road.gain.value),
    ]);
  }
}

export function start() {
  globalThis.setInterval(sustain, 50);
  globalThis.setInterval(watchDucks, 10);

  if (scene === 'showOff') {
    eagerToShowOff();
  }

  const page = browserGame({ streets: [arena], nextStreetIndex: () => 0, onStart: watch });

  listen(page.speaker);

  return page;
}
