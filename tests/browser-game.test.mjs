import { createCanvas } from '@napi-rs/canvas';
import { image } from '../dist/rendering/index.js';
import { maskOf } from './adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import embedded from '../dist/compiled-artwork.js';
import recordings from '../dist/compiled-sounds.js';
import { browserAudioSink } from '../dist/audio/browser-audio-sink.js';
import { readRecording } from '../dist/audio/recording.js';
import { browserGame } from '../dist/browser-game.js';
import { fightCloud, kick, punch, purseThrow, streetShake } from '../dist/sounds/index.js';
import { colorOf } from '../dist/rendering/color.js';

/** Native browser services are mocked at the boundary; the real game components are assembled. */
/** The level events of each oscillator's own gain, and of the gate behind the tune's voices. */
const levels = ({ oscillators }) => oscillators.map(({ target }) => target.gain.events);
const tuneGate = ({ oscillators }) => oscillators[0].target.target.gain.events;

function harness(t) {
  const installed = new Map();
  const install = (name, value) => {
    installed.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  };

  t.after(() => {
    for (const [name, previous] of installed) {
      if (previous) {
        Object.defineProperty(globalThis, name, previous);
      } else {
        delete globalThis[name];
      }
    }
  });
  const window = new EventTarget();
  const frames = [];
  const canvas = Object.assign(new EventTarget(), {
    width: 0,
    height: 0,
    focus() {},
    getContext: () => ({ putImageData: (frame) => frames.push(frame) }),
  });
  const elements = {
    canvas,
    start: Object.assign(new EventTarget(), { disabled: true, hidden: false }),
    status: { textContent: '' },
  };
  const contexts = [];
  const param = () => ({
    value: 0,
    events: [],
    setValueAtTime(value, time) {
      this.events.push([value, time]);
    },
    // A fade to a target counts as the new level: the tests follow the level the sink asked for.
    setTargetAtTime(value, time) {
      this.events.push([value, time]);
    },
    linearRampToValueAtTime(value, time) {
      this.events.push(['ramp', value, time]);
    },
    cancelScheduledValues(time) {
      this.events.push(['cancel', time]);
    },
    cancelAndHoldAtTime(time) {
      this.events.push(['hold', time]);
    },
  });
  const node = () => ({
    connect(target) {
      this.target = target;

      return target;
    },
    start(at) {
      this.started = true;
      this.startedAt = at;
    },
    stop(at) {
      this.stopAt = at;
      this.stopped = at === undefined;
    },
  });

  class Audio {
    currentTime = 2;
    sampleRate = 48000;
    sources = [];
    buffers = [];
    destination = {};
    gains = [];
    oscillators = [];
    constructor() {
      contexts.push(this);
    }

    createOscillator() {
      this.oscillator = {
        ...node(),
        frequency: param(),
        detune: param(),
        setPeriodicWave() {
          this.type = 'custom';
        },
      };

      this.oscillators.push(this.oscillator);

      return this.oscillator;
    }

    createGain() {
      const gain = { ...node(), gain: param() };

      this.gains.push(gain);

      return gain;
    }

    createBiquadFilter() {
      return { ...node(), frequency: param(), Q: param() };
    }

    createBuffer(channels, length, sampleRate) {
      const buffer = {
        sampleRate,
        duration: length / sampleRate,
        copyToChannel(samples) {
          this.samples = samples;
        },
      };

      this.buffers.push(buffer);

      return buffer;
    }

    createBufferSource() {
      const source = node();

      this.sources.push(source);

      return source;
    }

    createPeriodicWave() {
      return {};
    }

    createWaveShaper() {
      return node();
    }

    createDynamicsCompressor() {
      const bus = { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} };

      return { ...node(), ...bus };
    }

    async resume() {
      this.resumed = true;
    }

    async close() {
      this.closed = true;
    }
  }

  install('window', window);
  const textCanvas = createCanvas(1, 1);

  install(
    'document',
    Object.assign(new EventTarget(), { fonts: new Set(), createElement: () => textCanvas }),
  );
  install(
    'FontFace',
    class {
      async load() {
        return this;
      }
    },
  );
  install('AudioContext', Audio);
  install(
    'ImageData',
    class {
      constructor(data, width, height) {
        Object.assign(this, { data, width, height });
      }
    },
  );
  const requests = [];

  install('fetch', async (url) => {
    requests.push(url);

    throw Error('Bundled artwork must not make HTTP requests');
  });
  const intervals = new Set();

  t.mock.method(globalThis, 'setInterval', (callback) => {
    intervals.add(callback);

    return callback;
  });
  t.mock.method(globalThis, 'clearInterval', (callback) => {
    intervals.delete(callback);
  });
  const games = [];
  const browser = browserGame({ elements, onStart: (game) => games.push(game) });

  t.after(() => browser.dispose());

  return { browser, games, elements, window, frames, contexts, requests, intervals };
}

test('the browser factory validates its controls and startup options before attaching listeners', (t) => {
  const { elements } = harness(t);
  const added = t.mock.method(elements.start, 'addEventListener');

  assert.throws(() => browserGame(null), TypeError);
  assert.throws(() => browserGame({ elements: null }), TypeError);
  assert.throws(() => browserGame({ elements: { ...elements, canvas: {} } }), /canvas/);
  assert.throws(() => browserGame({ elements: { ...elements, start: {} } }), /start/);
  assert.throws(() => browserGame({ elements: { ...elements, status: null } }), /status/);
  assert.throws(() => browserGame({ elements, streets: [] }), RangeError);
  assert.throws(() => browserGame({ elements, onStart: 1 }), /onStart/);
  assert.throws(() => browserGame({ elements, play: true }), /play/);
  assert.equal(added.mock.callCount(), 0);
});

