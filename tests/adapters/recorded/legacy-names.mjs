import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { RECORDED_HITS } from './hit-numbers.mjs';
import { recordedNames } from './kind-numbers.mjs';
import { recordedAuthoring } from './recorded-authoring.mjs';
import { recordedSelectors } from './recorded-selectors.mjs';

// The names the authored tables had before moves, hits and exports dropped their actor's name
// (mafiosoNearAttack -> nearAttack, BulldogBite -> Bite, MAFIOSO_MOVES -> moves). The pins hash the
// values under their recorded names, so these tables map the new names back; nothing else about
// the pinned values changed.
/**
 * The moves the game no longer has, by family, built from the game's own pieces: three player tables
 * (and routines) that no input or table selected (docs/evidence/removed-actor-routines.md, "Player moves kept
 * only for research"). The pins hash the player's moves with them, in their old place ahead of
 * `combinationStrike`, and the cue catalog lists them as requesters of the punch cue.
 */
export async function removedMoves() {
  const { step } = await import('../../../dist/game/actors/shared/frames.js');
  const { actorPoses } = await import('../../../dist/game/actors/sheets.js');
  const { InteractionId } = await import('../../../dist/game/actors/interactions.js');
  const { SoundCueId } = await import('../../../dist/game/audio/sound-cues.js');
  const poses = actorPoses[EntityKind.Player].poses;
  const settle = step(poses.Ready, { ground: true, stop: true });

  return {
    player: [
      [
        'shortPunch',
        {
          strikeCue: SoundCueId.Punch,
          strike: step(poses.ShortPunch),
          hit: { definition: InteractionId.Knockdown, anchor: 44 },
          followThrough: step(poses.ShortPunch, { hold: 3 }),
          settle,
        },
      ],
      [
        'alternatePunch',
        {
          strikeCue: SoundCueId.Punch,
          strike: step(poses.AlternatePunch),
          hit: { definition: InteractionId.Knockdown, anchor: 44 },
          followThrough: step(poses.AlternatePunch, { hold: 3 }),
          settle,
        },
      ],
      [
        'shortStrike',
        {
          lungeShift: 4,
          lunge: step(poses.StrikeExtended, { hold: 2 }),
          recoilShift: -20,
          recoil: step(poses.StrikeRecoil, { hold: 2 }),
          recoverShift: 16,
          recover: step(poses.Ready),
        },
      ],
    ],
  };
}

const LEGACY_MOVES = {
  'player/moves': {
    export: 'PLAYER_MOVES',
    keys: {},
  },
  'mafioso/moves': {
    export: 'MAFIOSO_MOVES',
    keys: {
      walk: 'mafiosoWalk',
      fastWalk: 'mafiosoFastWalk',
      nearAttack: 'mafiosoNearAttack',
      patrol: 'mafiosoPatrol',
      enterBladeUp: 'mafiosoMarginApproach',
      marginAttack: 'mafiosoMarginAttack',
      fastAttack: 'mafiosoFastAttack',
      slowAttack: 'mafiosoSlowAttack',
      repeatedAttack: 'mafiosoRepeatedAttack',
      overheadSwing: 'mafiosoFirstStrike',
      upperThrust: 'mafiosoSecondStrike',
      lowerThrust: 'mafiosoThirdStrike',
      crossSlash: 'mafiosoFourthStrike',
    },
  },
  'mafioso/blade-moves': {
    export: 'MAFIOSO_BLADE_MOVES',
    keys: {},
  },
  'basket-baller/moves': {
    export: 'BASKET_BALLER_MOVES',
    keys: {
      patrol: 'basketBallerPatrol',
      walk: 'basketBallerWalk',
    },
  },
  'basket-baller/ball-moves': {
    export: 'BASKETBALL_MOVES',
    keys: {},
  },
  'granny/moves': {
    export: 'GRANNY_MOVES',
    keys: {
      patrol: 'grannyPatrol',
      rewardCheck: 'grannyRewardCheck',
      walk: 'grannyWalk',
      turn: 'grannyTurn',
      projectileAttack: 'grannyProjectileAttack',
    },
  },
  'gorilla/moves': {
    export: 'GORILLA_MOVES',
    keys: {
      nearAttack: 'gorillaNearAttack',
      projectileAttack: 'gorillaProjectileAttack',
      jumpAttack: 'gorillaJumpAttack',
      walk: 'gorillaWalk',
      leap: 'gorillaLeap',
      swingArms: 'swingGorillaArms',
    },
  },
  'gorilla/attack-moves': {
    export: 'GORILLA_ATTACK_MOVES',
    keys: {},
  },
  'bulldog/moves': {
    export: 'BULLDOG_MOVES',
    keys: {
      nearAttack: 'bulldogNearAttack',
      standingAttack: 'bulldogStandingAttack',
      soundAttack: 'bulldogSoundAttack',
      leapAttack: 'bulldogLeapAttack',
      linkedAttack: 'bulldogLinkedAttack',
      hop: 'bulldogHop',
    },
  },
  'karate/moves': {
    export: 'KARATE_GUY_MOVES',
    keys: {
      nearAttack: 'karateGuyNearAttack',
      linkedAttack: 'karateGuyLinkedAttack',
      walk: 'karateGuyWalk',
      firstProjectile: 'karateGuyFirstProjectile',
      secondProjectile: 'karateGuySecondProjectile',
    },
  },
  'karate/hands-moves': {
    export: 'KARATE_HANDS_MOVES',
    keys: {},
  },
  'fatty/moves': {
    export: 'FATTY_MOVES',
    keys: {
      strike: 'fattyStrike',
      walk: 'fattyWalk',
    },
  },
  'motorcyclist/moves': {
    export: 'MOTORCYCLIST_MOVES',
    keys: {
      impact: 'motorcyclistImpact',
      finishImpact: 'finishMotorcyclistImpact',
    },
  },
  'scalper/moves': {
    export: 'SCALPER_MOVES',
    keys: {
      patrol: 'scalperPatrol',
      playerEncounter: 'scalperPlayerEncounter',
      walk: 'scalperWalk',
      run: 'scalperRun',
    },
  },
  'props/speech-bubble-moves': {
    export: 'SPEECH_BUBBLE_MOVES',
    keys: {},
  },
  'props/thrown-object-moves': {
    export: 'THROWN_OBJECT_MOVES',
    keys: {},
  },
};

