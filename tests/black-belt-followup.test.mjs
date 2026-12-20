import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnBehavior } from '../dist/units/action.js';
import { game as createGame } from '../dist/game/game.js';
import { bringIn } from './adapters/street-units.mjs';
import { startCast } from './adapters/play-stage.mjs';

for (const [behavior, expected] of [
  [SpawnBehavior.FastApproach, 'roll-sideways'],
  [SpawnBehavior.MarginApproach, 'roll-knees-tucked'],
]) {
  test(`Black Belt checks the partner's last action before a linked attack during ${behavior}`, () => {
    const stage = startCast({
      playerX: 100,
      cast: [
        { preset: 'black-belt', x: 145 },
        { preset: 'thug-from-right', x: 210 },
      ],
    });
    const [, fighter, partner] = stage.game.playfield.units.present();

    fighter.takePartner(partner.state);
    partner.control.lastSelection = partner.initialBehavior(behavior);
    fighter.beginBehavior({ create: () => fighter.linkedAttack() });
    stage.update();
    assert.equal(fighter.state.shownPose.image, `black-belt/${expected}`);
  });
}

test('only the corresponding starting action of each linked enemy or effect blocks the strike', () => {
  for (const [preset, blocks, allows] of [
    ['thug-from-right', SpawnBehavior.FastApproach, SpawnBehavior.MarginApproach],
    ['speech-bubble', SpawnBehavior.ExclamationBubble, SpawnBehavior.NiceDogBubble],
  ]) {
    const game = createGame();

    const target = bringIn(game, preset);

    assert.equal(target.initialBehavior(blocks).allowsLinkedFollowup, false, blocks);
    assert.equal(target.initialBehavior(allows).allowsLinkedFollowup, true, allows);
  }
});
