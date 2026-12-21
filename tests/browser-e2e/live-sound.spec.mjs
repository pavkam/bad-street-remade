// The shipped game played at its own speed in a real browser: every sound it asks for must be heard in full.
// The page and the scenes are in live-sound/; it takes about two minutes.
import { expect, test } from 'playwright/test';
import { buildPage, HEARD, heard, playScene, playSolo } from './live-sound/run.mjs';

test.use({
  launchOptions: {
    args: ['--disable-audio-output', '--autoplay-policy=no-user-gesture-required'],
  },
});

const SCENES = ['granny', 'grannyBrawl', 'brawl', 'spin', 'jump'];
/** Of the length a cue is heard for on its own, how much it must be heard for in a fight. */
const MOST = 0.8;
/** Long enough for whatever turned a level down to have passed. */
const SETTLE_SECONDS = 5;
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

  for (const [scene, result] of results) {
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

    // The music and each rank are turned down, never off, and come back.
    for (let road = 1; road < result.ducks.at(-1).length; road++) {
      const levels = result.ducks.filter((sample) => sample[road] !== undefined);
      const dip = levels.findIndex((sample) => sample[road] < 0.99);

      expect(
        Math.min(...levels.map((sample) => sample[road])),
        `${scene}: nothing is silenced`,
      ).toBeGreaterThan(0.39);

      // The fight is still going when it is read, so only a dip with time to pass is followed up.
      if (dip >= 0 && levels[dip][0] < result.end - SETTLE_SECONDS) {
        expect(
          Math.max(...levels.slice(dip).map((sample) => sample[road])),
          `${scene}: a level that was turned down comes back`,
        ).toBeGreaterThan(0.98);
      }
    }
  }

  const [, spins] = results.find(([scene]) => scene === 'granny');
  const turns = spins.requests.filter(({ name }) => name === 'grannyTurn');

  expect(turns.length, 'the granny spun').toBeGreaterThanOrEqual(20);
});
