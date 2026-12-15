import assert from 'node:assert/strict';
import test from 'node:test';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { traceBehavior, traceDigest } from './adapters/yield-trace.mjs';
import { transformedHitReaction } from '../dist/game/actors/combat/transform.js';
import {
  fourFrameExit,
  fourFrameWalk,
  heldGuard,
  standardExit,
  standardWalk,
  timedRemoval,
} from '../dist/game/actors/combat/locomotion.js';

// The long behavior generators, traced as they were before they were split into named
// sub-generators: every yielded signal with the entity's record after it, and every call to the
// actor's own methods. A split keeps the same yields in the same order, so each digest holds.
const SCENARIOS = {
  'transformed hit: curls, spins and gets up': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => transformedHitReaction(actor),
  },
  'transformed hit: spins until stamina is gone': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, true], isStaminaDepleted: [true, true, false] },
  },
  'transformed hit: no curled variant free': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, false, true] },
  },
  'transformed hit: no transform variant free': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [false] },
  },
  'transformed hit: cannot restore, leaves': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, true, false] },
  },
  'transformed hit: a fatty struggles free': {
    preset: SpawnPreset.Fatty,
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, true] },
  },
  'transformed hit: a fatty lands without restoring': {
    preset: SpawnPreset.Fatty,
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, false] },
  },
  'lift: slammed': {
    preset: SpawnPreset.MafiosoFromRight,
    method: 'heldLiftReaction',
    scripted: { replaceAsset: [true, true], linkedCommandMatches: [true, true, true] },
  },
  'lift: a fatty struggles free': {
    preset: SpawnPreset.Fatty,
    method: 'heldLiftReaction',
    scripted: { replaceAsset: [true, true] },
  },
  'lift: a fatty cannot restore': {
    preset: SpawnPreset.Fatty,
    method: 'heldLiftReaction',
    scripted: { replaceAsset: [true, false] },
  },
  'lift: no held variant free': {
    preset: SpawnPreset.MafiosoFromRight,
    method: 'heldLiftReaction',
    scripted: { replaceAsset: [false] },
  },
  'collectable: picked up at once': {
    preset: SpawnPreset.FlyingHeart,
    method: 'collectableApproach',
    scripted: { interact: [true] },
  },
  'collectable: bobs, then is collected': {
    preset: SpawnPreset.FlyingHeart,
    method: 'collectableApproach',
    scripted: { interact: [false, false, false, true] },
  },
  'collectable: bobs out and is removed': {
    preset: SpawnPreset.FlyingHeart,
    method: 'collectableApproach',
    scripted: { interact: Array(40).fill(false), isPastPickupTurnHeight: [false] },
  },
  'collectable: bobs out and turns around': {
    preset: SpawnPreset.FlyingHeart,
    method: 'collectableApproach',
    scripted: { interact: [...Array(40).fill(false), true], isPastPickupTurnHeight: [true] },
  },
  'granny: earned bonus bubble': {
    preset: SpawnPreset.GrannyFromRight,
    method: 'rewardCheck',
    scripted: { recordBonusProgress: [true] },
  },
  'granny: no show': {
    preset: SpawnPreset.GrannyFromRight,
    method: 'rewardCheck',
    scripted: { recordBonusProgress: [false], randomAtLeast: [false] },
  },
  'granny: show-off with lift-off': {
    preset: SpawnPreset.GrannyFromRight,
    method: 'rewardCheck',
    scripted: {
      recordBonusProgress: [false],
      randomAtLeast: [true, false],
      passesEntryLimit: [false],
      replaceAsset: [true],
    },
  },
  'granny: show-off without lift-off, entry limit passed': {
    preset: SpawnPreset.GrannyFromRight,
    method: 'rewardCheck',
    scripted: {
      recordBonusProgress: [false],
      randomAtLeast: [true, false],
      passesEntryLimit: [true],
      replaceAsset: [false],
    },
  },
  'gorilla: past the entry limit it just walks': {
    preset: SpawnPreset.Gorilla,
    method: 'boundaryApproach',
    scripted: { passesEntryLimit: [true] },
  },
  'gorilla: jumps, leaps and stalks': {
    preset: SpawnPreset.Gorilla,
    method: 'boundaryApproach',
    scripted: {
      passesEntryLimit: [false],
      randomAtLeast: [false],
      isPlayerWithinLeapRange: [false, true],
      isPlayerWithinMarginalReach: [false, true, false, true],
    },
  },
  'gorilla: jumps again before leaping': {
    preset: SpawnPreset.Gorilla,
    method: 'boundaryApproach',
    scripted: {
      passesEntryLimit: [false],
      randomAtLeast: [true, false],
      isPlayerWithinLeapRange: [true],
    },
  },
  'walk: the standard walk': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => standardWalk(actor),
  },
  'walk: the four-frame walk': {
    preset: SpawnPreset.GrannyFromRight,
    script: (actor) => fourFrameWalk(actor),
  },
  'exit: the standard exit walks until clear of the screen': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => standardExit(actor),
    scripted: { clearBoundaryModeAndCheckExitBand: [false, false, true] },
  },
  'exit: the standard exit when already clear': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => standardExit(actor),
    scripted: { clearBoundaryModeAndCheckExitBand: [true] },
  },
  'exit: the four-frame exit': {
    preset: SpawnPreset.GrannyFromRight,
    script: (actor) => fourFrameExit(actor),
    scripted: { clearBoundaryModeAndCheckExitBand: [false, true] },
  },
  'removal: a dead actor lies still, then is removed': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => timedRemoval(actor),
    scripted: { repeat: [true, true, false] },
  },
  'guard: held while the command is unchanged': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => heldGuard(actor),
    scripted: { commandUnchanged: [true, true, false] },
  },
  'guard: released at once': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => heldGuard(actor),
    scripted: { commandUnchanged: [false] },
  },
  'player: held linked strike misses': {
    preset: SpawnPreset.Player,
    slot: 0,
    via: 'attackMoves',
    method: 'heldLinkedStrike',
    scripted: { interact: [false] },
  },
  'player: held linked strike lifts and throws': {
    preset: SpawnPreset.MafiosoFromRight,
    slot: 0,
    via: 'attackMoves',
    method: 'heldLinkedStrike',
    scripted: { interact: [true] },
    setup: (game) => {
      const moves = game.actors.get(0).reactionMoves;
      let holds = 0;

      game.entities.items[0].target = game.entities.items[1];
      // The player holds the command through three looks, then lets go and throws.
      moves.compareFacingAdjustedPlayerCommand = () => ++holds < 4;
    },
  },
  'player: held linked strike strains against a fatty': {
    preset: SpawnPreset.Fatty,
    slot: 0,
    via: 'attackMoves',
    method: 'heldLinkedStrike',
    scripted: { interact: [true] },
    setup: (game) => {
      game.entities.items[0].target = game.entities.items[1];
    },
  },
};

