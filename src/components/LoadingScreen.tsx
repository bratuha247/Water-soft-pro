import React from 'react';
import { GameTheme } from '../types/game';

interface LoadingScreenProps {
  percent: number;
  statusLabel: string;
  theme: GameTheme;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  percent,
  statusLabel,
  theme,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Water Sort Pro"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-white select-none"
      style={{ background: theme.bgGradient }}
    >
      {/* Animated Water Drop + Flask Emblem (100% inline SVG/CSS — zero network delay) */}
      <div className="relative flex flex-col items-center mb-6">
        <div className="relative w-20 h-24 flex items-end justify-center mb-4">
          {/* Falling animated droplets */}
          <span
            className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-4 rounded-full animate-drop-fall"
            style={{
              background: `linear-gradient(180deg, #E0F2FE 0%, ${theme.accentColor} 100%)`,
              boxShadow: `0 0 12px ${theme.bottleGlow}`,
            }}
          />
          <span
            className="absolute top-1 left-1/2 -translate-x-1/2 w-2.5 h-3.5 rounded-full animate-drop-fall-delayed"
            style={{
              background: `linear-gradient(180deg, #BAE6FD 0%, ${theme.accentColor} 100%)`,
            }}
          />

          {/* Glass Flask silhouette filling with progress */}
          <div
            className="relative w-14 h-16 rounded-b-3xl rounded-t-xl border-2 overflow-hidden shadow-2xl"
            style={{
              borderColor: 'rgba(255, 255, 255, 0.55)',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              boxShadow: `0 10px 28px -6px ${theme.bottleGlow}`,
            }}
          >
            {/* Dynamic liquid fill level */}
            <div
              className="absolute inset-x-0 bottom-0 transition-all duration-150 ease-out"
              style={{
                height: `${Math.max(14, clamped * 0.85)}%`,
                background: `linear-gradient(180deg, #7DD3FC 0%, ${theme.accentColor} 45%, #0284C7 100%)`,
              }}
            >
              <div className="absolute top-0 inset-x-0 h-[3px] bg-white/75" />
            </div>

            {/* Specular highlight streak */}
            <div className="absolute top-2 bottom-2 left-1.5 w-1.5 rounded-full bg-white/30 pointer-events-none" />
          </div>
        </div>

        {/* Water Sort Pro Logo */}
        <svg
          viewBox="0 0 380 86"
          className="w-72 sm:w-84 h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
          role="img"
          aria-label="Water Sort Pro"
        >
          <defs>
            <linearGradient id="wsp-load-drop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <path
            d="M36 14 C36 14 14 42 14 57 C14 69 24 78 36 78 C48 78 58 69 58 57 C58 42 36 14 36 14 Z"
            fill="url(#wsp-load-drop)"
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
            fontFamily="system-ui, -apple-system, sans-serif"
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
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="700"
            fontSize="17"
            letterSpacing="5"
          >
            PRO EDITION
          </text>
        </svg>
      </div>

      {/* Real Progress Bar + Live Percentage */}
      <div className="w-full max-w-xs sm:max-w-sm">
        <div
          className="w-full h-3.5 rounded-full overflow-hidden border p-0.5"
          style={{
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            borderColor: 'rgba(255, 255, 255, 0.2)',
          }}
        >
          <div
            className="h-full rounded-full transition-all duration-150 ease-out"
            style={{
              width: `${clamped}%`,
              background: `linear-gradient(90deg, ${theme.accentColor} 0%, #7DD3FC 100%)`,
              boxShadow: `0 0 12px ${theme.bottleGlow}`,
            }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-xs sm:text-sm font-semibold text-white/85">
          <span className="truncate pr-2">{statusLabel}</span>
          <span className="tabular-nums shrink-0" style={{ color: theme.accentColor }}>
            {clamped}%
          </span>
        </div>
      </div>
    </div>
  );
};
