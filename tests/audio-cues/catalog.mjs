import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { composer } from '../../dist/audio/composer.js';
import { soundsOf } from '../adapters/audio-cue.mjs';
import { archivedComposer } from './archived-composer.mjs';
import { compareScore, scoredBeat } from '../adapters/recorded/score.mjs';
import { INNER_VOICES } from './inner-voices.mjs';
import {
  nameOfSound,
  RECORDED_CUES,
  recordedPriorities,
  selectorOfCue,
} from '../adapters/recorded/cue-numbers.mjs';
import { removedMoves } from '../adapters/recorded/legacy-names.mjs';

// catalog.json lists, for each cue, the phrases the original's three tracks play, and for each phrase its length and its
// instruments. The game's sounds are scripts of notes, so here each one is played through beside its
// tracks: it must be at the end of a phrase where the catalog is, and be played as its instruments have it.

/** The catalog as it was recorded. */
export const RECORDED_CATALOG = JSON.parse(
  readFileSync(new URL('catalog.json', import.meta.url), 'utf8'),
);

/** A looping track is played until it has come back to its loop this many times. */
const LOOPS_PLAYED = 2;

/** The phrases a track plays, in order, with every repeat and the loop played out; whether it ends. */
function phrasesOf(commands) {
  const phrases = [];
  let repeatsLeft = 0;
  let loops = 0;

  for (let position = 0; position < commands.length; position++) {
    const command = commands[position];

    if (typeof command === 'number') {
      phrases.push(command);
    } else if (command.kind === 'stop') {
      return { phrases, ends: true };
    } else if (command.kind === 'jump') {
      if (++loops > LOOPS_PLAYED) {
        break;
      }

      position = command.cursor - 1;
    } else {
      repeatsLeft = repeatsLeft === 0 ? command.count : repeatsLeft - 1;

      if (repeatsLeft > 0) {
        position = command.cursor - 1;
      }
    }
  }

  return { phrases, ends: false };
}

/**
 * What an instrument of the original's table does: it moves every note by so many octaves, which the game's
 * sounds have in the note itself, and sets a slide and a vibrato, which the composer does.
 */
export function instrumentFromArchive(patch) {
  return {
    octaves: patch.octaveOffset >= 128 ? patch.octaveOffset - 256 : patch.octaveOffset,
    slide: patch.glideEnabled ? patch.glideStep : undefined,
    vibrato: patch.vibratoEnabled
      ? {
          depth: patch.vibratoStep,
          halfCycleSteps: patch.vibratoPeriod,
          stepped: patch.vibratoGated !== 0,
        }
      : undefined,
  };
}

/**
 * Whether a beat is played as an instrument has it. Where the swing `begins` is not in the table: the original
 * took it from the sound before (tests/sound-departures.test.mjs compares what is heard).
 */
function isPlayedOn({ slide, vibrato }, instrument, archived) {
  return (
    ((!archived && !vibrato) || slide === instrument.slide) &&
    vibrato?.depth === instrument.vibrato?.depth &&
    vibrato?.halfCycleSteps === instrument.vibrato?.halfCycleSteps &&
    (vibrato?.stepped ?? false) === (instrument.vibrato?.stepped ?? false)
  );
}

/** What a voice of an effect is played on before the catalog names an instrument. */
const NO_INSTRUMENT = { octaves: 0, slide: undefined, vibrato: undefined };

/**
 * Takes one phrase from a voice: notes for its steps, each played on the instrument the catalog has there.
 * The catalog lists the instruments of a phrase in order, not where they change: one is taken up as soon as
 * a note fits it. The beats come back with the instrument changes between them, as the original had them.
 */