test('detached page methods share one session and cannot restart after disposal', async (t) => {
  const { browser, games, elements } = harness(t);
  const { initialize, start, dispose } = browser;
  const resume = pauseOpening(t, browser);

  await assert.rejects(initialize({}), /sprites/);
  assert.equal(elements.start.disabled, true);
  await initialize();
  const running = start();

  await start();
  await new Promise(setImmediate);
  assert.equal(games.length, 1);
  assert.equal(games[0].clock, browser);
  await dispose();
  resume();
  await running;
  await start();
  assert.equal(games.length, 1);
});

test('one browser owner loads artwork, reuses pixels and shows the picture', async (t) => {
  const h = harness(t);

  await h.browser.initialize();
  assert.equal(h.requests.length, 0);
  assert.equal(h.elements.start.disabled, false);
  const black = colorOf(0x000000);
  const white = colorOf(0xffffff);
  const picture = image({
    width: 320,
    height: 200,
    pixels: new Uint32Array(320 * 200).fill(black),
  });

  picture.pixels.set([black, white]);
  h.browser.renderer.render(picture);
  const first = h.frames[0];

  assert.deepEqual([...first.data.slice(0, 8)], [0, 0, 0, 255, 255, 255, 255, 255]);
  picture.pixels[0] = white;
  h.browser.renderer.render(picture);
  assert.equal(h.frames[1], first);
  assert.deepEqual([...first.data.slice(0, 4)], [255, 255, 255, 255]);
  h.browser.renderer.render(image({ width: 640, height: 200, pixels: new Uint32Array(640 * 200) }));
  assert.equal(h.elements.canvas.width, 640);
  assert.notEqual(h.frames[2], first);
});

test('a cached frame cannot be rendered after its pixels have been transferred', (t) => {
  const { browser, frames } = harness(t);
  const picture = image({ width: 1, height: 1, pixels: new Uint32Array(1) });

  browser.renderer.render(picture);
  structuredClone(picture.pixels, { transfer: [picture.pixels.buffer] });
  assert.throws(() => browser.renderer.render(picture), /lost its pixel buffer/);
  assert.equal(frames.length, 1);
});

test('the canvas follows both dimensions and the source when pictures have the same pixel count', (t) => {
  const { browser, elements, frames } = harness(t);
  const pixels = new Uint32Array(6).fill(colorOf(0xff0000));

  browser.renderer.render(image({ width: 3, height: 2, pixels }));
  browser.renderer.render(image({ width: 2, height: 3, pixels }));
  assert.equal(elements.canvas.width, 2);
  assert.equal(elements.canvas.height, 3);
  assert.deepEqual(
    frames.map(({ width, height }) => [width, height]),
    [
      [3, 2],
      [2, 3],
    ],
  );
  assert.equal(frames[1].data.buffer, pixels.buffer);

  const other = new Uint32Array(6).fill(colorOf(0x00ff00));

  browser.renderer.render(image({ width: 2, height: 3, pixels: other }));
  assert.equal(frames[2].data.buffer, other.buffer);
  assert.deepEqual([...frames[2].data.subarray(0, 4)], [0, 255, 0, 255]);
});

test('browser timing retries an early wake and lets the page in on an elapsed deadline or a zero delay', async (t) => {
  const { browser } = harness(t);
  const deadline = 43.25;
  const delays = [];
  let now = 0;

  t.mock.method(performance, 'now', () => now);
  t.mock.method(globalThis, 'setTimeout', (resume, milliseconds) => {
    delays.push(milliseconds);
    now += delays.length === 1 ? milliseconds - 0.5 : milliseconds;
    resume();
  });

  assert.equal(await browser.waitUntil(deadline), deadline + 0.5);
  assert.deepEqual(delays, [deadline, 1]);
  now = 1000;
  assert.equal(await browser.waitUntil(deadline), 1000);
  assert.deepEqual(delays, [deadline, 1, 0], 'a late turn yields once');
  await browser.waitMilliseconds(0);
  assert.deepEqual(delays, [deadline, 1, 0, 0]);
});

test('browser timing rejects invalid deadlines and non-finite waits', async (t) => {
  const { browser } = harness(t);

  await assert.rejects(browser.waitUntil(-1), RangeError);
  await assert.rejects(browser.waitUntil(Infinity), RangeError);
  await assert.rejects(browser.waitUntil(0, false), TypeError);
  assert.throws(() => browser.waitMilliseconds(NaN), RangeError);
  assert.throws(() => browser.waitMilliseconds('1'), TypeError);
});

// Let the real loop reach its menu and pause at the first clock wait.
function pauseOpening(t, browser) {
  let resume;

  t.mock.method(
    browser,
    'waitUntil',
    (deadline) =>
      new Promise((resolve) => {
        resume = () => resolve(deadline);
      }),
  );

  return () => resume();
}

