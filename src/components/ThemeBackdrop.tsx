import React from 'react';
import { GameTheme } from '../types/game';

interface ThemeBackdropProps {
  theme: GameTheme;
  animationSpeed: 'normal' | 'fast' | 'reduced';
}

export const ThemeBackdrop: React.FC<ThemeBackdropProps> = ({
  theme,
  animationSpeed,
}) => {
  const showParticles = animationSpeed !== 'reduced';

  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      style={{ background: theme.bgGradient }}
      aria-hidden="true"
    >
      {/* Illustrated Background Theme Image */}
      {theme.bgImage && (
        <>
          <img
            src={theme.bgImage}
            alt=""
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-slate-950/40" />
        </>
      )}

      {/* Ambient soft depth glows */}
      <div
        className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-75"
        style={{ background: theme.ambientGlowA }}
      />
      <div
        className="absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-75"
        style={{ background: theme.ambientGlowB }}
      />

      {/* Subtle ambient particles */}
      {showParticles && (
        <div className="absolute inset-0 opacity-45">
          {[12, 26, 41, 58, 72, 86, 93, 19].map((leftPct, i) => (
            <span
              key={i}
              className="absolute rounded-full animate-float-slow"
              style={{
                left: `${leftPct}%`,
                top: `${(i * 17 + 14) % 85}%`,
                width: theme.effectStyle === 'stars' ? '3px' : `${5 + (i % 3) * 3}px`,
                height: theme.effectStyle === 'stars' ? '3px' : `${5 + (i % 3) * 3}px`,
                backgroundColor:
                  theme.effectStyle === 'fireflies'
                    ? '#BEF264'
                    : theme.effectStyle === 'snow'
                    ? '#F0F9FF'
                    : theme.accentColor,
                opacity: 0.28 + (i % 3) * 0.14,
                animationDelay: `${i * 0.45}s`,
                animationDuration: `${3.6 + (i % 4) * 0.9}s`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};
