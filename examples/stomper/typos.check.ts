// A wrong name in an enemy is an error of the compiler, not of a game that is running: this file
// compiles only because every line marked `@ts-expect-error` is one (`npm run check`).
import { Fighter } from 'badstr/units/enemies/fighter.js';
import { enemy } from 'badstr/units/declaration.js';
import { Impact } from 'badstr/combat/impact.js';

/** Reads a value, so that the name it came from has to exist. */
const used = (_value: unknown): void => undefined;

enemy({
  name: 'typos',
  poses: { Stand: {}, Hurt: {}, Down: {} },
  // @ts-expect-error The pose is Hurt, not Hit.
  fighter: { stand: 'Stand', hurt: 'Hit', fallen: 'Down' },
  enters: { right: { health: 1 } },
  hits: { stomp: { impact: Impact.Combination, height: 40, near: 10, far: 60, damage: 1 } },
  actor: ({ poses, hits }) => {
    // @ts-expect-error There is no pose Stnad.
    used(poses.Stnad);
    // @ts-expect-error There is no hit stmop.
    used(hits.stmop);

    return class TyposActor extends Fighter {};
  },
});
