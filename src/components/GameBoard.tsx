import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { LIQUID_COLORS } from '../data/colors';
import { t } from '../data/i18n';
import { UI_SPRITES } from '../data/sprites';
import {
  countCompletedBottles,
  isBottleFrozen,
  isBottleLocked,
} from '../game/rules';
import {
  Bottle,
  BoosterType,
  GameTheme,
  MissionConfig,
  ModalView,
  PourAnimationState,
  SaveData,
} from '../types/game';
import { BottleView } from './BottleView';
import { PourAnimationOverlay } from './PourAnimationOverlay';

interface GameBoardProps {
  mission: MissionConfig;
  bottles: Bottle[];
  moves: number;
  selectedIdx: number | null;
  shakingIdx: number | null;
  hintPair: [number, number] | null;
  pourAnim: PourAnimationState | null;
  canUndo: boolean;
  extraBottlesAdded: number;
  save: SaveData;
  theme: GameTheme;
  modal: ModalView;
  lastEarnedStars: number;
  lastEarnedCoins: number;
  lastEarnedDiamonds: number;
  onSelectBottle: (idx: number, el: HTMLButtonElement | null) => void;
  onBooster: (type: BoosterType) => void;
  onRestart: () => void;
  onPause: () => void;
  onResume: () => void;
  onNextMission: () => void;
  onExitToMenu: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  registerBottleRef: (id: string, el: HTMLButtonElement | null) => void;
}

