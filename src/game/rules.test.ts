import test from 'node:test';
import assert from 'node:assert/strict';
import { Bottle } from '../types/game';
import {
  addExtraBottle,
  applyFreezeBreaker,
  canPour,
  computeStars,
  executePour,
  isBottleComplete,
  isLevelWon,
  reshufflePuzzle,
} from './rules';
import { findHintMove } from './solver';

function makeBottle(
  id: string,
  colors: Array<Bottle['layers'][number]['color']>,
  opts?: Partial<Bottle>
): Bottle {
  return {
    id,
    capacity: opts?.capacity ?? 4,
    layers: colors.map((color) => ({ color, hidden: false })),
    frozenMovesLeft: opts?.frozenMovesLeft ?? 0,
    lockedUntilSorted: opts?.lockedUntilSorted ?? 0,
  };
}

test('canPour enforces matching top colors, empty targets, and capacity', () => {
  const b1 = makeBottle('1', ['crimson', 'ocean']);
  const b2 = makeBottle('2', ['ocean']);
  const b3 = makeBottle('3', ['emerald']);
  const empty = makeBottle('4', []);
  const full = makeBottle('5', ['ocean', 'ocean', 'ocean', 'ocean']);

  assert.equal(canPour(b1, b2, 0), true);
  assert.equal(canPour(b1, empty, 0), true);
  assert.equal(canPour(b1, b3, 0), false);
  assert.equal(canPour(b1, full, 0), false);
  assert.equal(canPour(empty, b2, 0), false);
});

test('executePour transfers contiguous matching layers and detects win', () => {
  const b1 = makeBottle('1', ['crimson', 'ocean', 'ocean']);
  const b2 = makeBottle('2', ['ocean', 'ocean']);
  const b3 = makeBottle('3', ['crimson', 'crimson', 'crimson']);

  const r1 = executePour([b1, b2, b3], 0, 1);
  assert.ok(r1);
  assert.equal(r1.pouredCount, 2);
  assert.equal(isBottleComplete(r1.bottles[1]), true);
  assert.equal(isLevelWon(r1.bottles), false);

  const r2 = executePour(r1.bottles, 0, 2);
  assert.ok(r2);
  assert.equal(isLevelWon(r2.bottles), true);
});

test('frozen and locked bottles block pours until thawed or unlocked', () => {
  const b1 = makeBottle('1', ['crimson', 'crimson', 'crimson', 'crimson']);
  const b2 = makeBottle('2', ['ocean', 'ocean']);
  const frozen = makeBottle('3', ['ocean', 'ocean'], { frozenMovesLeft: 2 });
  const locked = makeBottle('4', [], { lockedUntilSorted: 1 });

  assert.equal(canPour(b2, frozen, 0), false);
  assert.equal(canPour(b2, locked, 0), false);
  assert.equal(canPour(b2, locked, 1), true);

  const thawed = applyFreezeBreaker([b1, b2, frozen, locked]);
  assert.equal(canPour(thawed[1], thawed[2], 0), true);
});

test('mystery layer reveals when top layer is poured off', () => {
  const b1: Bottle = {
    id: '1',
    capacity: 4,
    layers: [
      { color: 'crimson', hidden: true },
      { color: 'ocean', hidden: false },
    ],
    frozenMovesLeft: 0,
    lockedUntilSorted: 0,
  };
  const empty = makeBottle('2', []);
  const res = executePour([b1, empty], 0, 1);
  assert.ok(res);
  assert.equal(res.bottles[0].layers[0].hidden, false);
});

test('extra bottle, reshuffle, hint, and star rating work', () => {
  const b1 = makeBottle('1', ['crimson', 'ocean', 'crimson', 'ocean']);
  const b2 = makeBottle('2', ['ocean', 'crimson', 'ocean', 'crimson']);
  const e1 = makeBottle('3', []);
  const e2 = makeBottle('4', []);

  const withExtra = addExtraBottle([b1, b2, e1, e2]);
  assert.equal(withExtra.length, 5);

  const hint = findHintMove([b1, b2, e1, e2]);
  assert.ok(hint);

  const shuffled = reshufflePuzzle([b1, b2, e1, e2], 42);
  assert.equal(shuffled.length, 4);

  assert.equal(computeStars(10, 10), 3);
  assert.equal(computeStars(15, 10), 2);
  assert.equal(computeStars(25, 10), 1);
});
