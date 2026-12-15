// The original's hit-response counter, kept beside the game for the pins and the recorded random
// sequences. The game no longer holds it: a request is one shake at the next frame (see
// src/game/rendering/scene/hit-response.ts). The counter is a byte with three kinds of state:
//   - a count: a hit is on screen. The street's scenery draws random numbers while one is, and the
//     camera counts it down once each frame; a count that has run out is none.
//   - none (255 in the original).
//   - zero: what a new session starts with. Pending, so the scenery draws; the first frame ends it.
// The shadow wraps one game's components, so each request, clear, reset and camera step the game
// makes is answered as the original's counter answered it.
/** The count a sprite leaving through the street edge requested. */
const RECORDED_STREET_EDGE_COUNT = 10;

const shadows = new WeakMap();

/** Follow one game's hit response; returns the shadow ({ count, pending, request(count) }). */
export function trackHitResponse(components) {
  const { renderer, background } = components;
  const existing = shadows.get(renderer);

  if (existing) {
    return existing;
  }

  const { response } = renderer;
  const shadow = {
    // undefined: none. Starts at zero, as a new renderer's counter did.
    count: 0,
    get pending() {
      return shadow.count !== undefined;
    },
    // The original's request: a count above zero shakes the next frame, as the game's own request
    // does; zero is pending for the scenery draws and does not shake. Every harness that requests a
    // response through the counter gets the shake with it.
    request(count) {
      if (count > 0) {
        response.requestShake();
      }

      shadow.count = count;
    },
  };
  const { requestShake, requestShakeAtStreetEdge, clear, reset } = response;
  const advanceCamera = background.advanceCamera.bind(background);

  // The game's own requests do not say which of the recorded counts they were made with; a pin
  // that reads the count must not reach one of these.
  response.requestShake = () => {
    requestShake.call(response);
    shadow.count = UNKNOWN_COUNT;
  };

  response.requestShakeAtStreetEdge = () => {
    const held = response.streetEdgeHeld;

    requestShakeAtStreetEdge.call(response);

    if (!held) {
      shadow.count = RECORDED_STREET_EDGE_COUNT;
    }
  };

  response.clear = () => {
    clear.call(response);
    shadow.count = undefined;
  };

  response.reset = () => {
    reset.call(response);
    shadow.count = 0;
  };

  background.advanceCamera = () => {
    advanceCamera();

    if (shadow.count !== undefined) {
      shadow.count = shadow.count === 0 ? undefined : shadow.count - 1;
    }
  };

  // The frame answers a request by shaking and takes it: the counter was cleared at that moment.
  const takeShake = response.takeShake;

  response.takeShake = () => {
    const shook = takeShake.call(response);

    if (shook) {
      shadow.count = undefined;
    }

    return shook;
  };

  shadows.set(renderer, shadow);

  return shadow;
}

/** What a request was made with when the game does not say. */
const UNKNOWN_COUNT = Number.NaN;

/** The shadow of a renderer whose game was tracked. */
export function hitResponseOf(renderer) {
  const shadow = shadows.get(renderer);

  if (!shadow) {
    throw new Error('The hit response of this game is not tracked: call trackHitResponse');
  }

  return shadow;
}
