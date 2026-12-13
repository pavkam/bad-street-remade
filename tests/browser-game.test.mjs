import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BrowserGame } from '../dist/game.js';
import { BadstrGame } from '../dist/game/controller.js';
import { VideoMode } from '../dist/game/rendering/video-format.js';
import { BUNDLED_ARTWORK as embedded } from '../dist/resources.js';

/** Native browser services are mocked at the boundary; the real game components are assembled. */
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
    graphics: { value: 'cga', disabled: false },
  };
  const contexts = [];
  const param = () => ({
    value: 0,
    events: [],
    setValueAtTime(value, time) {
      this.events.push([value, time]);
    },
  });
  const node = () => ({
    connect(target) {
      return target;
    },
    start() {},
    stop() {
      this.stopped = true;
    },
  });

  class Audio {
    currentTime = 2;
    sampleRate = 1000;
    destination = {};
    gains = [];
    sources = [];
    constructor() {
      contexts.push(this);
    }

    createOscillator() {
      this.oscillator = { ...node(), frequency: param() };

      return this.oscillator;
    }

    createGain() {
      const gain = { ...node(), gain: param() };

      this.gains.push(gain);

      return gain;
    }

    createBiquadFilter() {
      return { ...node(), frequency: param() };
    }

    createBuffer(channels, count) {
      assert.equal(channels, 1);
      const samples = new Float32Array(count);

      return { getChannelData: () => samples };
    }

    createBufferSource() {
      const source = node();

      this.sources.push(source);

      return source;
    }

    async resume() {
      this.resumed = true;
    }

    async close() {
      this.closed = true;
    }
  }

  install('window', window);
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
  const browser = new BrowserGame(elements);

  t.after(() => browser.dispose());

  return { browser, elements, window, frames, contexts, requests, intervals };
}

test('one browser owner loads artwork, reuses pixels and supports both display profiles', async (t) => {
  const h = harness(t);

  h.browser.initialize();
  assert.equal(h.requests.length, 0);
  assert.equal(h.elements.start.disabled, false);
  const video = new Uint8Array(16384);

  video[0] = 0x1b;
  h.browser.present(video, VideoMode.Cga);
  const first = h.frames[0];

  assert.deepEqual([...first.data.slice(0, 8)], [0, 0, 0, 255, 0, 170, 170, 255]);
  video[0] = 0xff;
  h.browser.present(video, VideoMode.Cga);
  assert.equal(h.frames[1], first);
  const ega = new Uint8Array(320 * 200).fill(1);

  h.browser.present(ega, VideoMode.Ega);
  assert.equal(h.frames[2], first, 'same dimensions reuse the frame across profiles');
  assert.deepEqual([...first.data.slice(0, 4)], [255, 255, 255, 255]);
  h.browser.present(video, VideoMode.Monochrome);
  assert.equal(h.elements.canvas.width, 640);
  assert.notEqual(h.frames[3], first);
});

test('sessions own input, native audio and timers, then release everything before restart', async (t) => {
  const h = harness(t);
  let end;
  let active;
  const started = [];

  t.mock.method(BadstrGame.prototype, 'run', function () {
    active = this;
    started.push(this.environment);

    return new Promise((resolve) => {
      end = resolve;
    });
  });
  h.browser.initialize(embedded);

  for (const profile of ['cga', 'ega']) {
    h.elements.graphics.value = profile;
    const session = h.browser.start();

    await new Promise(setImmediate);
    assert.ok(active);
    assert.equal(h.browser.graphics, profile);
    assert.equal(h.elements.graphics.disabled, true);
    assert.equal(h.intervals.size, 1);
    const audio = h.contexts.at(-1);

    h.browser.playTone(440);
    assert.deepEqual(audio.oscillator.frequency.events.at(-1), [440, 2]);
    h.browser.silence();
    assert.deepEqual(audio.gains[0].gain.events.at(-1), [0, 2]);
    h.browser.playNoise(80);
    assert.equal(audio.sources[0].buffer.getChannelData(0).length, 80);
    h.browser.playTone(220);
    assert.deepEqual(audio.gains[0].gain.events.at(-1), [0, 2], 'impact owns the speaker');
    h.browser.playNoise(80);
    assert.equal(audio.sources[0].stopped, true);
    audio.sources[0].onended();
    assert.deepEqual(
      audio.gains[0].gain.events.at(-1),
      [0, 2],
      'an old burst cannot unmute a new one',
    );
    audio.sources[1].onended();
    assert.deepEqual(audio.gains[0].gain.events.at(-1), [1, 2], 'latest tone resumes after impact');
    h.browser.playNoise(80);
    const down = Object.assign(new Event('keydown', { cancelable: true }), {
      code: 'ArrowLeft',
      key: 'ArrowLeft',
      ctrlKey: false,
      altKey: false,
    });

    h.elements.canvas.dispatchEvent(down);
    assert.equal(down.defaultPrevented, true);
    assert.equal(active.keyboard.readActiveLowControls() & 4, 0);
    h.window.dispatchEvent(new Event('blur'));
    assert.equal(active.keyboard.readActiveLowControls() & 4, 4);
    assert.equal(active.pollKey(), 'ArrowLeft');
    end();
    await session;
    assert.equal(audio.closed, true);
    assert.equal(audio.sources[2].stopped, true);
    assert.equal(h.intervals.size, 0);
    assert.equal(h.elements.start.disabled, false);
    assert.equal(h.elements.start.hidden, false);
    assert.equal(h.elements.graphics.disabled, false);
  }

  assert.equal(started.length, 2);
  await h.browser.dispose();
  assert.equal(await h.browser.start(), undefined);
});

