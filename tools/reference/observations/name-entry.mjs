// Records the original's high-score name entry for the cases of tests/replays/name-cases.mjs. The
// original plays the whole way itself: the menu key starts a game, at stage frame 5 the last life, the
// score and the player's death are seeded (as the tag's scene 'high-score-name' seeds them), and the
// original goes through the death, the end of the game, the name entry and the table back to the menu.
// Every render of the original is observed after it returns: the picture and the name entry's own
// bytes. Nothing of the original is edited; the recording is made on the tag's scene reference.
import { NAME_KEYS } from '../../../tests/replays/name-cases.mjs';
import { nameRecorder } from '../../../tests/replays/name-record.mjs';
import { originalPixels } from './projection.mjs';

const points = {
  menuReady: 0xe84,
  render: 0x7ae7,
  afterStageFrame: 0x658,
  namePoll: 0x265a,
  randomAccepted: 0x82,
};
const dataSegment = 0x1000;
const address = {
  activeLives: 0x7599,
  alternateLives: 0x75a5,
  playerCount: 0x759d,
  activePlayerOrdinal: 0x759c,
  scoreBytes: 0x7556,
  alternateScoreBytes: 0x75a6,
  playerIndex: 0x7577,
  playerHealth: 0x75fd,
  nameCursor: 0x785c,
  nameOffset: 0x785d,
  nameTimeout: 0x785e,
  table: 0x2328,
};
const TABLE_BYTES = 11 * 6;
const FIRST_SEED_FRAME = 5;
const SECOND_DEATH_DELAY = 5;
const START_KEY = 0x0534;

/** The packed score of whole points: the low byte first, two decimal digits to a byte. */
function scoreBytesOf(value) {
  const digits = String(value).padStart(6, '0');

  return [2, 1, 0].map((byte) => Number.parseInt(digits.slice(byte * 2, byte * 2 + 2), 16));
}

/**
 * Records one case in one graphics profile: the picture and state of every render from the seed on,
 * the name entry's own bytes where they change, the table at the end, and how many polls were asked.
 */
export function recordNameEntry(createSceneReference, assets, spec, graphics, onRender) {
  const { game, bios, readVideo } = createSceneReference(assets, graphics);
  const memory = game.memory;
  const read = (offset) => memory.read8(dataSegment, offset);
  const write = (offset, value) => memory.write8(dataSegment, offset, value);
  const rgba = new Uint8Array(320 * 200 * 4);
  const complete = Symbol('menu again');
  const recorder = nameRecorder();
  const draws = [];
  let menuRequests = 0;
  let frame = 0;
  let rendered = false;
  let renderReturnsAt = null;
  let renders = 0;
  let polls = 0;
  let secondDeathFrame = null;

  const kill = () => {
    write(address.playerHealth + read(address.playerIndex), 0);
  };
  const seed = () => {
    write(address.activeLives, 1);
    kill();

    if (spec.players === 2) {
      write(address.playerCount, 2);
      write(address.alternateLives, 1);
      scoreBytesOf(spec.points).forEach((byte, index) =>
        write(address.alternateScoreBytes + index, byte),
      );
    } else {
      scoreBytesOf(spec.points).forEach((byte, index) => write(address.scoreBytes + index, byte));
    }
  };
  const observe = () => {
    const picture = originalPixels(readVideo(), bios, rgba);

    onRender?.(picture);
    recorder.render(picture, [
      read(address.activeLives),
      read(address.activePlayerOrdinal),
      [
        read(address.nameCursor),
        read(address.nameOffset),
        read(address.nameTimeout) | (read(address.nameTimeout + 1) << 8),
      ],
    ]);
  };

  game.beforePoint = () => {
    if (renderReturnsAt !== null && game.registers.sp > renderReturnsAt) {
      renderReturnsAt = null;

      if (frame >= FIRST_SEED_FRAME) {
        renders++;
        observe();
      }
    }

    switch (game.moduleOffset()) {
      case points.menuReady:
        if (++menuRequests === 1) {
          bios.keys.push(START_KEY);
        } else {
          throw complete;
        }

        break;
      case points.randomAccepted:
        // AL holds the accepted sample; the bound is about to be overwritten by it.
        draws.push([game.state.randomBoundOrResult.value, game.registers.al]);
        break;
      case points.render:
        rendered = true;
        renderReturnsAt = game.registers.sp;
        break;
      case points.afterStageFrame:
        if (!rendered) {
          break;
        }

        rendered = false;
        frame++;

        if (frame === FIRST_SEED_FRAME) {
          seed();
        } else if (
          spec.players === 2 &&
          secondDeathFrame === null &&
          read(address.activePlayerOrdinal) === 2
        ) {
          secondDeathFrame = frame + SECOND_DEATH_DELAY;
        } else if (frame === secondDeathFrame) {
          kill();
        }

        break;
      case points.namePoll: {
        if (bios.hardwareKeys.length || bios.keys.length) {
          break;
        }

        const name = spec.keys[polls++];
        const key = name === undefined || name === null ? undefined : NAME_KEYS[name];

        if (key) {
          const [scan, ascii] = key;

          bios.hardwareKeys.push({ scan, ascii }, { scan: scan | 0x80, ascii: 0 });
        }

        break;
      }
    }
  };

  try {
    for (let slice = 0; slice < 1000000; slice++) {
      game.run(100000);
    }
  } catch (error) {
    if (error !== complete) {
      throw error;
    }

    const table = Array.from({ length: TABLE_BYTES }, (_, index) => read(address.table + index));

    return recorder.finish(table, polls, draws);
  }

  throw new Error(`${spec.id}/${graphics}: the original did not return to the menu`);
}