test('sessions own input, native audio and timers, then release everything before restart', async (t) => {
  const h = harness(t);
  const resume = pauseOpening(t, h.browser);
  const started = new Set();
  let now = 1234;

  t.mock.method(performance, 'now', () => now);

  await h.browser.initialize(embedded);

  for (let restart = 0; restart < 2; restart++) {
    const session = h.browser.start();

    await new Promise(setImmediate);
    const active = h.games.at(-1);

    assert.ok(active);
    assert.equal(active.clock, h.browser);
    assert.equal(active.clock.readMilliseconds(), 0);
    now += 1000;
    assert.equal(active.clock.readMilliseconds(), 1000);
    started.add(active);
    assert.equal(h.intervals.size, 1);
    const audio = h.contexts.at(-1);

    h.browser.speaker.playTones([440]);
    assert.deepEqual(audio.oscillator.frequency.events.at(-1), [440, 2]);
    h.browser.speaker.silence();
    assert.deepEqual(tuneGate(audio).at(-1), [0, 2]);
    h.browser.speaker.playNoise(streetShake);
    const first = audio.sources.at(-1);

    assert.ok(Math.abs(first.buffer.duration - 0.08) < 1e-3);
    h.browser.speaker.playTones([220]);
    assert.deepEqual(tuneGate(audio).at(-1), [1, 2], 'the tune carries on under the impact');
    h.browser.speaker.playNoise(streetShake);
    assert.equal(first.stopAt, undefined, 'an earlier burst rings on beside the next');
    const down = Object.assign(new Event('keydown', { cancelable: true }), {
      code: 'ArrowLeft',
      key: 'ArrowLeft',
      ctrlKey: false,
      altKey: false,
    });

    h.elements.canvas.dispatchEvent(down);
    assert.equal(down.defaultPrevented, true);
    assert.equal(active.keyboard.heldButtons().has('left'), true);
    h.window.dispatchEvent(new Event('blur'));
    assert.equal(active.keyboard.heldButtons().has('left'), false);
    assert.equal(active.pollKey(), 'ArrowLeft');
    active.stop();
    resume();
    await session;
    assert.equal(audio.closed, true);
    assert.equal(audio.oscillators.at(-1).stopped, true);
    assert.equal(h.intervals.size, 0);
    assert.equal(h.elements.start.disabled, false);
    assert.equal(h.elements.start.hidden, false);
  }

  assert.equal(started.size, 2);
  await h.browser.dispose();
  assert.equal(await h.browser.start(), undefined);
});

test('Control attacks with the arrows while Control shortcuts stay with the browser', async (t) => {
  const h = harness(t);
  const resume = pauseOpening(t, h.browser);

  await h.browser.initialize(embedded);
  const session = h.browser.start();

  await new Promise(setImmediate);
  const active = h.games.at(-1);
  const press = (code, key, ctrlKey = true, extra = {}) => {
    const event = Object.assign(new Event('keydown', { cancelable: true }), {
      code,
      key,
      ctrlKey,
      metaKey: false,
      ...extra,
    });

    h.elements.canvas.dispatchEvent(event);

    return event;
  };

  const held = () => [...active.keyboard.heldButtons()].sort();

  assert.equal(press('ControlLeft', 'Control').defaultPrevented, false);
  assert.equal(press('ArrowRight', 'ArrowRight').defaultPrevented, true);
  assert.deepEqual(held(), ['attack', 'right']);
  h.window.dispatchEvent(
    Object.assign(new Event('keyup'), { code: 'ControlLeft', key: 'Control' }),
  );
  assert.deepEqual(held(), ['right'], 'letting go of Control ends the attack');

  press('ControlRight', 'Control');
  assert.equal(press('KeyR', 'r').defaultPrevented, false);
  assert.deepEqual(held(), [], 'a shortcut releases the buttons');
  h.window.dispatchEvent(
    Object.assign(new Event('keyup'), { code: 'ControlRight', key: 'Control' }),
  );
  assert.equal(active.pollKey(), 'ControlLeft', 'only the Control let go on its own was a press');
  press('ControlRight', 'Control');
  h.window.dispatchEvent(new Event('blur'));
  assert.deepEqual(held(), []);
  press('ControlLeft', 'Control', true, { metaKey: true });
  assert.deepEqual(held(), [], 'Command combinations are not the game');

  active.stop();
  resume();
  await session;
});

test('without a button the game starts silent, a gesture unlocks sound and every ending returns to the menu', async (t) => {
  const h = harness(t);
  const games = [];
  const { canvas, status } = h.elements;
  const page = browserGame({ elements: { canvas, status }, onStart: (game) => games.push(game) });

  t.after(() => page.dispose());
  const resume = pauseOpening(t, page);

  await page.initialize(embedded);
  const running = page.start();

  await new Promise(setImmediate);
  assert.equal(games.length, 1);
  assert.equal(h.contexts.length, 0, 'no audio before a gesture');

  h.window.dispatchEvent(new Event('keydown'));
  h.window.dispatchEvent(new Event('pointerup'));
  assert.equal(h.contexts.length, 1);

  games[0].stop();
  resume();
  await new Promise((resolve) => {
    setTimeout(resolve, 5);
  });
  assert.equal(games.length, 2, 'the next game opens by itself');
  assert.equal(h.contexts[0].closed, undefined, 'the unlocked sound carries over');
  assert.equal(h.intervals.size, 1);
  assert.equal(status.textContent, '');

  await page.dispose();
  resume();
  await running;
  assert.equal(games.length, 2);
  assert.equal(h.contexts[0].closed, true);
  assert.equal(h.intervals.size, 0);
});

