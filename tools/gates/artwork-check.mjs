import { SIZE_MEASURES } from '../../dist/units/unit-size.js';
import { StreetRoom } from '../../dist/playfield/room.js';
import { castEntry } from '../../dist/units/entry.js';
import { MAX_ROOM_HOLDERS } from '../../dist/playfield/street-units.js';
import { GameParameters } from '../../dist/parameters.js';
import { UnitKind } from '../../dist/units/kinds.js';
import { StreetSignal } from '../../dist/streets/engine/index.js';

/**
 * An author's tool (see docs/authoring-streets.md): a development-time check of a street's
 * encounter against the three limits an author cannot see in the script, in the order the engine
 * tests them when it spawns: at most two actors may use the room of the street at once (every enemy and
 * the speech bubble do), the street holds the player and four others, and the room itself (the
 * motorcyclist takes both places, so it fits only beside nobody). The game plays no
 * part in it and its behaviour is unchanged: when a limit is hit the engine retries the spawn on
 * the next update, or skips it in a repeating wave, and this check says which spawns that happens
 * to.
 *
 * The script is run against a recording scene. A wave is a run of spawns with no wait, repeat or
 * timeout between them; it starts empty apart from the player. That under-reports: actors left
 * alive by an earlier wave are not counted, because only play knows when they leave.
 */

/** A street holds the player and this many others. */
const MOST_OTHERS = GameParameters.street.mostOthers;

/** The name of an entity kind in messages: the kind's own name. */
function kindName(kind) {
  const found = Object.entries(UnitKind).find(([, value]) => value === kind);

  return found ? found[0] : `kind ${kind}`;
}

/** Records a street's calls: spawns grouped into waves, and where each wave ends. */
class RecordingScene {
  waves = [];
  open = undefined;

  constructor(street, artworkOf, spawns, streetIndex) {
    this.streetIndex = streetIndex;
    this.street = street;
    this.artworkOf = artworkOf;
    this.spawns = spawns;
  }

  /** A cast the game does not have is named by the street and the spawn's label. */
  checkCast(cast, label, from) {
    if (this.spawns && !Object.values(this.spawns).includes(castEntry(cast, from))) {
      throw new RangeError(
        `Street ${this.streetIndex + 1} names "${label}", a cast the game does not have`,
      );
    }
  }

  closeWave(repeats) {
    if (this.open) {
      this.open.repeats = repeats;
      this.open = undefined;
    }
  }

  pause(repeats = false) {
    this.closeWave(repeats);

    return StreetSignal.Continue;
  }

  /** Records the spawn; like the engine's, `yield*` gives back the enemy. */
  *spawn(cast, label, options = {}) {
    this.checkCast(cast, label, options.from);

    const { role } = castEntry(cast, options.from);
    const known = this.artworkOf(role);

    if (known === undefined) {
      throw new RangeError(`The spawn "${label}" names kind ${role}, which has no size`);
    }

    this.open ??= { spawns: [], repeats: false };

    if (this.open.spawns.length === 0) {
      this.waves.push(this.open);
    }

    this.open.spawns.push({ label, kind: role, size: known.size });
    yield StreetSignal.Continue;

    return options.from === undefined ? { cast, label } : { cast, label, from: options.from };
  }

  defeated(spawned) {
    return this.waitForEnemies(
      spawned.cast,
      spawned.label,
      spawned.from === undefined ? {} : { from: spawned.from },
    );
  }

  /** Scrolling and checkpoints do not change what can be on screen: the block plays as it is. */
  *focus(_label, body) {
    yield* body(this);
  }

  waitPast() {
    return this.pause();
  }

  /** The same two beats as the engine's scene, played against this recording. */
  *arriveAt(mark, leaving) {
    yield this.waitPast(mark);
    this.triggerEnemyTimeouts(leaving);
  }

  waitForEnemies(cast, label, which = {}) {
    this.checkCast(cast, label, which.from);

    return this.pause();
  }

  repeatThrough() {
    return this.pause(true);
  }

  repeatWhileEnemiesRemain(cast, label, which = {}) {
    this.checkCast(cast, label, which.from);

    return this.pause(true);
  }

