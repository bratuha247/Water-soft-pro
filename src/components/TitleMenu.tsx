import React from 'react';
import { t } from '../data/i18n';
import { UI_SPRITES } from '../data/sprites';
import { Bottle, GameTheme, ModalView, SaveData } from '../types/game';
import { BottleView } from './BottleView';

interface TitleMenuProps {
  save: SaveData;
  theme: GameTheme;
  onStartContinue: () => void;
  onStartDailyChallenge: () => void;
  onOpenModal: (modal: ModalView) => void;
  onPreviewBottleTap: () => void;
  adBannerLabel: string;
}

const SHOWCASE_BOTTLES: Bottle[] = [
  {
    id: 'hero-1',
    capacity: 4,
    frozenMovesLeft: 0,
    lockedUntilSorted: 0,
    layers: [
      { color: 'ocean' },
      { color: 'cyan' },
      { color: 'emerald' },
      { color: 'amber' },
    ],
  },
  {
    id: 'hero-2',
    capacity: 4,
    frozenMovesLeft: 0,
    lockedUntilSorted: 0,
    layers: [
      { color: 'crimson' },
      { color: 'crimson' },
      { color: 'crimson' },
      { color: 'crimson' },
    ],
  },
  {
    id: 'hero-3',
    capacity: 4,
    frozenMovesLeft: 0,
    lockedUntilSorted: 0,
    layers: [
      { color: 'violet' },
      { color: 'magenta' },
      { color: 'rainbow' },
    ],
  },
];

