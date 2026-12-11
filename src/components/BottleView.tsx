import React from 'react';
import { Lock } from 'lucide-react';
import { LIQUID_COLORS } from '../data/colors';
import { BOTTLE_SKIN_SPRITES, UI_SPRITES } from '../data/sprites';
import {
  Bottle,
  BottleSkinId,
  GameTheme,
  LiquidEffectId,
} from '../types/game';
import {
  isBottleComplete,
  isBottleFrozen,
  isBottleLocked,
} from '../game/rules';

interface BottleViewProps {
  bottle: Bottle;
  index: number;
  completedCount: number;
  selected: boolean;
  shaking: boolean;
  hintRole: 'source' | 'target' | null;
  theme: GameTheme;
  skin: BottleSkinId;
  liquidEffect: LiquidEffectId;
  colorblindMode: boolean;
  compact?: boolean;
  onSelect: (index: number, el: HTMLButtonElement | null) => void;
  registerRef?: (id: string, el: HTMLButtonElement | null) => void;
}

export const BottleView: React.FC<BottleViewProps> = ({
  bottle,
  index,
  completedCount,
  selected,
  shaking,
  hintRole,
  theme,
  skin,
  liquidEffect,
  colorblindMode,
  compact = false,
  onSelect,
  registerRef,
}) => {
  const btnRef = React.useRef<HTMLButtonElement | null>(null);
  const frozen = isBottleFrozen(bottle);
  const locked = isBottleLocked(bottle, completedCount);
  const complete = isBottleComplete(bottle);
  const isGiant = bottle.capacity > 4;

  React.useEffect(() => {
    if (registerRef) {
      registerRef(bottle.id, btnRef.current);
    }
    return () => {
      if (registerRef) registerRef(bottle.id, null);
    };
  }, [bottle.id, registerRef]);

  const sprite = BOTTLE_SKIN_SPRITES[skin] ?? BOTTLE_SKIN_SPRITES.classic;
  const layerPx = compact ? 25 : 31;
  const bottleHeight = bottle.capacity * layerPx + (compact ? 36 : 44);
  const bottleWidth = Math.max(
    compact ? 54 : 64,
    Math.min(compact ? 94 : 114, Math.round(bottleHeight * sprite.aspectRatio))
  );

  const topColorName =
    bottle.layers.length > 0
      ? bottle.layers[bottle.layers.length - 1].hidden
        ? 'Mystery'
        : LIQUID_COLORS[bottle.layers[bottle.layers.length - 1].color].label
      : 'Empty';

  const ariaStatus = frozen
    ? `Frozen (${bottle.frozenMovesLeft} moves left)`
    : locked
    ? `Locked (needs ${bottle.lockedUntilSorted} sorted)`
    : complete
    ? `Completed ${topColorName}`
    : `${bottle.layers.length} of ${bottle.capacity}, top ${topColorName}`;

  const maskStyle: React.CSSProperties = {
    maskImage: `url(${sprite.maskSrc})`,
    WebkitMaskImage: `url(${sprite.maskSrc})`,
    maskSize: '100% 100%',
    WebkitMaskSize: '100% 100%',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
  };

  return (
    <div className="relative flex flex-col items-center">
      {/* Hint Badge */}
      {hintRole && (
        <span
          className="absolute -top-6 z-30 text-[11px] font-semibold tracking-wide px-2 py-0.5 rounded-md shadow-md pointer-events-none"
          style={{
            backgroundColor: theme.accentColor,
            color: theme.accentText,
          }}
        >
          {hintRole === 'source' ? 'Pour' : 'Here'}
        </span>
      )}

      {/* Completed Star Seal */}
      {complete && (
        <img
          src={UI_SPRITES.star}
          alt="Completed"
          loading="eager"
          decoding="sync"
          referrerPolicy="no-referrer"
          className="absolute -top-4 left-1/2 -translate-x-1/2 z-30 w-6 h-6 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] animate-sprite-pop pointer-events-none"
        />
      )}

      <button
        ref={btnRef}
        type="button"
        data-testid={`bottle-${index}`}
        aria-label={`Bottle ${index + 1}, ${ariaStatus}`}
        aria-pressed={selected}
        onClick={() => onSelect(index, btnRef.current)}
        className={`group relative flex flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-2xl transition-transform duration-200 ease-out cursor-pointer ${
          selected ? '-translate-y-4 scale-105' : 'hover:-translate-y-1'
        } ${shaking ? 'animate-bottle-shake' : ''} ${
          hintRole ? 'animate-hint-bounce' : ''
        }`}
        style={{
          minWidth: `${Math.max(54, bottleWidth + 6)}px`,
          padding: '4px 3px',
          filter: selected
            ? `drop-shadow(0 0 12px ${theme.bottleGlow})`
            : hintRole
            ? `drop-shadow(0 0 10px ${theme.accentColor})`
            : 'drop-shadow(0 8px 14px rgba(0, 0, 0, 0.45))',
        }}
      >
        {/* Illustrated Bottle Vessel + Masked Liquid Stack */}
        <div
          className="relative"
          style={{
            width: `${bottleWidth}px`,
            height: `${bottleHeight}px`,
          }}
        >
          {/* Clipped Liquid Layers inside exact bottle silhouette */}
          <div className="absolute inset-0 pointer-events-none" style={maskStyle}>
            <div
              className="absolute inset-x-0 flex flex-col-reverse"
              style={{
                bottom: '4%',
                height: '76%',
              }}
            >
              {bottle.layers.map((layer, layerIdx) => {
                const isTop = layerIdx === bottle.layers.length - 1;
                const cDef = LIQUID_COLORS[layer.color];
                const layerPct = 100 / bottle.capacity;

                const bg = layer.hidden
                  ? 'linear-gradient(180deg, #475569 0%, #334155 55%, #1E293B 100%)'
                  : layer.color === 'rainbow'
                  ? 'linear-gradient(90deg, #F43F5E 0%, #FBBF24 25%, #34D399 50%, #38BDF8 75%, #A78BFA 100%)'
                  : `linear-gradient(180deg, ${cDef.topHex} 0%, ${cDef.midHex} 45%, ${cDef.botHex} 100%)`;

                return (
                  <div
                    key={layerIdx}
                    className="relative w-full flex items-center justify-center transition-all duration-200"
                    style={{
                      height: `${layerPct}%`,
                      background: bg,
                      boxShadow:
                        liquidEffect === 'bioluminescent' && !layer.hidden
                          ? `inset 0 0 10px rgba(255,255,255,0.35), 0 0 8px ${cDef.glowHex}`
                          : undefined,
                    }}
                  >
                    {/* Meniscus surface gleam */}
                    {isTop && !layer.hidden && (
                      <div
                        className="absolute top-0 inset-x-0 h-[3px] opacity-90"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(255,255,255,0.25) 0%, rgba(255,255,255,0.9) 50%, rgba(255,255,255,0.25) 100%)',
                        }}
                      />
                    )}

                    {/* Silk Shimmer overlay */}
                    {liquidEffect === 'shimmer' && !layer.hidden && (
                      <div
                        className="absolute inset-0 opacity-30 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(110deg, transparent 25%, rgba(255,255,255,0.65) 50%, transparent 75%)',
                        }}
                      />
                    )}

                    {/* Effervescent rising micro-bubbles */}
                    {liquidEffect === 'effervescent' && !layer.hidden && (
                      <>
                        <span
                          className="absolute bottom-1 left-1/4 w-1.5 h-1.5 rounded-full bg-white/70 animate-bubble"
                          style={{ animationDelay: `${layerIdx * 0.35}s` }}
                        />
                        <span
                          className="absolute bottom-1 right-1/4 w-1 h-1 rounded-full bg-white/60 animate-bubble"
                          style={{ animationDelay: `${layerIdx * 0.5 + 0.6}s` }}
                        />
                      </>
                    )}

                    {/* Mystery ? mark or Colorblind symbol */}
                    {layer.hidden ? (
                      <span className="text-xs font-bold text-slate-100 drop-shadow">
                        ?
                      </span>
                    ) : colorblindMode ? (
                      <span className="text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                        {cDef.symbol}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Frozen Ice Tint inside mask */}
            {frozen && (
              <div className="absolute inset-0 bg-sky-200/45 border border-sky-100/70" />
            )}

            {/* Locked Tint inside mask */}
            {locked && !frozen && (
              <div className="absolute inset-0 bg-slate-950/60" />
            )}
          </div>

          {/* Translucent Glass Bottle Sprite Overlay */}
          <img
            src={sprite.glassSrc}
            alt=""
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            className="relative z-10 w-full h-full object-fill pointer-events-none select-none"
          />

          {/* Frozen Snowflake Asset Overlay */}
          {frozen && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1 pointer-events-none">
              <img
                src={UI_SPRITES.snowflake}
                alt="Frozen"
                loading="eager"
                decoding="sync"
                referrerPolicy="no-referrer"
                className="w-8 h-8 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)] animate-sprite-float"
              />
              <span className="text-xs font-bold tabular-nums px-1.5 py-0.5 rounded bg-slate-950/80 text-sky-100">
                {bottle.frozenMovesLeft}
              </span>
            </div>
          )}

          {/* Locked Bottle Overlay */}
          {locked && !frozen && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1 text-amber-300 pointer-events-none">
              <Lock className="w-5 h-5 drop-shadow" />
              <span className="text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded bg-slate-950/85 text-amber-200">
                {completedCount}/{bottle.lockedUntilSorted}
              </span>
            </div>
          )}
        </div>

        {/* Giant Bottle subtle capacity caption */}
        {isGiant && (
          <span className="mt-1 text-[10px] font-medium text-white/75 tabular-nums">
            {bottle.capacity}×
          </span>
        )}
      </button>
    </div>
  );
};
