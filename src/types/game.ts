export type LiquidColorId =
  | 'crimson'
  | 'ocean'
  | 'emerald'
  | 'amber'
  | 'violet'
  | 'coral'
  | 'cyan'
  | 'lime'
  | 'magenta'
  | 'indigo'
  | 'teal'
  | 'gold'
  | 'rose'
  | 'rainbow';

export interface LiquidLayer {
  color: LiquidColorId;
  hidden?: boolean; // Mystery layer until exposed at top
}

export interface Bottle {
  id: string;
  capacity: number; // 4 standard, 5 or 6 for giant bottles
  layers: LiquidLayer[]; // index 0 = bottom, last = top
  frozenMovesLeft: number; // > 0 means frozen; decrements per valid move
  lockedUntilSorted: number; // > 0 means locked until N bottles are sorted
}

export type MissionCategory =
  | 'Beginner'
  | 'Color Matching'
  | 'Limited Moves'
  | 'Advanced'
  | 'Mystery Colors'
  | 'Frozen Bottles'
  | 'Locked Bottles'
  | 'Giant Bottles'
  | 'Expert'
  | 'Master';

export type DifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Master';

export interface MissionConfig {
  id: number; // 1..100 (or 9001+ for Daily Challenge)
  title: string;
  category: MissionCategory;
  difficulty: DifficultyTier;
  bottles: Bottle[];
  moveLimit?: number; // undefined = unlimited
  parMoves: number;
  priorityColor?: LiquidColorId; // Color Challenge objective
  coinReward: number;
  diamondReward: number;
  mechanics: string[];
}

export type BoosterType =
  | 'undo'
  | 'hint'
  | 'extraBottle'
  | 'reshuffle'
  | 'freezeBreaker';

export interface BoosterInventory {
  undo: number;
  hint: number;
  extraBottle: number;
  reshuffle: number;
  freezeBreaker: number;
}

export type ThemeId =
  | 'ocean_blue'
  | 'sunset'
  | 'galaxy'
  | 'neon'
  | 'forest'
  | 'ice_world'
  | 'golden_luxury'
  | 'pink_dream'
  | 'dark_mode'
  | 'crystal'
  | 'rainbow'
  | 'midnight'
  | 'bg_ocean_reef'
  | 'bg_tropical_sunset'
  | 'bg_moonlit_night'
  | 'bg_emerald_forest'
  | 'bg_winter_pines'
  | 'bg_volcanic_dusk'
  | 'bg_cosmic_planets'
  | 'bg_aurora_ice'
  | 'bg_pastel_blossom'
  | 'bg_golden_castle';

export interface GameTheme {
  id: ThemeId;
  name: string;
  subtitle: string;
  priceCoins: number;
  priceDiamonds: number;
  bgGradient: string;
  bgImage?: string;
  ambientGlowA: string;
  ambientGlowB: string;
  surfaceBg: string;
  surfaceBorder: string;
  accentColor: string;
  accentText: string;
  bottleGlassTint: string;
  bottleRimColor: string;
  bottleGlow: string;
  effectStyle: 'bubbles' | 'stars' | 'fireflies' | 'snow' | 'sparkles' | 'waves';
}

export type BottleSkinId =
  | 'classic'
  | 'crystal_vial'
  | 'amphora'
  | 'bamboo'
  | 'diamond_decanter'
  | 'nebula_carafe'
  | 'round_flask'
  | 'erlenmeyer_cone'
  | 'heart_bottle'
  | 'star_bottle'
  | 'milk_bottle'
  | 'square_vial'
  | 'orb_flask';

export type LiquidEffectId =
  | 'standard'
  | 'effervescent'
  | 'shimmer'
  | 'bioluminescent';

export type ShopCategory =
  | 'bottle_skins'
  | 'backgrounds'
  | 'color_themes'
  | 'liquid_effects'
  | 'booster_packs'
  | 'decorations';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  name: string;
  description: string;
  priceCoins?: number;
  priceDiamonds?: number;
  unlockKey: string;
  boosterBundle?: Partial<BoosterInventory>;
  previewAccent: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  coinReward: number;
  diamondReward: number;
  target: number;
  statKey:
    | 'missionsCompleted'
    | 'bottlesSorted'
    | 'totalMoves'
    | 'threeStarMissions'
    | 'boostersUsed'
    | 'dailyStreak'
    | 'themesUnlocked'
    | 'coinsEarned'
    | 'dailyChallengesWon'
    | 'perfectMissions';
}

export interface PlayerStats {
  missionsCompleted: number;
  bottlesSorted: number;
  totalMoves: number;
  totalPlaytimeSeconds: number;
  bestMovesInLevel: number | null;
  threeStarMissions: number;
  perfectMissions: number;
  totalCoinsCollected: number;
  totalDiamondsCollected: number;
  boostersUsed: number;
  dailyChallengesWon: number;
  currentMission: number;
}

export interface DailyMissionTask {
  id: string;
  title: string;
  target: number;
  progress: number;
  coinReward: number;
  diamondReward: number;
  claimed: boolean;
  type: 'win_levels' | 'sort_bottles' | 'use_boosters' | 'three_star';
}

export interface DailySystemState {
  lastLoginDate: string; // YYYY-MM-DD
  streakDays: number; // 1..7
  claimedTodayReward: boolean;
  dailyChallengeDate: string;
  dailyChallengeCompleted: boolean;
  dailyMissionsDate: string;
  dailyMissions: DailyMissionTask[];
  weeklyProgress: number; // out of 15 levels
  weeklyClaimed: boolean;
  weekKey: string;
}

export type LanguageCode = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'ru';

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  soundVolume: number; // 0..1
  musicVolume: number; // 0..1
  vibrationEnabled: boolean;
  language: LanguageCode;
  colorblindMode: boolean;
  animationSpeed: 'normal' | 'fast' | 'reduced';
  personalizedAds: boolean;
  adConsentGranted: boolean;
}

export interface MissionProgress {
  completed: boolean;
  stars: number; // 0..3
  bestMoves: number | null;
}

export interface SaveData {
  version: number;
  playerName: string;
  coins: number;
  diamonds: number;
  highestUnlockedMission: number;
  missionProgress: Record<number, MissionProgress>;
  boosters: BoosterInventory;
  selectedTheme: ThemeId;
  unlockedThemes: ThemeId[];
  selectedBottleSkin: BottleSkinId;
  unlockedBottleSkins: BottleSkinId[];
  selectedLiquidEffect: LiquidEffectId;
  unlockedLiquidEffects: LiquidEffectId[];
  unlockedDecorations: string[];
  equippedDecoration: string | null;
  claimedAchievements: string[];
  stats: PlayerStats;
  daily: DailySystemState;
  settings: GameSettings;
}

export type AppScreen = 'title' | 'playing';
export type ModalView =
  | null
  | 'missions'
  | 'daily'
  | 'shop'
  | 'themes'
  | 'achievements'
  | 'stats'
  | 'settings'
  | 'pause'
  | 'victory'
  | 'out_of_moves';

export interface PourAnimationState {
  fromId: string;
  toId: string;
  color: LiquidColorId;
  count: number;
  fromRect: { left: number; top: number; width: number; height: number };
  toRect: { left: number; top: number; width: number; height: number };
}
