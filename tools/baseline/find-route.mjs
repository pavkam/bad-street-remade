// Finds the keys of a tape again after an approved change of play, and writes the random draws the tapes
// are fed. A tape's keys were recorded for the play of their day; when play changes, the same keys no
// longer clear the street. This tool searches keys that do, on the built game (dist/, after npm run build).
//
//   node tools/baseline/find-route.mjs <tape> [options]      search the keys of one tape
//   node tools/baseline/find-route.mjs <tape> --death [options]
//                                                            search keys that lose a life (a death tape)
//   node tools/baseline/find-route.mjs <tape> --route <file> [--apply]
//                                                            prove a route found earlier again; --apply
//                                                            writes it into tests/replays/ending-routes.mjs
//   node tools/baseline/find-route.mjs --check [<tape>...]   play tapes as they stand: what happens, and
//                                                            whether each still does what the suite checks
//   node tools/baseline/find-route.mjs --draws [<tape>...] [--write]
//                                                            the random requests the tapes make now; --write
//                                                            puts them in tests/replays/random.json
//
// The game cannot be snapshotted (a unit's script is a suspended generator), so every candidate is played
// from frame 0. The search plays without composing the picture (twenty times faster), which is only right
// while no drawing method changes the game as it draws: --composed plays every candidate with the picture, should
// a drawing method ever do so, and the route found is always played both ways and must agree. --check
// and --draws always compose. The search is a beam: the tape's recorded keys are kept before --from,
// and from there on each step holds one of the 18 combinations of buttons that are an order
// (src/units/player.ts) for --hold frames. The children of the beam are played, those that lost
// a life are dropped, equal states are kept once, and the best --width go on, ranked by lives, stamina,
// the way along the street, score and the fighters' stamina. The first child to reach the street that
// follows is the route. It is then played once more as the suite plays it (pictures composed, strict
// draws, the suite's ending checks) before anything is printed.
//
// The random draws are not searched. The rule is fixed (drawOf): request n gets the value the tape's nth
// recorded entry held, taken modulo the bound now asked, and a value that depends only on n when the
// recording is shorter. --draws-from <git revision> reads the recorded entries from that revision of
// tests/replays/random.json, so that a tape recorded twice starts from the same values.
//
// A street too long for one search is searched in stretches: --until checkpoint=N stops at the first
// node that holds checkpoint N and writes its keys to --out; the next search takes them with --keys and
// goes on from where they end, with other weights if the next fight needs them.
//
// A death tape (--death) needs no beam: after --from the player holds one of a few sets of buttons until a
// life is lost and the street has started again at its checkpoint, then plays 30 frames more. Its keys
// before --from come from the tape or, with --keys, from another route (a clear, for a death deep in a
// street).
//
// Options of the search:
//   --from N         keep the recorded keys before frame N and search from there (default 1: all of it;
//                    with --keys, where those keys end)
//   --keys <file>    take the keys before --from from this route file instead of the tape
//   --until checkpoint=N
//                    stop when checkpoint N is held, and write the keys so far to --out
//   --width N        nodes kept at each step (default 16)
//   --hold N         frames a combination is held (default 4)
//   --lookahead N    frames played on with the same keys before a child is judged (default 0)
//   --max-frames N   give up at this frame (default: twice the tape)
//   --after-frame N  the frame after which a scripted transition stops the waves (finishSpawnSchedule);
//                    default the tape's own
//   --lives-lost N   lives the route may lose (default 0; clear-9 claims one)
//   --by-rank        keep the whole beam by rank; by default half of it is kept by rank and half by the
//                    fighters' stamina left, so that a fight that costs stamina before it pays is not
//                    dropped for waiting
//   --weight a=N     a weight of the ranking (lives, health, column, score, enemy, checkpoint, left,
//                    clearing); repeatable
//   --seed N         breaks ties (default 1)
//   --workers N      processes playing candidates (default 4)
//   --seconds N      stop after N seconds and keep the beam in --state <file>; the same command goes on
//   --out <file>     write the route found as JSON (keys, ending, schedule, events, draws)
//   --composed       compose the picture for every candidate (slow; see above)
//   --root <dir>     the built checkout to play (default: this one)
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const HERE = fileURLToPath(new URL('../..', import.meta.url));
const KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'Enter'];
/** The 18 sets of buttons that are an order: no direction, left or right; no height, up or down; attack or not. */
const HOLDS = [[], ['ArrowLeft'], ['ArrowRight']].flatMap((sideways) =>
  [[], ['ArrowUp'], ['ArrowDown']].flatMap((height) =>
    [[], ['Enter']].map((attack) => [...sideways, ...height, ...attack]),
  ),
);
/** What stands in the street without being a fighter: its "stamina" is not one to bring down. */
const THINGS = new Set([
  'banana',
  'granny-purse',
  'basketball',
  'speech-bubble',
  'invisible-shorty',
  'flying-heart',
  'invisible-projectile',
  'bomb',
]);
const DEFAULT_WEIGHTS = {
  lives: 3000,
  health: 60,
  column: 40,
  score: 0.2,
  // A fighter's stamina weighs more than the player's: a blow taken to land one is a good trade.
  enemy: 150,
  checkpoint: 2000,
  left: 200,
  clearing: 5000,
};
/** The suite keeps a tape running this many frames into the street that follows. */
const FRAMES_PAST_ARRIVAL = 8;
const STOP = Symbol('the play was stopped');

