import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { TEN_STREETS } from './adapters/ten-streets.mjs';

// The world column each landmark was authored at before streets were written as percentages
// (afterWorldColumn in the street files, as recorded in the encounter-schedules fixture).
const ORIGINAL_COLUMNS = {
  one: {
    'Thug reinforcement': 50,
    'Granny and thug': 60,
    'Thug patrol': 70,
    'Checkpoint fight': 80,
    'Second patrol': 90,
    'Bulldog wave': 100,
  },
  two: {
    'Patrol wave': 50,
    'Rushing thug': 60,
    'Shorty patrol': 70,
    'Returning patrol': 80,
    'Checkpoint approach': 90,
    'Gorilla fight': 102,
    'Crossing pair': 110,
    'Shorty wave': 125,
    'Last gorilla': 140,
  },
  three: {
    'Shorty pair': 50,
    'Granny patrol': 60,
    'Returning granny': 70,
    'Checkpoint guards': 80,
    'Bulldog patrol': 100,
    'Rushing thug': 110,
    'Granny pair': 120,
    'Shorty and bulldog': 130,
    'Black Belt fight': 140,
    'Final black belt': 160,
  },
  four: {
    'Granny and gorilla': 50,
    'Gorilla ambush': 60,
    'Bulldog ambush': 70,
    'Second granny and gorilla': 80,
    'Last gorilla before the black belt': 90,
    'Black Belt fight': 101,
    'Bulldog and granny': 150,
    'Margin thug': 160,
    'Bulldog and slow thug': 185,
    'Bruiser fight': 194,
    'Final granny': 210,
    'Slow thug wave': 220,
    'Final margin thug': 225,
    'Final bruiser': 230,
  },
  five: {
    'Slow thug wave': 55,
    'Thug checkpoint fight': 94,
    'Bulldog and repeated thugs': 150,
    'Dribbler fight': 172,
    'Biker finale': 220,
  },
  six: {
    'Granny and slow thugs': 55,
    'Repeated thug': 80,
    'Margin thug wave': 90,
    'Black Belt': 114,
  },
  seven: {
    'Opening thug wave': 60,
    'Gorilla fight': 102,
    'Second thug wave': 120,
    'Closing gorilla': 144,
  },
  eight: {
    'Bulldog ambush': 55,
    'Granny and repeated thugs': 65,
    'Black Belt fight': 80,
    'Repeated thug': 120,
    'Black Belt pair fight': 140,
    'Black Belt trio': 165,
  },
  nine: {
    'Black Belt and granny': 55,
    'Patrolling black belt': 65,
    'Black Belt and thug': 80,
    'Gorilla fight': 101,
    'Shorty and thug': 175,
    'Bruiser fight': 194,
    'Closing black belt': 234,
  },
  ten: {
    Dribbler: 50,
    'Biker fight': 94,
    'Biker wave': 99,
    'Dribbler fight': 172,
    'Biker finale': 218,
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
    TEN_STREETS.map((street) => street.columns),
    LENGTHS,
  );
});

test('every restart point and end gate resolves to its recorded world column', () => {
  for (const [index, street] of TEN_STREETS.entries()) {
    const last = street.checkpoints[street.checkpoints.length - 1];

    assert.deepEqual(
      street.checkpoints.map(({ at }) => street.columnAt(at ?? 0)),
      RECORDED_RESTART_COLUMNS[index % 5],
      `street ${index + 1}`,
    );
    assert.equal(
      street.columnAt(last.gate ?? 100),
      RECORDED_END_GATES[index % 5],
      `gate ${index + 1}`,
    );
  }
});

test('every mark of every street resolves to its original world column', () => {
  let checked = 0;

  for (const [index, name] of NAMES.entries()) {
    const street = TEN_STREETS[index];
    const source = readFileSync(`src/streets/street-${name}.ts`, 'utf8');

    // The columns were recorded by the marks' old display names; they come in the order the street declares them.
    const authored = [...source.matchAll(/\{ id: '([\w-]+)', percent: ([0-9.]+) \}/g)];
    const recorded = Object.entries(ORIGINAL_COLUMNS[name]);

    assert.equal(authored.length, recorded.length, `street ${name}: every mark is declared`);

    for (const [position, [label, column]] of recorded.entries()) {
      assert.equal(street.columnAt(Number(authored[position][2])), column, `${name}: ${label}`);
      checked++;
    }
  }

  assert.equal(checked, 70);
});
