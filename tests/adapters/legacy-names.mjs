import { EntityKind } from '../../dist/game/entities/kinds.js';
import { recordedSelectors } from './recorded-selectors.mjs';

// The names the authored tables had before moves, hits and exports dropped their actor's name
// (mafiosoNearAttack -> nearAttack, BulldogBite -> Bite, MAFIOSO_MOVES -> moves). The pins hash the
// values under their recorded names, so these tables map the new names back; nothing else about
// the pinned values changed.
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
      marginApproach: 'mafiosoMarginApproach',
      marginAttack: 'mafiosoMarginAttack',
      fastAttack: 'mafiosoFastAttack',
      slowAttack: 'mafiosoSlowAttack',
      repeatedAttack: 'mafiosoRepeatedAttack',
      firstStrike: 'mafiosoFirstStrike',
      secondStrike: 'mafiosoSecondStrike',
      thirdStrike: 'mafiosoThirdStrike',
      fourthStrike: 'mafiosoFourthStrike',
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

/** [recorded export name, moves table under its recorded move names] for a family's moves module. */
export async function legacyMoves(module) {
  const { export: exportName, keys } = LEGACY_MOVES[module];
  const ownerKind = OWNER_KINDS[module];
  const { moves: authored } = await import(`../../dist/game/actors/${module}.js`);
  const moves =
    module === 'props/thrown-object-moves' ? withFinishTravelingImpact(authored) : authored;

  return [
    exportName,
    recordedSelectors(
      Object.fromEntries(Object.entries(moves).map(([key, value]) => [keys[key] ?? key, value])),
      ownerKind,
    ),
  ];
}

/**
 * The projectile move carries its own expiry cue now (props/projectile-actor.ts); the pins hash it as
 * the separate finishTravelingImpact move it was.
 */
function withFinishTravelingImpact(moves) {
  const { expireCue, ...travelingImpact } = moves.travelingImpact;

  return { ...moves, travelingImpact, finishTravelingImpact: { expireCue } };
}

/** An enum object (InteractionId) with its members under the recorded names, in value order. */
export function legacyHitIds(ids) {
  return Object.fromEntries(
    Object.entries(ids).map(([name, value]) => [LEGACY_HIT_NAMES[name] ?? name, value]),
  );
}

/** The recorded name of a move, given the dist path of the module that holds it. */
export function legacyMoveName(modulePath, key) {
  const module = modulePath.replace(/^game\/actors\//, '').replace(/\.js$/, '');

  return LEGACY_MOVES[module]?.keys[key] ?? key;
}
