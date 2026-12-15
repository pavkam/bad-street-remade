import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Facing } from '../dist/game/entities/motion-rules.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { traceBehavior, traceDigest } from './adapters/yield-trace.mjs';
import {
  finishComboReaction,
  finishLiftReaction,
  heldComboReaction,
  heldLiftReaction,
  restoreLiftAsset,
} from '../dist/game/actors/combat/lift.js';
import {
  finishHeldStrikeReaction,
  heldStrikeReaction,
} from '../dist/game/actors/combat/held-strike.js';
import {
  airborneHitReaction,
  forwardHitReaction,
  groundAndRefresh,
  linkedHitReaction,
  linkedKnockback,
  lowHitReaction,
  smallHitReaction,
  stoppedHitReaction,
  upperHitReaction,
} from '../dist/game/actors/combat/knockback.js';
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
    script: (actor) => heldLiftReaction(actor),
    scripted: { replaceAsset: [true, true], linkedCommandMatches: [true, true, true] },
  },
  'lift: a fatty struggles free': {
    preset: SpawnPreset.Fatty,
    script: (actor) => heldLiftReaction(actor),
    scripted: { replaceAsset: [true, true] },
  },
  'lift: a fatty cannot restore': {
    preset: SpawnPreset.Fatty,
    script: (actor) => heldLiftReaction(actor),
    scripted: { replaceAsset: [true, false] },
  },
  'lift: no held variant free': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => heldLiftReaction(actor),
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
  'lift: the held lift ends when the grab is released': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => finishLiftReaction(actor),
  },
  'lift: the lift asset is restored': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => restoreLiftAsset(actor),
  },
  'combo: held until the link is ready, then pulled and pushed': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => heldComboReaction(actor),
    scripted: { repeat: [true, false, true, true, false], isStaminaDepleted: [true, false] },
  },
  'combo: finishes interruptible': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => finishComboReaction(actor),
  },
  'held strike: sways and lunges while stamina lasts': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => heldStrikeReaction(actor),
    scripted: { isStaminaDepleted: [true, false, false] },
  },
  'held strike: finishes with a skid': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => finishHeldStrikeReaction(actor),
  },
  'knockback: linked knockback slides while the link is active': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => linkedKnockback(actor),
    scripted: { linkedActionActive: [true, true, false] },
  },
  'hit: low': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => lowHitReaction(actor),
  },
  'hit: upper': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => upperHitReaction(actor),
  },
  'hit: forward': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => forwardHitReaction(actor),
  },
  'hit: stopped': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => stoppedHitReaction(actor),
  },
  'hit: small': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => smallHitReaction(actor),
  },
  'hit: airborne': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => airborneHitReaction(actor),
  },
  'hit: linked': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => linkedHitReaction(actor),
  },
  'hit: grounded and refreshed': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => groundAndRefresh(actor),
  },
  'knockback: bulldog times out': {
    preset: SpawnPreset.Bulldog,
    method: 'timeoutKnockback',
    scripted: { linkedActionActive: [true, false] },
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

// Recorded on the generators before they were split, then re-recorded on 121ba56 (the code that
// still had the action-cycle steps as methods) with the adapter's CYCLE_STEPS rule and the direction
// and last selection in each step. They hold unchanged on the code after.
const PINNED = {
  'lift: the held lift ends when the grab is released':
    'fe96f1b248a3e67993a8124ca47360433528777530d516b831a06fa2c7f1fe44',
  'lift: the lift asset is restored':
    'bad680804633d631b653a7208632a7f3ce89d53af746025aa1bba6d6909359a7',
  'combo: held until the link is ready, then pulled and pushed':
    'b2bad04a766ba0343c8e148afe29327e4979aa334195f98f5c8967874eb52437',
  'combo: finishes interruptible':
    '522a5625e38ea3bc4c0925a60373b3cb11faee2adfd96b74d0f837e7de97e190',
  'held strike: sways and lunges while stamina lasts':
    'ceddfa19b0c7f5645b2cc6dc4e25a30665cbbd6af57fe54ae756363cd132d786',
  'held strike: finishes with a skid':
    '8ee7b66cbfc248f6cdc9aaef9ab45fdd2162e7f9ff8d2adeb8914399bd6965f9',
  'knockback: linked knockback slides while the link is active':
    'f374a77bd1710d3c019e76fdbad99bb75ee1f3a29b8bbc2a9801edf84b0cb1d2',
  'hit: low': 'fd94e9cc48abcc16898f29b0efa48b31baeedd9ce3ab9861c6e1820d0e54a8fd',
  'hit: upper': 'fda516ac8dc5510d42ef052091f91c4f4ea2541cb326f63754b51fbde54d3842',
  'hit: forward': '69e96466e2a77be39f73496af52cee59d4d44821b2fb9400b738c5c712b3d5d6',
  'hit: stopped': '9dbfa7281fd2b93315b1f8b413ef8f730f701b47a300a75fc8c89164fc7049f5',
  'hit: small': '4926ed235d5b1f17a57993add9459bc9b6ccb13d4ffa544ac46da2cd0144f561',
  'hit: airborne': '0d1a89f98288fe4e0d7eb2631b8de308faecd63b84016db81813562a48a3d8e3',
  'hit: linked': '1522ee6832ec0137797d632c6358ede82357f8d34e821815a10b75996ff638fe',
  'hit: grounded and refreshed': '22abff8fa2596765547c9f0ab88d9675921f5f88b774cf1fa628d2bc79a6169b',
  'knockback: bulldog times out':
    '8646751b2e906706aa4f37f7aa153ec10ec1e0cfde92e0caef0c331826940e94',
  'transformed hit: curls, spins and gets up':
    'fb94c8d4586b5a8f2f88b6b6459105601fb6aba2daef0f25843062faf54e321a',
  'transformed hit: spins until stamina is gone':
    '784ac04fbd98b15b942ef280efa22ee3ecd8d8ebaa669499e86f7a1f73b9ea98',
  'transformed hit: no curled variant free':
    'c1d749e17166a3058ffa780e7fcc051d4aab868840aae02f78e37f69b02f7da6',
  'transformed hit: no transform variant free':
    'bfc7e4b5f48d4f0210b17329bf424a6bec542a4a75f17f6a033fa2e5073f5244',
  'transformed hit: cannot restore, leaves':
    'a6da1631fbd96a319635cd9f18cc05718ded3a1afc52bd91635d0d730f64ec99',
  'transformed hit: a fatty struggles free':
    '3157f9807b002da8ad77f80b86b25d9036d6f1b37c5069c9697b27f9a1142f34',
  'transformed hit: a fatty lands without restoring':
    '6735f93d7d037227d0b23c3cfb40d9a301c05c2d49d5b4b8082df7dad3cabb5a',
  'lift: slammed': '4046dc145d216301958a64970d21365ba3925f85ad678619ddc76f4466d99a8a',
  'lift: a fatty struggles free':
    'f2aac712f4214b44a15d35cb6aa9e0181567c31849221ce9396d230431be86ec',
  'lift: a fatty cannot restore':
    '591c18d963c5fa9c769a5d9367212913739dc20835c16230bc8f702e72cfb1a4',
  'lift: no held variant free': '967a559ab5c3f50a41d6ae24e70a84478fe7c37d870b764f75aef4203c8a1b5a',
  'collectable: picked up at once':
    '55e3e9eefa2393e7d7c36e17fbbbd80e226addf69b5ba806516a19fae9ab83c6',
  'collectable: bobs, then is collected':
    '2a6e28b02f8f9e1e8c06f7a702967efa36cef73a8276741433a5998fabd31f8b',
  'collectable: bobs out and is removed':
    '79db61cdaf9b6f9d3df4ed83d2cd98f7e35dfa75580ca0dd0319c011b1d04711',
  'collectable: bobs out and turns around':
    'cff61dbf5d728b16b4b09d45b62b0228290a947dacd405af869dfc2feb30f0a3',
  'granny: earned bonus bubble': '969d841748d6f235fab846d49bc347671e407d60375d40f66a52dc2a9124048e',
  'granny: no show': '40c8ab381eec4103680a2fc321cb513dbe1e7fc9f9a8e00a7d93155c62a93ff7',
  'granny: show-off with lift-off':
    'a02111625605951d866ca1b0928d000555c2cd84eaedf94062008bd755d61c81',
  'granny: show-off without lift-off, entry limit passed':
    '4d29eae4dd0f11742a7bf468d6d7b2a2caaf156dffe35cfd873d1bd985ee7503',
  'gorilla: past the entry limit it just walks':
    '1e83bca6b00770566fb854d6a1d20187c47675972ece47093ab9421161bc964b',
  'gorilla: jumps, leaps and stalks':
    'ecf8f57460c02aacf3075545f8bb779b3f8b25955853760c24eada7e949c442a',
  'gorilla: jumps again before leaping':
    '8a3b2d8103b5ceabd80416c0ca3b6f7542822c67a1a70f20eea12c1129d4b4e8',
  'walk: the standard walk': 'bd6d879ed99855d3186ce03bb2d18445d800b701030b82183cc741f529176318',
  'walk: the four-frame walk': '6423f7fd49825c6b08d122f8225583ecbc3568075c8a92f991a9658f2b23cc1b',
  'exit: the standard exit walks until clear of the screen':
    '35d9b76e6876387e407260a07aeae7f21c1c2abd4413cec6e2533075fb58b8f2',
  'exit: the standard exit when already clear':
    '61d36f0ffdc75f89541e2f28835193fadcf1d1eb8ef308995cb8d37ead39753e',
  'exit: the four-frame exit': '97288532102395170e4d494d19cd666bef882ea58fafdef493d06b6fe9ad5a33',
  'removal: a dead actor lies still, then is removed':
    '4affa7ba8e0930cb34bbb6f51c26c1ea0a92a78a44db1ca27929dd407e4d2739',
  'guard: held while the command is unchanged':
    '269ecd83d5da61f8ff913ac63f615064b1b58ba8cdee6fc0d2bcd007f374d41a',
  'guard: released at once': '4520d3b930069a4fc3d111d13a168e3aaa27ee84a15010df1a0e6f8b9d20798c',
  'player: held linked strike misses':
    '72d1bb7f13c9fc36aedeb81885ab6babcf07864ae8e4bcdf47453870bcedfa2a',
  'player: held linked strike lifts and throws':
    '5af402959732aaf6e4c50ff350b5f09073a0db6db95703eca635ce701e33114c',
  'player: held linked strike strains against a fatty':
    '6343227fe5efa9ff4360ed58c1476662669d6c5b1956554da7fdb05f4b32ae92',
};

for (const [name, scenario] of Object.entries(SCENARIOS)) {
  test(`yield sequence: ${name}`, () => {
    const trace = traceBehavior(scenario);

    assert.ok(trace.length >= 1, 'the behavior runs');
    assert.equal(traceDigest(trace), PINNED[name], name);
  });
}

// The same scenarios under the detailed trace: the helper calls that step 2 of the single-actor-class
// work writes into their callers are not named, but the actor's whole record (and the player's and the
// shared counters) is taken after every remaining call as well as after every yield, so what a removed
// helper wrote, and when, is still in the digest. Recorded from the code before the helpers went
// (8894b33); `DETAILED_RECORDING=1 node --test tests/yield-sequences.test.mjs` prints the table.
// Scenarios only the detailed trace has: the effect's recovery and the facing snapshot, which no
// behavior above reaches. The motorcyclist recovers through beginFixedRecovery; a change of facing
// after the snapshot saves the action and takes a new snapshot.
const DETAILED_EXTRA = {
  'recovery: a fixed recovery begins, waits twice and appears': {
    preset: SpawnPreset.Motorcyclist,
    method: 'beginFixedRecovery',
    scripted: {
      advanceRecovery: [
        { ticksRemaining: 2, finished: true },
        { ticksRemaining: 0, finished: false },
      ],
    },
  },
  'recovery: a change of facing saves the action and takes a new snapshot': {
    preset: SpawnPreset.Motorcyclist,
    script: (actor) =>
      (function* () {
        actor.snapshotFacing();
        yield 'snapshot';
        actor.state.facing = actor.state.facing === Facing.Left ? Facing.Right : Facing.Left;
        actor.saveWhenFacingChanges();
        yield 'changed';
        actor.saveWhenFacingChanges();
        yield 'unchanged';
      })(),
  },
};
const ALL_DETAILED = { ...SCENARIOS, ...DETAILED_EXTRA };

const DETAILED = JSON.parse(
  readFileSync(new URL('./fixtures/yield-sequences-detailed.json', import.meta.url), 'utf8'),
);

if (process.env.DETAILED_RECORDING) {
  const table = {};

  for (const [name, scenario] of Object.entries(ALL_DETAILED)) {
    table[name] = traceDigest(traceBehavior({ ...scenario, detailed: true }));
  }

  console.log(`DETAILED_TABLE ${JSON.stringify(table)}`);
}

for (const [name, scenario] of Object.entries(ALL_DETAILED)) {
  test(`detailed yield sequence: ${name}`, () => {
    assert.equal(traceDigest(traceBehavior({ ...scenario, detailed: true })), DETAILED[name], name);
  });
}

test('detailed yield sequences: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(DETAILED), Object.keys(ALL_DETAILED));
});
