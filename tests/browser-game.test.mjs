import { createCanvas } from '@napi-rs/canvas';
import { image } from '../dist/rendering/index.js';
import { maskOf } from './adapters/buttons.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import embedded from '../dist/compiled-artwork.js';
import { browserGame } from '../dist/browser-game.js';
import { grannyProjectile, heldStrike, impact, punch } from '../dist/sounds/index.js';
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
      return { sampleRate, duration: length / sampleRate, copyToChannel() {} };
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

test('browser timing retries an early wake, skips elapsed deadlines and yields on zero delay', async (t) => {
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
  await browser.waitMilliseconds(0);
  assert.deepEqual(delays, [deadline, 1, 0]);
});

test('browser timing rejects invalid deadlines and non-finite waits', async (t) => {
  const { browser } = harness(t);

  await assert.rejects(browser.waitUntil(-1), RangeError);
  await assert.rejects(browser.waitUntil(Infinity), RangeError);
  await assert.rejects(browser.waitUntil(0, false), TypeError);
  assert.throws(() => browser.waitMilliseconds(NaN), RangeError);
  assert.throws(() => browser.waitMilliseconds('1'), TypeError);
});

// Let the real loop show its title and pause at the first clock wait.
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
    h.browser.speaker.playNoise(impact);
    const first = audio.sources.at(-1);

    assert.ok(Math.abs(first.buffer.duration - 0.08) < 1e-3);
    h.browser.speaker.playTones([220]);
    assert.deepEqual(tuneGate(audio).at(-1), [1, 2], 'the tune carries on under the impact');
    h.browser.speaker.playNoise(impact);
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

test('without a button the game starts silent, a gesture unlocks sound and every ending returns to the title', async (t) => {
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

  playNoise(impact);
  playNoise(impact);
  const [first, second] = audio.sources;

  assert.equal(draws.mock.callCount(), 2 * 75, 'preserve the next random draw for gameplay');
  assert.equal(first.buffer, second.buffer);
  assert.ok(Math.abs(first.buffer.duration - impact.milliseconds / 1000) < 1e-3);
});

test('an effect grows out of the notes of the tune, and a catch-up tick clears any unfinished bend', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, silence, releaseEffect } = browser.speaker;
  const voicing = { waves: ['triangle', 'sawtooth'], bendMs: 18 };

  await activate();
  playTones([220, 0]);
  playTones([440, 660], voicing);
  const [tune, , bass, high] = contexts[0].oscillators;

  assert.deepEqual([bass.type, high.type], voicing.waves);
  // The effect has its own voices: the tune keeps its note.
  assert.deepEqual(tune.frequency.events, [[220, 2]]);
  assert.deepEqual(bass.detune.events, [
    [-1200, 2],
    ['ramp', 0, 2.018],
  ]);
  assert.deepEqual(high.detune.events, []);
  contexts[0].currentTime = 2.01;
  playTones([500, 880], voicing);
  assert.deepEqual(bass.detune.events.slice(2), [
    ['cancel', 2.01],
    [0, 2.01],
  ]);
  assert.deepEqual(high.detune.events, []);
  // An effect that is over takes its voices with it: the next entrance has new ones.
  const newest = () => contexts[0].oscillators.slice(-2);

  silence();
  playTones([440, 660], voicing);
  assert.deepEqual(newest()[0].detune.events, [], 'no bend out of silence');
  releaseEffect(voicing);
  playTones([220, 330]);
  playTones([440, 660], voicing);
  assert.deepEqual(newest()[0].detune.events[0], [-1200, 2.01], 'it slides up from the tune again');
});

test('a knife glide joins pitches inside the second sound and leaves the entrance sharp', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;
  const sound = { waves: ['square', 'triangle'], bendMs: 13, portamentoMs: 50 };

  await activate();
  playTones([949, 0], sound);
  const [context] = contexts;
  const [, , answer] = context.oscillators;

  context.currentTime = 2.06;
  playTones([0, 588], sound);
  assert.deepEqual(answer.detune.events, []);
  context.currentTime = 2.12;
  playTones([0, 294], sound);
  assert.deepEqual(answer.detune.events, [
    [1200, 2.12],
    ['ramp', 0, 2.12 + 0.05],
  ]);
  await close();
});

test('a fading part keeps its tail through pitch changes and yields to the next cue', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;
  const sound = { waves: ['square', 'triangle'], bendMs: 0, decayMs: [0, 100] };

  await activate();
  playTones([66, 392], sound);
  const [context] = contexts;
  const [, bass, accent] = levels(context);

  assert.deepEqual(bass, [[0.5, 2]]);
  assert.deepEqual(accent.at(-1), ['ramp', 0, 2.1]);
  const firstHit = accent.slice();

  context.currentTime = 2.055;
  playTones([64, 360], sound);
  assert.deepEqual(accent, firstHit);
  context.currentTime = 2.07;
  playTones([110, 220]);
  // The tune has its own voices, so the hit's fade runs on to its end.
  assert.deepEqual(accent, firstHit);
  await close();
});