// The rule of the draws.

/** A value that depends only on n, for requests the recording does not reach. */
function valueOf(n) {
  let hash = Math.imul(n + 1, 0x9e3779b1) >>> 0;

  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x85ebca6b) >>> 0;
  hash ^= hash >>> 13;

  return hash >>> 0;
}

/** The draw request n (from 0) gets: the recorded tape's nth value, or a value by n, below the bound. */
export function drawOf(recorded, n, bound) {
  const entry = recorded[n];

  return (entry ? entry[2] : valueOf(n)) % bound;
}

// Keys.

/** Key edges [frame, key, pressed] as the routes hold them: for each key the frames at which it turns. */
export function keysOf(edges) {
  const keys = {};

  for (const key of KEYS) {
    const frames = [];
    let held = false;

    for (const [frame, code, pressed] of edges) {
      if (code === key) {
        assert.notEqual(pressed, held, key + ' turns twice the same way at frame ' + frame);
        held = pressed;
        frames.push(frame);
      }
    }

    if (frames.length > 0) {
      keys[key] = frames;
    }
  }

  return keys;
}

/** The edges a route's keys stand for (keyEdges in tests/replays/ending-routes.mjs). */
export function edgesOf(keys) {
  return Object.entries(keys)
    .flatMap(([key, frames]) => frames.map((frame, index) => [frame, key, index % 2 === 0]))
    .sort((a, b) => a[0] - b[0]);
}

/** The edges of a candidate: the recorded ones before the search, then one set of buttons for every step. */
function candidateEdges({ prefix, from, hold }, actions) {
  const edges = [...prefix];
  const held = new Set();

  for (const [, key, pressed] of prefix) {
    if (pressed) {
      held.add(key);
    } else {
      held.delete(key);
    }
  }

  actions.forEach((action, step) => {
    const frame = from + step * hold;

    for (const key of KEYS) {
      const wanted = HOLDS[action].includes(key);

      if (wanted !== held.has(key)) {
        edges.push([frame, key, wanted]);

        if (wanted) {
          held.add(key);
        } else {
          held.delete(key);
        }
      }
    }
  });

  // Played as the stored route will be: through its keys.
  return edgesOf(keysOf(edges));
}

// The game.

async function harnessOf(root) {
  const at = (path) => import(pathToFileURL(resolve(root, path)).href);
  const [{ replay }, { scenarios }, { byteOfCompletion }] = await Promise.all([
    at('tests/replays/controller.mjs'),
    at('tests/replays/scenarios.mjs'),
    at('tests/adapters/stage-completion.mjs'),
  ]);
  const blackBeltFollowup = resolve(root, 'tests/fixtures/karate-followup.json');
  const tapes = existsSync(blackBeltFollowup)
    ? [...scenarios, JSON.parse(readFileSync(blackBeltFollowup, 'utf8'))]
    : scenarios;

  return { root, replay, tapes, byteOfCompletion, at };
}

/** What the search and the reports read of a frame. */
function factsOf(frame, { session, playfield }, byteOfCompletion) {
  const { units, camera } = playfield;
  const player = session.active;

  return {
    frame,
    street: player.streetIndex + 1,
    checkpoint: player.checkpoint,
    stageNumber: player.stageNumber,
    lives: player.lives,
    score: player.score,
    stage: player.stage,
    clearLeft: player.stage === 'clearing' ? byteOfCompletion(player) : null,
    column: camera.worldColumn,
    finished: playfield.encounter.state.finished,
    health: units.player.health,
    // Everyone in the street, in the order they came in.
    units: units
      .present()
      .map(({ state: unit }) => [
        unit.role,
        unit.health,
        unit.x,
        unit.y,
        unit.facing,
        unit.shownPose?.image ?? null,
      ]),
  };
}

/**
 * Plays a tape from frame 0 with the given keys, feeding draws by the rule, and calls eachFrame after
 * every frame of play (return STOP to end there). Gives the draws it made as [frame, bound, value], and
 * as `broke` what stopped the play when the tape's keys no longer carry it (a game that ends early leaves
 * the street for the high scores, which no tape plays).
 * With composed: false the game skips drawing (the picture decides nothing; the last proof plays composed).
 */
