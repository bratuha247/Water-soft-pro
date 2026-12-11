import { Bottle, LiquidColorId, LiquidLayer } from '../types/game';

export function cloneBottles(bottles: Bottle[]): Bottle[] {
  return bottles.map((b) => ({
    ...b,
    layers: b.layers.map((l) => ({ ...l })),
  }));
}

export function isBottleEmpty(b: Bottle): boolean {
  return b.layers.length === 0;
}

export function isBottleComplete(b: Bottle): boolean {
  if (b.layers.length !== b.capacity || b.capacity === 0) return false;
  const first = b.layers[0].color;
  if (first === 'rainbow') {
    return b.layers.every((l) => l.color === 'rainbow' && !l.hidden);
  }
  return b.layers.every((l) => l.color === first && !l.hidden);
}

export function countCompletedBottles(bottles: Bottle[]): number {
  let count = 0;
  for (const b of bottles) {
    if (isBottleComplete(b)) count++;
  }
  return count;
}

export function isBottleFrozen(b: Bottle): boolean {
  return b.frozenMovesLeft > 0;
}

export function isBottleLocked(b: Bottle, completedCount: number): boolean {
  return b.lockedUntilSorted > completedCount;
}

export function isBottleUniform(b: Bottle): boolean {
  if (b.layers.length === 0) return true;
  const c = b.layers[0].color;
  return b.layers.every((l) => l.color === c && !l.hidden);
}

export function getTopColor(b: Bottle): LiquidColorId | null {
  if (b.layers.length === 0) return null;
  return b.layers[b.layers.length - 1].color;
}

export function getTopRunCount(b: Bottle): number {
  if (b.layers.length === 0) return 0;
  const topColor = b.layers[b.layers.length - 1].color;
  let count = 0;
  for (let i = b.layers.length - 1; i >= 0; i--) {
    const layer = b.layers[i];
    if (layer.hidden) break;
    if (layer.color === topColor) {
      count++;
    } else {
      break;
    }
  }
  return Math.max(1, count);
}

export function canPour(
  from: Bottle,
  to: Bottle,
  completedCount: number
): boolean {
  if (from.id === to.id) return false;
  if (isBottleFrozen(from) || isBottleFrozen(to)) return false;
  if (isBottleLocked(from, completedCount) || isBottleLocked(to, completedCount)) {
    return false;
  }
  if (from.layers.length === 0) return false;
  if (to.layers.length >= to.capacity) return false;

  const fromTop = from.layers[from.layers.length - 1];
  if (fromTop.hidden) return false;

  if (to.layers.length === 0) return true;

  const toTop = to.layers[to.layers.length - 1];
  if (toTop.hidden) return false;

  if (fromTop.color === toTop.color) return true;
  if (fromTop.color === 'rainbow' || toTop.color === 'rainbow') return true;

  return false;
}

export interface PourResult {
  bottles: Bottle[];
  pouredColor: LiquidColorId;
  pouredCount: number;
  newlyCompletedBottle: boolean;
  thawedAny: boolean;
  unlockedAny: boolean;
}

export function executePour(
  bottles: Bottle[],
  fromIdx: number,
  toIdx: number
): PourResult | null {
  const prevCompleted = countCompletedBottles(bottles);
  const src = bottles[fromIdx];
  const dst = bottles[toIdx];
  if (!src || !dst || !canPour(src, dst, prevCompleted)) return null;

  const next = cloneBottles(bottles);
  const nextSrc = next[fromIdx];
  const nextDst = next[toIdx];

  const runCount = getTopRunCount(nextSrc);
  const space = nextDst.capacity - nextDst.layers.length;
  const count = Math.min(runCount, space);
  if (count <= 0) return null;

  const pouredColor = nextSrc.layers[nextSrc.layers.length - 1].color;
  const moved: LiquidLayer[] = [];
  for (let i = 0; i < count; i++) {
    const popped = nextSrc.layers.pop()!;
    moved.push({ color: popped.color, hidden: false });
  }
  // Preserve bottom-to-top order (popped reversed -> push in order)
  for (let i = moved.length - 1; i >= 0; i--) {
    nextDst.layers.push(moved[i]);
  }

  // Reveal newly exposed top layer of source bottle
  if (nextSrc.layers.length > 0) {
    nextSrc.layers[nextSrc.layers.length - 1].hidden = false;
  }

  // Tick down frozen counters on all frozen bottles
  let thawedAny = false;
  for (const b of next) {
    if (b.frozenMovesLeft > 0) {
      b.frozenMovesLeft = Math.max(0, b.frozenMovesLeft - 1);
      if (b.frozenMovesLeft === 0) thawedAny = true;
    }
  }

  const nextCompleted = countCompletedBottles(next);
  let unlockedAny = false;
  for (const b of next) {
    if (b.lockedUntilSorted > prevCompleted && b.lockedUntilSorted <= nextCompleted) {
      unlockedAny = true;
    }
  }

  return {
    bottles: next,
    pouredColor,
    pouredCount: count,
    newlyCompletedBottle: isBottleComplete(nextDst),
    thawedAny,
    unlockedAny,
  };
}

