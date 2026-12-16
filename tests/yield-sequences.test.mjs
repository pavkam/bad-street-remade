import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Facing } from '../dist/game/entities/motion-rules.js';
import { COMBAT_MOVES } from '../dist/game/actors/shared/combat-moves.js';
import { ScriptSignal } from '../dist/game/scripting.js';
import { SpawnPreset } from '../dist/game/entities/spawn-presets.js';
import { Impact } from '../dist/game/actors/action.js';
import { heldLinkedStrike } from '../dist/game/actors/player/attacks.js';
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
import {
  restoreTransformedAsset,
  transformedHitReaction,
} from '../dist/game/actors/combat/transform.js';
import { heldGuard } from './adapters/recorded/held-guard.mjs';
import {
  fourFrameExit,
  fourFrameWalk,
  standardExit,
  standardWalk,
  timedRemoval,
} from '../dist/game/actors/combat/locomotion.js';

// The long behavior generators, traced as they were before they were split into named
// sub-generators: every yielded signal, and the entity's record after it and after every call to the
// actor's own methods. A split keeps the same yields in the same order, so each digest holds.
const SCENARIOS = {
  'transformed hit: curls, spins and gets up': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Transform),
    script: (actor) => transformedHitReaction(actor),
  },
  'transformed hit: spins until stamina is gone': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Transform),
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, true], isStaminaDepleted: [true, true, false] },
  },
  'transformed hit: no curled variant free': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Transform),
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, false, true] },
  },
  'transformed hit: no transform variant free': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Transform),
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [false] },
  },
  'transformed hit: cannot restore, leaves': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Transform),
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, true, false] },
  },
  'transformed hit: a fatty struggles free': {
    preset: SpawnPreset.Fatty,
    start: (actor) => actor.impactResponse(Impact.Transform),
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, true] },
  },
  'transformed hit: a fatty lands without restoring': {
    preset: SpawnPreset.Fatty,
    start: (actor) => actor.impactResponse(Impact.Transform),
    script: (actor) => transformedHitReaction(actor),
    scripted: { replaceAsset: [true, false] },
  },
  'lift: slammed': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Lift),
    script: (actor) => heldLiftReaction(actor),
    scripted: { replaceAsset: [true, true], linkedCommandMatches: [true, true, true] },
  },
  'lift: a fatty struggles free': {
    preset: SpawnPreset.Fatty,
    start: (actor) => actor.impactResponse(Impact.Lift),
    script: (actor) => heldLiftReaction(actor),
    scripted: { replaceAsset: [true, true] },
  },
  'lift: a fatty cannot restore': {
    preset: SpawnPreset.Fatty,
    start: (actor) => actor.impactResponse(Impact.Lift),
    script: (actor) => heldLiftReaction(actor),
    scripted: { replaceAsset: [true, false] },
  },
  'lift: no held variant free': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Lift),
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
    start: (actor) => actor.impactResponse(Impact.Combination),
    script: (actor) => heldComboReaction(actor),
    scripted: { repeat: [true, false, true, true, false], isStaminaDepleted: [true, false] },
  },
  'combo: finishes interruptible': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => finishComboReaction(actor),
  },
  'held strike: sways and lunges while stamina lasts': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.HeldStrike),
    script: (actor) => heldStrikeReaction(actor),
    scripted: { isStaminaDepleted: [true, false, false] },
  },
  'held strike: finishes with a skid': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.HeldStrike),
    script: (actor) => finishHeldStrikeReaction(actor),
  },
  'knockback: linked knockback slides while the link is active': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Knockback),
    script: (actor) => linkedKnockback(actor),
    scripted: { linkedActionActive: [true, true, false] },
  },
  'hit: low': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Low),
    script: (actor) => lowHitReaction(actor),
  },
  'hit: upper': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Upper),
    script: (actor) => upperHitReaction(actor),
  },
  'hit: forward': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Forward),
    script: (actor) => forwardHitReaction(actor),
  },
  'hit: stopped': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Stagger),
    script: (actor) => stoppedHitReaction(actor),
  },
  'hit: small': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Light),
    script: (actor) => smallHitReaction(actor),
  },
  'hit: airborne': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Airborne),
    script: (actor) => airborneHitReaction(actor),
  },
  'hit: linked': {
    preset: SpawnPreset.MafiosoFromRight,
    start: (actor) => actor.impactResponse(Impact.Linked),
    script: (actor) => linkedHitReaction(actor),
  },
  'hit: grounded and refreshed': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) => groundAndRefresh(actor),
  },
  'knockback: bulldog times out': {
    preset: SpawnPreset.Bulldog,
    start: (actor) => actor.impactResponse(Impact.Knockback),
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
    start: (actor) => actor.deathResponse(),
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
    preset: SpawnPreset.MafiosoFromRight,
    slot: 0,
    script: (actor) => heldLinkedStrike(actor),
    scripted: { interact: [false] },
  },
  'player: held linked strike lifts and throws': {
    preset: SpawnPreset.MafiosoFromRight,
    slot: 0,
    script: (actor) => heldLinkedStrike(actor),
    scripted: { interact: [true] },
    setup: (game) => {
      const actor = game.actors.get(0);
      let holds = 0;

      game.entities.items[0].target = game.entities.items[1];
      // The player holds the command through three looks, then lets go and throws.
      const readSelection = actor.readSelection.bind(actor);

      // Only the held command's look (in reactions.ts) is scripted; the refresh reads the real controls.
      actor.readSelection = (controls) =>
        /player\/reactions\.js/.test(callerOf(new Error()))
          ? {
              identity:
                ++holds < 4
                  ? actor.control.lastSelection?.identity
                  : { kind: 'intent', name: 'let go' },
            }
          : readSelection(controls);
    },
  },
  'player: held linked strike strains against a fatty': {
    preset: SpawnPreset.Fatty,
    slot: 0,
    script: (actor) => heldLinkedStrike(actor),
    scripted: { interact: [true] },
    setup: (game) => {
      game.entities.items[0].target = game.entities.items[1];
    },
  },
};

