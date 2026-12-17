// A wrong name in an enemy is an error of the compiler, not of a game that is running: this file
// compiles only because every line marked `@ts-expect-error` is one (`npm run check`).
import { CombatantActor } from 'badstr/actors/combatant.js';
import { enemy } from 'badstr/actors/enemy.js';
import { Impact } from 'badstr/actors/action.js';
import { SoundCueId } from 'badstr/audio/sound-cues.js';

/** Reads a value, so that the name it came from has to exist. */
const used = (_value: unknown): void => undefined;

enemy({
  name: 'typos',
  poses: { Stand: {}, Hurt: {}, Down: {} },
  // @ts-expect-error The pose is Hurt, not Hit.
  fighter: { stand: 'Stand', hurt: 'Hit', fallen: 'Down' },
  enters: { right: { health: 1 } },
  hits: { stomp: { impact: Impact.Low, height: 40, near: 10, far: 60, damage: 1 } },
  sounds: { thud: { like: SoundCueId.Jump } },
  actor: ({ poses, hits, sounds }) => {
    // @ts-expect-error There is no pose Stnad.
    used(poses.Stnad);
    // @ts-expect-error There is no hit stmop.
    used(hits.stmop);
    // @ts-expect-error There is no cue thud2.
    used(sounds.thud2);

    return class TyposActor extends CombatantActor {};
  },
});
