import React from 'react';
import { Check, X } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { UI_SPRITES } from '../data/sprites';
import { AchievementDef, GameTheme, SaveData } from '../types/game';

interface AchievementsModalProps {
  save: SaveData;
  theme: GameTheme;
  onClaimAchievement: (ach: AchievementDef) => void;
  onClose: () => void;
}

export function getAchievementValue(save: SaveData, key: AchievementDef['statKey']): number {
  switch (key) {
    case 'missionsCompleted':
      return save.stats.missionsCompleted;
    case 'bottlesSorted':
      return save.stats.bottlesSorted;
    case 'totalMoves':
      return save.stats.totalMoves;
    case 'threeStarMissions':
      return save.stats.threeStarMissions;
    case 'boostersUsed':
      return save.stats.boostersUsed;
    case 'dailyStreak':
      return save.daily.streakDays;
    case 'themesUnlocked':
      return save.unlockedThemes.length;
    case 'coinsEarned':
      return save.stats.totalCoinsCollected;
    case 'dailyChallengesWon':
      return save.stats.dailyChallengesWon;
    case 'perfectMissions':
      return save.stats.perfectMissions;
  }
}

function getAchievementSprite(ach: AchievementDef): string {
  switch (ach.statKey) {
    case 'missionsCompleted':
      if (ach.id === 'hundred_missions') return UI_SPRITES.crown;
      if (ach.id === 'fifty_levels' || ach.id === 'seventy_five_levels') {
        return UI_SPRITES.shieldCrown;
      }
      return UI_SPRITES.trophy;
    case 'bottlesSorted':
      return UI_SPRITES.potionBlue;
    case 'threeStarMissions':
      return UI_SPRITES.star;
    case 'perfectMissions':
      return UI_SPRITES.shieldStar;
    case 'totalMoves':
      return UI_SPRITES.lightning;
    case 'boostersUsed':
      return UI_SPRITES.magnet;
    case 'dailyStreak':
      return UI_SPRITES.heart;
    case 'dailyChallengesWon':
      return UI_SPRITES.medal;
    case 'themesUnlocked':
      return UI_SPRITES.potionRainbow;
    case 'coinsEarned':
      return UI_SPRITES.chest;
  }
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  save,
  theme,
  onClaimAchievement,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Achievements"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 text-white"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl bg-slate-950/95"
        style={{
          backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={UI_SPRITES.trophy}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                Achievements
              </h2>
              <p className="text-xs sm:text-sm text-white/65 tabular-nums">
                {save.claimedAchievements.length} / {ACHIEVEMENTS.length} Claimed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Achievements"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scroll space-y-2.5">
          {ACHIEVEMENTS.map((ach) => {
            const current = getAchievementValue(save, ach.statKey);
            const reached = current >= ach.target;
            const claimed = save.claimedAchievements.includes(ach.id);
            const pct = Math.min(100, Math.round((current / ach.target) * 100));
            const badgeSprite = getAchievementSprite(ach);

            return (
              <div
                key={ach.id}
                className="p-4 rounded-2xl bg-black/25 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className="relative w-11 h-11 rounded-xl flex items-center justify-center shrink-0 p-1.5"
                    style={{
                      backgroundColor: claimed
                        ? 'rgba(16, 185, 129, 0.22)'
                        : reached
                        ? 'rgba(251, 191, 36, 0.18)'
                        : 'rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    <img
                      src={badgeSprite}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`w-8 h-8 object-contain ${
                        reached && !claimed ? 'animate-sprite-pop' : ''
                      } ${!reached && !claimed ? 'opacity-75' : ''}`}
                    />
                    {claimed && (
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center shadow">
                        <Check className="w-2.5 h-2.5 text-slate-950 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-bold text-sm sm:text-base">
                      {ach.title}
                    </div>
                    <p className="text-xs text-white/65">{ach.description}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: reached ? '#34D399' : theme.accentColor,
                          }}
                        />
                      </div>
                      <span className="text-[11px] text-white/70 tabular-nums shrink-0">
                        {Math.min(current, ach.target)} / {ach.target}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="flex items-center gap-2.5 text-xs font-semibold tabular-nums">
                    <span className="flex items-center gap-1 text-amber-300">
                      <img
                        src={UI_SPRITES.coin}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain"
                      />
                      {ach.coinReward}
                    </span>
                    <span className="flex items-center gap-1 text-sky-300">
                      <img
                        src={UI_SPRITES.diamond}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain"
                      />
                      {ach.diamondReward}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!reached || claimed}
                    onClick={() => onClaimAchievement(ach)}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    style={
                      reached && !claimed
                        ? { backgroundColor: theme.accentColor, color: theme.accentText }
                        : { backgroundColor: 'rgba(255,255,255,0.12)' }
                    }
                  >
                    {claimed ? 'Claimed' : reached ? 'Claim' : 'Locked'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