async function play(
  harness,
  scenario,
  { edges, frames, afterFrame, recorded, strict, composed = false, tolerant = false },
  eachFrame,
) {
  const draws = [];
  let stubbed = composed;

  try {
    await harness.replay(
      {
        ...scenario,
        inputs: edges,
        frames,
        finishSpawnSchedule: afterFrame === undefined ? undefined : { afterFrame },
      },
      (frame, bound, where) => {
        const n = draws.length;
        let value;

        if (strict) {
          assert.ok(strict[n], where + ': unexpected random request ' + (n + 1));
          assert.deepEqual(
            [frame, bound],
            strict[n].slice(0, 2),
            where + ': random request ' + (n + 1),
          );
          value = strict[n][2];
        } else {
          value = drawOf(recorded, n, bound);
        }

        draws.push([frame, bound, value]);

        return value;
      },
      () => {},
      (frame, game, where) => {
        if (eachFrame(frame, game, where) === STOP) {
          throw STOP;
        }
      },
      undefined,
      (name, game) => {
        if (!stubbed) {
          stubbed = true;
          game.drawFrame = () => game.screen;
        }
      },
      { pictures: false },
    );
  } catch (error) {
    if (error !== STOP) {
      if (!tolerant || !(error instanceof assert.AssertionError)) {
        throw error;
      }

      draws.broke = String(error.message).split('\n')[0];
    }
  }

  return draws;
}

/**
 * Whether a tape plays the same with and without its picture composed: the same draws and the same facts
 * at every frame. The search relies on it (tests/tools/find-route.test.mjs).
 */
export async function sameWithoutPictures(root, id) {
  const harness = await harnessOf(root);
  const scenario = harness.tapes.find((tape) => tape.id === id);
  const recorded = recordedDraws(root)[id] ?? [];
  const runs = [];

  for (const composed of [true, false]) {
    const seen = [];
    const asked = await play(
      harness,
      scenario,
      {
        edges: scenario.inputs,
        frames: scenario.frames,
        afterFrame: scenario.finishSpawnSchedule?.afterFrame,
        recorded,
        composed,
      },
      (frame, game) => {
        seen.push(factsOf(frame, game, harness.byteOfCompletion));

        return undefined;
      },
    );

    runs.push(JSON.stringify([asked, seen]));
  }

  return runs[0] === runs[1];
}

/** The recorded draws of every tape: the working file, or the file as a revision holds it. */
function recordedDraws(root, revision) {
  const path = 'tests/replays/random.json';

  return JSON.parse(
    revision
      ? execFileSync('git', ['-C', root, 'show', revision + ':' + path], {
          encoding: 'utf8',
          maxBuffer: 1 << 28,
        })
      : readFileSync(resolve(root, path), 'utf8'),
  );
}

// The search.

/** The keys kept before the search, and the frame it starts at: the tape's, or a route file's (--keys). */
function prefixOf(scenario, options) {
  if (!options.keys) {
    const from = options.from ?? 1;

    return { from, prefix: scenario.inputs.filter(([frame]) => frame < from) };
  }

  const kept = JSON.parse(readFileSync(options.keys, 'utf8'));
  const from = options.from ?? kept.frame;

  assert.equal(
    kept.id.replace(/^[a-z]+-/, '').split('-')[0],
    scenario.id.replace(/^[a-z]+-/, '').split('-')[0],
    'the keys are of another street',
  );
  assert.ok(from, options.keys + ' does not say where its keys end: give --from');

  return { from, prefix: edgesOf(kept.keys).filter(([frame]) => frame < from) };
}

function rankOf(facts, weights) {
  const others = facts.units.filter(([kind]) => kind !== 'player');
  const fighters = others.filter(([kind]) => !THINGS.has(kind));
  const enemy = fighters.reduce((sum, [, health]) => sum + Math.max(health, 0), 0);
  let rank =
    weights.lives * facts.lives +
    weights.health * facts.health +
    weights.column * facts.column +
    weights.score * facts.score +
    weights.checkpoint * facts.checkpoint -
    weights.enemy * enemy;

  if (facts.finished) {
    rank -= weights.left * others.length;
  }

  if (facts.stage === 'clearing') {
    rank += weights.clearing - facts.clearLeft;
  }

  return { rank, enemy };
}

/** Plays one candidate to the end of its last step and says what became of it. */
async function judge(harness, scenario, search, actions) {
  const end = search.from + actions.length * search.hold;
  const edges = candidateEdges(search, actions);
  let at;
  let ahead;
  let arrival;
  let dead = false;

  await play(
    harness,
    scenario,
    {
      edges,
      frames: end + search.lookahead + 1,
      afterFrame: search.afterFrame,
      recorded: search.recorded,
      composed: search.composed,
      tolerant: true,
    },
    (frame, game) => {
      const player = game.session.active;
      const health = game.playfield.units.player.health;
      const lost = search.startLives - player.lives;

      if (player.streetIndex + 1 !== scenario.level) {
        arrival = frame;
        at ??= factsOf(frame, game, harness.byteOfCompletion);

        return STOP;
      }

      // A player without stamina is on the way down: no need to wait for the life to go.
      if (
        lost > search.livesLost ||
        (lost === search.livesLost && health <= 0 && frame > search.from)
      ) {
        dead = true;

        return STOP;
      }

      if (frame === end) {
        at = factsOf(frame, game, harness.byteOfCompletion);
        ahead = health;

        return search.lookahead > 0 ? undefined : STOP;
      }

      if (frame > end) {
        ahead = Math.min(ahead, health);

        return frame === end + search.lookahead ? STOP : undefined;
      }

      return undefined;
    },
  );

  // A play that broke lost its last life on the way.
  if (at === undefined) {
    return { dead: true };
  }

  const { rank, enemy } = rankOf(at, search.weights);
  const { frame, score, ...state } = at;

  return {
    arrival,
    facts: at,
    enemy,
    // A child that dies while the keys are held on is worth less than one that is merely hurt.
    rank: rank + (dead ? -search.weights.lives / 2 : search.weights.health * (ahead - at.health)),
    key: createHash('md5').update(JSON.stringify(state)).digest('base64'),
  };
}

