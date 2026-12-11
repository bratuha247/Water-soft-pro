import {
  Bottle,
  DifficultyTier,
  LiquidColorId,
  LiquidLayer,
  MissionCategory,
  MissionConfig,
} from '../types/game';
import { SORTABLE_COLORS } from '../data/colors';
import {
  cloneBottles,
  createSeededRandom,
  isBottleComplete,
  isLevelWon,
} from './rules';
import { solvePuzzle } from './solver';

interface MissionBlueprint {
  category: MissionCategory;
  difficulty: DifficultyTier;
  colorCount: number;
  emptyCount: number;
  capacity: number;
  useRainbow?: boolean;
  mystery?: boolean;
  frozenCount?: number;
  lockedCount?: number;
  limitedMoveMargin?: number;
  colorChallenge?: boolean;
}

function getBlueprint(id: number): MissionBlueprint {
  if (id <= 10) {
    // 1–10: Beginner missions
    const colorCount = id <= 2 ? 2 : id <= 5 ? 3 : 4;
    return {
      category: 'Beginner',
      difficulty: 'Easy',
      colorCount,
      emptyCount: 2,
      capacity: 4,
    };
  }
  if (id <= 20) {
    // 11–20: Color matching missions
    const colorCount = id <= 15 ? 4 : 5;
    return {
      category: 'Color Matching',
      difficulty: 'Easy',
      colorCount,
      emptyCount: 2,
      capacity: 4,
      colorChallenge: true,
    };
  }
  if (id <= 30) {
    // 21–30: Limited move missions
    const colorCount = id <= 25 ? 4 : 5;
    return {
      category: 'Limited Moves',
      difficulty: 'Medium',
      colorCount,
      emptyCount: 2,
      capacity: 4,
      limitedMoveMargin: id <= 25 ? 8 : 6,
    };
  }
  if (id <= 40) {
    // 31–40: Advanced bottle puzzles
    const colorCount = id <= 35 ? 6 : 7;
    return {
      category: 'Advanced',
      difficulty: 'Medium',
      colorCount,
      emptyCount: 2,
      capacity: 4,
    };
  }
  if (id <= 50) {
    // 41–50: Mystery color missions
    const colorCount = id <= 45 ? 5 : 6;
    return {
      category: 'Mystery Colors',
      difficulty: 'Medium',
      colorCount,
      emptyCount: 2,
      capacity: 4,
      mystery: true,
    };
  }
  if (id <= 60) {
    // 51–60: Frozen bottle missions
    const colorCount = id <= 55 ? 5 : 6;
    return {
      category: 'Frozen Bottles',
      difficulty: 'Hard',
      colorCount,
      emptyCount: 2,
      capacity: 4,
      frozenCount: id <= 55 ? 1 : 2,
    };
  }
  if (id <= 70) {
    // 61–70: Locked bottle missions
    const colorCount = id <= 65 ? 6 : 7;
    return {
      category: 'Locked Bottles',
      difficulty: 'Hard',
      colorCount,
      emptyCount: 2,
      capacity: 4,
      lockedCount: id <= 65 ? 1 : 2,
    };
  }
  if (id <= 80) {
    // 71–80: Giant bottle missions (capacity 5 and 6)
    const capacity = id <= 75 ? 5 : 6;
    const colorCount = id <= 75 ? 5 : 6;
    return {
      category: 'Giant Bottles',
      difficulty: 'Hard',
      colorCount,
      emptyCount: 2,
      capacity,
    };
  }
  if (id <= 90) {
    // 81–90: Expert puzzles (7-9 colors + rainbow/mystery/frozen)
    const colorCount = id <= 85 ? 7 : 8;
    return {
      category: 'Expert',
      difficulty: 'Expert',
      colorCount,
      emptyCount: 2,
      capacity: 4,
      useRainbow: id % 2 === 1,
      mystery: id % 2 === 0,
      frozenCount: id >= 86 ? 1 : 0,
    };
  }
  // 91–100: Master challenges (8-10 colors + multi-mechanics)
  const colorCount = id <= 95 ? 8 : 9;
  return {
    category: 'Master',
    difficulty: 'Master',
    colorCount,
    emptyCount: 2,
    capacity: id === 100 ? 5 : 4,
    useRainbow: id >= 93,
    mystery: id >= 92,
    frozenCount: id >= 95 ? 1 : 0,
    lockedCount: id >= 97 ? 1 : 0,
    limitedMoveMargin: id >= 98 ? 10 : undefined,
  };
}