/** The hits as the recorded fixtures name them (new name -> recorded name). */
export const LEGACY_HIT_NAMES = {
  OuterStrike: 'MafiosoOuterStrike',
  Banana: 'GorillaBanana',
  Roll: 'KarateRoll',
  DiagonalBlast: 'KarateDiagonalBlast',
  HorizontalBlast: 'KarateHorizontalBlast',
  Bite: 'BulldogBite',
  Arms: 'GorillaArms',
  Belly: 'FattyBelly',
};

// The kind whose entity shows each module's poses: a pose of that sheet was recorded by its number
// in the sheet, any other as an absolute selector.
const OWNER_KINDS = {
  'player/moves': EntityKind.Player,
  'mafioso/moves': EntityKind.Mafioso,
  'mafioso/blade-moves': EntityKind.MafiosoBlade,
  'basket-baller/moves': EntityKind.BasketBaller,
  'basket-baller/ball-moves': EntityKind.Basketball,
  'granny/moves': EntityKind.Granny,
  // swingArms is played by the arms' own entity, the rest by the gorilla.
  'gorilla/moves': [EntityKind.Gorilla, EntityKind.GorillaAttack],
  'gorilla/attack-moves': EntityKind.GorillaAttack,
  'bulldog/moves': EntityKind.Bulldog,
  'karate/moves': EntityKind.KarateGuy,
  'karate/hands-moves': EntityKind.KarateHands,
  'fatty/moves': EntityKind.Fatty,
  'motorcyclist/moves': EntityKind.Motorcyclist,
  'scalper/moves': EntityKind.Scalper,
  'props/speech-bubble-moves': EntityKind.SpeechBubble,
  'props/thrown-object-moves': EntityKind.Bomb,
};

