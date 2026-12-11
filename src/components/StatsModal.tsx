import React from 'react';
import { X } from 'lucide-react';
import { UI_SPRITES } from '../data/sprites';
import { GameTheme, SaveData } from '../types/game';

interface StatsModalProps {
  save: SaveData;
  theme: GameTheme;
  onClose: () => void;
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  save,
  theme,
  onClose,
}) => {
  const metrics = [
    {
      label: 'Total Missions Completed',
      value: String(save.stats.missionsCompleted),
      sprite: UI_SPRITES.trophy,
    },
    {
      label: 'Current Mission',
      value: `#${save.stats.currentMission} / 100`,
      sprite: UI_SPRITES.map,
    },
    {
      label: 'Total Bottles Sorted',
      value: String(save.stats.bottlesSorted),
      sprite: UI_SPRITES.potionBlue,
    },
    {
      label: 'Total Moves',
      value: String(save.stats.totalMoves),
      sprite: UI_SPRITES.lightning,
    },
    {
      label: 'Total Playtime',
      value: formatDuration(save.stats.totalPlaytimeSeconds),
      sprite: UI_SPRITES.hourglass,
    },
    {
      label: 'Best Performance (Fewest Moves)',
      value:
        save.stats.bestMovesInLevel !== null
          ? `${save.stats.bestMovesInLevel} moves`
          : '—',
      sprite: UI_SPRITES.shieldStar,
    },
    {
      label: '3-Star Clearances',
      value: String(save.stats.threeStarMissions),
      sprite: UI_SPRITES.star,
    },
    {
      label: 'Total Coins Collected',
      value: String(save.stats.totalCoinsCollected),
      sprite: UI_SPRITES.coin,
    },
    {
      label: 'Total Diamonds Collected',
      value: String(save.stats.totalDiamondsCollected),
      sprite: UI_SPRITES.diamond,
    },
    {
      label: 'Daily Streak',
      value: `${save.daily.streakDays} days`,
      sprite: UI_SPRITES.calendar,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Player Statistics"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 text-white"
    >
      <div
        className="w-full max-w-xl max-h-[90vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl bg-slate-950/95"
        style={{
          backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={UI_SPRITES.stats}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain shrink-0"
            />
            <h2 className="font-display text-xl sm:text-2xl font-bold">
              Statistics
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Statistics"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scroll grid grid-cols-1 sm:grid-cols-2 gap-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="p-4 rounded-2xl bg-black/25 border border-white/10 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <span className="text-xs text-white/65 block">{m.label}</span>
                <span
                  className="font-display text-2xl font-bold tabular-nums mt-1 block"
                  style={{ color: theme.accentColor }}
                >
                  {m.value}
                </span>
              </div>
              <img
                src={m.sprite}
                alt=""
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain shrink-0 opacity-90"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