function seededNoise(seed) {
  let state = (seed * 104729 + 7) >>> 0;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return state / 2 ** 32;
  };
}

/** Workers that judge candidates; with none, the candidates are judged here. */
function judges(count, data) {
  const workers = Array.from(
    { length: count },
    () => new Worker(new URL(import.meta.url), { workerData: { ...data, findRoute: true } }),
  );
  const waiting = new Map();
  let sent = 0;

  workers.forEach((worker) => {
    worker.on('message', ({ id, result, error }) => {
      const { resolve: done, reject } = waiting.get(id);

      waiting.delete(id);

      if (error) {
        reject(new Error(error));
      } else {
        done(result);
      }
    });
    worker.on('error', (error) => {
      for (const { reject } of waiting.values()) {
        reject(error);
      }
    });
  });

  return {
    judge(actions) {
      const id = sent++;

      return new Promise((done, reject) => {
        waiting.set(id, { resolve: done, reject });
        workers[id % workers.length].postMessage({ id, actions });
      });
    },
    async close() {
      await Promise.all(workers.map((worker) => worker.terminate()));
    },
  };
}

async function searchRoute(harness, scenario, options) {
  const recorded = recordedDraws(harness.root, options.drawsFrom)[scenario.id] ?? [];
  const { from, prefix } = prefixOf(scenario, options);
  let startLives;

  await play(harness, scenario, { edges: prefix, frames: from, recorded }, (frame, game) => {
    startLives = game.session.active.lives;

    return STOP;
  });

  const search = {
    from,
    prefix,
    hold: options.hold,
    lookahead: options.lookahead,
    afterFrame: options.afterFrame ?? scenario.finishSpawnSchedule?.afterFrame,
    livesLost: options.livesLost,
    weights: { ...DEFAULT_WEIGHTS, ...options.weights },
    composed: Boolean(options.composed),
    recorded,
    startLives,
  };
  const pool = judges(options.workers, { root: harness.root, id: scenario.id, search });
  const noise = seededNoise(options.seed);
  const started = Date.now();
  const maxFrames = options.maxFrames ?? scenario.frames * 2;
  let beam = [{ actions: [] }];
  let played = 0;

  if (options.state && existsSync(options.state)) {
    const kept = JSON.parse(readFileSync(options.state, 'utf8'));

    if (kept.id === scenario.id && kept.from === from && kept.hold === search.hold) {
      beam = kept.beam.map((actions) => ({ actions }));
      console.log(
        'going on from ' +
          options.state +
          ', frame ' +
          (from + beam[0].actions.length * search.hold),
      );
    }
  }

  try {
    for (;;) {
      const step = beam[0].actions.length;
      const end = from + (step + 1) * search.hold;

      if (end > maxFrames) {
        return { beam, search, reason: 'no route by frame ' + maxFrames };
      }

      // A child that keeps its parent's keys comes first, so that of equal states the plainest stays.
      const candidates = beam.flatMap(({ actions }) => {
        const last = actions.at(-1);
        const order = HOLDS.map((_, action) => action).sort(
          (a, b) => Number(b === last) - Number(a === last),
        );

        return order.map((action) => [...actions, action]);
      });
      const results = await Promise.all(candidates.map((actions) => pool.judge(actions)));

      played += candidates.length * end;

      const children = [];
      const seen = new Set();

      results.forEach((result, index) => {
        if (result.dead || seen.has(result.key)) {
          return;
        }

        seen.add(result.key);
        children.push({ ...result, actions: candidates[index], rank: result.rank + noise() });
      });

      const arrived = children.filter((child) => child.arrival !== undefined);

      if (arrived.length > 0) {
        arrived.sort((a, b) => a.arrival - b.arrival);

        return { route: arrived[0], search };
      }

      const there = children.filter(
        (child) => child.facts.checkpoint >= (options.until ?? Infinity),
      );

      if (there.length > 0) {
        there.sort((a, b) => b.rank - a.rank);

        return {
          beam: there,
          reason: 'holds checkpoint ' + options.until + ' at frame ' + end,
          search,
        };
      }

      if (children.length === 0) {
        return { beam, reason: 'every candidate lost a life by frame ' + end, search };
      }

      children.sort((a, b) => b.rank - a.rank);
      beam = children.slice(0, options.width);

      if (options.diverse) {
        const kept = Math.ceil(options.width / 2);
        const rest = children
          .slice(kept)
          .sort((a, b) => a.enemy - b.enemy || b.facts.health - a.facts.health);

        beam = [...children.slice(0, kept), ...rest.slice(0, options.width - kept)];
      }

      const seconds = (Date.now() - started) / 1000;

      if (step % options.logEvery === 0) {
        const { facts, rank } = beam[0];

        console.log(
          [
            'frame ' + facts.frame,
            'column ' + facts.column,
            'checkpoint ' + facts.checkpoint,
            'lives ' + facts.lives,
            'stamina ' + facts.health,
            'score ' + facts.score,
            facts.units.map(([kind, health, x]) => kind + ':' + health + '@' + x).join(' '),
            'rank ' + rank.toFixed(0),
            'kept ' + children.length,
            seconds.toFixed(0) + ' s',
            Math.round(played / seconds) + ' frames/s',
          ].join(', '),
        );
      }

      if (options.state) {
        writeFileSync(
          options.state,
          JSON.stringify({
            id: scenario.id,
            from,
            hold: search.hold,
            beam: beam.map(({ actions }) => actions),
          }),
        );
      }

      if (options.seconds && seconds > options.seconds) {
        return {
          beam,
          reason: 'out of time at frame ' + end + ' (the beam is in ' + options.state + ')',
          search,
        };
      }
    }
  } finally {
    await pool.close();
  }
}

