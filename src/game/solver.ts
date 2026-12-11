import { Bottle } from '../types/game';
import {
  canPour,
  countCompletedBottles,
  executePour,
  isBottleComplete,
  isBottleEmpty,
  isBottleFrozen,
  isBottleLocked,
  isBottleUniform,
  isLevelWon,
} from './rules';

export interface SolverMove {
  from: number;
  to: number;
}

export interface SolveResult {
  solvable: boolean;
  moves: SolverMove[];
  statesExplored: number;
}

function bottleSignature(b: Bottle): string {
  const layers = b.layers.map((l) => l.color).join(',');
  return `${b.capacity}:${b.frozenMovesLeft}:${b.lockedUntilSorted}:${layers}`;
}

function canonicalStateKey(bottles: Bottle[]): string {
  const sigs = bottles.map(bottleSignature);
  sigs.sort();
  return sigs.join('|');
}

function heuristicScore(bottles: Bottle[], depth: number): number {
  let score = -depth * 4;
  const completedCount = countCompletedBottles(bottles);
  score += completedCount * 120;

  for (const b of bottles) {
    if (b.layers.length === 0) {
      score += 18;
      continue;
    }
    // Reward contiguous bottom-up homogeneous stack
    const base = b.layers[0].color;
    let bottomRun = 0;
    for (let i = 0; i < b.layers.length; i++) {
      if (b.layers[i].color === base) bottomRun++;
      else break;
    }
    score += bottomRun * 14;

    // Reward adjacent matching pairs
    for (let i = 1; i < b.layers.length; i++) {
      if (b.layers[i].color === b.layers[i - 1].color) {
        score += 10;
      }
    }
  }
  return score;
}

export function solvePuzzle(
  initialBottles: Bottle[],
  maxIterations = 6000,
  maxDepth = 90
): SolveResult {
  if (isLevelWon(initialBottles)) {
    return { solvable: true, moves: [], statesExplored: 0 };
  }

  interface SearchNode {
    bottles: Bottle[];
    moves: SolverMove[];
    score: number;
  }

  const visited = new Set<string>();
  visited.add(canonicalStateKey(initialBottles));

  const queue: SearchNode[] = [
    {
      bottles: initialBottles,
      moves: [],
      score: heuristicScore(initialBottles, 0),
    },
  ];

  let iterations = 0;

  while (queue.length > 0 && iterations < maxIterations) {
    iterations++;
    // Pop highest-score node (best-first search)
    let bestIdx = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].score > queue[bestIdx].score) bestIdx = i;
    }
    const current = queue[bestIdx];
    queue[bestIdx] = queue[queue.length - 1];
    queue.pop();

    if (current.moves.length >= maxDepth) continue;

    const completed = countCompletedBottles(current.bottles);
    const lastMove = current.moves[current.moves.length - 1];

    // Generate candidate moves ordered by utility
    for (let i = 0; i < current.bottles.length; i++) {
      const src = current.bottles[i];
      if (isBottleEmpty(src) || isBottleComplete(src)) continue;
      if (isBottleFrozen(src) || isBottleLocked(src, completed)) continue;

      for (let j = 0; j < current.bottles.length; j++) {
        if (i === j) continue;
        // Skip immediate reversal
        if (lastMove && lastMove.from === j && lastMove.to === i) continue;

        const dst = current.bottles[j];
        if (!canPour(src, dst, completed)) continue;

        // Do not pour a uniform bottle into an empty bottle
        if (isBottleEmpty(dst) && isBottleUniform(src)) continue;

        // Avoid splitting a same-color run when target is empty and src only has 1 color
        const res = executePour(current.bottles, i, j);
        if (!res) continue;

        const nextMoves = [...current.moves, { from: i, to: j }];

        if (isLevelWon(res.bottles)) {
          return {
            solvable: true,
            moves: nextMoves,
            statesExplored: iterations,
          };
        }

        const key = canonicalStateKey(res.bottles);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({
            bottles: res.bottles,
            moves: nextMoves,
            score: heuristicScore(res.bottles, nextMoves.length),
          });
        }
      }
    }

    // Keep frontier bounded for predictable mobile RAM
    if (queue.length > 2200) {
      queue.sort((a, b) => b.score - a.score);
      queue.length = 1200;
    }
  }

  return { solvable: false, moves: [], statesExplored: iterations };
}

export function findHintMove(bottles: Bottle[]): SolverMove | null {
  const solved = solvePuzzle(bottles, 2800, 75);
  if (solved.solvable && solved.moves.length > 0) {
    return solved.moves[0];
  }

  // Fallback heuristic best immediate legal move
  const completed = countCompletedBottles(bottles);
  let bestMove: SolverMove | null = null;
  let bestGain = -Infinity;

  for (let i = 0; i < bottles.length; i++) {
    if (isBottleComplete(bottles[i]) || isBottleEmpty(bottles[i])) continue;
    for (let j = 0; j < bottles.length; j++) {
      if (i === j) continue;
      if (!canPour(bottles[i], bottles[j], completed)) continue;
      if (isBottleEmpty(bottles[j]) && isBottleUniform(bottles[i])) continue;

      const res = executePour(bottles, i, j);
      if (!res) continue;
      const gain =
        (res.newlyCompletedBottle ? 100 : 0) +
        (isBottleEmpty(bottles[j]) ? -5 : 25) +
        res.pouredCount * 5;
      if (gain > bestGain) {
        bestGain = gain;
        bestMove = { from: i, to: j };
      }
    }
  }

  return bestMove;
}
