import { enemy } from '../declaration.js';
import { bomb } from '../props/bomb.js';
import { flyingHeart } from '../props/flying-heart.js';
import { Band, body, Span } from '../shared/bodies.js';
import { scalperUnit } from './scalper.js';

/** The left entrance uses the same patrol and drops as the scalper, with blank poses. */
export const invisibleScalper = enemy({
  name: 'invisible-scalper',
  enters: { left: {} },
  companions: [bomb, flyingHeart],
  poses: {
    WalkUpright: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkWide: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    WalkForward: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
    OpenCoat: {
      anchor: 48,
      hurt: body(Span.broad, Band.standing),
      picture: null,
    },
  },
  reactions: {
    stance: 'WalkUpright',
    walkSecond: 'WalkWide',
    walkThird: 'WalkForward',
    openCoat: 'OpenCoat',
  },
  unit: () => scalperUnit,
});
