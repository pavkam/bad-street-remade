import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { hertzPerUnit } from './capture.mjs';
import { SoundCueId } from '../../dist/game/audio/sound-cues.js';
import { installUnreachableCues } from '../adapters/audio-cue.mjs';
import {
  RECORDED_CUES,
  recordedCueSelectors,
  recordedPriorities,
  selectorOfCue,
} from '../adapters/recorded/cue-numbers.mjs';
import { removedMoves } from '../adapters/recorded/legacy-names.mjs';

// Names for the original instrument slots belong to the historical correspondence.
const originalPatchOrder = [
  'low-octaves',
  'wide-vibrato',
  'rising-jump',
  'award-slide',
  'low-jump',
  'falling-slide',
  'octave-wrap',
  'rising-vibrato',
  'low-strike',
  'middle-strike',
  'high-strike',
  'tied-slide',
  'held-drone',
  'held-answer',
  'held-glide',
  'knockback-pulse',
  'projectile-slide',
  'impact-rise',
  'impact-fifth',
  'impact-top',
  'spinning-fifth',
  'bark-low',
  'bark-middle',
  'bark-high',
  'finale-attack',
  'projectile-rise',
  'lift-pickup',
  'lift-vibrato',
  'recovery-low',
  'recovery-tail',
  'recovery-middle',
  'recovery-high',
  'fuse-low',
  'fuse-pulse',
  'street-arpeggio',
  'street-pulse',
  'street-melody',
  'street-fanfare',
  'knockdown-vibrato',
];

export function nativePatchesFromArchive(instruments) {
  return Object.fromEntries(
    instruments.map((patch, index) => [
      originalPatchOrder[index],
      {
        transpose: patch.octaveOffset >= 128 ? patch.octaveOffset - 256 : patch.octaveOffset,
        gateOpen: (patch.gate & 1) !== 0,
        glideHz: patch.glideEnabled ? patch.glideStep * hertzPerUnit : null,
        vibrato: patch.vibratoEnabled
          ? {
              stepHz: patch.vibratoStep * hertzPerUnit,
              halfCycleSteps: patch.vibratoPeriod,
              stepped: patch.vibratoGated !== 0,
            }
          : null,
      },
    ]),
  );
}

