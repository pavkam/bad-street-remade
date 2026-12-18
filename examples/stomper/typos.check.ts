// A wrong name in an enemy is an error of the compiler, not of a game that is running: this file
// compiles only because every line marked `@ts-expect-error` is one (`npm run check`).
import { Fighter } from 'badstr/units/enemies/fighter.js';
import { enemy } from 'badstr/units/declaration.js';
import { hit } from 'badstr/combat/index.js';
import { Impact } from 'badstr/units/impact.js';

/** Reads a value, so that the name it came from has to exist. */
const used = (_value: unknown): void => undefined;

enemy({
  name: 'typos',
  poses: { Stand: {}, Hurt: {}, Down: {} },
  // @ts-expect-error The pose is Hurt, not Hit.
  fighter: { stand: 'Stand', hurt: 'Hit', fallen: 'Down' },
  enters: { right: { health: 1 } },
  unit: ({ poses }) => {
    // @ts-expect-error There is no pose Stnad.
    used(poses.Stnad);

    return class Typos extends Fighter {
      static readonly hits = {
        stomp: hit(Impact.Combination, { height: 40, near: 10, far: 60, damage: 1 }),
      };

      stomp(): void {
        // @ts-expect-error There is no hit stmop.
        used(Typos.hits.stmop);
        // @ts-expect-error There is no impact Combinatoin.
        used(Impact.Combinatoin);
      }
    };
  },
});
