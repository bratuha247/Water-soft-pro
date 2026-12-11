import {
  DailyMissionTask,
  DailySystemState,
  GameSettings,
  SaveData,
} from '../types/game';

const STORAGE_KEY = 'water_sort_pro_save_v1';

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekKey(date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function createDailyMissions(): DailyMissionTask[] {
  return [
    {
      id: 'dm_win_2',
      title: 'Complete 2 Missions',
      target: 2,
      progress: 0,
      coinReward: 80,
      diamondReward: 2,
      claimed: false,
      type: 'win_levels',
    },
    {
      id: 'dm_sort_8',
      title: 'Sort 8 Full Bottles',
      target: 8,
      progress: 0,
      coinReward: 70,
      diamondReward: 2,
      claimed: false,
      type: 'sort_bottles',
    },
    {
      id: 'dm_three_star',
      title: 'Earn 3 Stars Once',
      target: 1,
      progress: 0,
      coinReward: 90,
      diamondReward: 3,
      claimed: false,
      type: 'three_star',
    },
  ];
}

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: true,
  soundVolume: 0.8,
  musicVolume: 0.35,
  vibrationEnabled: true,
  language: 'en',
  colorblindMode: false,
  animationSpeed: 'normal',
  personalizedAds: false,
  adConsentGranted: true,
};

export function createDefaultSaveData(today = getTodayKey(), week = getWeekKey()): SaveData {
  return {
    version: 1,
    playerName: 'Alchemist',
    coins: 250,
    diamonds: 10,
    highestUnlockedMission: 1,
    missionProgress: {},
    boosters: {
      undo: 5,
      hint: 5,
      extraBottle: 2,
      reshuffle: 2,
      freezeBreaker: 2,
    },
    selectedTheme: 'ocean_blue',
    unlockedThemes: ['ocean_blue'],
    selectedBottleSkin: 'classic',
    unlockedBottleSkins: ['classic'],
    selectedLiquidEffect: 'standard',
    unlockedLiquidEffects: ['standard'],
    unlockedDecorations: [],
    equippedDecoration: null,
    claimedAchievements: [],
    stats: {
      missionsCompleted: 0,
      bottlesSorted: 0,
      totalMoves: 0,
      totalPlaytimeSeconds: 0,
      bestMovesInLevel: null,
      threeStarMissions: 0,
      perfectMissions: 0,
      totalCoinsCollected: 250,
      totalDiamondsCollected: 10,
      boostersUsed: 0,
      dailyChallengesWon: 0,
      currentMission: 1,
    },
    daily: {
      lastLoginDate: today,
      streakDays: 1,
      claimedTodayReward: false,
      dailyChallengeDate: today,
      dailyChallengeCompleted: false,
      dailyMissionsDate: today,
      dailyMissions: createDailyMissions(),
      weeklyProgress: 0,
      weeklyClaimed: false,
      weekKey: week,
    },
    settings: { ...DEFAULT_SETTINGS },
  };
}

function daysBetween(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00Z`).getTime();
  const b = new Date(`${dateB}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function refreshDailyState(daily: DailySystemState, today = getTodayKey(), week = getWeekKey()): DailySystemState {
  const next = { ...daily };

  if (next.lastLoginDate !== today) {
    const gap = daysBetween(next.lastLoginDate, today);
    next.streakDays = gap === 1 ? (next.streakDays % 7) + 1 : 1;
    next.lastLoginDate = today;
    next.claimedTodayReward = false;
  }

  if (next.dailyChallengeDate !== today) {
    next.dailyChallengeDate = today;
    next.dailyChallengeCompleted = false;
  }

  if (next.dailyMissionsDate !== today) {
    next.dailyMissionsDate = today;
    next.dailyMissions = createDailyMissions();
  }

  if (next.weekKey !== week) {
    next.weekKey = week;
    next.weeklyProgress = 0;
    next.weeklyClaimed = false;
  }

  return next;
}

export function loadSaveData(): SaveData {
  const fallback = createDefaultSaveData();
  if (typeof window === 'undefined' || !window.localStorage) return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const merged: SaveData = {
      ...fallback,
      ...parsed,
      boosters: { ...fallback.boosters, ...(parsed.boosters ?? {}) },
      stats: { ...fallback.stats, ...(parsed.stats ?? {}) },
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      daily: refreshDailyState({
        ...fallback.daily,
        ...(parsed.daily ?? {}),
      }),
    };
    return merged;
  } catch {
    return fallback;
  }
}

export function persistSaveData(data: SaveData): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Handle storage quota safely
  }
}

export function resetSaveData(): SaveData {
  const fresh = createDefaultSaveData();
  persistSaveData(fresh);
  return fresh;
}