function takePhrase(voice, phrase, where) {
  const { steps, instruments } = RECORDED_CATALOG.patterns[phrase];
  const beats = [];
  const changes = [...instruments];
  let stepsLeft = steps;

  while (stepsLeft > 0) {
    const { done, value: beat } = voice.beats.next();

    assert.ok(!done, `${where}: the sound ends inside a phrase`);

    const next =
      changes.length > 0 && instrumentFromArchive(RECORDED_CATALOG.instruments[changes[0]]);

    // These two changes only set a slide rate on a plain note. Their positions
    // are inaudible until the following slide starts.
    const startsAt = phrase === 58 ? 2 : phrase === 70 && changes[0] === 29 ? 19 : 0;

    if (next && steps - stepsLeft >= startsAt && isPlayedOn(beat, next, voice.archived)) {
      voice.instrument = next;
      beats.push({ instrument: changes.shift() });
    }

    assert.ok(
      isPlayedOn(beat, voice.instrument, voice.archived),
      `${where}: a slide or a vibrato of its own`,
    );
    stepsLeft -= beat.steps;
    assert.ok(stepsLeft >= 0, `${where}: a note runs past the end of its phrase`);
    const scored = voice.archived ? beat : scoredBeat(beat, phrase, voice.instrument);

    voice.current.push(beat);
    voice.scored.push(scored);
    beats.push({ ...scored, sounds: asWritten(scored.sounds, voice.instrument) });
  }

  // What is left is for the notes of the next phrase.
  for (const change of changes) {
    voice.instrument = instrumentFromArchive(RECORDED_CATALOG.instruments[change]);
    beats.push({ instrument: change });
  }

  return beats;
}

/** A note as the original wrote it, before its instrument moved it. A rest is its lowest C, moved out of the range. */
function asWritten(sounds, { octaves }) {
  if (sounds === 'hold') {
    return sounds;
  }

  return sounds === 'rest'
    ? { pitch: 'C', octave: 0 }
    : { ...sounds, octave: sounds.octave - octaves };
}

/**
 * The three voices the catalog numbers: the game's first, the inner voice the game dropped (inner-voices.mjs)
 * and the game's second.
 */
function recordedVoices(sound) {
  const [first, second] = sound.voices;

  return [first, INNER_VOICES[nameOfSound(sound)], second];
}

/** The beats of every phrase of the catalog, taken from the game's sounds played beside its tracks. */
export async function playedPhrases(root) {
  const soundFor = await soundsOf(root);
  const played = [];

  for (const { cue, tracks } of RECORDED_CATALOG.cues) {
    const voices = recordedVoices(soundFor(cue));

    for (const { voice, commands } of tracks) {
      const { phrases, ends } = phrasesOf(commands);
      const archived = voice === 1 || RECORDED_CUES[cue].startsWith('unused-');
      const writer = archived ? archivedComposer() : composer();
      const beats = (voices[voice]?.(writer) ?? [])[Symbol.iterator]();
      const playing = { beats, instrument: NO_INSTRUMENT, archived, current: [], scored: [] };

      for (const phrase of phrases) {
        const where = `${RECORDED_CUES[cue]}, voice ${voice}, phrase ${phrase}`;
        const taken = takePhrase(playing, phrase, where);

        assert.deepEqual(taken, played[phrase] ?? taken, where);
        played[phrase] = taken;
      }

      if (!archived) {
        compareScore(playing.current, playing.scored, `${RECORDED_CUES[cue]}, voice ${voice}`);
      }

      if (ends) {
        assert.ok(beats.next().done, `${RECORDED_CUES[cue]}, voice ${voice}: the sound plays on`);
      }
    }
  }

  return played;
}

