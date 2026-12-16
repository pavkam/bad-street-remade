import assert from 'node:assert/strict';
import test from 'node:test';
import { PlayerMovementMoves } from '../dist/game/actors/player/movement.js';
import { GameParameters } from '../dist/game/parameters.js';

// The arc a jump takes for every momentum the player can hold when he jumps, against the original's
// rule written out: add 65, saturate at 255, then below 195 the low tucked arc, below 255 the high
// raised one, else the low raised one. Pins the cap to 255: 250, 254, 256 and 260 each change some arc.
const arcs = { lowTuck: 'lowTuck', highRaised: 'highRaised', lowRaised: 'lowRaised' };

test('every starting jump momentum picks the original arc and saturates at 255', () => {
  assert.equal(GameParameters.jump.momentumCap, 255);

  for (let momentum = 0; momentum < 256; momentum++) {
    const player = { jumpMomentum: momentum };
    const moves = new PlayerMovementMoves({ game: { sharedByKind: { player } } });
    const after = Math.min(momentum + 65, 255);
    const expected = after < 195 ? 'lowTuck' : after < 255 ? 'highRaised' : 'lowRaised';

    assert.equal(moves.selectJumpArc(arcs), expected, `momentum ${String(momentum)}`);
    assert.equal(player.jumpMomentum, after);
  }
});