// What a played tape did.

/** Plays a tape with its keys and lists what happened: checkpoints, lives, the street that follows. */
async function observe(
  harness,
  scenario,
  { edges, frames, afterFrame, recorded, strict, composed, tolerant, eachFrame },
) {
  const events = [];
  let before;
  let schedule;
  let ending;
  let last;

  const draws = await play(
    harness,
    scenario,
    { edges, frames, afterFrame, recorded, strict, composed, tolerant },
    (frame, game, where) => {
      const facts = factsOf(frame, game, harness.byteOfCompletion);

      eachFrame?.(frame, game, where);

      if (frame === afterFrame) {
        schedule = {
          afterFrame,
          worldColumn: facts.column,
          actors: facts.units
            .filter(([kind]) => kind !== 'player')
            .map(([kind, health]) => [kind, health]),
        };
      }

      if (before) {
        for (const name of ['street', 'checkpoint', 'lives']) {
          if (facts[name] !== before[name]) {
            events.push({
              frame,
              [name]: facts[name],
              was: before[name],
              column: facts.column,
              health: before.health,
            });
          }
        }

        if (facts.street !== before.street && !ending) {
          ending = { successor: facts.street, arrival: frame, display: facts.stageNumber };
        }
      }

      before = facts;
      last = facts;

      return undefined;
    },
  );

  return { draws, events, schedule, ending, last };
}

/**
 * A route played as the suite plays it: composed, with strict draws and the suite's ending checks. A
 * route that arrives in the next street runs eight frames into it; one that does not (a death tape) runs
 * its `frames`.
 */
async function proven(
  harness,
  scenario,
  { edges: all, afterFrame, recorded, arrival, frames: length },
) {
  const edges = arrival === undefined ? all : all.filter(([frame]) => frame < arrival);
  const frames = arrival === undefined ? length : arrival + FRAMES_PAST_ARRIVAL;
  const first = await observe(harness, scenario, { edges, frames, afterFrame, recorded });

  assert.equal(first.ending?.arrival, arrival, 'the route arrives where it was seen to arrive');

  const route = {
    ...scenario,
    ending: first.ending,
    frames,
    inputs: edges,
    ...(first.schedule ? { finishSpawnSchedule: first.schedule } : {}),
  };
  const suite = await harness.at('tests/replays/gameplay-suite.mjs');
  const second = await observe(harness, route, {
    edges,
    frames,
    afterFrame,
    strict: first.draws,
    composed: true,
    eachFrame(frame, game, where) {
      if (route.ending) {
        suite.checkEnding?.(route, frame, game, where);
      }
    },
  });

  assert.deepEqual(second.events, first.events, 'composed and uncomposed play agree');
  assert.equal(second.draws.length, first.draws.length, 'every draw is asked again');

  return {
    id: scenario.id,
    keys: keysOf(edges),
    ending: first.ending,
    frames,
    finishSpawnSchedule: first.schedule,
    events: first.events,
    draws: first.draws,
    checked: !route.ending
      ? 'composed and uncomposed play'
      : suite.checkEnding
        ? "the suite's ending checks"
        : 'arrival only (this checkout exports no checkEnding)',
  };
}

// The command line.