export const GameBoard: React.FC<GameBoardProps> = ({
  mission,
  bottles,
  moves,
  selectedIdx,
  shakingIdx,
  hintPair,
  pourAnim,
  canUndo,
  extraBottlesAdded,
  save,
  theme,
  modal,
  lastEarnedStars,
  lastEarnedCoins,
  lastEarnedDiamonds,
  onSelectBottle,
  onBooster,
  onRestart,
  onPause,
  onResume,
  onNextMission,
  onExitToMenu,
  onToggleMute,
  onOpenSettings,
  registerBottleRef,
}) => {
  const lang = save.settings.language;
  const completedCount = countCompletedBottles(bottles);
  const hasFrozen = bottles.some(isBottleFrozen);
  const compact = bottles.length >= 9;

  return (
    <div className="h-screen w-full flex flex-col justify-between text-white overflow-hidden">
      <PourAnimationOverlay pour={pourAnim} />

      {/* Top Perimeter HUD Dock */}
      <header className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onExitToMenu}
            aria-label="Back to Main Menu"
            className="min-w-[44px] min-h-[44px] p-1.5 rounded-xl border flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
          >
            <img
              src={UI_SPRITES.btnHome}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain"
            />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm sm:text-base font-display font-bold truncate">
              <span>{mission.id > 100 ? 'Daily Challenge' : `Mission ${mission.id}`}</span>
              <span className="text-white/45 font-normal">·</span>
              <span className="text-xs sm:text-sm font-medium text-white/80 truncate">
                {mission.category}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-white/75 tabular-nums">
              <span>
                {t(lang, 'moves')}: {moves}
                {mission.moveLimit ? ` / ${mission.moveLimit}` : ''}
              </span>
              {mission.priorityColor && (
                <>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    Target:
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full border border-white/60"
                      style={{
                        backgroundColor: LIQUID_COLORS[mission.priorityColor].midHex,
                      }}
                    />
                    {LIQUID_COLORS[mission.priorityColor].label}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold tabular-nums"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
          >
            <img
              src={UI_SPRITES.coin}
              alt=""
              referrerPolicy="no-referrer"
              className="w-4 h-4 object-contain"
            />
            <span>{save.coins}</span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={save.settings.soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
            className="min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
          >
            {save.settings.soundEnabled ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5 text-white/50" />
            )}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause Game"
            className="min-w-[44px] min-h-[44px] p-1.5 rounded-xl border flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            style={{
              backgroundColor: theme.surfaceBg,
              borderColor: theme.surfaceBorder,
            }}
          >
            <img
              src={UI_SPRITES.btnPause}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain"
            />
          </button>
        </div>
      </header>

      {/* Center Playfield (>=85% unobstructed) */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 flex flex-col items-center justify-center overflow-y-auto py-4">
        {/* Equipped Shop Decoration Crest */}
        {save.equippedDecoration && (
          <div className="mb-3 text-xs font-medium text-white/80 tracking-wide">
            {save.equippedDecoration === 'deco_lotus' && '✿ Floating Lotus Crest Active'}
            {save.equippedDecoration === 'deco_astrolabe' && '✦ Brass Astrolabe Crest Active'}
            {save.equippedDecoration === 'deco_aurora' && '◈ Aurora Halo Active'}
          </div>
        )}

        <div
          data-testid="bottle-grid"
          className={`flex flex-wrap items-end justify-center ${
            compact ? 'gap-x-3 sm:gap-x-5 gap-y-7 max-w-4xl' : 'gap-x-4 sm:gap-x-7 gap-y-8 max-w-3xl'
          }`}
        >
          {bottles.map((bottle, idx) => {
            const hintRole =
              hintPair && hintPair[0] === idx
                ? 'source'
                : hintPair && hintPair[1] === idx
                ? 'target'
                : null;
            const locked = isBottleLocked(bottle, completedCount);
            return (
              <BottleView
                key={bottle.id}
                bottle={bottle}
                index={idx}
                completedCount={completedCount}
                selected={selectedIdx === idx}
                shaking={shakingIdx === idx}
                hintRole={hintRole}
                theme={theme}
                skin={save.selectedBottleSkin}
                liquidEffect={save.selectedLiquidEffect}
                colorblindMode={save.settings.colorblindMode}
                compact={compact}
                onSelect={(i, el) => {
                  if (locked && bottle.lockedUntilSorted > completedCount) {
                    onSelectBottle(i, el);
                    return;
                  }
                  onSelectBottle(i, el);
                }}
                registerRef={registerBottleRef}
              />
            );
          })}
        </div>
      </main>

      {/* Bottom Booster Dock */}
      <footer className="w-full max-w-2xl mx-auto px-3 sm:px-6 pb-3 pt-1 shrink-0">
        <div
          className="grid grid-cols-6 gap-1.5 sm:gap-2.5 p-2 rounded-2xl border"
          style={{
            backgroundColor: theme.surfaceBg,
            borderColor: theme.surfaceBorder,
          }}
        >
          {/* Undo */}
          <button
            type="button"
            onClick={() => onBooster('undo')}
            disabled={!canUndo || save.boosters.undo <= 0}
            aria-label={`Undo (${save.boosters.undo} left)`}
            className="relative min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-all disabled:opacity-40 hover:bg-white/10 hover:scale-105 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            <img
              src={UI_SPRITES.btnUndo}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain drop-shadow"
            />
            <span>{t(lang, 'undo')}</span>
            <span className="text-[10px] text-white/80 tabular-nums">
              {save.boosters.undo}
            </span>
          </button>

          {/* Hint */}
          <button
            type="button"
            onClick={() => onBooster('hint')}
            disabled={save.boosters.hint <= 0}
            aria-label={`Hint (${save.boosters.hint} left)`}
            className="relative min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-all disabled:opacity-40 hover:bg-white/10 hover:scale-105 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            <img
              src={UI_SPRITES.btnHint}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain drop-shadow"
            />
            <span>{t(lang, 'hint')}</span>
            <span className="text-[10px] text-white/80 tabular-nums">
              {save.boosters.hint}
            </span>
          </button>

          {/* Extra Bottle */}
          <button
            type="button"
            onClick={() => onBooster('extraBottle')}
            disabled={save.boosters.extraBottle <= 0 || extraBottlesAdded >= 2}
            aria-label={`Extra Bottle (${save.boosters.extraBottle} left)`}
            className="relative min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-all disabled:opacity-40 hover:bg-white/10 hover:scale-105 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            <img
              src={UI_SPRITES.btnExtraBottle}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain drop-shadow"
            />
            <span>{t(lang, 'extraBottle')}</span>
            <span className="text-[10px] text-white/80 tabular-nums">
              {save.boosters.extraBottle}
            </span>
          </button>

          {/* Reshuffle */}
          <button
            type="button"
            onClick={() => onBooster('reshuffle')}
            disabled={save.boosters.reshuffle <= 0}
            aria-label={`Reshuffle (${save.boosters.reshuffle} left)`}
            className="relative min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-all disabled:opacity-40 hover:bg-white/10 hover:scale-105 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            <img
              src={UI_SPRITES.btnShuffle}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain drop-shadow"
            />
            <span>{t(lang, 'reshuffle')}</span>
            <span className="text-[10px] text-white/80 tabular-nums">
              {save.boosters.reshuffle}
            </span>
          </button>

          {/* Freeze Breaker */}
          <button
            type="button"
            onClick={() => onBooster('freezeBreaker')}
            disabled={save.boosters.freezeBreaker <= 0 || !hasFrozen}
            aria-label={`Freeze Breaker (${save.boosters.freezeBreaker} left)`}
            className="relative min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-all disabled:opacity-40 hover:bg-white/10 hover:scale-105 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
          >
            <img
              src={UI_SPRITES.snowflake}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain drop-shadow"
            />
            <span>{t(lang, 'freezeBreaker')}</span>
            <span className="text-[10px] text-white/80 tabular-nums">
              {save.boosters.freezeBreaker}
            </span>
          </button>

          {/* Restart */}
          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart Mission"
            className="relative min-h-[56px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-all hover:bg-white/10 hover:scale-105 active:scale-95 cursor-pointer"
          >
            <img
              src={UI_SPRITES.btnRestart}
              alt=""
              referrerPolicy="no-referrer"
              className="w-7 h-7 object-contain drop-shadow"
            />
            <span>{t(lang, 'restart')}</span>
            <span className="text-[10px] text-white/60">∞</span>
          </button>
        </div>
      </footer>

      {/* Pause Modal */}
      {modal === 'pause' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-sm rounded-3xl border p-6 text-center shadow-2xl animate-celebrate-pop bg-slate-950/95"
            style={{
              backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
              borderColor: theme.surfaceBorder,
            }}
          >
            <h2 className="font-display text-2xl font-bold mb-1">
              {t(lang, 'paused')}
            </h2>
            <p className="text-sm text-white/70 mb-5">
              Mission {mission.id <= 100 ? mission.id : 'Daily'} · {moves} moves
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="w-full min-h-[48px] rounded-xl font-bold cursor-pointer"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentText,
                }}
              >
                {t(lang, 'resume')}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-semibold cursor-pointer"
              >
                {t(lang, 'restart')}
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-semibold cursor-pointer"
              >
                {t(lang, 'settings')}
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-semibold text-white/80 cursor-pointer"
              >
                {t(lang, 'menu')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory Modal */}
      {modal === 'victory' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mission Complete"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-sm rounded-3xl border p-6 text-center shadow-2xl animate-celebrate-pop bg-slate-950/95"
            style={{
              backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
              borderColor: theme.surfaceBorder,
            }}
          >
            {/* 3 Stars */}
            <div className="flex items-center justify-center gap-2 mb-3">
              {[1, 2, 3].map((s) => (
                <img
                  key={s}
                  src={UI_SPRITES.star}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={`w-10 h-10 object-contain transition-all ${
                    s <= lastEarnedStars
                      ? 'drop-shadow-[0_0_10px_rgba(251,191,36,0.75)] animate-sprite-pop'
                      : 'opacity-25 grayscale'
                  }`}
                />
              ))}
            </div>

            <h2 className="font-display text-2xl font-bold mb-1">
              {t(lang, 'levelComplete')}
            </h2>
            <p className="text-sm text-white/70 mb-5 tabular-nums">
              Solved in {moves} moves · Par {mission.parMoves}
            </p>

            {/* Rewards Row */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="p-3 rounded-2xl bg-black/25 border border-white/10 flex flex-col items-center">
                <img
                  src={UI_SPRITES.coin}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain mb-1"
                />
                <span className="text-lg font-bold tabular-nums">
                  +{lastEarnedCoins}
                </span>
                <span className="text-xs text-white/60">Coins</span>
              </div>
              <div className="p-3 rounded-2xl bg-black/25 border border-white/10 flex flex-col items-center">
                <img
                  src={UI_SPRITES.diamond}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 object-contain mb-1"
                />
                <span className="text-lg font-bold tabular-nums">
                  +{lastEarnedDiamonds}
                </span>
                <span className="text-xs text-white/60">Diamonds</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {mission.id < 100 && (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextMission}
                  className="w-full min-h-[50px] rounded-xl font-bold cursor-pointer"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.accentText,
                  }}
                >
                  {t(lang, 'nextMission')} #{mission.id + 1}
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-semibold cursor-pointer"
              >
                {t(lang, 'replay')}
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-semibold text-white/80 cursor-pointer"
              >
                {t(lang, 'menu')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Out of Moves / Deadlock Modal */}
      {modal === 'out_of_moves' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="No Valid Moves"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-sm rounded-3xl border p-6 text-center shadow-2xl animate-celebrate-pop bg-slate-950/95"
            style={{
              backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
              borderColor: theme.surfaceBorder,
            }}
          >
            <h2 className="font-display text-2xl font-bold mb-1">
              {mission.moveLimit && moves >= mission.moveLimit
                ? 'Move Limit Reached'
                : 'No Moves Left'}
            </h2>
            <p className="text-sm text-white/70 mb-5">
              Use a booster to recover or restart the mission cleanly.
            </p>
            <div className="flex flex-col gap-2.5">
              {canUndo && save.boosters.undo > 0 && (
                <button
                  type="button"
                  onClick={() => onBooster('undo')}
                  className="w-full min-h-[46px] rounded-xl font-bold cursor-pointer"
                  style={{
                    backgroundColor: theme.accentColor,
                    color: theme.accentText,
                  }}
                >
                  Undo Last Move ({save.boosters.undo})
                </button>
              )}
              {save.boosters.extraBottle > 0 && extraBottlesAdded < 2 && (
                <button
                  type="button"
                  onClick={() => onBooster('extraBottle')}
                  className="w-full min-h-[46px] rounded-xl border border-emerald-400/35 bg-emerald-500/20 font-semibold cursor-pointer"
                >
                  Add Extra Bottle ({save.boosters.extraBottle})
                </button>
              )}
              {save.boosters.reshuffle > 0 && (
                <button
                  type="button"
                  onClick={() => onBooster('reshuffle')}
                  className="w-full min-h-[46px] rounded-xl border border-violet-400/35 bg-violet-500/20 font-semibold cursor-pointer"
                >
                  Reshuffle Board ({save.boosters.reshuffle})
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-semibold cursor-pointer"
              >
                {t(lang, 'restart')}
              </button>
              <button
                type="button"
                onClick={onExitToMenu}
                className="w-full min-h-[46px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 font-semibold text-white/80 cursor-pointer"
              >
                {t(lang, 'menu')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
