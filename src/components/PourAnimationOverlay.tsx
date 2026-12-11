import React from 'react';
import { LIQUID_COLORS } from '../data/colors';
import { PourAnimationState } from '../types/game';

interface PourAnimationOverlayProps {
  pour: PourAnimationState | null;
}

export const PourAnimationOverlay: React.FC<PourAnimationOverlayProps> = ({
  pour,
}) => {
  if (!pour) return null;

  const cDef = LIQUID_COLORS[pour.color];
  const x1 = pour.fromRect.left + pour.fromRect.width * 0.5;
  const y1 = pour.fromRect.top + 8;
  const x2 = pour.toRect.left + pour.toRect.width * 0.5;
  const y2 = pour.toRect.top + 14;

  const midX = (x1 + x2) / 2;
  const arcY = Math.min(y1, y2) - 42;
  const pathD = `M ${x1} ${y1} Q ${midX} ${arcY} ${x2} ${y2}`;

  const strokeColor =
    pour.color === 'rainbow' ? '#38BDF8' : cDef.topHex;

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <svg className="w-full h-full">
        <defs>
          <filter id="pour-glow">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d={pathD}
          fill="none"
          stroke={strokeColor}
          strokeWidth={Math.min(10, 5 + pour.count * 1.5)}
          strokeLinecap="round"
          filter="url(#pour-glow)"
          opacity={0.92}
        />
        <circle cx={x2} cy={y2} r={7} fill={strokeColor} opacity={0.75} />
        <circle cx={x2 - 8} cy={y2 - 4} r={2.5} fill="#FFFFFF" opacity={0.8} />
        <circle cx={x2 + 9} cy={y2 - 3} r={2} fill="#FFFFFF" opacity={0.8} />
      </svg>
    </div>
  );
};