test('without a button a failed game reports it and does not reopen', async (t) => {
  const h = harness(t);
  const { canvas, status } = h.elements;
  const page = browserGame({ elements: { canvas, status } });
  const render = t.mock.method(page.renderer, 'render', () => {
    throw Error('Failed to render a frame');
  });

  t.after(() => page.dispose());
  t.mock.method(console, 'error', () => {});
  await page.initialize(embedded);
  await page.start();
  assert.equal(render.mock.callCount(), 1);
  assert.match(status.textContent, /stopped unexpectedly\. Reload/);
});

test('a font failure leaves Play disabled and explains why', async (t) => {
  const h = harness(t);

  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis.FontFace.prototype, 'load', async () => {
    throw Error('Bad font');
  });
  await h.browser.initialize();
  assert.equal(h.elements.start.disabled, true);
  assert.match(h.elements.status.textContent, /font/);
});

test('a font that finishes loading after pagehide cannot enable Play', async (t) => {
  const { browser, elements, window, games } = harness(t);
  const loading = browser.initialize();

  window.dispatchEvent(new Event('pagehide'));
  await loading;
  await browser.start();

  assert.equal(globalThis.document.fonts.size, 0);
  assert.equal(elements.start.disabled, true);
  assert.equal(games.length, 0);
});

test('disposed pages cannot start a session', async (t) => {
  const h = harness(t);
  const start = Object.assign(new EventTarget(), { disabled: true });
  const disposed = browserGame({ elements: { ...h.elements, start } });

  await disposed.dispose();
  await disposed.initialize(embedded);
  assert.equal(start.disabled, true);
});

test('the impact takes its 75 draws from the shared chance and always sounds the same', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playNoise } = browser.speaker;

  await activate();
  const [audio] = contexts;
  const draws = t.mock.method(Math, 'random', () => 0.3);

  playNoise(streetShake);
  playNoise(streetShake);
  const [first, second] = audio.sources;

  assert.equal(draws.mock.callCount(), 2 * 75, 'preserve the next random draw for gameplay');
  assert.equal(first.buffer, second.buffer);
  assert.ok(Math.abs(first.buffer.duration - streetShake.milliseconds / 1000) < 1e-3);
});

test('every recording is read when the sound opens, once, and a cue then sounds at once', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, play } = browser.speaker;

  // Before the first gesture there is no sound, and nothing asked for then is played later.
  play(punch);
  await activate();
  const [context] = contexts;

  assert.equal(context.buffers.length, Object.keys(recordings).length);
  assert.deepEqual(context.sources, []);
  play(punch);
  play(punch);
  play(fightCloud);
  const [first, second, held] = context.sources;

  assert.ok(first.startedAt === undefined && first.started, 'without a wait');
  assert.equal(first.buffer, second.buffer);
  assert.equal(first.loop, false);
  assert.equal(held.loop, true);
  assert.equal(
    context.buffers.length,
    Object.keys(recordings).length,
    'nothing is made in a fight',
  );
  assert.deepEqual(first.buffer.samples, readRecording(recordings.punch));
});

test('a recording that is missing or damaged is reported once and costs only its own cue', async (t) => {
  const { contexts } = harness(t);
  const warn = t.mock.method(console, 'warn', () => {});
  const { activate, play, playNoise, playTones, close } = browserAudioSink({
    kick: recordings.kick,
    punch: 'UklGRg==',
  });

  await activate();
  const sounds = () => contexts[0].sources.length;

  for (const cue of [punch, purseThrow, punch, purseThrow]) {
    play(cue);
  }

  playNoise(streetShake);
  assert.equal(sounds(), 0);
  assert.deepEqual(
    warn.mock.calls.map(({ arguments: [message] }) => message),
    ['punch', 'purse-throw', 'street-shake'].map((name) => `The sound ${name} is unavailable`),
  );
  play(kick);
  assert.equal(sounds(), 1);
  playTones([440]);
  assert.equal(contexts[0].oscillators.length, 1, 'the music plays');
  await close();
});

test('a cue can bring its own samples, worked out once', async (t) => {
  const { contexts } = harness(t);
  const { activate, play, close } = browserAudioSink();
  const samples = t.mock.fn(() => new Float32Array(480).fill(0.5));
  const thud = { name: 'thud', priority: 2, duckDb: 4, samples };

  await activate();
  play(thud);
  play(thud);
  assert.equal(samples.mock.callCount(), 1);
  assert.equal(contexts[0].sources.length, 2);
  await close();
});

test('strikes past the most at once end the oldest with a fade, and a loop has one voice', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, play, stop, stopAll } = browser.speaker;
  const ended = () => contexts[0].sources.filter(({ stopAt }) => stopAt !== undefined).length;

  await activate();

  for (let strike = 0; strike < 48; strike++) {
    play(punch);
  }

  assert.equal(ended(), 0);
  play(kick);
  assert.equal(ended(), 1);
  const [oldest] = contexts[0].sources;

  assert.deepEqual(oldest.target.gain.events, [[0, 2]]);
  assert.ok(oldest.stopAt > 2.02, 'after its fade');

  play(fightCloud);
  play(fightCloud);
  assert.equal(ended(), 4, 'two made room and the first turn of the loop gave way');
  stop(kick);
  assert.equal(ended(), 5);
  stopAll();
  assert.equal(ended(), contexts[0].sources.length);
});

