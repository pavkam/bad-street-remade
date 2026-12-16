import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ORIGINAL_STREETS } from '../dist/scenarios/original-streets.js';
import { columnAt } from '../dist/game/streets/encounter.js';
import { panoramaLength } from '../dist/game/rendering/scene/panorama.js';

// The world column each landmark was authored at before streets were written as percentages
// (afterWorldColumn in the street files, as recorded in the encounter-schedules fixture).
const ORIGINAL_COLUMNS = {
  one: {
    'Mafioso reinforcement': 50,
    'Granny and mafioso': 60,
    'Mafioso patrol': 70,
    'Checkpoint fight': 80,
    'Second patrol': 90,
    'Bulldog wave': 100,
  },
  two: {
    'Patrol wave': 50,
    'Rushing mafioso': 60,
    'Scalper patrol': 70,
    'Returning patrol': 80,
    'Checkpoint approach': 90,
    'Gorilla fight': 102,
    'Crossing pair': 110,
    'Scalper wave': 125,
    'Last gorilla': 140,
  },
  three: {
    'Scalper pair': 50,
    'Granny patrol': 60,
    'Returning granny': 70,
    'Checkpoint guards': 80,
    'Bulldog patrol': 100,
    'Rushing mafioso': 110,
    'Granny pair': 120,
    'Scalper and bulldog': 130,
    'Karate fight': 140,
    'Final karate guy': 160,
  },
  four: {
    'Granny and gorilla': 50,
    'Gorilla ambush': 60,
    'Bulldog ambush': 70,
    'Second granny and gorilla': 80,
    'Last gorilla before the karate guy': 90,
    'Karate fight': 101,
    'Bulldog and granny': 150,
    'Margin mafioso': 160,
    'Bulldog and slow mafioso': 185,
    'Fatty fight': 194,
    'Final granny': 210,
    'Slow mafioso wave': 220,
    'Final margin mafioso': 225,
    'Final fatty': 230,
  },
  five: {
    'Slow mafioso wave': 55,
    'Mafioso checkpoint fight': 94,
    'Bulldog and repeated mafiosi': 150,
    'Basket baller fight': 172,
    'Motorcyclist finale': 220,
  },
  six: {
    'Granny and slow mafiosi': 55,
    'Repeated mafioso': 80,
    'Margin mafioso wave': 90,
    'Karate guy': 114,
  },
  seven: {
    'Opening mafioso wave': 60,
    'Gorilla fight': 102,
    'Second mafioso wave': 120,
    'Closing gorilla': 144,
  },
  eight: {
    'Bulldog ambush': 55,
    'Granny and repeated mafiosi': 65,
    'Karate fight': 80,
    'Repeated mafioso': 120,
    'Karate pair fight': 140,
    'Karate trio': 165,
  },
  nine: {
    'Karate guy and granny': 55,
    'Patrolling karate guy': 65,
    'Karate guy and mafioso': 80,
    'Gorilla fight': 101,
    'Scalper and mafioso': 175,
    'Fatty fight': 194,
    'Closing karate guy': 234,
  },
  ten: {
    'Basket baller': 50,
    'Motorcyclist fight': 94,
    'Motorcyclist wave': 99,
    'Basket baller fight': 172,
    'Motorcyclist finale': 218,
  },
};

const NAMES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const LENGTHS = [116, 148, 174, 236, 233, 116, 148, 174, 236, 233];

// The columns the restart points of the five pictures began at and the end gates held, as recorded.
const RECORDED_RESTART_COLUMNS = [
  [0, 40],
  [0, 62],
  [0, 40, 100],
  [0, 61, 154],
  [0, 54, 132],
];
const RECORDED_END_GATES = [116, 148, 174, 236, 223];

test('a street is as long as its picture is wide', () => {
  assert.deepEqual(
    ORIGINAL_STREETS.map(({ panorama }) => panoramaLength(panorama)),
    LENGTHS,
  );
});

test('every restart point and end gate resolves to its recorded world column', () => {
  for (const [index, street] of ORIGINAL_STREETS.entries()) {
    const last = street.checkpoints[street.checkpoints.length - 1];

    assert.deepEqual(
      street.checkpoints.map(({ at }) => columnAt(street, at ?? 0)),
      RECORDED_RESTART_COLUMNS[index % 5],
      `street ${street.id}`,
    );
    assert.equal(
      columnAt(street, last.gate ?? 100),
      RECORDED_END_GATES[index % 5],
      `gate ${street.id}`,
    );
  }
});

test('every landmark of every street resolves to its original world column', () => {
  let checked = 0;

  for (const [index, name] of NAMES.entries()) {
    const street = ORIGINAL_STREETS[index];
    const source = readFileSync(`src/scenarios/street-${name}.ts`, 'utf8');

    // The columns were recorded by the landmarks' old display names; they come in the order the street writes them.
    const authored = [...source.matchAll(/^const (\w+) = ([0-9.]+);$/gm)];
    const recorded = Object.entries(ORIGINAL_COLUMNS[name]);

    assert.equal(authored.length, recorded.length, `street ${name}: every landmark is authored`);

    for (const [position, [label, column]] of recorded.entries()) {
      assert.equal(columnAt(street, Number(authored[position][2])), column, `${name}: ${label}`);
      checked++;
    }
  }

  assert.equal(checked, 70);
});
