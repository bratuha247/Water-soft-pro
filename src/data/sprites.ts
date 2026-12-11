import { BottleSkinId } from '../types/game';

export interface BottleSpriteAssets {
  glassSrc: string;
  maskSrc: string;
  previewSrc: string;
  aspectRatio: number; // width / height
}

const BASE = '/assets/sprites';

export const BOTTLE_SKIN_SPRITES: Record<BottleSkinId, BottleSpriteAssets> = {
  classic: {
    glassSrc: `${BASE}/bottle_glass_classic.webp`,
    maskSrc: `${BASE}/bottle_mask_classic.webp`,
    previewSrc: `${BASE}/bottle_filled_1.webp`,
    aspectRatio: 0.44,
  },
  round_flask: {
    glassSrc: `${BASE}/bottle_glass_round.webp`,
    maskSrc: `${BASE}/bottle_mask_round.webp`,
    previewSrc: `${BASE}/bottle_filled_2.webp`,
    aspectRatio: 0.68,
  },
  erlenmeyer_cone: {
    glassSrc: `${BASE}/bottle_glass_cone.webp`,
    maskSrc: `${BASE}/bottle_mask_cone.webp`,
    previewSrc: `${BASE}/bottle_filled_3.webp`,
    aspectRatio: 0.69,
  },
  amphora: {
    glassSrc: `${BASE}/bottle_glass_amphora.webp`,
    maskSrc: `${BASE}/bottle_mask_amphora.webp`,
    previewSrc: `${BASE}/bottle_filled_4.webp`,
    aspectRatio: 0.66,
  },
  heart_bottle: {
    glassSrc: `${BASE}/bottle_glass_heart.webp`,
    maskSrc: `${BASE}/bottle_mask_heart.webp`,
    previewSrc: `${BASE}/bottle_filled_6.webp`,
    aspectRatio: 0.78,
  },
  star_bottle: {
    glassSrc: `${BASE}/bottle_glass_star.webp`,
    maskSrc: `${BASE}/bottle_mask_star.webp`,
    previewSrc: `${BASE}/bottle_filled_7.webp`,
    aspectRatio: 0.8,
  },
  milk_bottle: {
    glassSrc: `${BASE}/bottle_glass_milk.webp`,
    maskSrc: `${BASE}/bottle_mask_milk.webp`,
    previewSrc: `${BASE}/bottle_filled_8.webp`,
    aspectRatio: 0.66,
  },
  square_vial: {
    glassSrc: `${BASE}/bottle_glass_square.webp`,
    maskSrc: `${BASE}/bottle_mask_square.webp`,
    previewSrc: `${BASE}/bottle_filled_5.webp`,
    aspectRatio: 0.5,
  },
  orb_flask: {
    glassSrc: `${BASE}/bottle_glass_orb.webp`,
    maskSrc: `${BASE}/bottle_mask_orb.webp`,
    previewSrc: `${BASE}/bottle_filled_9.webp`,
    aspectRatio: 0.68,
  },
  // Preserve legacy skin IDs cleanly mapped to matching illustrated vessels
  crystal_vial: {
    glassSrc: `${BASE}/bottle_glass_square.webp`,
    maskSrc: `${BASE}/bottle_mask_square.webp`,
    previewSrc: `${BASE}/bottle_empty_square.webp`,
    aspectRatio: 0.5,
  },
  bamboo: {
    glassSrc: `${BASE}/bottle_glass_milk.webp`,
    maskSrc: `${BASE}/bottle_mask_milk.webp`,
    previewSrc: `${BASE}/bottle_empty_milk.webp`,
    aspectRatio: 0.66,
  },
  diamond_decanter: {
    glassSrc: `${BASE}/bottle_glass_cone.webp`,
    maskSrc: `${BASE}/bottle_mask_cone.webp`,
    previewSrc: `${BASE}/bottle_empty_cone.webp`,
    aspectRatio: 0.69,
  },
  nebula_carafe: {
    glassSrc: `${BASE}/bottle_glass_orb.webp`,
    maskSrc: `${BASE}/bottle_mask_orb.webp`,
    previewSrc: `${BASE}/bottle_empty_orb.webp`,
    aspectRatio: 0.68,
  },
};

export const UI_SPRITES = {
  // Game action buttons
  btnPlay: `${BASE}/btn_play.webp`,
  btnUndo: `${BASE}/btn_undo.webp`,
  btnHint: `${BASE}/btn_hint.webp`,
  btnShuffle: `${BASE}/btn_shuffle.webp`,
  btnExtraBottle: `${BASE}/btn_extra_bottle.webp`,
  btnRestart: `${BASE}/btn_restart.webp`,
  btnPause: `${BASE}/btn_pause.webp`,
  btnShop: `${BASE}/btn_shop.webp`,
  btnHome: `${BASE}/btn_home.webp`,
  btnSettings: `${BASE}/btn_settings.webp`,

  // Currency & rewards
  coin: `${BASE}/icon_coin.webp`,
  diamond: `${BASE}/icon_diamond.webp`,
  gift: `${BASE}/icon_gift.webp`,
  chest: `${BASE}/icon_chest.webp`,
  star: `${BASE}/icon_star.webp`,
  trophy: `${BASE}/icon_trophy.webp`,
  crown: `${BASE}/icon_crown.webp`,
  medal: `${BASE}/icon_medal.webp`,
  calendar: `${BASE}/icon_calendar.webp`,
  stats: `${BASE}/icon_stats.webp`,

  // Achievement & special icons
  shieldCrown: `${BASE}/icon_shield_crown.webp`,
  shieldStar: `${BASE}/icon_shield_star.webp`,
  heart: `${BASE}/icon_heart.webp`,
  lightning: `${BASE}/icon_lightning.webp`,
  magnet: `${BASE}/icon_magnet.webp`,
  snowflake: `${BASE}/icon_snowflake.webp`,
  potionBlue: `${BASE}/icon_potion_blue.webp`,
  potionRainbow: `${BASE}/icon_potion_rainbow.webp`,
  hourglass: `${BASE}/icon_hourglass.webp`,
  map: `${BASE}/icon_map.webp`,
} as const;
