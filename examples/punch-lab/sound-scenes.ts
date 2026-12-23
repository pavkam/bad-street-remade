import type { Cue } from 'badstr/audio/index.js';
import { type Clip, type Heard, SOLO, type Take } from './clips.js';
import { RING, type Shot, STREET } from './film.js';
import { entranceOf, exchangeOf, soloOf } from './library.js';
import { BRAWLER, LOW_GRAB, type MoveName, moves, opponents, VICTIM } from './settings.js';

/** A moment of the game at which a sound is heard. */
export interface SoundScene {
  readonly cue: Cue;
  /** Whose doing it is. */
  readonly who: string;
  /** What happens, in the game's own words. */
  readonly reason: string;
  /** The moment itself, with a little of what comes before and after. */
  readonly clip: Clip;
  readonly shot: Shot;
}

/** Visits in which a volunteer does what he keeps to himself on an ordinary one. */
const TAKES: readonly (readonly [name: string, take: Take])[] = [
  ['Thug', { behavior: 'patrol' }],
  ['Thug', { behavior: 'repeated-approach' }],
  ['Granny', { angry: true }],
  ['Bulldog', { act: 'Crouch' }],
  ['Gorilla', { behavior: 'patrol' }],
  ['Shorty', { seed: 3 }],
  ['Businessman', { seed: 3 }],
  ['Street girl', { seed: 2 }],
  ['Street girl', { seed: 3 }],
  ['Old man', { seed: 7 }],
  ['Pimp', { seed: 11 }],
];

/** Moves that only these volunteers answer with a sound of their own. */
const ANSWERS: readonly (readonly [move: MoveName, name: string, reasons: readonly string[]])[] = [
  ['Jump kick', 'Biker', ['the biker is flung away', 'the motorcycle crashes']],
  ['Spin kick', 'Cat', ['the kick meets the leaping cat']],
  ['Piledriver', 'Bruiser', ['the victim is too heavy to lift']],
];

/** By this frame of an exchange the victim is on his feet again, and what follows is his own doing. */
const EXCHANGE_OVER = 90;
/** Frames shown before the sound and after it. */
const LEAD = 40;
const TRAIL = 72;

/** The part of a clip around one of its sounds. A held sound is shown until it ends. */
function around(clip: Clip, { cue, frame }: Heard): Clip {
  const end = clip.sounds.find((heard) => heard.ends && heard.cue === cue && heard.frame > frame);
  const from = Math.max(0, frame - LEAD);
  const to = Math.min(clip.frames.length, Math.max(frame, end?.frame ?? 0) + TRAIL);

  return {
    ...clip,
    frames: clip.frames.slice(from, to),
    best: frame - from,
    sounds: clip.sounds
      .filter((heard) => heard.frame >= from && heard.frame < to)
      .map((heard) => ({ ...heard, frame: heard.frame - from })),
  };
}

/** Go through what everybody does and note who makes which sound, and when. */
async function collect(): Promise<ReadonlyMap<string, readonly SoundScene[]>> {
  const scenes = new Map<string, SoundScene[]>();

  function note(
    clip: Clip,
    who: string,
    shot: Shot,
    wanted: (reason: string, frame: number) => boolean = () => true,
  ): void {
    for (const heard of clip.sounds) {
      const { cue, reason, frame, ends } = heard;
      // What befalls the brawler is the same whoever is there, except the blow itself.
      const doer =
        reason.startsWith('the player') || reason === 'hard fall slam'
          ? BRAWLER
          : reason.startsWith('the girl')
            ? 'Street girl'
            : reason.startsWith('the cat ') && !reason.startsWith('the cat lady')
              ? 'Cat'
              : who;
      const known = scenes.get(cue.name) ?? [];

      if (
        !ends &&
        wanted(reason, frame) &&
        !known.some((scene) => scene.who === doer && scene.reason === reason)
      ) {
        scenes.set(cue.name, [
          ...known,
          { cue, who: doer, reason, clip: around(clip, heard), shot },
        ]);
      }
    }
  }

  for (const move of [...(Object.keys(moves) as MoveName[]), LOW_GRAB] as const) {
    note(
      await exchangeOf(move, VICTIM)(),
      BRAWLER,
      RING,
      (_reason, frame) => frame < EXCHANGE_OVER,
    );
  }

  for (const act of Object.keys(SOLO) as (keyof typeof SOLO)[]) {
    note(await soloOf(act)(), BRAWLER, RING);
  }

  for (const [name, take] of TAKES) {
    note(await entranceOf(name, take)(), name, STREET);
  }

  for (const name of Object.keys(opponents)) {
    note(await entranceOf(name)(), name, STREET);
  }

  for (const [move, name, reasons] of ANSWERS) {
    note(await exchangeOf(move, name)(), name, RING, (reason) => reasons.includes(reason));
  }

  return scenes;
}

let collected: ReturnType<typeof collect> | undefined;

/** Every sound by name, with the moments it is heard at. Worked out once. */
export function soundScenes(): ReturnType<typeof collect> {
  return (collected ??= collect());
}
