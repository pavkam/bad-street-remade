import { UnitKind } from './kinds.mjs';

/**
 * The moves the game no longer has, by family, built from the game's own pieces: three player tables
 * (and routines) that no input or table selected (docs/evidence/removed-actor-routines.md, "Player moves kept
 * only for research"). The cue catalog lists them as requesters of the punch cue.
 */
export async function removedMoves() {
  const { step } = await import('../../../dist/units/shared/frames.js');
  const { unitPoses } = await import('../../../dist/units/families.js');
  const poses = unitPoses[UnitKind.Player].poses;
  const settle = step(poses.FightingStance, { ground: true, stop: true });

  return {
    player: [
      [
        'shortPunch',
        {
          strikeCue: 'punch',
          strike: step(poses.ComboFirstPunch),
          hit: { definition: 'knockdown', anchor: 44 },
          followThrough: step(poses.ComboFirstPunch, { milliseconds: 167 }),
          settle,
        },
      ],
      [
        'alternatePunch',
        {
          strikeCue: 'punch',
          strike: step(poses.ComboSecondPunch),
          hit: { definition: 'knockdown', anchor: 44 },
          followThrough: step(poses.ComboSecondPunch, { milliseconds: 167 }),
          settle,
        },
      ],
      [
        'shortStrike',
        {
          lungeShift: 4,
          lunge: step(poses.GrabArmsExtended, { milliseconds: 111 }),
          recoilShift: -20,
          recoil: step(poses.GrabLeanBack, { milliseconds: 111 }),
          recoverShift: 16,
          recover: step(poses.FightingStance),
        },
      ],
    ],
  };
}
