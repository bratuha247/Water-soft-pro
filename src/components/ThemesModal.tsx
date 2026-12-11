import React from 'react';
import { Check, Video, X } from 'lucide-react';
import { UI_SPRITES } from '../data/sprites';
import { GAME_THEMES } from '../data/themes';
import { GameTheme, SaveData, ThemeId } from '../types/game';

interface ThemesModalProps {
  save: SaveData;
  currentTheme: GameTheme;
  onUnlockTheme: (theme: GameTheme) => void;
  onSelectTheme: (id: ThemeId) => void;
  onPreviewThemeAd: (id: ThemeId) => void;
  adStatusMessage: string | null;
  onClose: () => void;
}

export const ThemesModal: React.FC<ThemesModalProps> = ({
  save,
  currentTheme,
  onUnlockTheme,
  onSelectTheme,
  onPreviewThemeAd,
  adStatusMessage,
  onClose,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Themes Gallery"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 text-white"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl bg-slate-950/95"
        style={{
          backgroundImage: `linear-gradient(${currentTheme.surfaceBg}, ${currentTheme.surfaceBg})`,
          borderColor: currentTheme.surfaceBorder,
        }}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={UI_SPRITES.potionRainbow}
              alt=""
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain"
            />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                Themes & Worlds
              </h2>
              <p className="text-xs sm:text-sm text-white/65 tabular-nums">
                {save.unlockedThemes.length} / {GAME_THEMES.length} Unlocked
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Themes"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scroll">
          {adStatusMessage && (
            <div className="mb-3 p-3 rounded-xl bg-black/30 border border-amber-400/30 text-xs text-amber-200">
              {adStatusMessage}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {GAME_THEMES.map((t) => {
              const unlocked = save.unlockedThemes.includes(t.id);
              const active = save.selectedTheme === t.id;
              const affordable =
                save.coins >= t.priceCoins && save.diamonds >= t.priceDiamonds;

              return (
                <div
                  key={t.id}
                  className="relative rounded-2xl border overflow-hidden flex flex-col justify-between"
                  style={{
                    borderColor: active
                      ? t.accentColor
                      : 'rgba(255,255,255,0.14)',
                    background: t.bgGradient,
                  }}
                >
                  {t.bgImage && (
                    <img
                      src={t.bgImage}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
                    />
                  )}
                  <div className="relative z-10 p-4 bg-gradient-to-b from-black/55 via-black/30 to-transparent">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-display font-bold text-base drop-shadow">
                        {t.name}
                      </span>
                      <span
                        className="w-4 h-4 rounded-full border border-white/50 shrink-0"
                        style={{ backgroundColor: t.accentColor }}
                      />
                    </div>
                    <p className="text-xs text-white/85 min-h-[32px] drop-shadow">
                      {t.subtitle}
                    </p>
                  </div>

                  <div className="relative z-10 p-3 bg-black/55 flex flex-col gap-2">
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectTheme(t.id)}
                        className="w-full min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        style={
                          active
                            ? {
                                backgroundColor: t.accentColor,
                                color: t.accentText,
                              }
                            : { backgroundColor: 'rgba(255,255,255,0.16)' }
                        }
                      >
                        {active && <Check className="w-4 h-4" />}
                        <span>{active ? 'Active Theme' : 'Apply Theme'}</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => onUnlockTheme(t)}
                          className="w-full min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          style={
                            affordable
                              ? {
                                  backgroundColor: t.accentColor,
                                  color: t.accentText,
                                }
                              : {
                                  backgroundColor: 'rgba(15, 23, 42, 0.75)',
                                  border: '1px solid rgba(255, 255, 255, 0.22)',
                                  color: 'rgba(255, 255, 255, 0.8)',
                                }
                          }
                        >
                          <span>Unlock</span>
                          {t.priceCoins > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <img
                                src={UI_SPRITES.coin}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-4 h-4 object-contain"
                              />
                              {t.priceCoins}
                            </span>
                          )}
                          {t.priceDiamonds > 0 && (
                            <span className="flex items-center gap-1 tabular-nums">
                              <img
                                src={UI_SPRITES.diamond}
                                alt=""
                                referrerPolicy="no-referrer"
                                className="w-4 h-4 object-contain"
                              />
                              {t.priceDiamonds}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onPreviewThemeAd(t.id)}
                          className="w-full min-h-[38px] rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Video className="w-3.5 h-3.5 text-amber-300" />
                          <span>Preview 1 Mission (Ad)</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
