import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BadstrGame } from '../../dist/game/controller.js';
import { isListedFrame } from './composition-exceptions.mjs';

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
export const pins = [
  {
    tape: 'death-8-deep',
    frame: 721,
    rule: 'work-surface-spill',
    sha1: 'fe76ce78517b2f5e0663b2ae5e27cefff7a26d99',
  },
  {
    tape: 'death-8-deep',
    frame: 722,
    rule: 'work-surface-spill',
    sha1: '657207de4b7ae7e581770494a7e44e3e9789e60d',
  },
  {
    tape: 'death-8-deep',
    frame: 723,
    rule: 'work-surface-spill',
    sha1: '657207de4b7ae7e581770494a7e44e3e9789e60d',
  },
  {
    tape: 'clear-5',
    frame: 1269,
    rule: 'repaint-box-miss',
    sha1: '79856a728141801245e5265f5f465272207151be',
  },
  {
    tape: 'clear-5',
    frame: 1310,
    rule: 'repaint-box-miss',
    sha1: '8e12a6332df5b56d64c6ef416c50c1ae47a7528d',
  },
  {
    tape: 'clear-5',
    frame: 1334,
    rule: 'repaint-box-miss',
    sha1: 'a784f19999cbaf3916cf0a90bdf8d89a121465f9',
  },
  {
    tape: 'death-6-cp1',
    frame: 375,
    rule: 'repaint-box-parity',
    sha1: '020ba2539605f6385c5b808a38cbd7be4bf95107',
  },
  {
    tape: 'death-9-deep',
    frame: 916,
    rule: 'hud-rows-do-not-scroll',
    sha1: '040fa8dcbe6dd3bb83643f291434259c18ec97e1',
  },
];

/**
 * Hash the pinned frames of one tape while a replay runs: call this before the replay,
 * `stop` after it (also when it fails) and `check` once it has finished. A tape with no pinned
 * frame costs nothing.
 */
export function watchPinnedFrames(tape) {
  const mine = pins.filter((pin) => pin.tape === tape);
  const found = new Map();
  const original = BadstrGame.prototype.renderFrame;
  let drawn = 0;

  if (mine.length > 0) {
    BadstrGame.prototype.renderFrame = async function render() {
      await original.call(this);
      drawn++;

      if (mine.some((pin) => pin.frame === drawn)) {
        found.set(drawn, createHash('sha1').update(this.buffers.video).digest('hex'));
      }
    };
  }

  return {
    stop() {
      BadstrGame.prototype.renderFrame = original;
    },
    check() {
      for (const pin of mine) {
        // A frame listed as a composition exception shows our picture: its interval's picture digests are left out of the gates.
        if (isListedFrame(tape, pin.frame)) {
          continue;
        }

        assert.equal(found.get(pin.frame), pin.sha1, `${pin.rule} at frame ${pin.frame}`);
      }
    },
  };
}