export function isLevelWon(bottles: Bottle[]): boolean {
  return bottles.every((b) => isBottleEmpty(b) || isBottleComplete(b));
}

export function getValidMoves(bottles: Bottle[]): Array<[number, number]> {
  const completedCount = countCompletedBottles(bottles);
  const moves: Array<[number, number]> = [];
  for (let i = 0; i < bottles.length; i++) {
    if (isBottleComplete(bottles[i])) continue;
    for (let j = 0; j < bottles.length; j++) {
      if (i === j) continue;
      if (canPour(bottles[i], bottles[j], completedCount)) {
        // Avoid pointless move of pouring a uniform bottle into an empty bottle
        if (isBottleEmpty(bottles[j]) && isBottleUniform(bottles[i])) {
          continue;
        }
        moves.push([i, j]);
      }
    }
  }
  return moves;
}

export function hasValidMoves(bottles: Bottle[]): boolean {
  return getValidMoves(bottles).length > 0;
}

export function computeStars(moves: number, parMoves: number): number {
  if (moves <= parMoves + 2) return 3;
  if (moves <= parMoves + 7) return 2;
  return 1;
}

export function applyFreezeBreaker(bottles: Bottle[]): Bottle[] {
  return bottles.map((b) => ({
    ...b,
    frozenMovesLeft: 0,
    layers: b.layers.map((l) => ({ ...l })),
  }));
}

export function addExtraBottle(bottles: Bottle[], capacity = 4): Bottle[] {
  const next = cloneBottles(bottles);
  next.push({
    id: `extra-${next.length}-${Date.now()}`,
    capacity,
    layers: [],
    frozenMovesLeft: 0,
    lockedUntilSorted: 0,
  });
  return next;
}

export function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function reshufflePuzzle(bottles: Bottle[], seed = Date.now()): Bottle[] {
  const next = cloneBottles(bottles);
  const rng = createSeededRandom(seed);

  // Collect layers from incomplete, non-frozen, non-locked bottles
  const completed = countCompletedBottles(next);
  const activeIndices: number[] = [];
  const pool: LiquidLayer[] = [];

  for (let i = 0; i < next.length; i++) {
    const b = next[i];
    if (
      !isBottleComplete(b) &&
      !isBottleEmpty(b) &&
      !isBottleFrozen(b) &&
      !isBottleLocked(b, completed)
    ) {
      activeIndices.push(i);
      for (const l of b.layers) {
        pool.push({ color: l.color, hidden: l.hidden });
      }
    }
  }

  if (activeIndices.length < 2 || pool.length === 0) {
    return next;
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    // Fisher-Yates shuffle
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }

    let cursor = 0;
    for (const idx of activeIndices) {
      const count = next[idx].layers.length;
      const sliced = pool.slice(cursor, cursor + count).map((l, pos, arr) => ({
        color: l.color,
        hidden: pos === arr.length - 1 ? false : Boolean(l.hidden),
      }));
      next[idx].layers = sliced;
      cursor += count;
    }

    if (!isLevelWon(next) && hasValidMoves(next)) {
      return next;
    }
  }

  return next;
}
