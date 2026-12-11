import React from 'react';
import { Check, Video, X } from 'lucide-react';
import { SHOP_ITEMS } from '../data/shopItems';
import { BOTTLE_SKIN_SPRITES, UI_SPRITES } from '../data/sprites';
import { getThemeById } from '../data/themes';
import { RewardPlacement } from '../ads/RewardManager';
import { adManager } from '../ads/AdManager';
import { BottleSkinId, GameTheme, SaveData, ShopCategory, ShopItem, ThemeId } from '../types/game';

interface ShopModalProps {
  save: SaveData;
  theme: GameTheme;
  onPurchaseItem: (item: ShopItem) => void;
  onEquipItem: (item: ShopItem) => void;
  onRequestRewardedAd: (placement: RewardPlacement) => void;
  adStatusMessage: string | null;
  onClose: () => void;
}

const SHOP_TABS: Array<{ id: ShopCategory; label: string }> = [
  { id: 'bottle_skins', label: 'Bottle Skins' },
  { id: 'backgrounds', label: 'Backgrounds' },
  { id: 'color_themes', label: 'Color Themes' },
  { id: 'liquid_effects', label: 'Liquid Effects' },
  { id: 'booster_packs', label: 'Booster Packs' },
  { id: 'decorations', label: 'Decorations' },
];

