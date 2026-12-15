import { artworkRegionsOverlap, type AssetVariantDefinition } from '../entities/artwork-rules.js';
import { castEntry, type EnemyCast, type EntrySide } from '../entities/entry.js';
import { ENTITY_CAPACITY, MAX_SHARED_ASSET_OWNERS } from '../entities/entity-slots.js';
import { EntityKind } from '../entities/kinds.js';
import { type ScriptSequence, ScriptSignal } from '../scripting.js';
import type { SpawnOptions } from './encounter.js';
import type { StreetCheckpoint, StreetScenario } from './definition.js';

/**
 * A development-time check of a street's encounter against the three limits an author cannot see in
 * the script, in the order the engine tests them when it spawns: at most two actors may hold shared
 * artwork at once (every enemy and the speech bubble do), the five entity slots (the player takes
 * one), and the artwork budget (the motorcyclist's picture covers the whole field, so it fits only
 * beside nobody). The game plays no part in it and its
 * behaviour is unchanged: when a limit is hit the engine retries the spawn on the next update, or
 * skips it in a repeating wave, and this check says which spawns that happens to.
 *
 * The script is run against a recording scene. A wave is a run of spawns with no wait, repeat or
 * timeout between them; it starts empty apart from the player. That under-reports: actors left alive by
 * an earlier wave are not counted, because only play knows when they leave.
 */

/** What a kind needs of the artwork budget; a game passes its own kinds' artwork beside the originals. */
export interface KindArtwork {
  readonly artwork: AssetVariantDefinition;
}

export type ArtworkFindingKind = 'enemy-limit' | 'entity-cap' | 'artwork-region';

/** One spawn the limits keep from being on screen together with the rest of its wave. */
export interface ArtworkFinding {
  readonly kind: ArtworkFindingKind;
  readonly streetId: number;
  readonly entry: StreetCheckpoint;
  /** The label of the wave's first spawn. */
  readonly wave: string;
  /** What the engine does with the spawn: retry until room, or skip it (the wave repeats). */
  readonly outcome: 'waits' | 'skipped';
  readonly spawn: string;
  /** The spawns of the wave already holding what this one needs. */
  readonly conflictsWith: readonly string[];
  readonly message: string;
}

interface WaveSpawn {
  readonly label: string;
  readonly kind: number;
  readonly artwork: AssetVariantDefinition;
}

/** The name of an entity kind in messages: the original kinds by name, others by number. */
function kindName(kind: number): string {
  const found = Object.entries(EntityKind).find(([, value]) => value === kind);

  return found ? found[0] : `kind ${String(kind)}`;
}

/** Records a scenario's calls: spawns grouped into waves, and where each wave ends. */
class RecordingScene {
  readonly waves: { spawns: WaveSpawn[]; repeats: boolean }[] = [];
  private open: { spawns: WaveSpawn[]; repeats: boolean } | undefined;

  constructor(private readonly artworkOf: (kind: number) => KindArtwork | undefined) {}

  private closeWave(repeats: boolean): void {
    if (this.open) {
      this.open.repeats = repeats;
      this.open = undefined;
    }
  }

  private pause(repeats = false): ScriptSignal {
    this.closeWave(repeats);

    return ScriptSignal.Continue;
  }

  spawnPlayer(): ScriptSignal {
    return ScriptSignal.Continue;
  }

  spawn(cast: EnemyCast, label: string, options: SpawnOptions = {}): ScriptSignal {
    const { role } = castEntry(cast, options.from);
    const known = this.artworkOf(role);

    if (known === undefined) {
      throw new RangeError(`The spawn "${label}" names kind ${String(role)}, which has no artwork`);
    }

    this.open ??= { spawns: [], repeats: false };

    if (this.open.spawns.length === 0) {
      this.waves.push(this.open);
    }

    this.open.spawns.push({ label, kind: role, artwork: known.artwork });

    return ScriptSignal.Continue;
  }

  waitPast(): ScriptSignal {
    return this.pause();
  }

  waitForEnemies(_cast: EnemyCast, _label: string, _which?: { from?: EntrySide }): ScriptSignal {
    return this.pause();
  }

  repeatThrough(): ScriptSignal {
    return this.pause(true);
  }

  repeatWhileEnemiesRemain(): ScriptSignal {
    return this.pause(true);
  }

  triggerEnemyTimeouts(): void {
    this.closeWave(false);
  }

  pauseScrolling(): void {
    // Scrolling and checkpoints do not change what can be on screen.
  }

  resumeScrolling(): void {
    // Scrolling and checkpoints do not change what can be on screen.
  }

  advanceCheckpoint(): void {
    // Scrolling and checkpoints do not change what can be on screen.
  }