// Recorded on the generators before they were split.
const PINNED = {
  'transformed hit: curls, spins and gets up':
    '52f2ffe96a52ea6ae4a74d19f8fef344c1174b333264540acff2a2c3caabb153',
  'transformed hit: spins until stamina is gone':
    'c57394ff916c775327d7fbf2266bf1d5ea605aafa3c2a660c368e33f8741032c',
  'transformed hit: no curled variant free':
    '43f54f4b35afc7d02062077ac0c2d78c5b7b146070d0255f15cb9ffcdd87e4a5',
  'transformed hit: no transform variant free':
    '65437e6b298080bd7979b3d82a22981544c207ef07bfe69d70d3f0af365fe018',
  'transformed hit: cannot restore, leaves':
    'b6917e4d8faad10c092d67ffbe015a694689b553f071d449ed3f856a71d85cf7',
  'transformed hit: a fatty struggles free':
    '59637e1d1cc4da22c5b54cd1e3d20f6df2d0d1227b12a01cb1e314c1880dff12',
  'transformed hit: a fatty lands without restoring':
    'b45009b65f655723f46b9aa0982d69eba3e2f39ce0c46a6da86dd29752a96407',
  'lift: slammed': '69a52e92cca9e073af5eb7cb969d2ebdbc0cd53a6ba58c25698de87459df3c50',
  'lift: a fatty struggles free':
    'a3f0998c148ac272a61da9257e400c2758c33e1a11547dc4dbe62b3d2caedcde',
  'lift: a fatty cannot restore':
    '21b2318821d3460f711b883f59a41052145343637ec39e069700e89233408a2e',
  'lift: no held variant free': '638a4737551a03ece1938b9b68152cec52b57d32b0dfec32085cf9e8ea4fff1a',
  'collectable: picked up at once':
    '5f4162de3b5855f06f4a6023b2d809ee346cd7ca1ed850e57889d6f867c05a32',
  'collectable: bobs, then is collected':
    'fa10b37e89165cfe7408db8425d42ef8179fd8cb72879591b9a85438c9bfef02',
  'collectable: bobs out and is removed':
    'b2c14048d632a5118a3de9f0c4d6abc7af1961cad75d6e5ce25d5761ad48ab30',
  'collectable: bobs out and turns around':
    'f457826cf44aceb691b7025669b43b5e9e2d0191888b1d62fb7463027f758038',
  'granny: earned bonus bubble': '811c880461b073ace9ee4fbc6d4e26333b37dcf28877afe09107fcb1ad4dd4ae',
  'granny: no show': '1c4cec037008cca35272cd7c1fc1190b8c840df2f6d34c7beebf013139f85072',
  'granny: show-off with lift-off':
    '4d11700285c0f9976ace37220086ce51a393c471aa7059ff3c76076684a50d5d',
  'granny: show-off without lift-off, entry limit passed':
    '90de2582967a2bb230cd2b05bb5bb0391ef1c8f75d73699d0366dfe950bb82c7',
  'gorilla: past the entry limit it just walks':
    'c6421c6f003e0a0b23c98f7bbb7916a369dbdcb6c27697994158b0a0bb2653aa',
  'gorilla: jumps, leaps and stalks':
    '8a3de01b10a44b477c7cfd165960632d1b0c8ccef942d773e60c658d7d75a5ed',
  'gorilla: jumps again before leaping':
    '4e2b3060b3c6610c79e38a1d2995568ed726b45c4051245c8bc4c981707474f0',
  'walk: the standard walk': 'f1915a6163a4eb1bb7083f5e557e4c0214924d0055f6e2ca4075fd50af0c8659',
  'walk: the four-frame walk': '84ca9c92b58ae4128a9f5fc1eb15e3f16cd26ae0abc6d9faf1386cdae6f446f3',
  'exit: the standard exit walks until clear of the screen':
    'beade23ca9a68c24538028f0991a83f5a81ed050cf6af6de8cd7d71d10deac48',
  'exit: the standard exit when already clear':
    '73f2ac755415ca401ad1d5328552aee504f3f0d6ca296f79d70824750c5d3f2d',
  'exit: the four-frame exit': '126724385080c0f8e66070cd034560f5c10adec405aba292878af747d4c404e7',
  'removal: a dead actor lies still, then is removed':
    'cb8710c26042072027ba87464a96b399ba26c342baa6f06813b94e8d02ff45a0',
  'guard: held while the command is unchanged':
    'a1c076a2bf3e21b002994cbed12ee26c474615b57c8220521a48c497d91cea0b',
  'guard: released at once': 'ad3e078876f176d3e7e8c708c1b59b7f770da5e8df5e2b2b61d70b430313f11f',
  'player: held linked strike misses':
    '8cec0418303d9caff3ca9954924c885110dcc8478c6d130b6c090a2d3e6fd9b6',
  'player: held linked strike lifts and throws':
    'c69a72648c4a752b0f818306f2e85e2161d9ff5b0776f7b01c552496ea992d0f',
  'player: held linked strike strains against a fatty':
    'c039c9b7aca4da8a9502922b914fb84cf506e087bf65938461233a334c248f84',
};

for (const [name, scenario] of Object.entries(SCENARIOS)) {
  test(`yield sequence: ${name}`, () => {
    const trace = traceBehavior(scenario);

    assert.ok(trace.length >= 1, 'the behavior runs');
    assert.equal(traceDigest(trace), PINNED[name], name);
  });
}