// The odds and lap counts moved out of the moves into `GameParameters.enemies`, as percent. The pins
// hash the moves as they were, with each odds as the draw's threshold (percent p was the threshold
// 200 - 2p) at its place among the move's fields: [move, field, after which field (null: first),
// the tuning's path, its form].
const RECORDED_TUNING = {
  'mafioso/moves': [
    ['nearAttack', 'declineThreshold', 'windUp', ['nearAttack', 'declinePercent']],
    ['patrol', 'keepHeadingThreshold', 'afterOverheadSwing', ['patrol', 'keepHeadingPercent']],
    ['patrol', 'attackThreshold', 'keepHeadingThreshold', ['patrol', 'attackPercent']],
    [
      'patrol',
      'skipSecondStrikeThreshold',
      'attackThreshold',
      ['patrol', 'skipSecondStrikePercent'],
    ],
    ['patrol', 'patrolLaps', 'skipSecondStrikeThreshold', ['patrol', 'patrolLaps'], 'count'],
    [
      'slowAttack',
      'skipRepeatsThreshold',
      'afterOverheadSwing',
      ['slowAttack', 'skipRepeatsPercent'],
    ],
    ['briefInterruption', 'skipFlinchThreshold', null, ['briefInterruption', 'skipFlinchPercent']],
  ],
  'scalper/moves': [
    ['playerEncounter', 'skipBombThreshold', 'offered', ['playerEncounter', 'skipBombPercent']],
  ],
  'gorilla/moves': [
    [
      'boundaryApproach',
      'jumpAgainThreshold',
      'beforeProjectile',
      ['boundaryApproach', 'jumpAgainPercent'],
    ],
  ],
  'karate/moves': [
    ['nearAttack', 'rollInsteadThreshold', null, ['nearAttack', 'rollInsteadPercent']],
  ],
  'bulldog/moves': [
    ['nearAttack', 'skipBarkThreshold', 'crouch', ['nearAttack', 'skipBarkPercent']],
  ],
  'granny/moves': [
    ['patrol', 'patrolLaps', null, ['patrol', 'patrolLaps'], 'count', 'create'],
    ['rewardCheck', 'showOffThreshold', 'earnedBonusBubble', ['rewardCheck', 'showOffPercent']],
  ],
  'basket-baller/moves': [
    ['patrol', 'dribbleAgainThreshold', null, ['patrol', 'throwAtOncePercent']],
  ],
};

/** A family's folder name as its key in `GameParameters.enemies` (basket-baller: basketBaller). */
function camelCase(folder) {
  return folder.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
}

/** The moves with the odds and counts of the family's tuning put back where the pins recorded them. */
async function withRecordedTuning(module, moves) {
  const entries = RECORDED_TUNING[module];

  if (entries === undefined) {
    return moves;
  }

  const { GameParameters } = await import('../../../dist/game/parameters.js');
  const tuning = GameParameters.enemies[camelCase(module.replace('/moves', ''))];
  let result = { ...moves };

  for (const [move, field, after, [group, name], form, create] of entries) {
    const value = tuning[group][name];
    const recorded = form === 'count' ? value : 200 - value * 2;
    const own = create === 'create' ? {} : result[move];
    const fields = Object.entries(own);
    const at = after === null ? 0 : fields.findIndex(([key]) => key === after) + 1;

    fields.splice(at, 0, [field, recorded]);

    // A move that held only the count is the first of its table.
    result =
      create === 'create'
        ? { [move]: Object.fromEntries(fields), ...result }
        : { ...result, [move]: Object.fromEntries(fields) };
  }

  return result;
}

/** [recorded export name, moves table under its recorded move names] for a family's moves module. */
/** The tables with the removed ones back in their old place, ahead of `combinationStrike`. */
function withRemovedMoves(authored, removed) {
  return Object.fromEntries(
    Object.entries(authored).flatMap(([key, value]) =>
      key === 'combinationStrike' ? [...removed, [key, value]] : [[key, value]],
    ),
  );
}

/** The player's table ends with the held guard, which the game no longer has (held-guard.mjs). */
async function withHeldGuard(moves) {
  const { step } = await import('../../../dist/game/actors/shared/frames.js');
  const { actorPoses } = await import('../../../dist/game/actors/sheets.js');
  const poses = actorPoses[EntityKind.Player].poses;

  return {
    ...moves,
    heldGuard: {
      duck: { frame: step(poses.GuardBent, { hold: 2 }), shiftBefore: -20 },
      ready: { frame: step(poses.Ready), shiftBefore: 20 },
    },
  };
}

/**
 * The player's moves with the record of a victim too heavy to lift spread into the four fields the
 * pins recorded, in its place (fattyStrain, fattyHealthCost, fattyHurtCue, fattyCollapse).
 */
function withRecordedFattyFields(moves) {
  return Object.fromEntries(
    Object.entries(moves).map(([name, move]) => [
      name,
      move.tooHeavy === undefined
        ? move
        : Object.fromEntries(
            Object.entries(move).flatMap(([key, value]) =>
              key === 'tooHeavy'
                ? [
                    ['fattyStrain', value.strain],
                    ['fattyHealthCost', value.healthCost],
                    ['fattyHurtCue', value.hurtCue],
                    ['fattyCollapse', value.collapse],
                  ]
                : [[key, value]],
            ),
          ),
    ]),
  );
}

