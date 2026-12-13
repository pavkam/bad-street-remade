import assert from 'node:assert/strict';
import test from 'node:test';
import { Script, ScriptSignal } from '../dist/game/scripting.js';

test('methods do their work immediately; blocked operations retry without replaying earlier effects', () => {
  const effects = [];
  let available = false;

  class Sequence extends Script {
    spawn() {
      effects.push('attempt');

      return this.retry(() => {
        effects.push('allocate');

        if (!available) {
          return ScriptSignal.Wait;
        }

        effects.push('spawned');

        return ScriptSignal.Continue;
      });
    }

    *execute() {
      effects.push('start');
      yield this.spawn();
      effects.push('after-spawn');
      yield ScriptSignal.Pause;
      effects.push('following-update');
    }
  }

  const script = new Sequence();

  assert.deepEqual(effects, []);
  assert.deepEqual(script.tick(), { finished: false, attemptedSteps: 1 });
  assert.equal(script.status, 'waiting');
  assert.deepEqual(effects, ['start', 'attempt', 'allocate']);
  script.tick();
  assert.deepEqual(effects, ['start', 'attempt', 'allocate', 'allocate']);
  available = true;
  script.tick();
  assert.deepEqual(effects, [
    'start',
    'attempt',
    'allocate',
    'allocate',
    'allocate',
    'spawned',
    'after-spawn',
  ]);
  assert.equal(script.status, 'yielded');
  assert.deepEqual(script.tick(), { finished: true, attemptedSteps: 0 });
  assert.equal(effects.at(-1), 'following-update');
  assert.deepEqual(script.tick(), { finished: true, attemptedSteps: 0 });
});

test('calling a helper performs its effect before the generator yields its dummy signal', () => {
  let spawned = 0;

  class Sequence extends Script {
    spawn() {
      spawned++;

      return ScriptSignal.Continue;
    }

    *execute() {
      yield this.spawn();
    }
  }

  // No runner or interpreter receives this value: the method has already done the work.
  const sequence = new Sequence().execute();

  assert.equal(spawned, 0);
  assert.deepEqual(sequence.next(), { done: false, value: ScriptSignal.Continue });
  assert.equal(spawned, 1);
});

test('cancelling a blocked script cleans it up once without retrying or executing later gameplay', () => {
  const effects = [];

  class Sequence extends Script {
    *execute() {
      try {
        yield this.retry(() => {
          effects.push('attempt');

          return ScriptSignal.Wait;
        });
        effects.push('must-not-run');
      } finally {
        effects.push('cleanup');
      }
    }
  }

  const script = new Sequence();

  script.tick();
  script.cancel();
  script.cancel();
  assert.deepEqual(effects, ['attempt', 'cleanup']);
  assert.equal(script.status, 'cancelled');
  assert.deepEqual(script.tick(), { finished: true, attemptedSteps: 0 });
});

test('a method can keep its loop decision across an update without an action/reply record', () => {
  const effects = [];
  let repeat = true;

  class Loop extends Script {
    repeatWave() {
      this.respond(repeat);

      return repeat ? ScriptSignal.Pause : ScriptSignal.Continue;
    }

    *execute() {
      do {
        effects.push('wave');
      } while (yield this.repeatWave());

      effects.push('finished');
    }
  }

  const script = new Loop();

  script.tick();
  assert.deepEqual(effects, ['wave']);
  repeat = false;
  script.tick();
  assert.deepEqual(effects, ['wave', 'wave', 'finished']);
  assert.equal(script.status, 'finished');
});

test('replacing a running behavior defers cancellation until the current method returns', () => {
  const effects = [];

  class Sequence extends Script {
    replace() {
      this.cancel();
      effects.push('replaced');

      return ScriptSignal.Pause;
    }

    *execute() {
      try {
        yield this.replace();
        effects.push('must-not-run');
      } finally {
        effects.push('cleanup');
      }
    }
  }

  const script = new Sequence();

  assert.equal(script.tick().finished, true);
  assert.deepEqual(effects, ['replaced', 'cleanup']);
  assert.equal(script.status, 'cancelled');
});
