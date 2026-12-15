import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BadstrGame } from '../../dist/game/controller.js';
import { replay } from './controller.mjs';
import { scenarios } from './scenarios.mjs';

// Composition rules the original shows and a plain "panorama, then actors, then HUD" recomposition
// does not. Each pinned frame is a displayed picture of a tape recorded on the original (the tape's
// interval digests prove the frame against the DOS pixels); the hashes below were taken from the
// renderer before its bands, regions and street cache were removed, and must not change.
//
// - work-surface-spill: the frame is composed off screen and only repainted rectangles are shown. A
//   doubled sprite line on the last row of a rectangle also paints the line below it off screen;
//   that line shows only when a later scroll copies the whole street. death-8-deep frames 722-723
//   (presents 729-730) show it; a renderer that draws straight to the picture is one line off.
// - repaint-box-miss: a sprite whose bottom byte wraps is repainted only inside its old extent, so
//   its lowest lines stay background. clear-5 frames 1269, 1310 and 1334.
// - repaint-box-parity: a sprite crossing the top of a repaint box restarts its doubled lines at
//   the box, so it shifts by a line inside it. death-6-cp1 frame 375.
// - hud-rows-do-not-scroll: the part of a tall sprite over the HUD rows keeps its place when the
//   street scrolls, until it is repainted. death-9-deep frame 916.
const random = JSON.parse(readFileSync(new URL('./random.json', import.meta.url)));
const pins = [
  {
    tape: 'death-8-deep',
    graphics: 'cga',
    frame: 721,
    rule: 'work-surface-spill',
    sha1: '3a8b600edd4bb44454ed721ca1d693ca5c13b573',
  },
  {
    tape: 'death-8-deep',
    graphics: 'cga',
    frame: 722,
    rule: 'work-surface-spill',
    sha1: '1a8ad19656b0b07605bbf57124143471878fd69f',
  },
  {
    tape: 'death-8-deep',
    graphics: 'cga',
    frame: 723,
    rule: 'work-surface-spill',
    sha1: '1a8ad19656b0b07605bbf57124143471878fd69f',
  },
  {
    tape: 'death-8-deep',
    graphics: 'ega',
    frame: 721,
    rule: 'work-surface-spill',
    sha1: 'fe76ce78517b2f5e0663b2ae5e27cefff7a26d99',
  },
  {
    tape: 'death-8-deep',
    graphics: 'ega',
    frame: 722,
    rule: 'work-surface-spill',
    sha1: '657207de4b7ae7e581770494a7e44e3e9789e60d',
  },
  {
    tape: 'death-8-deep',
    graphics: 'ega',
    frame: 723,
    rule: 'work-surface-spill',
    sha1: '657207de4b7ae7e581770494a7e44e3e9789e60d',
  },
  {
    tape: 'clear-5',
    graphics: 'cga',
    frame: 1269,
    rule: 'repaint-box-miss',
    sha1: 'b0e0da2a51898febddad3cfa4826e955add4a2a9',
  },
  {
    tape: 'clear-5',
    graphics: 'cga',
    frame: 1310,
    rule: 'repaint-box-miss',
    sha1: 'f67246acf4ab245c0bb7a7a5d007f5bc727c7e31',
  },
  {
    tape: 'clear-5',
    graphics: 'cga',
    frame: 1334,
    rule: 'repaint-box-miss',
    sha1: '36363ef7e2d82fcc27ce0c3d41d7568363e99191',
  },
  {
    tape: 'clear-5',
    graphics: 'ega',
    frame: 1269,
    rule: 'repaint-box-miss',
    sha1: '79856a728141801245e5265f5f465272207151be',
  },
  {
    tape: 'clear-5',
    graphics: 'ega',
    frame: 1310,
    rule: 'repaint-box-miss',
    sha1: '8e12a6332df5b56d64c6ef416c50c1ae47a7528d',
  },
  {
    tape: 'clear-5',
    graphics: 'ega',
    frame: 1334,
    rule: 'repaint-box-miss',
    sha1: 'a784f19999cbaf3916cf0a90bdf8d89a121465f9',
  },
  {
    tape: 'death-6-cp1',
    graphics: 'cga',
    frame: 375,
    rule: 'repaint-box-parity',
    sha1: '923ca54ba12e33deaa95bce70d512170570fea7f',
  },
  {
    tape: 'death-6-cp1',
    graphics: 'ega',
    frame: 375,
    rule: 'repaint-box-parity',
    sha1: '020ba2539605f6385c5b808a38cbd7be4bf95107',
  },
  {
    tape: 'death-9-deep',
    graphics: 'cga',
    frame: 916,
    rule: 'hud-rows-do-not-scroll',
    sha1: 'a5cb0dd86b042f625b102426215a34cdb134b088',
  },
  {
    tape: 'death-9-deep',
    graphics: 'ega',
    frame: 916,
    rule: 'hud-rows-do-not-scroll',
    sha1: '040fa8dcbe6dd3bb83643f291434259c18ec97e1',
  },
];

async function displayedFrames(tape, graphics, wanted) {
  const found = new Map();
  let drawn = 0;
  const original = BadstrGame.prototype.renderFrame;

  BadstrGame.prototype.renderFrame = async function render() {
    await original.call(this);
    drawn++;

    if (wanted.includes(drawn)) {
      found.set(drawn, createHash('sha1').update(this.buffers.video).digest('hex'));
    }
  };

  try {
    const scenario = scenarios.find(({ id }) => id === tape);
    const draws = random[tape];
    let next = 0;

    await replay(
      scenario,
      graphics,
      () => draws[next++][2],
      () => {},
    );
  } finally {
    BadstrGame.prototype.renderFrame = original;
  }

  return found;
}

/** Register the tests of one shard: every tape and profile, dealt round-robin over the shards. */
export function defineCompositionRules(shard, shards) {
  const entries = [...new Set(pins.map((pin) => pin.tape))].flatMap((tape) =>
    ['cga', 'ega'].map((graphics) => ({ tape, graphics })),
  );

  entries
    .filter((_, index) => index % shards === shard)
    .forEach(({ tape, graphics }) => {
      test(`${tape} ${graphics}: composition rules keep their pinned frames`, async () => {
        const mine = pins.filter((pin) => pin.tape === tape && pin.graphics === graphics);
        const found = await displayedFrames(
          tape,
          graphics,
          mine.map((pin) => pin.frame),
        );

        for (const pin of mine) {
          assert.equal(found.get(pin.frame), pin.sha1, `${pin.rule} at frame ${pin.frame}`);
        }
      });
    });
}
