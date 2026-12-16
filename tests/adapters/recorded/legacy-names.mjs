import { ActorKind } from '../../../dist/game/actors/kinds.js';
import { RECORDED_HITS } from './hit-numbers.mjs';

// The names the authored tables had before moves, hits and exports dropped their actor's name
// (mafiosoNearAttack -> nearAttack, BulldogBite -> Bite, MAFIOSO_MOVES -> moves). The pins hash the
// values under their recorded names, so these tables map the new names back; nothing else about
// the pinned values changed.
/**
 * The moves the game no longer has, by family, built from the game's own pieces: three player tables
 * (and routines) that no input or table selected (docs/evidence/removed-actor-routines.md, "Player moves kept
 * only for research"). The cue catalog lists them as requesters of the punch cue.
 */
export async function removedMoves() {
  const { step } = await import('../../../dist/game/actors/shared/frames.js');
  const { actorPoses } = await import('../../../dist/game/actors/sheets.js');
  const { InteractionId } = await import('../../../dist/game/actors/interactions.js');
  const { SoundCueId } = await import('../../../dist/game/audio/sound-cues.js');
  const poses = actorPoses[ActorKind.Player].poses;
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