// The digests were recorded on 8894b33, where the one-caller helpers (face's four, the artwork save and
// restore, the facing snapshot, the player-facing test, the prop's line draw) were still methods. The
// trace does not name those calls but takes the actor's whole record (and the player's and the shared
// counters) after every remaining call as well as after every yield, so what a helper wrote, and
// when, is still in the digest; the earlier table, which named every call, was retired with them.
// `DETAILED_RECORDING=1 node --test tests/yield-sequences.test.mjs` prints the table.
// Scenarios only the detailed trace has: the effect's recovery and the facing snapshot, which no
// behavior above reaches. The motorcyclist recovers through beginFixedRecovery; a change of facing
// after the snapshot saves the action and takes a new snapshot.
/** The first frame of the stack that is not this file or the trace adapter's proxy. */
const callerOf = (error) =>
  error.stack
    ?.split('\n')
    .slice(2)
    .find((line) => !/yield-trace|yield-sequences/.test(line)) ?? '';

const DETAILED_EXTRA = {
  // The restore of the transformed artwork is read afterwards: the actor really takes the transform
  // variant, saves the artwork it had, really takes the fight cloud one, and is restored to 'previous'.
  // Without the restore it would go back to the transform variant instead of the artwork it began with.
  'transformed hit: restored after a real curl, the original artwork returns': {
    preset: SpawnPreset.MafiosoFromRight,
    script: (actor) =>
      (function* () {
        const move = COMBAT_MOVES.transformedHitReaction;

        actor.replaceAsset(move.transformVariant);
        const untransformed = actor.state.previousArtwork;

        actor.replaceAsset(move.fightCloudVariant);
        yield* restoreTransformedAsset(actor, untransformed);
      })(),
  },
  // A suspended action resumes with the actor's resume selection as its last selection: the command
  // the actor reads afterwards (commandUnchanged) and the identity at each yield come from it.
  'resume: a suspended action resumes and the resume selection becomes the last one': {
    preset: SpawnPreset.Motorcyclist,
    script: (actor) =>
      (function* () {
        const selection = actor.control.defaultSelection;

        actor.control.resumeSelection = {
          ...selection,
          identity: { kind: 'intent', name: 'resumed' },
        };
        actor.saveFixedAction(function* () {
          yield ScriptSignal.Pause;
          yield ScriptSignal.Pause;
        });
        yield actor.resume();
        yield 'resumed';
      })(),
  },
  // The bulldog's leap is interrupted in the air by a linked attack that finds nothing to bite, so it
  // sets the leap aside, re-arms its reaction and resumes: the identity recorded afterwards is the
  // resume selection (found by a random comparison of two builds: a crowd, an impact, then resume).
  'resume: a bulldog whose linked attack finds nothing resumes the leap': {
    preset: SpawnPreset.Bulldog,
    script: (actor) =>
      (function* () {
        const selection = actor.control.defaultSelection;

        actor.control.resumeSelection = {
          ...selection,
          identity: { kind: 'intent', name: 'resumed' },
        };
        actor.setAsideAction();
        yield* actor.linkedAttack();
        yield 'resumed';
      })(),
  },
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

// The detailed trace of every scenario: the whole record after every call and every yield, with the
// actor's lifecycle plumbing and the one-caller helpers not named (see PLUMBING and INLINED_HELPERS in the
// adapter). Recorded on 3f7777b, before the actor classes were merged; the earlier table, which named
// the plumbing, was retired with the merge.
const DETAILED = JSON.parse(
  readFileSync(new URL('./fixtures/yield-sequences-detailed.json', import.meta.url), 'utf8'),
);

// `DETAILED_RECORDING=1 node --test tests/yield-sequences.test.mjs` prints the table.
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
