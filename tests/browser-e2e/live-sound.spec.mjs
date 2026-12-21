// The shipped game played at its own speed in a real browser: every sound it asks for must be heard in full.
// The page and the scenes are in live-sound/; it takes about two minutes.
import { expect, test } from 'playwright/test';
import { buildPage, clicks, HEARD, heard, playScene, playSolo } from './live-sound/run.mjs';

test.use({
  launchOptions: {
    args: ['--disable-audio-output', '--autoplay-policy=no-user-gesture-required'],
  },
});

const SCENES = ['granny', 'showOff', 'grannyBrawl', 'brawl', 'spin', 'jump'];
/** Of the length a cue is heard for on its own, how much it must be heard for in a fight. */
const MOST = 0.8;
/** How long after the last cue a level may take to be all the way back. */
const SWELL_SECONDS = 0.7;
/** The factors a blow and a long cue turn down what lies under them to. */
const UNDER_A_BLOW = 0.596;
const UNDER_A_TUNE = 0.398;
/** The tune's three voices and the most that the granny's cues add: none is left running. */
const MOST_OSCILLATORS = 20;
/** No sample at the output goes past this: nothing clips. */
const HIGHEST_PEAK = 0.98;
/** A loop is one instance however often it is asked for, and lasts as long as its hold. */
const LOOPS = ['heldStrike'];

/** The only cues their owner may end early: the hold's whirl, a fall cut by the next stage, a missed butt. */
const OWNED = ['heldStrike', 'knockdown', 'headbutt'];

/** Whether the cue's owner ended this instance by design. */
const ended = ({ stops }, { name, at }, length) =>
  OWNED.includes(name) &&
  stops.some((stop) => stop.name === name && stop.at >= at && stop.at < at + length);

test('every sound a fight asks for is heard in full, under or over the others', async ({
  context,
}) => {
  const url = process.env.BADSTR_URL;

  test.setTimeout(300_000);
  buildPage();
  const results = await Promise.all(
    SCENES.map(async (scene) => [scene, await playScene(await context.newPage(), url, scene)]),
  );
  const cues = [
    ...new Set(results.flatMap(([, { requests }]) => requests.map(({ name }) => name))),
  ];
  const alone = await playSolo(await context.newPage(), url, cues);
  const lengths = new Map(
    alone.instances.map((instance) => [instance.name, heard(instance).seconds]),
  );

  let quietSamples = 0;
  let cutsChecked = 0;

  for (const [scene, result] of results) {
    const cuts = clicks(result);

    expect(result.peak, `${scene}: the output never clips`).toBeLessThan(HIGHEST_PEAK);
    expect(cuts.found, `${scene}: no cue clicks as it ends`).toEqual([]);
    cutsChecked += cuts.checked;

    for (const name of new Set(result.requests.map((request) => request.name))) {
      const asked = result.requests.filter((request) => request.name === name);
      const sounded = result.instances.filter((instance) => instance.name === name);

      if (!LOOPS.includes(name)) {
        expect(sounded.length, `${scene}: ${name} asked for and started`).toBe(asked.length);
      }

      expect(sounded.length, `${scene}: ${name} started`).toBeGreaterThan(0);

      for (const instance of sounded) {
        const length = lengths.get(name);

        // What it sounds at under the fight: its own level, turned down by what ranks over it.
        if (instance.at + length + 1 < result.end) {
          expect(heard(instance).peak, `${scene}: ${name} is heard`).toBeGreaterThan(HEARD);
        }

        // The fight goes on while the last cues run out: one asked for just before the reading is unfinished.
        const read = instance.at + length + 1 < result.end;

        if (!LOOPS.includes(name) && read && !ended(result, instance, length)) {
          expect(
            heard(instance).seconds,
            `${scene}: ${name} at ${instance.at.toFixed(2)} s is heard in full`,
          ).toBeGreaterThanOrEqual(length * MOST);
        }
      }
    }

    // Wherever nothing has been heard for a moment, every level is all the way up again.
    const busy = result.instances.map(({ name, at, levels }) => [
      at - 0.05,
      Math.max(at + (LOOPS.includes(name) ? 0 : lengths.get(name)), levels.at(-1)?.[0] ?? at) +
        SWELL_SECONDS,
    ]);
    const quiet = result.ducks.filter(([at]) => busy.every(([from, to]) => at < from || at > to));

    // Every cue turns the music down, so a level that stuck would show here. The other levels are not
    // read: a browser does not move the level of a road with nothing playing on it.
    for (const [at, music] of quiet) {
      expect(music, `${scene}: the music is back at ${at.toFixed(2)} s`).toBeGreaterThan(0.98);
    }

    quietSamples += quiet.length;
    // Turned down as far as the mix says, and never off.
    const lowest = Math.min(...result.ducks.flatMap(([, ...levels]) => levels));

    expect(lowest, `${scene}: nothing is silenced`).toBeGreaterThan(UNDER_A_TUNE - 0.01);
    expect(lowest, `${scene}: something is turned down`).toBeLessThan(UNDER_A_BLOW + 0.01);
    expect(result.oscillators.most, `${scene}: voices are let go`).toBeLessThanOrEqual(
      MOST_OSCILLATORS,
    );
  }

  expect(quietSamples, 'there were quiet moments to check').toBeGreaterThan(0);
  expect(cutsChecked, 'there were cues cut short to check').toBeGreaterThan(20);
  const [, showOff] = results.find(([scene]) => scene === 'showOff');
  const jingles = showOff.requests.filter(({ name }) => name === 'grannyTurn').length;

  expect(showOff.swings, 'she showed off').toBeGreaterThanOrEqual(20);
  // The reading may fall between a swing and the look that counts it.
  expect(Math.abs(showOff.swings - jingles), 'a jingle for every swing').toBeLessThanOrEqual(1);
  const [, spins] = results.find(([scene]) => scene === 'granny');
  const turns = spins.requests.filter(({ name }) => name === 'grannyTurn');

  expect(turns.length, 'the granny spun').toBeGreaterThanOrEqual(20);
});