test('a locked sink draws the same random numbers as a playing one', (t) => {
  const { browser, contexts } = harness(t);
  const draws = t.mock.method(Math, 'random', () => 0.5);

  browser.speaker.playNoise(streetShake);
  assert.equal(draws.mock.callCount(), streetShake.pulses);
  assert.equal(contexts.length, 0);
});

test('invalid frequencies and noise leave the active browser mix untouched', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, play, playTones, playNoise, close } = browser.speaker;

  await activate();
  playTones([220]);
  assert.throws(() => playTones([440, NaN]), RangeError);
  assert.throws(() => playNoise({ ...streetShake, pulses: -1 }), RangeError);
  assert.throws(() => play({ ...punch, duckDb: NaN }), RangeError);
  const { oscillators } = contexts[0];

  assert.equal(oscillators.length, 1);
  assert.deepEqual(oscillators[0].frequency.events, [[220, 2]]);
  await close();
});

test('the sink shares volume across sounding parts, reuses their oscillators and stops them all', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;

  await activate();
  const { oscillators } = contexts[0];
  const volumes = () => levels(contexts[0]).map((events) => events.at(-1)[0]);

  playTones([0, 220, 330, 440]);
  const [, second, , fourth] = volumes();

  assert.deepEqual(
    oscillators.slice(1).map(({ frequency }) => frequency.events.at(-1)),
    [
      [220, 2],
      [330, 2],
      [440, 2],
    ],
  );
  playTones([0, 222, 0, 0]);
  assert.equal(oscillators.length, 4);
  assert.deepEqual(oscillators[1].frequency.events.at(-1), [222, 2]);
  const alone = volumes();

  assert.ok(Math.abs(alone[1] - second * 3) < 1e-9, 'one part alone has the level of three');
  assert.deepEqual([alone[2], alone[3]], [0, 0]);
  assert.ok(fourth > 0);
  await close();
  assert.ok(oscillators.every(({ stopped }) => stopped));
});

test('a sound turns down what ranks under it, never to silence, and lets it swell back', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, play, stop, close } = browser.speaker;

  await activate();
  const [context] = contexts;
  const music = context.gains[1].gain.events;
  /** The levels sent to a gain since its schedule was last cancelled, with their times. */
  const course = (events) =>
    events.slice(events.findLastIndex(([value]) => value === 'cancel') + 1);
  const long = 10 ** (-8 / 20);
  const short = 10 ** (-4.5 / 20);

  playTones([220, 330, 440]);
  play(purseThrow);
  const [[held, , whistled], [swollen, whistleOver]] = course(music);

  assert.deepEqual([held, whistled, swollen], [long, undefined, 1]);
  assert.ok(whistleOver > 3 && whistleOver < 3.7, 'held down for as long as the whistle is loud');
  // A strike plays into its own gain, then the road of the cue's rank.
  const lower = context.sources[0].target.target.gain.events;

  play(punch);
  const [[down, at], [up, later]] = course(lower);

  assert.deepEqual([down, at, up], [short, 2, 1], 'the whistle is turned down under the blow');
  assert.ok(later > 2 && later < 2.2, 'and is back as soon as the blow has rung');
  assert.equal(course(music)[0][0], long, 'the music takes the deeper of the two');

  stop(purseThrow);
  assert.deepEqual(course(music), [
    [short, 2],
    [1, later],
  ]);

  // A held loop holds the mix down until it is stopped.
  play(fightCloud);
  assert.equal(course(music).at(-1)[0], long);
  stop(fightCloud);
  assert.equal(course(music).at(-1)[0], 1);

  assert.ok(
    context.gains
      .flatMap(({ gain }) => gain.events)
      .every(([value]) => value === 'cancel' || value === 'ramp' || value >= 0),
  );
  assert.ok(
    music.every(([value]) => value === 'cancel' || value >= long),
    'never silenced',
  );
  await close();
});

test('the music gives its parts pulse or square waves and lets the melody lead', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;

  await activate();
  playTones([220, 330, 440]);
  const { oscillators } = contexts[0];

  assert.deepEqual(
    oscillators.map(({ type }) => type),
    ['custom', 'square', 'custom'],
  );
  const [thin, full, lead] = levels(contexts[0]).map(
    (events) => events.filter(([first]) => typeof first === 'number').at(-1)[0] * 3,
  );

  assert.ok(lead > thin && thin > full, 'the melody leads and the bass sits lowest');
  assert.ok(Math.abs(thin / 0.65 - 1.5) < 1e-9, 'the narrow pulse is lifted');
  await close();
});

