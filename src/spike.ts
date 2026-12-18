// Throwaway instrumentation for the slots spike: never merged.
interface SpikeGlobals {
  process?: {
    env: Record<string, string | undefined>;
    argv: string[];
    on(event: string, run: () => void): void;
    getBuiltinModule(name: string): { appendFileSync(path: string, text: string): void };
  };
  spikeCounts?: Record<string, number>;
}
const host = globalThis as SpikeGlobals;
const cuts = new Set((host.process?.env.CUTS ?? '').split(',').filter(Boolean));
const out = host.process?.env.COUNTS_FILE;

if (out !== undefined && host.spikeCounts === undefined) {
  host.spikeCounts = {};
  host.process?.on('exit', () => {
    const counts = host.spikeCounts ?? {};

    if (Object.keys(counts).length > 0) {
      host.process
        ?.getBuiltinModule('node:fs')
        .appendFileSync(out, JSON.stringify({ argv: host.process.argv.slice(1), counts }) + '\n');
    }
  });
}

export function cut(name: string): boolean {
  return cuts.has(name);
}

export function note(name: string): void {
  const counts = host.spikeCounts;

  if (counts !== undefined) {
    counts[name] = (counts[name] ?? 0) + 1;
  }
}

/** The token every player's stay in the street shares: the player's unit is one, whatever its lives. */
export const PLAYER_TOKEN = { player: true };

/** Who stands in a place, and whom a link meant, kept beside the records so no trace of them changes. */
export const occupantOf = new WeakMap<object, object>();
export const lastOccupantOf = new WeakMap<object, object>();
export const partnerOccupantOf = new WeakMap<object, object | undefined>();
export const targetOccupantOf = new WeakMap<object, object | undefined>();
export const gaugeOccupantOf = new WeakMap<object, object | undefined>();
export const arrivalOf = new WeakMap<object, number>();
let arrivals = 0;
export function stampArrival(slot: object): void {
  arrivalOf.set(slot, ++arrivals);
}