/** The moves' field names that the pins recorded under other names (new name -> recorded name). */
const RECORDED_FIELDS = {
  afterOverheadSwing: 'afterFirstStrike',
  afterUpperThrust: 'afterSecondStrike',
};

/** A move with its fields under the names the pins recorded, in the same order. */
function recordedFields(move) {
  return typeof move !== 'object' || move === null || Array.isArray(move)
    ? move
    : Object.fromEntries(
        Object.entries(move).map(([field, value]) => [RECORDED_FIELDS[field] ?? field, value]),
      );
}

export async function legacyMoves(module) {
  const { export: exportName, keys } = LEGACY_MOVES[module];
  const ownerKind = OWNER_KINDS[module];
  const authored =
    module === 'props/thrown-object-moves'
      ? await thrownObjectMoves()
      : (await import(`../../../dist/game/actors/${module}.js`)).moves;
  const moves = await withRecordedTuning(
    module,
    module === 'player/moves'
      ? await withHeldGuard(
          withRemovedMoves(withRecordedFattyFields(authored), (await removedMoves()).player),
        )
      : authored,
  );

  return [
    exportName,
    recordedNames(
      recordedSelectors(
        recordedAuthoring(
          Object.fromEntries(
            Object.entries(moves).map(([key, value]) => [keys[key] ?? key, recordedFields(value)]),
          ),
        ),
        ownerKind,
      ),
    ),
  ];
}

/**
 * The thrown objects' one recorded table (THROWN_OBJECT_MOVES), as it was before the bomb, the heart
 * and the projectiles each took their own moves: the bomb's, the heart's and the projectile's moves
 * in the recorded order, and the projectile's expiry cue as the separate finishTravelingImpact move.
 */
export async function thrownObjectMoves(
  load = async (name) => (await import(`../../../dist/game/actors/props/${name}.js`)).moves,
) {
  const [bomb, heart, projectile] = await Promise.all([
    load('bomb-actor'),
    load('flying-heart-actor'),
    load('projectile-moves'),
  ]);
  const { expireCue, ...travelingImpact } = projectile.travelingImpact;

  return {
    ...bomb,
    ...heart,
    travelingImpact,
    finishTravelingImpact: { expireCue },
  };
}

/** The recorded members of the two hits the game no longer has. */
const UNREQUESTED_HITS = { unreferenced: 'Unreferenced', guard: 'Guard' };

/** The hits' enum as it was recorded: members under the recorded names, in value order, numbered. */
export function legacyHitIds(ids) {
  const memberOf = (hit) =>
    UNREQUESTED_HITS[hit] ?? Object.keys(ids).find((name) => ids[name] === hit);

  return Object.fromEntries(
    RECORDED_HITS.map((hit, number) => {
      const name = memberOf(hit);

      return [LEGACY_HIT_NAMES[name] ?? name, number];
    }),
  );
}

/** The recorded name of a move, given the dist path of the module that holds it. */
export function legacyMoveName(modulePath, key) {
  const module = modulePath.replace(/^game\/actors\//, '').replace(/\.js$/, '');

  return LEGACY_MOVES[module]?.keys[key] ?? key;
}

// The shared transformed-hit table named its fight cloud parts "curl" things before the cloud was
// named; the pin hashes them under those names, in their places.
const RECORDED_KEYS = {
  // The shake-off of a victim too heavy to lift was the fatty's struggle.
  shakeOff: 'fattyStruggle',
  fightCloudShift: 'curlShift',
  fightCloudSize: 'curledVariant',
  enterFightCloud: 'curlUp',
  spinInFightCloud: 'curlSpin',
};

/**
 * The shared combat moves with the transformed hit's fight cloud keys under their recorded names, and
 * the restore with the artwork it was told to give back by name (the transformation carries it now).
 */
export function recordedCombatMoves(combat) {
  const recorded = (move) =>
    Object.fromEntries(
      Object.entries(move).map(([key, value]) => [RECORDED_KEYS[key] ?? key, value]),
    );

  return {
    ...combat,
    ...Object.fromEntries(
      Object.entries(combat)
        .filter(([, move]) => move.shakeOff !== undefined)
        .map(([name, move]) => [name, recorded(move)]),
    ),
    restoreTransformedAsset: { restoreVariant: 'untransformed', ...combat.restoreTransformedAsset },
    transformedHitReaction: recorded(combat.transformedHitReaction),
  };
}