  triggerEnemyTimeouts() {
    this.closeWave(false);
  }
}

/** The most calls a stretch may make: a script that never ends is named, not waited for. */
const MOST_STEPS = 10_000;

/** Run a street's stretches from restart point `first` on against the recording scene; a repeat runs once. */
function recordWaves(street, first, artworkOf, spawns, streetIndex) {
  const scene = new RecordingScene(street, artworkOf, spawns, streetIndex);

  for (const [index, checkpoint] of street.checkpoints.slice(first).entries()) {
    const script = checkpoint.play(scene);
    let steps = 0;

    // A repeat call is answered false, so each wave body runs once.
    for (let step = script.next(); step.done !== true; step = script.next(false)) {
      // Every call has already recorded itself; nothing else is read from the yielded signal.
      if (++steps > MOST_STEPS) {
        throw new RangeError(
          `Street ${streetIndex + 1}, stretch ${first + index}: no end after ${MOST_STEPS} calls (a loop that waits for a yes the check never gives?)`,
        );
      }
    }
  }

  return scene;
}

/**
 * The findings of the street played from restart point `entry`. `artworkOf` is the game's role table
 * (kind to role, with its size); `spawns`, when given, are the game's spawns by preset, and a cast
 * outside them is an error.
 */
export function checkStreetEntry(street, entry, artworkOf, spawns, streetIndex = 0) {
  const findings = [];

  for (const wave of recordWaves(street, entry, artworkOf, spawns, streetIndex).waves) {
    const held = [];
    const first = wave.spawns[0]?.label ?? '';
    const outcome = wave.repeats ? 'skipped' : 'waits';

    for (const [index, spawn] of wave.spawns.entries()) {
      const describe = `${spawn.label} (${kindName(spawn.kind)})`;

      // The engine's first test: two holders of shared artwork are all that may exist.
      const holders = held.filter((other) => SIZE_MEASURES[other.standing.size].usesRoom);

      if (SIZE_MEASURES[spawn.size].usesRoom && holders.length >= MAX_ROOM_HOLDERS) {
        findings.push({
          kind: 'enemy-limit',
          streetIndex,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: holders.map((other) => other.label),
          message: `street ${String(streetIndex + 1)} (restart point ${String(entry)}), wave "${first}": ${describe} comes while ${holders.map((other) => other.label).join(' and ')} already hold the ${String(MAX_ROOM_HOLDERS)} places for enemies; it ${outcome === 'waits' ? 'waits until one leaves' : 'is skipped'}`,
        });

        continue;
      }

      // The second: the street is full at so many others beside the player; the next spawn does not fit.
      if (index + 1 > MOST_OTHERS) {
        findings.push({
          kind: 'entity-cap',
          streetIndex,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: wave.spawns
            .slice(0, index)
            .map((other) => `${other.label} (${kindName(other.kind)})`),
          message: `street ${String(streetIndex + 1)} (restart point ${String(entry)}), wave "${first}": ${describe} is spawn ${String(index + 1)} of the wave, but the street is full with the player and ${String(MOST_OTHERS)} others; it ${outcome === 'waits' ? 'waits until one leaves' : 'is skipped'}`,
        });

        continue;
      }

      const { standing, blockers: blocking } = new StreetRoom(() => held).ask({ size: spawn.size });
      const blockers = blocking.map(({ label }) => label);

      if (standing === undefined) {
        findings.push({
          kind: 'no-room',
          streetIndex,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: blockers,
          message: `street ${String(streetIndex + 1)} (restart point ${String(entry)}), wave "${first}": ${describe} needs room in the street, which is held by ${blockers.join(', ')}; it ${outcome === 'waits' ? 'waits until they leave' : 'is skipped'}`,
        });

        continue;
      }

      held.push({ standing, label: describe });
    }
  }

  return findings;
}

/** The findings of every restart point of a street. */
export function checkStreetArtwork(street, artworkOf, spawns, streetIndex = 0) {
  return street.checkpoints.flatMap((_, index) =>
    checkStreetEntry(street, index, artworkOf, spawns, streetIndex),
  );
}
