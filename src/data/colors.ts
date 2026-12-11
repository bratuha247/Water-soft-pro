import { LiquidColorId } from '../types/game';

export interface LiquidColorDef {
  id: LiquidColorId;
  label: string;
  topHex: string;
  midHex: string;
  botHex: string;
  glowHex: string;
  symbol: string; // Colorblind high-contrast symbol
}

export const LIQUID_COLORS: Record<LiquidColorId, LiquidColorDef> = {
  crimson: {
    id: 'crimson',
    label: 'Ruby',
    topHex: '#FF6B7B',
    midHex: '#E11D48',
    botHex: '#9F1239',
    glowHex: 'rgba(225, 29, 72, 0.45)',
    symbol: '▲',
  },
  ocean: {
    id: 'ocean',
    label: 'Cobalt',
    topHex: '#60A5FA',
    midHex: '#2563EB',
    botHex: '#1E40AF',
    glowHex: 'rgba(37, 99, 235, 0.45)',
    symbol: '●',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    topHex: '#34D399',
    midHex: '#059669',
    botHex: '#065F46',
    glowHex: 'rgba(5, 150, 105, 0.45)',
    symbol: '■',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    topHex: '#FBBF24',
    midHex: '#D97706',
    botHex: '#92400E',
    glowHex: 'rgba(217, 119, 6, 0.45)',
    symbol: '◆',
  },
  violet: {
    id: 'violet',
    label: 'Amethyst',
    topHex: '#C084FC',
    midHex: '#9333EA',
    botHex: '#581C87',
    glowHex: 'rgba(147, 51, 234, 0.45)',
    symbol: '★',
  },
  coral: {
    id: 'coral',
    label: 'Tangerine',
    topHex: '#FB923C',
    midHex: '#EA580C',
    botHex: '#9A3412',
    glowHex: 'rgba(234, 88, 12, 0.45)',
    symbol: '✚',
  },
  cyan: {
    id: 'cyan',
    label: 'Aqua',
    topHex: '#22D3EE',
    midHex: '#0891B2',
    botHex: '#155E75',
    glowHex: 'rgba(8, 145, 178, 0.45)',
    symbol: '◈',
  },
  lime: {
    id: 'lime',
    label: 'Chartreuse',
    topHex: '#BEF264',
    midHex: '#65A30D',
    botHex: '#3F6212',
    glowHex: 'rgba(101, 163, 13, 0.45)',
    symbol: '▼',
  },
  magenta: {
    id: 'magenta',
    label: 'Fuchsia',
    topHex: '#F472B6',
    midHex: '#DB2777',
    botHex: '#831843',
    glowHex: 'rgba(219, 39, 119, 0.45)',
    symbol: '✦',
  },
  indigo: {
    id: 'indigo',
    label: 'Sapphire',
    topHex: '#818CF8',
    midHex: '#4F46E5',
    botHex: '#312E81',
    glowHex: 'rgba(79, 70, 229, 0.45)',
    symbol: '⬢',
  },
  teal: {
    id: 'teal',
    label: 'Lagoon',
    topHex: '#5EEAD4',
    midHex: '#0D9488',
    botHex: '#115E59',
    glowHex: 'rgba(13, 148, 136, 0.45)',
    symbol: '◉',
  },
  gold: {
    id: 'gold',
    label: 'Sunburst',
    topHex: '#FDE047',
    midHex: '#CA8A04',
    botHex: '#713F12',
    glowHex: 'rgba(202, 138, 4, 0.45)',
    symbol: '☀',
  },
  rose: {
    id: 'rose',
    label: 'Blossom',
    topHex: '#FDA4AF',
    midHex: '#F43F5E',
    botHex: '#881337',
    glowHex: 'rgba(244, 63, 94, 0.45)',
    symbol: '✿',
  },
  rainbow: {
    id: 'rainbow',
    label: 'Prism Wild',
    topHex: '#F472B6',
    midHex: '#38BDF8',
    botHex: '#34D399',
    glowHex: 'rgba(56, 189, 248, 0.5)',
    symbol: '✶',
  },
};

export const SORTABLE_COLORS: LiquidColorId[] = [
  'crimson',
  'ocean',
  'emerald',
  'amber',
  'violet',
  'coral',
  'cyan',
  'lime',
  'magenta',
  'indigo',
  'teal',
  'gold',
  'rose',
];