test('the accompaniment plucks each note once and sinks while it sounds', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;

  await activate();
  const [context] = contexts;

  playTones([220, 330]);
  const [pluck, held] = levels(context);
  const first = pluck.length;

  assert.equal(pluck.at(-1)[0], 'ramp');
  const start = pluck.filter(([kind]) => typeof kind === 'number').at(-1)[0];

  assert.ok(Math.abs(pluck.at(-1)[1] - start * 0.45) < 1e-9, 'sinks to 45% of its start');
  assert.equal(
    held.some(([kind]) => kind === 'ramp'),
    false,
    'the bass is not plucked',
  );
  context.currentTime = 2.03;
  playTones([221, 331]);
  assert.equal(pluck.length, first, 'a sounding note is not struck again');
  playTones([0, 331]);
  // The pluck is still sinking: it is held where it is, not cancelled back to its start, which clicks.
  assert.ok(pluck.slice(first).some(([kind]) => kind === 'hold'));
  assert.equal(
    pluck.slice(first).some(([kind]) => kind === 'cancel'),
    false,
  );
  context.currentTime = 2.06;
  playTones([220, 331]);
  assert.ok(pluck.length > first, 'a note after a rest is a new pluck');
  await close();
});

test('a tick of the tune sounds a fixed moment after it was due, however late the page wakes', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, silence, close } = browser.speaker;
  const TICK = 67;

  await activate();
  const [context] = contexts;
  /** The page wakes this late for a tick. The clock of the page began 5 s before that of the sound. */
  const play = (index, late, sound = playTones) => {
    const due = 7000 + index * TICK;

    context.currentTime = (due + late) / 1000 - 5;
    sound(...(sound === playTones ? [[220 + index], [true]] : []), { due, now: due + late });
  };

  const last = () => context.oscillator.frequency.events.at(-1)[1];

  for (const [index, late] of [0, 40, 3, 95, 8, 20, 0].entries()) {
    play(index, late);
    assert.ok(Math.abs(last() - (2.1 + (index * TICK) / 1000)) < 1e-9, `${late} ms late`);
  }

  // A rest waits for its beat too, so it does not cut the note in front of it short.
  play(7, 30, silence);
  const [level, rest] = tuneGate(context).at(-1);

  assert.equal(level, 0);
  assert.ok(Math.abs(rest - 2.1 - 0.469) < 1e-9);

  // Too late to keep the beat: at once. A mute is always at once, and takes back what is written ahead.
  play(8, 180);
  assert.equal(last(), context.currentTime);
  play(20, 0);
  silence();
  assert.deepEqual(tuneGate(context).slice(-2), [
    ['cancel', context.currentTime],
    [0, context.currentTime],
  ]);
  await close();
});

test('an audio clock that reads behind after a stall does not move the tune', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;
  const TICK = 67;

  await activate();
  const [context] = contexts;
  const play = (index, now, behind = 0) => {
    context.currentTime = (now - behind) / 1000 - 5;
    playTones([220 + index], [true], { due: 7000 + index * TICK, now });

    return context.oscillator.frequency.events.at(-1)[1] - (2.1 + (index * TICK) / 1000);
  };

  for (let index = 0; index < 5; index++) {
    play(index, 7000 + index * TICK);
  }

  // Held up for four beats, the page then finds the audio clock still 200 ms behind.
  for (let index = 5; index < 9; index++) {
    play(index, 7000 + 8 * TICK, 200);
  }

  for (let index = 9; index < 40; index++) {
    assert.ok(Math.abs(play(index, 7000 + index * TICK)) < 0.002, `beat ${index}`);
  }

  await close();
});

test('without cancelAndHoldAtTime a pluck is held at the level it will have sunk to', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;

  await activate();
  const [context] = contexts;
  const [pluck] = levels(context);
  const { gain } = context.oscillators[0].target;

  delete gain.cancelAndHoldAtTime;
  playTones([220]);
  const start = pluck.filter(([kind]) => typeof kind === 'number').at(-1)[0];
  const [, floor, end] = pluck.at(-1);

  context.currentTime = 2 + (end - 2 + 0.0035) / 2;
  playTones([0]);
  const [kind, held, at] = pluck[pluck.findIndex(([event]) => event === 'cancel') + 1];

  assert.equal(kind, 'ramp', 'it sinks until then');
  assert.equal(at, context.currentTime);
  assert.ok(Math.abs(held - (start + floor) / 2) < 1e-9, 'halfway down');
  await close();
});

test('audio sink methods work independently of their receiver and activating again resumes the context', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, close, playTones, silence } = browser.speaker;

  await activate();
  contexts[0].resumed = false;
  await activate();
  assert.equal(contexts.length, 1);
  assert.equal(contexts[0].resumed, true);
  playTones([440]);
  silence();
  // A mute first takes back whatever of the tune is written ahead.
  assert.deepEqual(tuneGate(contexts[0]), [
    [1, 2],
    ['cancel', 2],
    [0, 2],
  ]);
  await close();
  assert.equal(contexts[0].closed, true);
});

test('a failed node setup releases its context and leaves silent playback available', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, playNoise, silence } = browser.speaker;

  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis.AudioContext.prototype, 'createGain', () => {
    throw Error('Gain unavailable');
  });
  await activate();
  assert.equal(contexts[0].closed, true);
  playTones([440]);
  playNoise(streetShake);
  silence();
  assert.equal(contexts[0].oscillators.length, 0);
});

