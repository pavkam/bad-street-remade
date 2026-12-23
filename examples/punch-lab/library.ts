import { type Clip, entrance, exchange, solo, type SOLO, type Take } from './clips.js';
import type { MoveName } from './settings.js';

type Load = () => Promise<Clip>;

/** The clips are made one after another, so that the page stays quick while they are. */
let queue: Promise<unknown> = Promise.resolve();

function inTurn(load: () => Promise<Clip>): Promise<Clip> {
  const made = queue.then(load);

  queue = made.catch(() => undefined);

  return made;
}

/** Load a clip once, however many pictures show it. */
function keeping(load: () => Promise<Clip>): () => Promise<Clip> {
  let clip: Promise<Clip> | undefined;

  return () => (clip ??= inTurn(load));
}

const clips = new Map<string, Load>();

/** The clip of this name, made once, whoever asks for it. */
function kept(name: string, make: Load): Load {
  const known = clips.get(name) ?? keeping(make);

  clips.set(name, known);

  return known;
}

/** The move on a volunteer. */
export const exchangeOf = (move: MoveName, name: string): Load =>
  kept(`${move} on ${name}`, () => exchange(move, name));

/** The brawler by himself. */
export const soloOf = (act: MoveName | keyof typeof SOLO): Load => kept(act, () => solo(act));

/** A volunteer comes in and does what he does. */
export const entranceOf = (name: string, take: Take = {}): Load =>
  kept(`${name} comes in ${JSON.stringify(take)}`, () => entrance(name, take));