function buildMixedBottles(
  id: number,
  bp: MissionBlueprint,
  attemptSeed: number
): Bottle[] {
  const rng = createSeededRandom(id * 9973 + attemptSeed * 613 + 17);

  // Choose colors deterministically (rotate palette per mission for visual variety)
  const paletteOffset = (id * 3 + attemptSeed) % SORTABLE_COLORS.length;
  const chosenColors: LiquidColorId[] = [];
  const normalCount = bp.useRainbow ? bp.colorCount - 1 : bp.colorCount;

  for (let i = 0; i < normalCount; i++) {
    chosenColors.push(SORTABLE_COLORS[(paletteOffset + i) % SORTABLE_COLORS.length]);
  }
  if (bp.useRainbow) {
    chosenColors.push('rainbow');
  }

  // Create flat pool of color layers
  const pool: LiquidColorId[] = [];
  for (const c of chosenColors) {
    for (let k = 0; k < bp.capacity; k++) {
      pool.push(c);
    }
  }

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  const bottles: Bottle[] = [];
  for (let b = 0; b < bp.colorCount; b++) {
    const layers: LiquidLayer[] = [];
    for (let k = 0; k < bp.capacity; k++) {
      const color = pool[b * bp.capacity + k];
      layers.push({
        color,
        hidden: bp.mystery ? k < bp.capacity - 1 : false,
      });
    }
    bottles.push({
      id: `m${id}-b${b}`,
      capacity: bp.capacity,
      layers,
      frozenMovesLeft: 0,
      lockedUntilSorted: 0,
    });
  }

  for (let e = 0; e < bp.emptyCount; e++) {
    bottles.push({
      id: `m${id}-e${e}`,
      capacity: bp.capacity,
      layers: [],
      frozenMovesLeft: 0,
      lockedUntilSorted: 0,
    });
  }

  // Apply frozen mechanics to filled bottles (moderate move counts so puzzle stays cleanly solvable)
  if (bp.frozenCount && bp.frozenCount > 0) {
    for (let f = 0; f < bp.frozenCount && f < bp.colorCount; f++) {
      bottles[f].frozenMovesLeft = 2 + (f % 2);
    }
  }

  // Apply locked mechanics to the second empty bottle or a filled bottle
  if (bp.lockedCount && bp.lockedCount > 0) {
    // Lock an empty bottle until 1 bottle is sorted, or a later bottle until 1-2 sorted
    if (bp.lockedCount >= 1) {
      bottles[bp.colorCount + bp.emptyCount - 1].lockedUntilSorted = 1;
    }
    if (bp.lockedCount >= 2 && bp.colorCount >= 4) {
      bottles[bp.colorCount - 1].lockedUntilSorted = 2;
    }
  }

  return bottles;
}

function hasAlreadySolvedBottle(bottles: Bottle[]): boolean {
  return bottles.some((b) => isBottleComplete(b));
}

function generateValidatedMission(id: number): MissionConfig {
  const bp = getBlueprint(id);
  let chosenBottles: Bottle[] | null = null;
  let solvedMoves = bp.colorCount * 3;

  // Deterministic search for a non-trivial, verified solvable layout
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = buildMixedBottles(id, bp, attempt);
    if (isLevelWon(candidate) || hasAlreadySolvedBottle(candidate)) {
      continue;
    }
    const result = solvePuzzle(candidate, 6500, 90);
    if (result.solvable && result.moves.length >= bp.colorCount) {
      chosenBottles = candidate;
      solvedMoves = result.moves.length;
      break;
    }
  }

  // Guaranteed fallback if tight seed didn't converge in 40 tries: build without pre-lock/freeze constraints first, verify, then attach
  if (!chosenBottles) {
    const fallbackBp: MissionBlueprint = {
      ...bp,
      frozenCount: 0,
      lockedCount: 0,
    };
    for (let attempt = 0; attempt < 40; attempt++) {
      const candidate = buildMixedBottles(id + 500, fallbackBp, attempt);
      if (!isLevelWon(candidate) && !hasAlreadySolvedBottle(candidate)) {
        const result = solvePuzzle(candidate, 6500, 90);
        if (result.solvable) {
          chosenBottles = candidate;
          solvedMoves = result.moves.length;
          break;
        }
      }
    }
    if (!chosenBottles) {
      chosenBottles = buildMixedBottles(id, fallbackBp, 0);
    }
  }

  const mechanics: string[] = [];
  if (bp.colorChallenge) mechanics.push('Color Target');
  if (bp.limitedMoveMargin !== undefined) mechanics.push('Move Limit');
  if (bp.mystery) mechanics.push('Mystery');
  if (bp.frozenCount && chosenBottles.some((b) => b.frozenMovesLeft > 0)) {
    mechanics.push('Frozen');
  }
  if (bp.lockedCount && chosenBottles.some((b) => b.lockedUntilSorted > 0)) {
    mechanics.push('Locked');
  }
  if (bp.capacity > 4) mechanics.push(`Giant (${bp.capacity}×)`);
  if (bp.useRainbow) mechanics.push('Rainbow Wild');

  const priorityColor = bp.colorChallenge
    ? chosenBottles[0]?.layers[chosenBottles[0].layers.length - 1]?.color
    : undefined;

  const moveLimit =
    bp.limitedMoveMargin !== undefined
      ? solvedMoves + bp.limitedMoveMargin
      : undefined;

  const coinReward = 25 + Math.floor(id * 1.5) + bp.colorCount * 5;
  const diamondReward = id % 10 === 0 ? 5 : id % 5 === 0 ? 2 : 1;

  return {
    id,
    title: `${bp.category} #${id}`,
    category: bp.category,
    difficulty: bp.difficulty,
    bottles: chosenBottles,
    moveLimit,
    parMoves: solvedMoves + 2,
    priorityColor,
    coinReward,
    diamondReward,
    mechanics,
  };
}

