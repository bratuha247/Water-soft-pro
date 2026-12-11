import React from 'react';
import { Lock, X } from 'lucide-react';
import { UI_SPRITES } from '../data/sprites';
import { getAllMissionsMeta } from '../game/missions';
import { GameTheme, SaveData } from '../types/game';

interface MissionsModalProps {
  save: SaveData;
  theme: GameTheme;
  onSelectMission: (id: number) => void;
  onClose: () => void;
}

const CATEGORY_RANGES = [
  { label: '1–10 Beginner', min: 1, max: 10 },
  { label: '11–20 Color Match', min: 11, max: 20 },
  { label: '21–30 Limited Moves', min: 21, max: 30 },
  { label: '31–40 Advanced', min: 31, max: 40 },
  { label: '41–50 Mystery', min: 41, max: 50 },
  { label: '51–60 Frozen', min: 51, max: 60 },
  { label: '61–70 Locked', min: 61, max: 70 },
  { label: '71–80 Giant', min: 71, max: 80 },
  { label: '81–90 Expert', min: 81, max: 90 },
  { label: '91–100 Master', min: 91, max: 100 },
];

export const MissionsModal: React.FC<MissionsModalProps> = ({
  save,
  theme,
  onSelectMission,
  onClose,
}) => {
  const allMeta = React.useMemo(() => getAllMissionsMeta(), []);
  const initialRange = Math.floor((save.stats.currentMission - 1) / 10);
  const [tabIdx, setTabIdx] = React.useState(Math.max(0, Math.min(9, initialRange)));

  const range = CATEGORY_RANGES[tabIdx];
  const visible = allMeta.filter((m) => m.id >= range.min && m.id <= range.max);
  const completedTotal = Object.values(save.missionProgress).filter(
    (p) => p.completed
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="100 Missions"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 text-white"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl bg-slate-950/95"
        style={{
          backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={UI_SPRITES.map}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain shrink-0"
            />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                100 Missions
              </h2>
              <p className="text-xs sm:text-sm text-white/65 tabular-nums">
                {completedTotal} / 100 Completed · Unlocked up to #{save.highestUnlockedMission}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Missions"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-4 py-3 border-b border-white/10 flex gap-2 overflow-x-auto custom-scroll">
          {CATEGORY_RANGES.map((r, idx) => (
            <button
              key={r.label}
              type="button"
              onClick={() => setTabIdx(idx)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:brightness-110"
              style={{
                backgroundColor:
                  tabIdx === idx
                    ? theme.accentColor
                    : 'rgba(255, 255, 255, 0.06)',
                color: tabIdx === idx ? theme.accentText : 'rgba(255, 255, 255, 0.78)',
              }}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Missions Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scroll grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visible.map((m) => {
            const prog = save.missionProgress[m.id];
            const unlocked = m.id <= save.highestUnlockedMission;
            const stars = prog?.stars ?? 0;

            return (
              <button
                key={m.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectMission(m.id)}
                className={`p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  unlocked ? 'hover:bg-white/10 active:scale-[0.98]' : ''
                }`}
                style={{
                  backgroundColor: 'rgba(0,0,0,0.22)',
                  borderColor:
                    m.id === save.stats.currentMission
                      ? theme.accentColor
                      : 'rgba(255,255,255,0.1)',
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-bold text-base tabular-nums">
                      #{m.id}
                    </span>
                    <span className="text-sm font-semibold truncate">
                      {m.category}
                    </span>
                  </div>
                  <div className="text-xs text-white/65 mt-1 truncate">
                    {m.difficulty} · +{m.coinReward} Coins
                    {m.mechanics.length > 0 ? ` · ${m.mechanics.join(', ')}` : ''}
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-1">
                  {unlocked ? (
                    [1, 2, 3].map((s) => (
                      <img
                        key={s}
                        src={UI_SPRITES.star}
                        alt=""
                        referrerPolicy="no-referrer"
                        className={`w-4 h-4 object-contain transition-all ${
                          s <= stars
                            ? 'drop-shadow-[0_0_6px_rgba(251,191,36,0.65)]'
                            : 'opacity-25 grayscale'
                        }`}
                      />
                    ))
                  ) : (
                    <Lock className="w-4 h-4 text-white/45" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