test('unavailable audio and cleanup errors still leave the game restartable', async (t) => {
  const h = harness(t);
  const warnings = t.mock.method(console, 'warn', () => {});

  t.mock.method(globalThis.AudioContext.prototype, 'resume', async () => {
    throw Error('Audio unavailable');
  });
  t.mock.method(globalThis.AudioContext.prototype, 'close', async () => {
    throw Error('Audio already closed');
  });
  // The menu is drawn after a wait. Stop at the first wait that finds it on the screen.
  const waitUntil = h.browser.waitUntil.bind(h.browser);

  t.mock.method(h.browser, 'waitUntil', async (deadline) => {
    if (h.frames.length === 0) {
      return waitUntil(deadline);
    }

    h.games.at(-1).stop();

    return deadline;
  });

  await h.browser.initialize(embedded);
  await h.browser.start();
  assert.equal(h.frames.length, 1, 'the menu can run silently');
  assert.equal(h.contexts[0].oscillator.stopped, true);
  assert.equal(warnings.mock.callCount(), 2);
  assert.equal(h.intervals.size, 0);
  assert.equal(h.elements.start.disabled, false);
});

test('disposing an active session stops its controller and removes input listeners', async (t) => {
  const h = harness(t);
  const resume = pauseOpening(t, h.browser);

  await h.browser.initialize(embedded);
  assert.equal(globalThis.document.fonts.size, 1);
  const session = h.browser.start();

  await new Promise(setImmediate);
  const active = h.games.at(-1);
  const stop = t.mock.method(active, 'stop');
  const input = t.mock.method(active.keyboard, 'press');

  await h.browser.dispose();
  assert.equal(globalThis.document.fonts.size, 0);
  assert.equal(stop.mock.callCount(), 1);
  assert.equal(h.contexts[0].closed, true);
  assert.equal(h.intervals.size, 0);
  const key = Object.assign(new Event('keydown', { cancelable: true }), {
    code: 'ArrowLeft',
    key: 'ArrowLeft',
    ctrlKey: false,
    altKey: false,
  });

  h.elements.canvas.dispatchEvent(key);
  assert.equal(input.mock.callCount(), 0);
  resume();
  await session;
  assert.equal(h.elements.start.disabled, true, 'completion cannot resurrect a disposed page');
});

// The harness uses separate EventTargets. Dispatch at the canvas for keydown and
// at the window for keyup, where a browser delivers it even when its target changes.
function sendKey(host, type, code, key, options = {}) {
  const event = Object.assign(new Event(type, { cancelable: true }), {
    code,
    key,
    ctrlKey: false,
    metaKey: false,
    ...options,
  });
  const target = type === 'keydown' ? host.elements.canvas : host.window;

  target.dispatchEvent(event);

  return event.defaultPrevented;
}

test('leaving the window, hiding the tab or the page asking asks for a pause, coming back does not', async (t) => {
  const h = harness(t);
  const resume = pauseOpening(t, h.browser);

  await h.browser.initialize(embedded);
  const session = h.browser.start();

  await new Promise(setImmediate);
  const game = h.games.at(-1);

  game.startSession(game.newGame());

  for (const [leave, due] of [
    [() => h.window.dispatchEvent(new Event('blur')), true],
    [() => showPage(true), true],
    [() => showPage(false), false],
    [() => h.browser.pause(), true],
    [() => h.elements.canvas.dispatchEvent(new Event('blur')), false],
  ]) {
    sendKey(h, 'keydown', 'ArrowUp', 'ArrowUp');
    leave();
    assert.equal(game.keyboard.heldButtons().size, 0);
    assert.equal(game.pauseDue(), due);
    assert.equal(game.pauseDue(), false, 'one departure asks once');
  }

  game.stop();
  resume();
  await session;

  function showPage(hidden) {
    globalThis.document.hidden = hidden;
    globalThis.document.dispatchEvent(new Event('visibilitychange'));
  }
});

test('releasing outside the canvas clears just that key, even if the host omits the physical code', async (t) => {
  const h = harness(t);
  const resume = pauseOpening(t, h.browser);

  await h.browser.initialize(embedded);
  const session = h.browser.start();

  await new Promise(setImmediate);
  const game = h.games.at(-1);
  const { keyboard } = game;

  sendKey(h, 'keydown', 'ArrowUp', 'ArrowUp');
  sendKey(h, 'keydown', 'Enter', 'Enter');
  assert.equal(sendKey(h, 'keyup', '', 'ArrowUp'), true);
  assert.deepEqual([...keyboard.heldButtons()], ['attack']);
  assert.equal(sendKey(h, 'keyup', 'Enter', 'Enter'), true);
  assert.equal(keyboard.heldButtons().size, 0);
  assert.equal(keyboard.nextKey(), 'ArrowUp');
  assert.equal(keyboard.nextKey(), '\r');
  assert.equal(keyboard.nextKey(), undefined);

  for (const cancel of [
    () => h.elements.canvas.dispatchEvent(new Event('blur')),
    () => h.window.dispatchEvent(new Event('blur')),
    () => globalThis.document.dispatchEvent(new Event('visibilitychange')),
    () => h.elements.canvas.dispatchEvent(new Event('pointerdown')),
    () => sendKey(h, 'keydown', 'MetaLeft', 'Meta', { metaKey: true }),
  ]) {
    sendKey(h, 'keydown', 'ArrowUp', 'ArrowUp');
    sendKey(h, 'keydown', 'ArrowUp', 'ArrowUp', { repeat: true });
    assert.deepEqual([...keyboard.heldButtons()], ['up']);
    cancel();
    assert.equal(keyboard.heldButtons().size, 0);
    // A repeat can arrive when the canvas gets the focus back, before the physical release.
    sendKey(h, 'keydown', 'ArrowUp', 'ArrowUp', { repeat: true });
    assert.equal(keyboard.heldButtons().size, 0);
    assert.equal(keyboard.nextKey(), 'ArrowUp');
    assert.equal(keyboard.nextKey(), undefined);
  }

  game.stop();
  resume();
  await session;
});