export const TitleMenu: React.FC<TitleMenuProps> = ({
  save,
  theme,
  onStartContinue,
  onStartDailyChallenge,
  onOpenModal,
  onPreviewBottleTap,
  adBannerLabel,
}) => {
  const [heroSelected, setHeroSelected] = React.useState<number | null>(null);
  const completedCount = Object.values(save.missionProgress).filter(
    (m) => m.completed
  ).length;
  const playerLevel = Math.max(1, Math.floor(completedCount / 4) + 1);
  const lang = save.settings.language;

  const navItems: Array<{
    id: ModalView;
    label: string;
    sprite: string;
    badge?: string;
  }> = [
    {
      id: 'missions',
      label: t(lang, 'play'),
      sprite: UI_SPRITES.map,
      badge: `${completedCount}/100`,
    },
    {
      id: 'shop',
      label: t(lang, 'shop'),
      sprite: UI_SPRITES.btnShop,
    },
    {
      id: 'themes',
      label: t(lang, 'themes'),
      sprite: UI_SPRITES.potionRainbow,
      badge: `${save.unlockedThemes.length}/22`,
    },
    {
      id: 'achievements',
      label: t(lang, 'achievements'),
      sprite: UI_SPRITES.trophy,
      badge: `${save.claimedAchievements.length}/22`,
    },
    {
      id: 'stats',
      label: t(lang, 'statistics'),
      sprite: UI_SPRITES.stats,
    },
    {
      id: 'settings',
      label: t(lang, 'settings'),
      sprite: UI_SPRITES.btnSettings,
    },
  ];

  return (
    <div className="min-h-screen w-full flex flex-col justify-between text-white">
      {/* Top Profile & Currency Bar */}
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 overflow-hidden p-1.5"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
          >
            <img
              src={UI_SPRITES.crown}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate text-white">
              {save.playerName}
            </div>
            <div className="text-xs text-white/70 tabular-nums whitespace-nowrap">
              <span className="sm:hidden">Lv.{playerLevel} · {save.stats.currentMission}/100</span>
              <span className="hidden sm:inline">Level {playerLevel} · Mission {save.stats.currentMission}/100</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold tabular-nums"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
            aria-label={`Coins: ${save.coins}`}
          >
            <img
              src={UI_SPRITES.coin}
              alt=""
              referrerPolicy="no-referrer"
              className="w-5 h-5 object-contain shrink-0"
            />
            <span>{save.coins}</span>
          </div>

          <div
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold tabular-nums"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
            aria-label={`Diamonds: ${save.diamonds}`}
          >
            <img
              src={UI_SPRITES.diamond}
              alt=""
              referrerPolicy="no-referrer"
              className="w-5 h-5 object-contain shrink-0"
            />
            <span>{save.diamonds}</span>
          </div>

          <button
            type="button"
            onClick={() => onOpenModal('daily')}
            aria-label="Open Daily Rewards"
            className="relative min-h-[44px] px-3 py-2 rounded-xl border flex items-center gap-1.5 text-xs sm:text-sm font-semibold transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: !save.daily.claimedTodayReward
                ? 'rgba(251, 191, 36, 0.55)'
                : theme.surfaceBorder,
            }}
          >
            <img
              src={UI_SPRITES.gift}
              alt=""
              referrerPolicy="no-referrer"
              className={`w-5 h-5 object-contain shrink-0 ${
                !save.daily.claimedTodayReward ? 'animate-sprite-float' : ''
              }`}
            />
            <span className="hidden sm:inline">{t(lang, 'dailyReward')}</span>
          </button>
        </div>
      </div>

      {/* Main Hero & Menu Stage */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-14">
        {/* Left: Bespoke SVG Emblem + Primary Actions */}
        <div className="w-full max-w-md flex flex-col items-center lg:items-start text-center lg:text-left">
          {/* Bespoke inline SVG Title Lockup */}
          <svg
            viewBox="0 0 380 86"
            className="w-72 sm:w-88 h-auto mb-2 drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
            role="img"
            aria-label="Water Sort Pro"
          >
            <defs>
              <linearGradient id="wsp-drop" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7DD3FC" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>
            </defs>
            <path
              d="M36 14 C36 14 14 42 14 57 C14 69 24 78 36 78 C48 78 58 69 58 57 C58 42 36 14 36 14 Z"
              fill="url(#wsp-drop)"
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="2.5"
            />
            <path
              d="M27 50 C25 56 27 63 32 66"
              fill="none"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <text
              x="74"
              y="47"
              fill="#FFFFFF"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="31"
              letterSpacing="1"
            >
              WATER SORT
            </text>
            <text
              x="76"
              y="72"
              fill={theme.accentColor}
              fontFamily="Outfit, sans-serif"
              fontWeight="700"
              fontSize="17"
              letterSpacing="5"
            >
              PRO EDITION
            </text>
          </svg>

          <p className="text-sm sm:text-base text-white/80 mb-5 max-w-sm">
            Mission {save.stats.currentMission} of 100 · {save.daily.streakDays}-day streak
          </p>

          {/* Primary Play / Continue + Daily Challenge */}
          <div className="w-full flex flex-col gap-3 mb-5">
            <button
              type="button"
              data-start="true"
              onClick={onStartContinue}
              className="w-full min-h-[56px] px-6 py-3 rounded-2xl font-display font-bold text-lg flex items-center justify-center gap-3 shadow-xl transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentText,
                boxShadow: `0 12px 28px -6px ${theme.bottleGlow}`,
              }}
            >
              <img
                src={UI_SPRITES.btnPlay}
                alt=""
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain drop-shadow"
              />
              <span>
                {t(lang, 'continueGame')} #{save.stats.currentMission}
              </span>
            </button>

            <button
              type="button"
              onClick={onStartDailyChallenge}
              className="w-full min-h-[50px] px-5 py-2.5 rounded-2xl border font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 transition-all hover:bg-white/10 hover:scale-[1.01] active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: theme.surfaceBg,
                borderColor: theme.surfaceBorder,
              }}
            >
              <img
                src={UI_SPRITES.calendar}
                alt=""
                referrerPolicy="no-referrer"
                className="w-6 h-6 object-contain"
              />
              <span>{t(lang, 'dailyChallenge')}</span>
              <span className="text-xs text-white/70 ml-1">
                {save.daily.dailyChallengeCompleted ? 'Completed' : '+150 Coins'}
              </span>
            </button>
          </div>

          {/* 6 Feature Menu Grid */}
          <div className="w-full grid grid-cols-3 gap-2.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenModal(item.id)}
                className="min-h-[72px] px-2.5 py-2.5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all duration-150 hover:bg-white/10 hover:scale-[1.03] active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: theme.surfaceBg,
                  borderColor: theme.surfaceBorder,
                }}
              >
                <img
                  src={item.sprite}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain drop-shadow"
                />
                <span className="text-xs font-semibold text-white truncate max-w-full">
                  {item.label}
                </span>
                {item.badge && (
                  <span className="text-[10px] text-white/65 tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Interactive Glass Bottle Centerpiece */}
        <div
          className="hidden sm:flex flex-col items-center justify-center p-8 rounded-3xl border"
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.surfaceBorder,
          }}
        >
          <div className="flex items-end gap-5 mb-4">
            {SHOWCASE_BOTTLES.map((b, idx) => (
              <BottleView
                key={b.id}
                bottle={b}
                index={idx}
                completedCount={1}
                selected={heroSelected === idx}
                shaking={false}
                hintRole={null}
                theme={theme}
                skin={save.selectedBottleSkin}
                liquidEffect={save.selectedLiquidEffect}
                colorblindMode={save.settings.colorblindMode}
                onSelect={(i) => {
                  setHeroSelected(heroSelected === i ? null : i);
                  onPreviewBottleTap();
                }}
              />
            ))}
          </div>
          <p className="text-xs text-white/70">
            {theme.name} · Tap a vessel to preview glass acoustics
          </p>
        </div>
      </main>

      {/* Bottom Control Hint + Adaptive Banner Ad Container */}
      <footer className="w-full flex flex-col items-center pb-2 px-4 gap-2">
        <p className="text-[11px] sm:text-xs text-white/60 text-center">
          Tap Bottle to Select · Tap Target to Pour · U Undo · H Hint · Esc Pause
        </p>

        {/* Main Menu Adaptive Banner Ad Placement */}
        <div
          data-ad-slot="main-menu-banner"
          className="w-full max-w-xl h-[50px] px-3 rounded-xl border flex items-center justify-center text-xs text-white/50"
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
            borderColor: 'rgba(255, 255, 255, 0.1)',
          }}
        >
          <span className="truncate">{adBannerLabel}</span>
        </div>
      </footer>
    </div>
  );
};
