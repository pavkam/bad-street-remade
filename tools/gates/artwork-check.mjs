import { SIZE_MEASURES, StreetRoom } from '../../dist/game/entities/street-room.js';
import { castEntry } from '../../dist/game/entities/entry.js';
import { ENTITY_CAPACITY, MAX_ROOM_HOLDERS } from '../../dist/game/entities/entity-slots.js';
import { EntityKind } from '../../dist/game/entities/kinds.js';
import { ScriptSignal } from '../../dist/game/scripting.js';

/**
 * An author's tool (see docs/authoring-streets.md): a development-time check of a street's
 * encounter against the three limits an author cannot see in the script, in the order the engine
 * tests them when it spawns: at most two actors may use the room of the street at once (every enemy and
 * the speech bubble do), the five entity slots (the player takes one), and the room itself (the
 * motorcyclist takes both places, so it fits only beside nobody). The game plays no
 * part in it and its behaviour is unchanged: when a limit is hit the engine retries the spawn on
 * the next update, or skips it in a repeating wave, and this check says which spawns that happens
 * to.
 *
 * The script is run against a recording scene. A wave is a run of spawns with no wait, repeat or
 * timeout between them; it starts empty apart from the player. That under-reports: actors left
 * alive by an earlier wave are not counted, because only play knows when they leave.
 */

/** The name of an entity kind in messages: the kind's own name. */
function kindName(kind) {
  const found = Object.entries(EntityKind).find(([, value]) => value === kind);

  return found ? found[0] : `kind ${kind}`;
}

/** Records a street's calls: spawns grouped into waves, and where each wave ends. */
class RecordingScene {
  waves = [];
  open = undefined;

  constructor(artworkOf) {
    this.artworkOf = artworkOf;
  }

  closeWave(repeats) {
    if (this.open) {
      this.open.repeats = repeats;
      this.open = undefined;
    }
  }

  pause(repeats = false) {
    this.closeWave(repeats);

    return ScriptSignal.Continue;
  }

  spawn(cast, label, options = {}) {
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

    return ScriptSignal.Continue;
  }

  waitPast() {
    return this.pause();
  }

  waitForEnemies() {
    return this.pause();
  }

  repeatThrough() {
    return this.pause(true);
  }

  repeatWhileEnemiesRemain() {
    return this.pause(true);
  }

  triggerEnemyTimeouts() {
    this.closeWave(false);
  }

  pauseScrolling() {
    // Scrolling and checkpoints do not change what can be on screen.
  }

  resumeScrolling() {
    // Scrolling and checkpoints do not change what can be on screen.
  }

  advanceCheckpoint() {
    // Scrolling and checkpoints do not change what can be on screen.
  }

  resumeAtNextCheckpoint() {
    // Scrolling and checkpoints do not change what can be on screen.
  }
}

/** Run a street's stretches from restart point `first` on against the recording scene; a repeat runs once. */
function recordWaves(street, first, artworkOf) {
  const scene = new RecordingScene(artworkOf);

  for (const checkpoint of street.checkpoints.slice(first)) {
    const script = checkpoint.play(scene);

    // A repeat call is answered false, so each wave body runs once.
    for (let step = script.next(); step.done !== true; step = script.next(false)) {
      // Every call has already recorded itself; nothing else is read from the yielded signal.
    }
  }

  return scene;
}

/** The findings of the street played from restart point `entry`. `artworkOf` is the game's role table (kind to role, with its size). */
export function checkStreetEntry(street, entry, artworkOf) {
  const findings = [];
  const streetId = street.id;

  for (const wave of recordWaves(street, entry, artworkOf).waves) {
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
          streetId,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: holders.map((other) => other.label),
          message: `street ${String(streetId)} (restart point ${String(entry)}), wave "${first}": ${describe} comes while ${holders.map((other) => other.label).join(' and ')} already hold the ${String(MAX_ROOM_HOLDERS)} places for enemies; it ${outcome === 'waits' ? 'waits until one leaves' : 'is skipped'}`,
        });

        continue;
      }

      // The second: the player holds one slot, so four others fit; the fifth spawn does not.
      if (index + 1 > ENTITY_CAPACITY - 1) {
        findings.push({
          kind: 'entity-cap',
          streetId,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: wave.spawns
            .slice(0, index)
            .map((other) => `${other.label} (${kindName(other.kind)})`),
          message: `street ${String(streetId)} (restart point ${String(entry)}), wave "${first}": ${describe} is spawn ${String(index + 1)} of the wave, but the player and ${String(ENTITY_CAPACITY - 1)} others fill the ${String(ENTITY_CAPACITY)} entity slots; it ${outcome === 'waits' ? 'waits until one leaves' : 'is skipped'}`,
        });

        continue;
      }

      const { standing, blockers: blocking } = new StreetRoom(() => held).ask({ size: spawn.size });
      const blockers = blocking.map(({ label }) => label);

      if (standing === undefined) {
        findings.push({
          kind: 'no-room',
          streetId,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: blockers,
          message: `street ${String(streetId)} (restart point ${String(entry)}), wave "${first}": ${describe} needs room in the street, which is held by ${blockers.join(', ')}; it ${outcome === 'waits' ? 'waits until they leave' : 'is skipped'}`,
        });

        continue;
      }

      held.push({ standing, label: describe });
    }
  }

  return findings;
}

/** The findings of every restart point of a street. */
export function checkStreetArtwork(street, artworkOf) {
  return street.checkpoints.flatMap((_, index) => checkStreetEntry(street, index, artworkOf));
}