test('DOM physical keys, characters, modifiers, repeat and blur reach the game', async (t) => {
  const h = harness(t);
  const resume = pauseOpening(t, h.browser);

  await h.browser.initialize(embedded);
  const session = h.browser.start();

  await new Promise(setImmediate);
  const active = h.games.at(-1);

  const send = (type, code, key, options) => sendKey(h, type, code, key, options);
  const buttons = { ArrowUp: 1, ArrowDown: 2, ArrowLeft: 4, ArrowRight: 8, Numpad5: 16, Enter: 16 };

  const keys = [
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Enter',
    'Numpad5',
    ...Array.from('1234567890', (n) => `Digit${n}`),
    ...Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ', (c) => `Key${c}`),
    'Minus',
    'Equal',
    'F1',
    'F2',
    'Escape',
    'Backspace',
    'Tab',
    'Space',
    'BracketLeft',
    'BracketRight',
    'Semicolon',
    'Quote',
    'Backquote',
    'Backslash',
    'Comma',
    'Period',
    'Slash',
  ];

  for (const code of keys) {
    assert.equal(send('keydown', code, '!'), true, code);
    assert.equal(active.pollKey(), '!', code);
    assert.equal(maskOf(active.keyboard.heldButtons()), buttons[code] ?? 0, code);
    assert.equal(send('keyup', code, '!'), true, code);
    assert.equal(send('keyup', code, '!'), false, 'duplicate keyup');
    assert.equal(maskOf(active.keyboard.heldButtons()), 0, code);
  }

  assert.equal(send('keydown', 'NumpadEnter', 'Enter'), false);

  for (const code of ['F3', 'F5', 'ShiftRight', 'AltLeft', 'CapsLock']) {
    assert.equal(send('keydown', code, code), false, code);
  }

  assert.equal(send('keydown', 'Numpad4', '4'), false);

  // With Ctrl or Cmd a key is the browser's: the game neither stops it nor takes it.
  // Arrows with Ctrl are the exception, since Ctrl is an attack button.
  for (const options of [{ ctrlKey: true }, { metaKey: true }]) {
    assert.equal(send('keydown', 'KeyR', 'r', options), false);
  }

  assert.equal(send('keydown', 'ArrowLeft', 'ArrowLeft', { metaKey: true }), false);

  assert.equal(active.pollKey(), undefined);
  assert.equal(maskOf(active.keyboard.heldButtons()), 0);

  for (const [code, key, options, expected] of [
    ['KeyQ', 'a', {}, 'A'],
    ['KeyQ', 'é', {}, 'é'],
    ['KeyQ', '€', {}, '€'],
    ['KeyQ', 'œ', { altKey: true }, 'œ'],
    ['Enter', 'Enter', {}, '\r'],
    ['Backspace', 'Backspace', {}, '\b'],
  ]) {
    send('keydown', code, key, options);
    assert.equal(active.pollKey(), expected);
  }

  const sound = active.audio.soundEnabled;

  // Holding a key presses it once: a held F1 must not flip the sound on and off.
  for (const [code, key] of [
    ['F1', 'F1'],
    ['KeyA', 'a'],
    ['Backspace', 'Backspace'],
  ]) {
    assert.equal(send('keydown', code, key), true);
    assert.equal(send('keydown', code, key, { repeat: true }), true);
    assert.equal(active.keyboard.pendingCount, 1, code);
    active.pollKey();
    send('keyup', code, key);
  }

  assert.equal(send('keydown', 'F5', 'F5', { repeat: true }), false, 'not a key of the game');
  assert.equal(active.audio.soundEnabled, !sound);
  send('keydown', 'ArrowLeft', 'ArrowLeft');
  send('keydown', 'ArrowDown', 'ArrowDown');
  h.window.dispatchEvent(new Event('blur'));
  assert.equal(maskOf(active.keyboard.heldButtons()), 0);
  assert.equal(send('keyup', 'ArrowDown', 'ArrowDown'), false);
  assert.equal(active.pollKey(), 'ArrowDown');
  assert.equal(send('keydown', 'KeyX', 'x', { ctrlKey: true }), true);
  assert.equal(active.isStopped(), true);
  assert.equal(active.pollKey(), undefined);
  resume();
  await session;
  assert.equal(h.elements.status.textContent, 'Game ended');
});

test('a failed run reports the error and still releases the session for restart', async (t) => {
  const h = harness(t);
  const failure = new Error('Failed to render a frame');
  const log = t.mock.method(console, 'error', () => {});

  t.mock.method(h.browser.renderer, 'render', () => {
    throw failure;
  });
  await h.browser.initialize(embedded);
  await h.browser.start();

  assert.deepEqual(log.mock.calls[0].arguments, [failure]);
  assert.equal(h.elements.status.textContent, 'The game stopped unexpectedly');
  assert.equal(h.elements.start.disabled, false);
  assert.equal(h.intervals.size, 0);
  assert.equal(h.contexts[0].closed, true);
});
