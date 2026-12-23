import { enemy } from '../declaration.js';
import { bomb } from '../props/bomb.js';
import { flyingHeart } from '../props/flying-heart.js';
import { Band, body, Span } from '../shared/bodies.js';
import { shortyPortrait, shortyUnit } from './shorty.js';

/** A bomb, or now and then a heart, turns up with nobody to be seen: Shorty's patrol from the left with blank poses. */
export const bombDrop = enemy({
  name: 'bomb-drop',
  portrait: shortyPortrait,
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
