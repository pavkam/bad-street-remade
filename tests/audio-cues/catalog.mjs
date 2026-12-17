import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { soundsOf } from '../adapters/audio-cue.mjs';
import { recordedPriorities, selectorOfCue } from '../adapters/recorded/cue-numbers.mjs';
import { removedMoves } from '../adapters/recorded/legacy-names.mjs';

// catalog.json lists, for each cue, the phrases its three tracks play, and for each phrase its length and its
// instruments. The game's sounds are scripts of notes, so here each one is played through beside its
// tracks: it must be at the end of a phrase where the catalog is.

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

/** An instrument of the original's table as the game's sounds write it. */
export function instrumentFromArchive(patch) {
  return {
    transpose: patch.octaveOffset >= 128 ? patch.octaveOffset - 256 : patch.octaveOffset,
    glide: patch.glideEnabled ? patch.glideStep : undefined,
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
 * The same, with what a sound leaves out written out. Where the swing `begins` is not in the table: the
 * original took it from the sound before (tests/sound-departures.test.mjs compares what is heard).
 */
function completeInstrument({ transpose = 0, glide, vibrato }) {
  if (!vibrato) {
    return { transpose, glide, vibrato: undefined };
  }

  const { depth, halfCycleSteps, stepped = false } = vibrato;

  return { transpose, glide, vibrato: { depth, halfCycleSteps, stepped } };
}

/** Takes one phrase from a voice: the instruments the catalog lists for it and notes for its steps. */
function takePhrase(voice, { steps, instruments }, where) {
  const beats = [];
  let stepsLeft = steps;
  let instrumentsLeft = instruments.length;

  while (stepsLeft > 0 || instrumentsLeft > 0) {
    const { done, value: beat } = voice.next();

    assert.ok(!done, `${where}: the sound ends inside a phrase`);

    if (beat.kind === 'instrument') {
      const recorded =
        RECORDED_CATALOG.instruments[instruments[instruments.length - instrumentsLeft]];

      assert.ok(recorded, `${where}: an instrument the catalog does not list`);
      assert.deepEqual(
        completeInstrument(beat.instrument),
        completeInstrument(instrumentFromArchive(recorded)),
        where,
      );
      instrumentsLeft--;
    } else {
      stepsLeft -= beat.steps;
      assert.ok(stepsLeft >= 0, `${where}: a note runs past the end of its phrase`);
    }

    beats.push(beat);
  }

  return beats;
}

/** The beats of every phrase of the catalog, taken from the game's sounds played beside its tracks. */
export async function playedPhrases(root) {
  const soundFor = await soundsOf(root);
  const played = [];

  for (const { cue, tracks } of RECORDED_CATALOG.cues) {
    const { name, voices } = soundFor(cue);

    for (const { voice, commands } of tracks) {
      const { phrases, ends } = phrasesOf(commands);
      const beats = (voices[voice]?.() ?? [])[Symbol.iterator]();

      for (const phrase of phrases) {
        const where = `${name}, voice ${voice}, phrase ${phrase}`;
        const taken = takePhrase(beats, RECORDED_CATALOG.patterns[phrase], where);

        assert.deepEqual(taken, played[phrase] ?? taken, where);
        played[phrase] = taken;
      }

      if (ends) {
        assert.ok(beats.next().done, `${name}, voice ${voice}: the sound plays on`);
      }
    }
  }

  return played;
}

// The original's content hashes use its codes of notes and lengths.
const SPELLINGS = ['hold', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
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

    return beats.map((beat, index) => {
      if (beat.kind === 'instrument') {
        const before = beats.slice(0, index).filter(({ kind }) => kind === 'instrument').length;

        return {
          kind: 'instrument',
          instrument: RECORDED_CATALOG.patterns[phrase].instruments[before],
        };
      }

      octave = beat.octave ?? octave;

      return {
        kind: 'note',
        note: SPELLINGS.indexOf(beat.pitch ?? 'hold'),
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

/** Which actions ask for each cue, and its strength, by selector. */
export async function requestsAndPriorities(root) {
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

  const priorities = recordedPriorities(await soundsOf(root));

  return uses.map((requests, index) => ({
    cue: index + 1,
    requests,
    priority: priorities[index + 1],
  }));
}
