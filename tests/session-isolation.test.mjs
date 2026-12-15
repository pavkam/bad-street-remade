import assert from 'node:assert/strict';
import test from 'node:test';
import { capture, createScenarios } from './pins/present-frames/present-frames-scenarios.mjs';

// Two games in one process share no mutable state: running them interleaved, with different
// profiles and inputs, gives each exactly the pictures it gives when it runs alone.
test('two interleaved sessions each match their solo run', async () => {
  const runs = [
    ['cga', 'streetOne'],
    ['ega', 'streetThree'],
    ['cga', 'highScoreEntry'],
  ];
  const start = ([graphics, name]) => capture(graphics, createScenarios()[name]);
  const solo = [];

  for (const run of runs) {
    solo.push(await start(run));
  }

  const together = await Promise.all(runs.map(start));

  for (const [index, run] of runs.entries()) {
    assert.ok(solo[index].presents > 50, `${run.join('/')} presented frames`);
    assert.deepEqual(together[index], solo[index], `${run.join('/')} interleaved`);
  }
});