test('a locked sink draws the same random numbers as a playing one', (t) => {
  const { browser, contexts } = harness(t);
  const draws = t.mock.method(Math, 'random', () => 0.5);

  browser.speaker.playNoise(impact);
  assert.equal(draws.mock.callCount(), impact.pulses);
  assert.equal(contexts.length, 0);
});

test('invalid frequencies and noise leave the active browser mix untouched', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, playNoise, close } = browser.speaker;

  await activate();
  playTones([220]);
  assert.throws(() => playTones([440, NaN]), RangeError);
  assert.throws(() => playNoise({ ...impact, pulses: -1 }), RangeError);
  assert.throws(() => playTones([440], { waves: ['unknown'], bendMs: 12 }), RangeError);
  const voice = { waves: ['sine'], bendMs: 0 };

  assert.throws(() => playTones([440], { ...voice, decayMs: [] }), RangeError);
  assert.throws(() => playTones([440], { ...voice, decayMs: [NaN] }), RangeError);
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
  const volumes = () =>
    levels(contexts[0])
      .slice(1)
      .map((events) => events.at(-1)[0]);

  const voicing = { waves: ['square', 'square', 'square', 'square'], bendMs: 0 };

  playTones([220, 330, 440, 550], voicing);
  assert.deepEqual(
    oscillators.slice(1).map(({ frequency }) => frequency.events.at(-1)),
    [
      [220, 2],
      [330, 2],
      [440, 2],
      [550, 2],
    ],
  );
  assert.deepEqual(volumes(), [0.25, 0.25, 0.25, 0.25]);
  playTones([0, 333, 0, 0], voicing);
  assert.equal(oscillators.length, 5, 'one for the tune and four for the effect');
  assert.deepEqual(oscillators[2].frequency.events.at(-1), [333, 2]);
  assert.deepEqual(volumes(), [0, 1, 0, 0]);
  await close();
  assert.ok(oscillators.every(({ stopped }) => stopped));
});

test('a sound turns down what ranks under it, never to silence, and lets it swell back', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, releaseEffect, playPatch, stopPatch, close } = browser.speaker;

  await activate();
  const [context] = contexts;
  const music = context.gains[1].gain.events;
  /** The levels sent to a gain since its schedule was last cancelled, with their times. */
  const course = (events) =>
    events.slice(events.findLastIndex(([value]) => value === 'cancel') + 1);
  const long = 10 ** (-8 / 20);
  const short = 10 ** (-4.5 / 20);

  playTones([220, 330, 440]);
  playTones([500, 600], grannyProjectile.voicing);
  assert.deepEqual(course(music), [[long, 2]], 'held down for as long as the whistle plays');
  // An oscillator plays into its own gain, then the cue's gate, then the road of the cue's rank.
  const lower = context.oscillators.at(-1).target.target.target.gain.events;

  playPatch(punch.patch);
  const [[down, at], [up, later]] = course(lower);

  assert.deepEqual([down, at, up], [short, 2, 1], 'the whistle is turned down under the blow');
  assert.ok(later > 2 && later < 2.2, 'and is back as soon as the blow has rung');
  assert.deepEqual(course(music), [[long, 2]], 'the music takes the deeper of the two');

  releaseEffect(grannyProjectile.voicing);
  assert.deepEqual(course(music), [
    [short, 2],
    [1, later],
  ]);

  // A held loop holds the mix down until it is stopped.
  playPatch(heldStrike.patch);
  assert.equal(course(music).at(-1)[0], long);
  stopPatch(heldStrike.patch);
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

test('an effect level in decibels scales every part of that cue only', async (t) => {
  const { browser, contexts } = harness(t);
  const { activate, playTones, close } = browser.speaker;
  const voicing = { waves: ['square', 'square'], bendMs: 0 };

  await activate();
  // Each cue has voices of its own: read the first part of the newest.
  const level = () =>
    levels(contexts[0])
      .at(-2)
      .filter(([kind]) => typeof kind === 'number')
      .at(-1)[0];

  playTones([220, 330], voicing);
  assert.equal(level(), 0.5);
  playTones([220, 330], { ...voicing, gainDb: 6.0206 });
  assert.ok(Math.abs(level() - 1) < 1e-4, 'six decibels double the level');
  playTones([220, 330], { ...voicing, gainDb: -6.0206 });
  assert.ok(Math.abs(level() - 0.25) < 1e-4);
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
  assert.deepEqual(tuneGate(contexts[0]), [
    [1, 2],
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
  playNoise(impact);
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
  t.mock.method(h.browser, 'waitUntil', async (deadline) => {
    h.games.at(-1).stop();

    return deadline;
  });

  await h.browser.initialize(embedded);
  await h.browser.start();
  assert.equal(h.frames.length, 1, 'the title can run silently');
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

test('leaving the window, hiding the tab or opening the credits asks for a pause, coming back does not', async (t) => {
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