function optionsOf(argv) {
  const options = {
    tapes: [],
    width: 16,
    diverse: true,
    hold: 4,
    lookahead: 0,
    livesLost: 0,
    seed: 1,
    workers: 4,
    logEvery: 5,
    weights: {},
    root: HERE,
  };
  const numbers = {
    '--from': 'from',
    '--width': 'width',
    '--hold': 'hold',
    '--lookahead': 'lookahead',
    '--max-frames': 'maxFrames',
    '--after-frame': 'afterFrame',
    '--lives-lost': 'livesLost',
    '--seed': 'seed',
    '--workers': 'workers',
    '--seconds': 'seconds',
    '--log-every': 'logEvery',
  };
  const texts = {
    '--out': 'out',
    '--root': 'root',
    '--state': 'state',
    '--draws-from': 'drawsFrom',
    '--keys': 'keys',
    '--route': 'route',
  };
  const flags = {
    '--check': 'check',
    '--draws': 'draws',
    '--write': 'write',
    '--by-rank': 'byRank',
    '--composed': 'composed',
    '--death': 'death',
    '--apply': 'apply',
  };

  for (let index = 0; index < argv.length; index++) {
    const word = argv[index];

    if (word in numbers) {
      options[numbers[word]] = Number(argv[++index]);
      assert.ok(Number.isFinite(options[numbers[word]]), word + ' takes a number');
    } else if (word in texts) {
      options[texts[word]] = argv[++index];
    } else if (word in flags) {
      options[flags[word]] = true;
    } else if (word === '--until') {
      const [name, value] = argv[++index].split('=');

      assert.equal(name, 'checkpoint', '--until takes checkpoint=N');
      options.until = Number(value);
    } else if (word === '--weight') {
      const [name, value] = argv[++index].split('=');

      assert.ok(name in DEFAULT_WEIGHTS, 'no weight is called ' + name);
      options.weights[name] = Number(value);
    } else {
      assert.ok(!word.startsWith('--'), 'unknown option ' + word);
      options.tapes.push(word);
    }
  }

  options.root = resolve(options.root);
  options.diverse = !options.byRank;

  return options;
}

function chosen(harness, ids) {
  for (const id of ids) {
    assert.ok(
      harness.tapes.some((tape) => tape.id === id),
      'no tape is called ' + id,
    );
  }

  return harness.tapes.filter((tape) => ids.length === 0 || ids.includes(tape.id));
}

/** Every tape as it stands, under the rule of the draws: what happened, and what the suite says of it. */
async function check(harness, options) {
  const recorded = recordedDraws(harness.root, options.drawsFrom);
  const working = recordedDraws(harness.root);
  const suite = await harness.at('tests/replays/gameplay-suite.mjs');

  for (const scenario of chosen(harness, options.tapes)) {
    let failure;
    const { draws, events, last } = await observe(harness, scenario, {
      edges: scenario.inputs,
      frames: scenario.frames,
      afterFrame: scenario.finishSpawnSchedule?.afterFrame,
      recorded: recorded[scenario.id] ?? [],
      composed: true,
      tolerant: true,
      eachFrame(frame, game, where) {
        try {
          suite.checkFrame?.(scenario, frame, game, where);
        } catch (error) {
          failure ??= String(error.message).split('\n')[0];
        }
      },
    });
    const same = JSON.stringify(draws) === JSON.stringify(working[scenario.id] ?? []);

    console.log(
      [
        scenario.id,
        draws.broke
          ? 'BREAKS: ' + draws.broke
          : failure
            ? 'FAILS: ' + failure
            : suite.checkFrame
              ? 'does what the suite checks'
              : 'not checked',
        same
          ? 'draws as recorded'
          : 'draws moved (' +
            draws.length +
            ', recorded ' +
            (working[scenario.id]?.length ?? 0) +
            ')',
        last
          ? 'ends at frame ' +
            last.frame +
            ' on street ' +
            last.street +
            ' with ' +
            last.lives +
            ' lives'
          : 'never plays a frame',
        events.map((event) => JSON.stringify(event)).join(' '),
      ].join(' | '),
    );
  }
}

/** One draw to a line, as the file is kept. */
function drawsText(tapes) {
  const entries = Object.entries(tapes).map(([id, draws]) =>
    draws.length === 0
      ? '  ' + JSON.stringify(id) + ': []'
      : '  ' +
        JSON.stringify(id) +
        ': [\n' +
        draws.map((draw) => '    [' + draw.join(', ') + ']').join(',\n') +
        '\n  ]',
  );

  return '{\n' + entries.join(',\n') + '\n}\n';
}