test('damaged embedded artwork and disposed pages cannot start a session', async (t) => {
  const h = harness(t);

  t.mock.method(console, 'error', () => {});
  h.browser.initialize({
    ...embedded,
    glyphs: ['data:image/bmp;base64,AA==', ...embedded.glyphs.slice(1)],
  });
  assert.equal(h.elements.start.disabled, true);
  assert.equal(h.elements.status.textContent, 'Game artwork is unavailable');
  const start = Object.assign(new EventTarget(), { disabled: true });
  const disposed = new BrowserGame({ ...h.elements, start });

  await disposed.dispose();
  disposed.initialize(embedded);
  assert.equal(start.disabled, true);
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
  const run = t.mock.method(BadstrGame.prototype, 'run', async () => {});

  h.browser.initialize(embedded);
  await h.browser.start();
  assert.equal(run.mock.callCount(), 1, 'gameplay can run silently');
  assert.equal(h.contexts[0].oscillator.stopped, true);
  assert.equal(warnings.mock.callCount(), 2);
  assert.equal(h.intervals.size, 0);
  assert.equal(h.elements.start.disabled, false);
  assert.equal(h.elements.graphics.disabled, false);
});

test('disposing an active session stops its controller and removes input listeners', async (t) => {
  const h = harness(t);
  let end;
  let active;

  t.mock.method(BadstrGame.prototype, 'run', function () {
    active = this;

    return new Promise((resolve) => {
      end = resolve;
    });
  });
  h.browser.initialize(embedded);
  const session = h.browser.start();

  await new Promise(setImmediate);
  const stop = t.mock.method(active, 'stop');
  const input = t.mock.method(active.keyboard, 'press');

  await h.browser.dispose();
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
  end();
  await session;
  assert.equal(h.elements.start.disabled, true, 'completion cannot resurrect a disposed page');
});

test('DOM physical keys, characters, modifiers, repeat and blur reach the game', async (t) => {
  const h = harness(t);
  let active;
  let end;

  t.mock.method(BadstrGame.prototype, 'run', function () {
    active = this;

    return new Promise((resolve) => {
      end = resolve;
    });
  });
  h.browser.initialize(embedded);
  const session = h.browser.start();

  await new Promise(setImmediate);

  function send(type, code, key, options = {}) {
    const event = Object.assign(new Event(type, { cancelable: true }), {
      code,
      key,
      ctrlKey: false,
      altKey: false,
      ...options,
    });

    h.elements.canvas.dispatchEvent(event);

    return event.defaultPrevented;
  }

  const modifiers = new Set([
    'ControlLeft',
    'ControlRight',
    'ShiftLeft',
    'ShiftRight',
    'AltLeft',
    'AltRight',
    'CapsLock',
  ]);

  // run() is paused above; use the idle controls it sets at startup.
  active.components.input.activeLowControls = 31;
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
    ...modifiers,
  ];

  for (const code of keys) {
    assert.equal(send('keydown', code, '!'), true, code);
    assert.equal(active.pollKey(), modifiers.has(code) ? undefined : '!', code);
    assert.equal(active.keyboard.readActiveLowControls() & 31, 31 & ~(buttons[code] ?? 0), code);
    assert.equal(send('keyup', code, '!'), true, code);
    assert.equal(send('keyup', code, '!'), false, 'duplicate keyup');
    assert.equal(active.keyboard.readActiveLowControls() & 31, 31, code);
  }

  assert.equal(send('keydown', 'NumpadEnter', 'Enter'), false);
  assert.equal(send('keydown', 'F3', 'F3'), false);

  for (const [code, key, options, expected] of [
    ['KeyQ', 'a', {}, 'A'],
    ['KeyQ', 'é', {}, 'é'],
    ['KeyQ', '€', {}, 'KeyQ'],
    ['KeyQ', '😀', {}, 'KeyQ'],
    ['KeyQ', 'a', { altKey: true }, 'KeyQ'],
    ['KeyQ', 'a', { ctrlKey: true, altKey: true }, '\x11'],
    ['Enter', 'Enter', {}, '\r'],
    ['Backspace', 'Backspace', {}, '\b'],
    ['Backspace', 'Backspace', { altKey: true }, 'Backspace'],
  ]) {
    send('keydown', code, key, options);
    assert.equal(active.pollKey(), expected);
  }

  const sound = active.components.audio.soundEnabled;

  send('keydown', 'F1', 'F1');
  send('keydown', 'F1', 'F1', { repeat: true });
  assert.equal(active.keyboard.pending, 2);
  assert.equal(active.pollKey(), 'F1');
  assert.equal(active.components.audio.soundEnabled, sound);
  send('keydown', 'ArrowLeft', 'ArrowLeft');
  send('keydown', 'ArrowDown', 'ArrowDown');
  h.window.dispatchEvent(new Event('blur'));
  assert.equal(active.keyboard.readActiveLowControls() & 31, 31);
  assert.equal(send('keyup', 'ArrowDown', 'ArrowDown'), false);
  assert.equal(active.pollKey(), 'ArrowDown');
  send('keydown', 'KeyX', 'x', { ctrlKey: true });
  assert.throws(() => active.pollKey(), { exitCode: 255 });
  end();
  await session;
});