export const ShopModal: React.FC<ShopModalProps> = ({
  save,
  theme,
  onPurchaseItem,
  onEquipItem,
  onRequestRewardedAd,
  adStatusMessage,
  onClose,
}) => {
  const [activeTab, setActiveTab] = React.useState<ShopCategory>('bottle_skins');
  const [pendingItem, setPendingItem] = React.useState<ShopItem | null>(null);

  const items = SHOP_ITEMS.filter((it) => it.category === activeTab);

  const isOwned = (item: ShopItem): boolean => {
    if (item.category === 'bottle_skins') {
      return save.unlockedBottleSkins.includes(item.unlockKey as never);
    }
    if (item.category === 'liquid_effects') {
      return save.unlockedLiquidEffects.includes(item.unlockKey as never);
    }
    if (item.category === 'backgrounds' || item.category === 'color_themes') {
      return save.unlockedThemes.includes(item.unlockKey as never);
    }
    if (item.category === 'decorations') {
      return save.unlockedDecorations.includes(item.unlockKey);
    }
    return false;
  };

  const isEquipped = (item: ShopItem): boolean => {
    if (item.category === 'bottle_skins') {
      return save.selectedBottleSkin === item.unlockKey;
    }
    if (item.category === 'liquid_effects') {
      return save.selectedLiquidEffect === item.unlockKey;
    }
    if (item.category === 'backgrounds' || item.category === 'color_themes') {
      return save.selectedTheme === item.unlockKey;
    }
    if (item.category === 'decorations') {
      return save.equippedDecoration === item.unlockKey;
    }
    return false;
  };

  const canAfford = (item: ShopItem): boolean => {
    if (item.priceCoins !== undefined && save.coins < item.priceCoins) return false;
    if (item.priceDiamonds !== undefined && save.diamonds < item.priceDiamonds) return false;
    return true;
  };

  const renderItemPreview = (item: ShopItem) => {
    if (item.category === 'bottle_skins') {
      const sp = BOTTLE_SKIN_SPRITES[item.unlockKey as BottleSkinId];
      if (sp) {
        return (
          <img
            src={sp.previewSrc}
            alt=""
            referrerPolicy="no-referrer"
            className="w-11 h-14 object-contain shrink-0 drop-shadow"
          />
        );
      }
    }
    if (item.category === 'backgrounds' || item.category === 'color_themes') {
      const th = getThemeById(item.unlockKey as ThemeId);
      if (th.bgImage) {
        return (
          <img
            src={th.bgImage}
            alt=""
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/20"
          />
        );
      }
    }
    if (item.category === 'liquid_effects') {
      return (
        <img
          src={
            item.unlockKey === 'bioluminescent' || item.unlockKey === 'shimmer'
              ? UI_SPRITES.potionRainbow
              : UI_SPRITES.potionBlue
          }
          alt=""
          referrerPolicy="no-referrer"
          className="w-11 h-11 object-contain shrink-0"
        />
      );
    }
    if (item.category === 'booster_packs') {
      return (
        <img
          src={UI_SPRITES.chest}
          alt=""
          referrerPolicy="no-referrer"
          className="w-11 h-11 object-contain shrink-0"
        />
      );
    }
    return (
      <img
        src={UI_SPRITES.crown}
        alt=""
        referrerPolicy="no-referrer"
        className="w-10 h-10 object-contain shrink-0"
      />
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="In-Game Shop"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 text-white"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl bg-slate-950/95"
        style={{
          backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
          borderColor: theme.surfaceBorder,
        }}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={UI_SPRITES.btnShop}
              alt=""
              referrerPolicy="no-referrer"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                Alchemy Shop
              </h2>
              <div className="flex items-center gap-3 text-xs text-white/75 tabular-nums mt-0.5">
                <span className="flex items-center gap-1">
                  <img
                    src={UI_SPRITES.coin}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 object-contain"
                  />
                  {save.coins} Coins
                </span>
                <span className="flex items-center gap-1">
                  <img
                    src={UI_SPRITES.diamond}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-4 h-4 object-contain"
                  />
                  {save.diamonds} Diamonds
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shop"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-4 py-3 border-b border-white/10 flex gap-2 overflow-x-auto custom-scroll">
          {SHOP_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer hover:brightness-110"
              style={{
                backgroundColor:
                  activeTab === tab.id
                    ? theme.accentColor
                    : 'rgba(255, 255, 255, 0.06)',
                color: activeTab === tab.id ? theme.accentText : 'rgba(255, 255, 255, 0.78)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Shop Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 custom-scroll">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {items.map((item) => {
              const owned = isOwned(item);
              const equipped = isEquipped(item);
              const affordable = canAfford(item);

              return (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-black/25 border border-white/10 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    {renderItemPreview(item)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-base truncate">
                          {item.name}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-white/30"
                          style={{ backgroundColor: item.previewAccent }}
                        />
                      </div>
                      <p className="text-xs text-white/65 mt-1">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {owned ? (
                      <button
                        type="button"
                        onClick={() => onEquipItem(item)}
                        className={`w-full min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                          equipped
                            ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                            : 'bg-white/10 hover:bg-white/20'
                        }`}
                      >
                        {equipped && <Check className="w-4 h-4" />}
                        <span>{equipped ? 'Equipped' : 'Equip'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!affordable}
                        onClick={() => setPendingItem(item)}
                        className="w-full min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
                        style={
                          affordable
                            ? {
                                backgroundColor: theme.accentColor,
                                color: theme.accentText,
                              }
                            : {
                                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                border: '1px solid rgba(255, 255, 255, 0.16)',
                                color: 'rgba(255, 255, 255, 0.72)',
                              }
                        }
                      >
                        <span>Buy for</span>
                        {item.priceCoins !== undefined && (
                          <span className="flex items-center gap-1 tabular-nums">
                            <img
                              src={UI_SPRITES.coin}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-4 h-4 object-contain"
                            />
                            {item.priceCoins}
                          </span>
                        )}
                        {item.priceDiamonds !== undefined && (
                          <span className="flex items-center gap-1 tabular-nums">
                            <img
                              src={UI_SPRITES.diamond}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="w-4 h-4 object-contain"
                            />
                            {item.priceDiamonds}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Reward Center (Optional Rewarded Ads) */}
          <section className="p-4 rounded-2xl bg-black/25 border border-white/10">
            <div className="flex items-center gap-2 font-display font-bold text-base mb-1">
              <img
                src={UI_SPRITES.gift}
                alt=""
                referrerPolicy="no-referrer"
                className="w-5 h-5 object-contain"
              />
              <span>Reward Center</span>
            </div>
            <p className="text-xs text-white/65 mb-3">
              Opt-in rewarded videos grant bonus resources after ad completion.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => onRequestRewardedAd('bonus_coins_100')}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <img
                  src={UI_SPRITES.coin}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain"
                />
                <span>+100 Coins</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestRewardedAd('free_hint')}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <img
                  src={UI_SPRITES.btnHint}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain"
                />
                <span>Free Hint</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestRewardedAd('extra_bottle')}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <img
                  src={UI_SPRITES.btnExtraBottle}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain"
                />
                <span>Extra Bottle</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestRewardedAd('booster_pack')}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Video className="w-3.5 h-3.5 text-violet-300" />
                <span>Booster Pack</span>
              </button>
            </div>
            {adStatusMessage && (
              <p className="mt-2.5 text-xs text-amber-200">{adStatusMessage}</p>
            )}
          </section>

          {/* Separate Native Advertisement Section in Shop */}
          <section
            data-ad-slot="shop-native-ad"
            className="p-3.5 rounded-2xl border border-white/10 bg-black/30 text-center text-xs text-white/60"
          >
            Sponsored Ad Slot · Integrated with AdMob ({adManager.getConfig().testMode ? 'Google Test Ads Active' : 'Production Mode'})
          </section>
        </div>
      </div>

      {/* Purchase Confirmation Dialog */}
      {pendingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Purchase"
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-xs rounded-3xl border p-5 text-center shadow-2xl bg-slate-950/95"
            style={{
              backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
              borderColor: theme.surfaceBorder,
            }}
          >
            <h3 className="font-display text-lg font-bold mb-1">
              Confirm Purchase
            </h3>
            <p className="text-sm text-white/75 mb-4">
              Unlock <strong>{pendingItem.name}</strong> for{' '}
              {pendingItem.priceCoins ? `${pendingItem.priceCoins} Coins` : ''}
              {pendingItem.priceDiamonds ? `${pendingItem.priceDiamonds} Diamonds` : ''}?
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPendingItem(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-sm font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onPurchaseItem(pendingItem);
                  setPendingItem(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl text-sm font-bold cursor-pointer"
                style={{
                  backgroundColor: theme.accentColor,
                  color: theme.accentText,
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
