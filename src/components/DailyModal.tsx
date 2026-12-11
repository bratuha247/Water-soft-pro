import React from 'react';
import { Check, Flame, Video, X } from 'lucide-react';
import { UI_SPRITES } from '../data/sprites';
import { GameTheme, SaveData } from '../types/game';

interface DailyModalProps {
  save: SaveData;
  theme: GameTheme;
  onClaimDailyLogin: () => void;
  onClaimDailyMission: (taskId: string) => void;
  onClaimWeekly: () => void;
  onStartDailyChallenge: () => void;
  onWatchAdBonusDaily: () => void;
  adStatusMessage: string | null;
  onClose: () => void;
}

const STREAK_REWARDS = [
  { day: 1, coins: 75, diamonds: 1 },
  { day: 2, coins: 100, diamonds: 2 },
  { day: 3, coins: 150, diamonds: 3 },
  { day: 4, coins: 200, diamonds: 4 },
  { day: 5, coins: 250, diamonds: 5 },
  { day: 6, coins: 350, diamonds: 7 },
  { day: 7, coins: 600, diamonds: 15 },
];

export const DailyModal: React.FC<DailyModalProps> = ({
  save,
  theme,
  onClaimDailyLogin,
  onClaimDailyMission,
  onClaimWeekly,
  onStartDailyChallenge,
  onWatchAdBonusDaily,
  adStatusMessage,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daily Rewards & Challenges"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 text-white"
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl bg-slate-950/95"
        style={{
          backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={UI_SPRITES.gift}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain animate-sprite-float shrink-0"
            />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                Daily System
              </h2>
              <p className="text-xs sm:text-sm text-white/70 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>{save.daily.streakDays}-Day Login Streak</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily System"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 custom-scroll">
          {/* 7-Day Login Streak */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-display font-bold text-base">
                Daily Login Rewards
              </h3>
              <button
                type="button"
                disabled={save.daily.claimedTodayReward}
                onClick={onClaimDailyLogin}
                className="min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed transition-transform hover:scale-[1.02] active:scale-95"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentText,
                }}
              >
                {save.daily.claimedTodayReward ? 'Claimed Today' : 'Claim Day Reward'}
              </button>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {STREAK_REWARDS.map((r) => {
                const isToday = r.day === save.daily.streakDays;
                const passed = r.day < save.daily.streakDays || (isToday && save.daily.claimedTodayReward);
                return (
                  <div
                    key={r.day}
                    className={`p-2.5 rounded-2xl border flex flex-col items-center text-center ${
                      isToday ? 'ring-2 ring-amber-400/75' : ''
                    }`}
                    style={{
                      backgroundColor: passed
                        ? 'rgba(16, 185, 129, 0.16)'
                        : 'rgba(0,0,0,0.22)',
                      borderColor: 'rgba(255,255,255,0.12)',
                    }}
                  >
                    <span className="text-[11px] font-semibold text-white/70">
                      Day {r.day}
                    </span>
                    <img
                      src={r.day === 7 ? UI_SPRITES.chest : UI_SPRITES.gift}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`w-6 h-6 object-contain my-1 ${
                        isToday && !passed ? 'animate-sprite-float' : ''
                      }`}
                    />
                    <div className="flex items-center gap-1 text-xs font-bold tabular-nums text-amber-300">
                      <img
                        src={UI_SPRITES.coin}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-3.5 h-3.5 object-contain"
                      />
                      {r.coins}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-semibold tabular-nums text-sky-300">
                      <img
                        src={UI_SPRITES.diamond}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-3.5 h-3.5 object-contain"
                      />
                      {r.diamonds}
                    </div>
                    {passed && <Check className="w-3.5 h-3.5 text-emerald-400 mt-1" />}
                  </div>
                );
              })}
            </div>

            {/* Optional Rewarded Ad Bonus */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-black/20 border border-white/10">
              <div className="text-xs text-white/75 flex items-center gap-2">
                <img
                  src={UI_SPRITES.chest}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span>Optional Bonus: Watch a short video for +100 Bonus Coins &amp; +2 Diamonds</span>
              </div>
              <button
                type="button"
                onClick={onWatchAdBonusDaily}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-amber-400/40 bg-amber-500/20 hover:bg-amber-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Video className="w-4 h-4 text-amber-300" />
                <span>Bonus Reward Ad</span>
              </button>
            </div>
            {adStatusMessage && (
              <p className="mt-2 text-xs text-amber-200">{adStatusMessage}</p>
            )}
          </section>

          {/* Daily Challenge Card */}
          <section className="p-4 rounded-2xl bg-black/25 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <img
                  src={UI_SPRITES.calendar}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span>Today&apos;s Daily Challenge</span>
              </div>
              <p className="text-xs text-white/70 mt-1">
                {save.daily.dailyChallengeDate} · 7 Colors + Rainbow Wild · +150 Coins, +6 Diamonds
              </p>
            </div>
            <button
              type="button"
              onClick={onStartDailyChallenge}
              className="min-h-[44px] px-5 py-2 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-transform hover:scale-[1.02] active:scale-95"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentText,
              }}
            >
              <img
                src={UI_SPRITES.btnPlay}
                alt=""
                referrerPolicy="no-referrer"
                className="w-5 h-5 object-contain"
              />
              <span>{save.daily.dailyChallengeCompleted ? 'Play Again' : 'Start Challenge'}</span>
            </button>
          </section>

          {/* Daily Missions */}
          <section>
            <h3 className="font-display font-bold text-base mb-2.5">
              Daily Missions (Refreshes Daily)
            </h3>
            <div className="space-y-2.5">
              {save.daily.dailyMissions.map((task) => {
                const done = task.progress >= task.target;
                return (
                  <div
                    key={task.id}
                    className="p-3.5 rounded-2xl bg-black/20 border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{task.title}</div>
                      <div className="text-xs text-white/65 tabular-nums mt-0.5 flex items-center flex-wrap gap-2">
                        <span>{Math.min(task.progress, task.target)} / {task.target}</span>
                        <span className="flex items-center gap-1 text-amber-300">
                          <img src={UI_SPRITES.coin} alt="" referrerPolicy="no-referrer" className="w-3.5 h-3.5 object-contain" />
                          +{task.coinReward}
                        </span>
                        <span className="flex items-center gap-1 text-sky-300">
                          <img src={UI_SPRITES.diamond} alt="" referrerPolicy="no-referrer" className="w-3.5 h-3.5 object-contain" />
                          +{task.diamondReward}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!done || task.claimed}
                      onClick={() => onClaimDailyMission(task.id)}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed shrink-0"
                      style={{
                        backgroundColor: done && !task.claimed ? theme.accentColor : 'rgba(255,255,255,0.12)',
                        color: done && !task.claimed ? theme.accentText : '#FFFFFF',
                      }}
                    >
                      {task.claimed ? 'Claimed' : done ? 'Claim' : 'In Progress'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Weekly Challenge */}
          <section className="p-4 rounded-2xl bg-black/25 border border-white/10 flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <img
                  src={UI_SPRITES.trophy}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span>Weekly Challenge ({save.daily.weekKey})</span>
              </div>
              <p className="text-xs text-white/70 mt-1 tabular-nums">
                Complete 15 missions this week: {Math.min(save.daily.weeklyProgress, 15)} / 15 · Reward: 450 Coins &amp; 12 Diamonds
              </p>
            </div>
            <button
              type="button"
              disabled={save.daily.weeklyProgress < 15 || save.daily.weeklyClaimed}
              onClick={onClaimWeekly}
              className="min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:cursor-not-allowed shrink-0 transition-colors"
              style={
                save.daily.weeklyProgress >= 15 && !save.daily.weeklyClaimed
                  ? {
                      backgroundColor: theme.accentColor,
                      color: theme.accentText,
                    }
                  : {
                      backgroundColor: 'rgba(255,255,255,0.12)',
                      color: 'rgba(255,255,255,0.65)',
                    }
              }
            >
              {save.daily.weeklyClaimed ? 'Claimed' : 'Claim'}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
};