// The original-content hashes use byte-era note and duration codes. The browser only
// receives named pitches, hertz, gate lengths and arranged bars from the build.
export async function originalScoreRecords(root) {
  const codec = await import(pathToFileURL(resolve(root, 'tools/build/score-codec.mjs')));
  const { SoundCueId } = await import(
    pathToFileURL(resolve(root, 'dist/game/audio/sound-cues.js'))
  );
  const unreachableDirectory = resolve(root, 'tests/audio-cues/unreachable-cues');
  // A build from before the cues had names reads its score by their selectors; the cues are listed in
  // the order of the recorded selectors whatever the build calls them.
  const { cues: read } = await (codec.cueNames === undefined
    ? codec.readScore(resolve(root, 'assets/music'), recordedCueSelectors(), unreachableDirectory)
    : codec.readScore(
        resolve(root, 'assets/music'),
        codec.cueNames(SoundCueId),
        unreachableDirectory,
      ));
  // The cues the recordings hold; a cue added since has no recording to be compared with.
  const cues = read
    .filter(({ name }) => RECORDED_CUES.includes(name))
    .sort((a, b) => selectorOfCue(a.name) - selectorOfCue(b.name));
  const spellings = ['hold', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const durationCode = new Map([
    [3, 0],
    [6, 1],
    [9, 2],
    [12, 3],
    [18, 4],
    [24, 5],
    [36, 6],
    [48, 7],
    [72, 8],
    [4, 10],
    [8, 11],
    [7, 12],
    [1, 14],
    [2, 15],
  ]);
  const SOUND_SEQUENCES = cues.map(({ definition }) => ({
    tracks: definition.tracks,
    patterns: definition.patterns.map((events) =>
      events.map((event) =>
        event.kind === 'instrument'
          ? { kind: event.kind, instrument: originalPatchOrder.indexOf(event.instrument) }
          : {
              kind: 'note',
              note: spellings.indexOf(event.spelling),
              octave: event.octave,
              duration: durationCode.get(event.steps),
              articulation: event.legato ? 64 : 0,
            },
      ),
    ),
  }));

  return {
    SOUND_SEQUENCES,
    NOTE_PATTERNS: SOUND_SEQUENCES.flatMap((c) => c.patterns),
    SOUND_TRACKS: SOUND_SEQUENCES.flatMap((c) => c.tracks),
  };
}

/** Families whose moves moved beside their actor class. */
const MOVES_MODULE = {
  combat: 'game/actors/shared/combat-moves.js',
  recovery: 'game/actors/shared/recovery-moves.js',
};

/**
 * The cues of the actors whose code asks for them where it plays them: the
 * move under its recorded name.
 */
const CUES_IN_CLASS = {
  bulldog: { bulldogSoundAttack: { barkCue: SoundCueId.BulldogAttack } },
  gorilla: {
    gorillaJumpAttack: { landingCue: SoundCueId.Landing },
    gorillaLeap: { landingCue: SoundCueId.Landing },
  },
  granny: {
    grannyTurn: { turnCue: SoundCueId.GrannyTurn },
    grannyProjectileAttack: { throwCue: SoundCueId.GrannyProjectile },
  },
  mafioso: {
    mafiosoFirstStrike: { strikeCue: SoundCueId.MafiosoOuterStrike },
    mafiosoSecondStrike: { strikeCue: SoundCueId.MafiosoMiddleStrike },
    mafiosoThirdStrike: { strikeCue: SoundCueId.MafiosoMiddleStrike },
    mafiosoFourthStrike: { strikeCue: SoundCueId.MafiosoOuterStrike },
  },
  motorcyclist: {
    motorcyclistImpact: { impactCue: SoundCueId.Knockback },
    finishMotorcyclistImpact: { finishCue: SoundCueId.FuseImpact },
  },
  player: {
    sweep: { hitCue: SoundCueId.Knockback },
    raisedStrike: { hurtCue: SoundCueId.Knockback },
    liftStrike: { hitCue: SoundCueId.LiftStrike },
    forwardStrike: { hitCue: SoundCueId.ForwardStrike },
    extendedStrike: { hitCue: SoundCueId.LowHit },
    combinationStrike: { strikeCue: SoundCueId.Punch },
    jumpKick: { takeoffCue: SoundCueId.Jump },
    runningJump: { takeoffCue: SoundCueId.Jump, landingCue: SoundCueId.Landing },
    standingJump: { takeoffCue: SoundCueId.Jump, landingCue: SoundCueId.Landing },
    heldLinkedStrike: {
      liftCue: SoundCueId.HeldStrike,
      hurtCue: SoundCueId.Knockback,
      throwCue: SoundCueId.HeldStrikeFinale,
    },
    slidingKnockdown: { knockdownCue: SoundCueId.Knockdown },
  },
  'thrown-object': {
    bombFuse: { blastCue: SoundCueId.FuseImpact },
    collectableApproach: { pickupCue: SoundCueId.ExtraLife },
    travelingImpact: { hitCue: SoundCueId.Silence },
    finishTravelingImpact: { expireCue: SoundCueId.Silence },
  },
};

/** A move whose victim is too heavy to lift recorded the cue of that strain as `fattyHurtCue`. */
function withRecordedFattyCue(animation) {
  return animation.tooHeavy === undefined
    ? animation
    : { ...animation, fattyHurtCue: animation.tooHeavy.hurtCue };
}

export async function catalog(root) {
  const module = (name) => import(pathToFileURL(resolve(root, 'dist', name)));
  const { NOTE_PATTERNS, SOUND_TRACKS, SOUND_SEQUENCES } = await originalScoreRecords(root);
  const NOTE_DURATIONS = [2, 5, 8, 11, 17, 23, 35, 47, 71, 1, 3, 7, 6, 4, 1, 1];
  const actors = [
    'bulldog',
    'combat',
    'gorilla',
    'granny',
    'mafioso',
    'motorcyclist',
    'player',
    'recovery',
    'thrown-object',
  ];
  const uses = Array.from({ length: 24 }, () => []);

  uses[1].push('title/session/scene and effect return');
  uses[4].push('extra life award');

  for (const family of actors) {
    const movesModule = MOVES_MODULE[family] ?? `data/actor-animations/${family}.js`;
    const { ANIMATION_CONTENT, ...exports } = CUES_IN_CLASS[family]
      ? { moves: CUES_IN_CLASS[family] }
      : await module(movesModule);

    // Moves authored as named parts (e.g. PLAYER_MOVES) name each cue request `<name>Cue`;
    // older entries list theirs in a `sounds` array. Moves are scanned first, in source order.
    const named = [
      ...((await removedMoves())[family] ?? []),
      ...Object.values(exports).flatMap((moves) => Object.entries(moves)),
    ].map(([action, animation]) => [action, withRecordedFattyCue(animation)]);

    for (const [action, animation] of [...named, ...Object.entries(ANIMATION_CONTENT ?? {})]) {
      const selections = [
        ...(animation.sounds ?? []),
        ...Object.entries(animation)
          .filter(([key, value]) => key.endsWith('Cue') && typeof value !== 'object')
          .map(([, value]) => selectorOfCue(value)),
      ];

      for (const selection of new Set(selections)) {
        uses[selection % 128].push(`${family}.${action}`);
      }
    }
  }

  const soundCues = await module('game/audio/sound-cues.js');

  installUnreachableCues(soundCues);
  const priorities = recordedPriorities(soundCues);
  const patterns = NOTE_PATTERNS.map((events, pattern) => ({
    pattern,
    steps: events.reduce(
      (steps, event) =>
        event.kind === 'note'
          ? steps + NOTE_DURATIONS[event.duration] + Number(event.duration !== 14)
          : steps,
      0,
    ),
    instruments: events
      .filter((event) => event.kind === 'instrument')
      .map((event) => event.instrument),
  }));
  const cues = SOUND_SEQUENCES.map((sequence, index) => ({
    cue: index + 1,
    requests: uses[index + 1],
    priority: priorities[index + 1],
    tracks: sequence.tracks.map((commands, voice) => ({
      track: SOUND_TRACKS.indexOf(commands),
      voice,
      commands: commands.map((command) => {
        if (command.kind === 'playPattern') {
          return NOTE_PATTERNS.indexOf(sequence.patterns[command.pattern]);
        }

        return command;
      }),
    })),
  }));

  return { cues, patterns };
}