// The original's content hashes use its codes of notes and lengths.
const SPELLINGS = [
  'hold',
  ...['C', 'CSharp', 'D', 'DSharp', 'E', 'F', 'FSharp', 'G', 'GSharp', 'A', 'ASharp', 'B'],
];
const LENGTH_CODES = new Map([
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
/**
 * A hold has no octave, but the original's code for one held the octave of the note before it in the
 * phrase (0 when it opens the phrase), except in these two phrases, which open with a hold of octave 5 and 4.
 */
const OPENING_HOLD_OCTAVES = { 72: 4, 74: 5 };

/** The phrases and tracks in the original's codes, from the game's sounds and the catalog they are played beside. */
export async function originalScoreRecords(root) {
  const played = await playedPhrases(root);
  const NOTE_PATTERNS = played.map((beats, phrase) => {
    let octave = OPENING_HOLD_OCTAVES[phrase] ?? 0;

    return beats.map((beat) => {
      if (beat.instrument !== undefined) {
        return { kind: 'instrument', instrument: beat.instrument };
      }

      octave = beat.sounds.octave ?? octave;

      return {
        kind: 'note',
        note: SPELLINGS.indexOf(beat.sounds.pitch ?? 'hold'),
        octave,
        duration: LENGTH_CODES.get(beat.steps),
        articulation: beat.tied ? 64 : 0,
      };
    });
  });
  const SOUND_TRACKS = RECORDED_CATALOG.cues.flatMap(({ tracks }) => {
    const firstOfCue = Math.min(
      ...tracks.flatMap(({ commands }) =>
        commands.filter((command) => typeof command === 'number'),
      ),
    );

    return tracks.map(({ commands }) =>
      commands.map((command) =>
        typeof command === 'number'
          ? { kind: 'playPattern', pattern: command - firstOfCue }
          : command,
      ),
    );
  });

  return { NOTE_PATTERNS, SOUND_TRACKS };
}

/**
 * The cues of the actors whose code asks for them where it plays them: the
 * move under its recorded name.
 */
const CUES_IN_CLASS = {
  combat: {
    heavyKnockdown: { knockdownCue: 'knockdown' },
    timeoutKnockback: { hitCue: 'knockback' },
    linkedKnockback: { hitCue: 'knockback' },
    lowHitReaction: { hitCue: 'low-hit' },
    airborneHitReaction: { hitCue: 'low-hit' },
    spinningHitReaction: { hitCue: 'spinning-hit' },
    impactReaction: { hitCue: 'spinning-hit' },
    deathAnimation: { knockdownCue: 'knockdown' },
  },
  recovery: {
    beginFixedRecovery: { recoveryCue: 'recovery' },
    restartFacingRecovery: { recoveryCue: 'recovery' },
  },
  bulldog: { bulldogSoundAttack: { barkCue: 'bulldog-attack' } },
  gorilla: {
    gorillaJumpAttack: { landingCue: 'landing' },
    gorillaLeap: { landingCue: 'landing' },
  },
  granny: {
    grannyTurn: { turnCue: 'granny-turn' },
    grannyProjectileAttack: { throwCue: 'granny-projectile' },
  },
  mafioso: {
    mafiosoFirstStrike: { strikeCue: 'mafioso-outer-strike' },
    mafiosoSecondStrike: { strikeCue: 'mafioso-middle-strike' },
    mafiosoThirdStrike: { strikeCue: 'mafioso-middle-strike' },
    mafiosoFourthStrike: { strikeCue: 'mafioso-outer-strike' },
  },
  motorcyclist: {
    motorcyclistImpact: { impactCue: 'knockback' },
    finishMotorcyclistImpact: { finishCue: 'fuse-impact' },
  },
  player: {
    sweep: { hitCue: 'knockback' },
    raisedStrike: { hurtCue: 'knockback' },
    liftStrike: { hitCue: 'lift-strike' },
    forwardStrike: { hitCue: 'forward-strike' },
    extendedStrike: { hitCue: 'low-hit' },
    combinationStrike: { strikeCue: 'punch' },
    jumpKick: { takeoffCue: 'jump' },
    runningJump: { takeoffCue: 'jump', landingCue: 'landing' },
    standingJump: { takeoffCue: 'jump', landingCue: 'landing' },
    heldLinkedStrike: {
      liftCue: 'held-strike',
      hurtCue: 'knockback',
      throwCue: 'held-strike-finale',
    },
    slidingKnockdown: { knockdownCue: 'knockdown' },
  },
  'thrown-object': {
    bombFuse: { blastCue: 'fuse-impact' },
    collectableApproach: { pickupCue: 'extra-life' },
    travelingImpact: { hitCue: 'silence' },
    finishTravelingImpact: { expireCue: 'silence' },
  },
};

/** Which actions ask for each cue, and its priority, by selector. */
export async function requestsAndPriorities() {
  const uses = RECORDED_CATALOG.cues.map(() => []);
  const usesOf = (selector) => uses[selector - 1];

  usesOf(1).push('title/session/scene and effect return');
  usesOf(4).push('extra life award');

  // The moves the game no longer has come first, as their family's did in the original's order.
  const removed = await removedMoves();

  for (const family of Object.keys(CUES_IN_CLASS).sort()) {
    for (const [action, cues] of [
      ...(removed[family] ?? []),
      ...Object.entries(CUES_IN_CLASS[family]),
    ]) {
      const selectors = Object.entries(cues)
        .filter(([key]) => key.endsWith('Cue'))
        .map(([, cue]) => selectorOfCue(cue));

      for (const selector of new Set(selectors)) {
        // The purse and the invisible projectile ask for silence.
        usesOf(selector)?.push(`${family}.${action}`);
      }
    }
  }

  const priorities = recordedPriorities();

  return uses.map((requests, index) => ({
    cue: index + 1,
    requests,
    priority: priorities[index + 1],
  }));
}