/** The draws every tape asks for now, by the rule; --write keeps them. */
async function draws(harness, options) {
  const recorded = recordedDraws(harness.root, options.drawsFrom);
  const working = recordedDraws(harness.root);
  let moved = 0;
  let broken = 0;

  for (const scenario of chosen(harness, options.tapes)) {
    const asked = await play(
      harness,
      scenario,
      {
        edges: scenario.inputs,
        frames: scenario.frames,
        afterFrame: scenario.finishSpawnSchedule?.afterFrame,
        recorded: recorded[scenario.id] ?? [],
        composed: true,
        tolerant: true,
      },
      () => undefined,
    );
    const before = working[scenario.id] ?? [];

    if (asked.broke) {
      // Its keys no longer carry it to its last frame: it needs a route before it can have draws.
      broken++;
      console.log(scenario.id + ': not recorded, the play breaks (' + asked.broke + ')');
    } else if (JSON.stringify(asked) !== JSON.stringify(before)) {
      const first = asked.findIndex(
        (draw, n) => JSON.stringify(draw) !== JSON.stringify(before[n]),
      );

      moved++;
      console.log(
        scenario.id +
          ': ' +
          before.length +
          ' draws recorded, ' +
          asked.length +
          ' asked now, first difference at request ' +
          ((first < 0 ? asked.length : first) + 1),
      );
      working[scenario.id] = asked;
    }
  }

  console.log(moved + ' tapes ask differently, ' + broken + ' break');

  if (options.write && moved > 0) {
    writeFileSync(resolve(harness.root, 'tests/replays/random.json'), drawsText(working));
    console.log('tests/replays/random.json written');
  }
}

async function find(harness, options) {
  const [scenario] = chosen(harness, options.tapes);
  const started = Date.now();
  const found = await searchRoute(harness, scenario, options);
  const seconds = ((Date.now() - started) / 1000).toFixed(0);

  if (!found.route) {
    const best = found.beam[0];

    console.log(scenario.id + ': ' + found.reason + ' after ' + seconds + ' s');

    if (options.out && best.actions.length > 0) {
      const { search } = found;

      writeFileSync(
        options.out,
        JSON.stringify({
          id: scenario.id,
          unfinished: found.reason,
          frame: search.from + best.actions.length * search.hold,
          facts: best.facts,
          keys: keysOf(candidateEdges(search, best.actions)),
        }),
      );
    }

    process.exitCode = found.reason.startsWith('holds checkpoint') ? 0 : 1;

    return;
  }

  const { search } = found;

  if (options.state) {
    // The beam is spent: a later search of this tape starts anew.
    rmSync(options.state, { force: true });
  }

  report(
    scenario,
    options,
    await proven(harness, scenario, {
      edges: candidateEdges(search, found.route.actions),
      afterFrame: search.afterFrame,
      recorded: search.recorded,
      arrival: found.route.arrival,
    }),
    'a route in ' + seconds + ' s',
  );
}

function report(scenario, options, route, how) {
  console.log(scenario.id + ': ' + how + ', checked by ' + route.checked);
  console.log(JSON.stringify({ ...route, draws: route.draws.length + ' draws' }));

  if (options.out) {
    writeFileSync(options.out, JSON.stringify(route) + '\n');
  }

  if (options.apply) {
    applyRoute(options.root, route);
  }
}

/** A route file played and proven again (after a rebase, say), and written into the sources with --apply. */
async function prove(harness, options) {
  const [scenario] = chosen(harness, options.tapes);
  const kept = JSON.parse(readFileSync(options.route, 'utf8'));

  assert.equal(kept.id, scenario.id, 'the route is of another tape');
  assert.ok(!kept.unfinished, 'the route is unfinished: ' + kept.unfinished);

  report(
    scenario,
    options,
    await proven(harness, scenario, {
      edges: edgesOf(kept.keys),
      afterFrame: kept.finishSpawnSchedule?.afterFrame,
      recorded: recordedDraws(harness.root, options.drawsFrom)[scenario.id] ?? [],
      arrival: kept.ending?.arrival,
      frames: kept.frames,
    }),
    'the route of ' + options.route,
  );
}

// A death tape.

/** What the player holds while waiting to lose a life; the first that loses one is taken. */
const DEATH_HOLDS = [[], ['ArrowRight'], ['ArrowLeft'], ['ArrowDown'], ['ArrowRight', 'Enter']];
/** A death tape goes on this long after the street has started again. */
const FRAMES_PAST_RESTART = 30;

async function findDeath(harness, scenario, options) {
  const recorded = recordedDraws(harness.root, options.drawsFrom)[scenario.id] ?? [];
  const { from, prefix } = prefixOf(scenario, options);
  const maxFrames = options.maxFrames ?? scenario.frames * 2;

  for (const holds of DEATH_HOLDS) {
    const held = new Set();

    for (const [, key, pressed] of prefix) {
      if (pressed) {
        held.add(key);
      } else {
        held.delete(key);
      }
    }

    const edges = edgesOf(
      keysOf([
        ...prefix,
        ...KEYS.filter((key) => held.has(key) !== holds.includes(key)).map((key) => [
          from,
          key,
          holds.includes(key),
        ]),
      ]),
    );
    let lives;
    let stamina;
    let lostAt;
    let frames;

    await play(
      harness,
      scenario,
      { edges, frames: maxFrames, recorded, composed: options.composed, tolerant: true },
      (frame, game) => {
        const player = game.session.active;
        const { health, role } = game.playfield.units.player;

        lives ??= player.lives;
        stamina ??= health;

        if (lostAt === undefined && player.lives < lives) {
          lostAt = frame;
        }

        // The street has started again when the player stands in it with all his stamina.
        if (lostAt !== undefined && frame > lostAt && role !== undefined && health >= stamina) {
          frames = frame + FRAMES_PAST_RESTART;

          return STOP;
        }

        return undefined;
      },
    );

    console.log(
      (holds.join('+') || 'nothing held') +
        ': life lost at ' +
        lostAt +
        ', tape of ' +
        frames +
        ' frames',
    );

    if (frames !== undefined && lostAt >= from) {
      report(
        scenario,
        options,
        await proven(harness, scenario, { edges, recorded, frames }),
        'a lost life',
      );

      return;
    }
  }

  console.log(scenario.id + ': no life lost by frame ' + maxFrames);
  process.exitCode = 1;
}