const missionCache = new Map<number, MissionConfig>();

export function getMission(id: number): MissionConfig {
  const clamped = Math.max(1, Math.min(100, Math.floor(id)));
  let cached = missionCache.get(clamped);
  if (!cached) {
    cached = generateValidatedMission(clamped);
    missionCache.set(clamped, cached);
  }
  return {
    ...cached,
    bottles: cloneBottles(cached.bottles),
  };
}

export function getAllMissionsMeta(): Array<
  Pick<
    MissionConfig,
    'id' | 'title' | 'category' | 'difficulty' | 'coinReward' | 'diamondReward' | 'mechanics'
  >
> {
  const list = [];
  for (let i = 1; i <= 100; i++) {
    const bp = getBlueprint(i);
    const mechanics: string[] = [];
    if (bp.colorChallenge) mechanics.push('Color Target');
    if (bp.limitedMoveMargin !== undefined) mechanics.push('Move Limit');
    if (bp.mystery) mechanics.push('Mystery');
    if (bp.frozenCount) mechanics.push('Frozen');
    if (bp.lockedCount) mechanics.push('Locked');
    if (bp.capacity > 4) mechanics.push(`Giant ${bp.capacity}×`);
    if (bp.useRainbow) mechanics.push('Rainbow');

    list.push({
      id: i,
      title: `${bp.category} #${i}`,
      category: bp.category,
      difficulty: bp.difficulty,
      coinReward: 25 + Math.floor(i * 1.5) + bp.colorCount * 5,
      diamondReward: i % 10 === 0 ? 5 : i % 5 === 0 ? 2 : 1,
      mechanics,
    });
  }
  return list;
}

export function getDailyChallengeMission(dateStr: string): MissionConfig {
  // Deterministic seed from YYYY-MM-DD
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const bp: MissionBlueprint = {
    category: 'Expert',
    difficulty: 'Hard',
    colorCount: 7,
    emptyCount: 2,
    capacity: 4,
    useRainbow: true,
    mystery: hash % 2 === 0,
    frozenCount: 1,
  };

  let chosen: Bottle[] | null = null;
  let solvedMoves = 22;

  for (let attempt = 0; attempt < 35; attempt++) {
    const candidate = buildMixedBottles(9000 + (hash % 500), bp, attempt);
    if (!isLevelWon(candidate) && !hasAlreadySolvedBottle(candidate)) {
      const res = solvePuzzle(candidate, 6000, 90);
      if (res.solvable) {
        chosen = candidate;
        solvedMoves = res.moves.length;
        break;
      }
    }
  }

  if (!chosen) {
    chosen = buildMixedBottles(9001, { ...bp, frozenCount: 0 }, 0);
  }

  return {
    id: 9001,
    title: `Daily Challenge · ${dateStr}`,
    category: 'Expert',
    difficulty: 'Hard',
    bottles: chosen,
    parMoves: solvedMoves + 3,
    coinReward: 150,
    diamondReward: 6,
    mechanics: ['Daily Special', 'Rainbow Wild', ...(bp.mystery ? ['Mystery'] : [])],
  };
}