  resumeAtNextCheckpoint(): void {
    // Scrolling and checkpoints do not change what can be on screen.
  }
}

/** Run a scenario's script from one entry against the recording scene; a repeating wave runs once. */
function recordWaves(
  scenario: StreetScenario,
  entry: StreetCheckpoint,
  artworkOf: (kind: number) => KindArtwork | undefined,
): RecordingScene {
  const scene = new RecordingScene(artworkOf);
  const script: ScriptSequence<boolean> = scenario.play(scene, entry);

  // A repeat call is answered false, so each wave body runs once.
  for (let step = script.next(); step.done !== true; step = script.next(false)) {
    // Every call has already recorded itself; nothing else is read from the yielded signal.
  }

  return scene;
}

/**
 * Where a variant can be placed beside the ones held, twin included, or who blocks it. It restates
 * the allocator's rule (EntityAssets.selectAvailableAssetVariant) and tests/artwork-check.test.mjs
 * compares the two over every ordered pair of kinds, so they cannot drift.
 */
export function placeArtwork(
  requested: AssetVariantDefinition,
  held: readonly { artwork: AssetVariantDefinition; label: string }[],
): { placed: AssetVariantDefinition | undefined; blockers: string[] } {
  const attempts = requested.twin === undefined ? [requested] : [requested, requested.twin];
  const blockers: string[] = [];

  for (const attempt of attempts) {
    const here = held
      .filter((other) =>
        attempt.shared
          ? other.artwork.shared && artworkRegionsOverlap(other.artwork, attempt)
          : other.artwork === attempt,
      )
      .map((other) => other.label);

    if (here.length === 0) {
      return { placed: attempt, blockers: [] };
    }

    blockers.push(...here.filter((label) => !blockers.includes(label)));
  }

  return { placed: undefined, blockers };
}

/** The findings of one street entry. `artworkOf` is the game's role table (kind to artwork). */
export function checkStreetEntry(
  scenario: StreetScenario,
  entry: StreetCheckpoint,
  artworkOf: (kind: number) => KindArtwork | undefined,
): ArtworkFinding[] {
  const findings: ArtworkFinding[] = [];
  const streetId = scenario.definition.id;

  for (const wave of recordWaves(scenario, entry, artworkOf).waves) {
    const held: { artwork: AssetVariantDefinition; label: string }[] = [];
    const first = wave.spawns[0]?.label ?? '';
    const outcome = wave.repeats ? 'skipped' : 'waits';

    for (const [index, spawn] of wave.spawns.entries()) {
      const describe = `${spawn.label} (${kindName(spawn.kind)})`;

      // The engine's first test: two holders of shared artwork are all that may exist (the spawn finds no room).
      const holders = held.filter((other) => other.artwork.shared);

      if (spawn.artwork.shared && holders.length >= MAX_SHARED_ASSET_OWNERS) {
        findings.push({
          kind: 'enemy-limit',
          streetId,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: holders.map((other) => other.label),
          message: `street ${String(streetId)} (${entry}), wave "${first}": ${describe} comes while ${holders.map((other) => other.label).join(' and ')} already hold the ${String(MAX_SHARED_ASSET_OWNERS)} places for enemies; it ${outcome === 'waits' ? 'waits until one leaves' : 'is skipped'}`,
        });

        continue;
      }

      // The second: the player holds one slot, so the player and four others fit; the fifth spawn is the first that does not.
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
          message: `street ${String(streetId)} (${entry}), wave "${first}": ${describe} is spawn ${String(index + 1)} of the wave, but the player and ${String(ENTITY_CAPACITY - 1)} others fill the ${String(ENTITY_CAPACITY)} entity slots; it ${outcome === 'waits' ? 'waits until one leaves' : 'is skipped'}`,
        });

        continue;
      }

      const { placed, blockers } = placeArtwork(spawn.artwork, held);

      if (placed === undefined) {
        findings.push({
          kind: 'artwork-region',
          streetId,
          entry,
          wave: first,
          outcome,
          spawn: spawn.label,
          conflictsWith: blockers,
          message: `street ${String(streetId)} (${entry}), wave "${first}": ${describe} needs the field, which is held by ${blockers.join(', ')}; it ${outcome === 'waits' ? 'waits until they leave' : 'is skipped'}`,
        });

        continue;
      }

      held.push({ artwork: placed, label: describe });
    }
  }

  return findings;
}

/** The findings of every entry of a street. */
export function checkStreetArtwork(
  scenario: StreetScenario,
  artworkOf: (kind: number) => KindArtwork | undefined,
): ArtworkFinding[] {
  return scenario.definition.scenery.checkpoints.flatMap(({ name }) =>
    checkStreetEntry(scenario, name, artworkOf),
  );
}