// Writing a route into the sources.

/** The routes of tests/replays/ending-routes.mjs are objects in three lists; each list names its tapes its own way. */
const ROUTE_LISTS = { routes: 'ending-', openingClears: 'clear-', deathContinues: 'death-' };

/**
 * Puts a route's keys, ending, length and scripted transition in its entry of
 * tests/replays/ending-routes.mjs (run the formatter afterwards). The victory tape lives in scenarios.mjs
 * as a list of edges and is written by hand from the route file.
 */
function applyRoute(root, route) {
  const path = resolve(root, 'tests/replays/ending-routes.mjs');
  const lines = readFileSync(path, 'utf8').split('\n');
  let list;
  let start;
  let done = false;

  for (let index = 0; index < lines.length; index++) {
    const opened = /^const (\w+) = \[$/.exec(lines[index]);

    if (opened) {
      list = opened[1];
    }

    if (lines[index] === '  {') {
      start = index;
    }

    if (lines[index] !== '  },' || start === undefined || !(list in ROUTE_LISTS)) {
      continue;
    }

    const block = lines.slice(start, index + 1);
    const level = /^    level: (\d+),$/.exec(
      block.find((line) => line.startsWith('    level:')),
    )?.[1];
    const id = /^    id: '(.+)',$/.exec(
      block.find((line) => line.startsWith('    id:')) ?? '',
    )?.[1];

    if ((id ?? ROUTE_LISTS[list] + level) === route.id) {
      lines.splice(start, block.length, ...appliedTo(block, route));
      done = true;
      break;
    }

    start = undefined;
  }

  assert.ok(done, 'tests/replays/ending-routes.mjs has no entry for ' + route.id);
  writeFileSync(path, lines.join('\n'));
  console.log(route.id + ' written into tests/replays/ending-routes.mjs; format it');
}

/** An entry's lines with the route's values in the place of its own. */
function appliedTo(block, route) {
  const written = [];
  const fields = {
    keys: [
      '    keys: {',
      ...Object.entries(route.keys).map(
        ([key, frames]) => '      ' + key + ': [' + frames.join(', ') + '],',
      ),
      '    },',
    ],
    ending: route.ending
      ? [
          '    ending: { successor: ' +
            route.ending.successor +
            ', arrival: ' +
            route.ending.arrival +
            ', display: ' +
            route.ending.display +
            ' },',
        ]
      : undefined,
    frames: ['    frames: ' + route.frames + ','],
    finishSpawnSchedule: route.finishSpawnSchedule
      ? [
          '    finishSpawnSchedule: {',
          '      afterFrame: ' + route.finishSpawnSchedule.afterFrame + ',',
          '      worldColumn: ' + route.finishSpawnSchedule.worldColumn + ',',
          '      actors: ' +
            JSON.stringify(route.finishSpawnSchedule.actors).replaceAll('"', "'") +
            ',',
          '    },',
        ]
      : undefined,
  };
  let skipping = false;

  for (const line of block) {
    const name = /^    (\w+): /.exec(line)?.[1];

    if (skipping) {
      skipping = line !== '    },';
    } else if (name in fields && fields[name]) {
      written.push(...fields[name]);
      // A value that fills several lines ends with the line that closes it.
      skipping = line.endsWith('{');
    } else {
      written.push(line);
    }
  }

  return written;
}

if (!isMainThread && workerData?.findRoute) {
  const harness = await harnessOf(workerData.root);
  const scenario = harness.tapes.find((tape) => tape.id === workerData.id);

  parentPort.on('message', ({ id, actions }) => {
    judge(harness, scenario, workerData.search, actions).then(
      (result) => parentPort.postMessage({ id, result }),
      (error) => parentPort.postMessage({ id, error: String(error?.stack ?? error) }),
    );
  });
} else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const options = optionsOf(process.argv.slice(2));
  const harness = await harnessOf(options.root);

  if (options.check) {
    await check(harness, options);
  } else if (options.draws) {
    await draws(harness, options);
  } else {
    assert.equal(options.tapes.length, 1, 'name one tape');

    if (options.route) {
      await prove(harness, options);
    } else if (options.death) {
      await findDeath(harness, chosen(harness, options.tapes)[0], options);
    } else {
      await find(harness, options);
    }
  }
}
