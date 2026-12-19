import { enemy } from '../declaration.js';
import { bomb } from '../props/bomb.js';
import { flyingHeart } from '../props/flying-heart.js';
import { Band, body, Span } from '../shared/bodies.js';
import { shortyUnit } from './shorty.js';

/** The left entrance uses the same patrol and drops as Shorty, with blank poses. */
export const invisibleShorty = enemy({
  name: 'invisible-shorty',
  enters: { left: {} },
  companions: [bomb, flyingHeart],
  poses: {
    WalkFeetTogether: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkLongStride: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkFrontFootRaised: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    OpenCoatToDrop: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
  },
  reactions: {
    stance: 'WalkFeetTogether',
    walkSecond: 'WalkLongStride',
    walkThird: 'WalkFrontFootRaised',
    openCoat: 'OpenCoatToDrop',
  },
  unit: () => shortyUnit,
});
