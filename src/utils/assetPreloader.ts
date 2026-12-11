import { BOTTLE_SKIN_SPRITES, UI_SPRITES } from '../data/sprites';
import { GAME_THEMES } from '../data/themes';
import { BottleSkinId, GameTheme } from '../types/game';

export interface PreloadProgress {
  loaded: number;
  total: number;
  percent: number;
  statusLabel: string;
  failedUrls: string[];
}

interface AssetEntry {
  url: string;
  label: string;
}

const IMAGE_CACHE = new Map<string, HTMLImageElement>();
const INFLIGHT_CACHE = new Map<string, Promise<boolean>>();

export function getCachedImageCount(): number {
  return IMAGE_CACHE.size;
}

export function isAssetReady(url: string): boolean {
  return IMAGE_CACHE.has(url);
}

export function preloadImage(url: string, timeoutMs = 8000): Promise<boolean> {
  if (!url) return Promise.resolve(true);
  if (IMAGE_CACHE.has(url)) return Promise.resolve(true);

  const existing = INFLIGHT_CACHE.get(url);
  if (existing) return existing;

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(true);
  }

  const promise = new Promise<boolean>((resolve) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.decoding = 'async';

    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      INFLIGHT_CACHE.delete(url);
      resolve(false);
    }, timeoutMs);

    const finalize = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      INFLIGHT_CACHE.delete(url);
      if (ok) {
        IMAGE_CACHE.set(url, img);
      }
      resolve(ok);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finalize(true))
          .catch(() => finalize(img.naturalWidth > 0));
      } else {
        finalize(true);
      }
    };

    img.onerror = () => {
      finalize(false);
    };

    img.src = url;

    // Handle synchronously cached images in WebViews
    if (img.complete && img.naturalWidth > 0) {
      if (typeof img.decode === 'function') {
        img
          .decode()
          .then(() => finalize(true))
          .catch(() => finalize(true));
      } else {
        finalize(true);
      }
    }
  });

  INFLIGHT_CACHE.set(url, promise);
  return promise;
}

export function getCriticalAssetEntries(
  activeTheme: GameTheme,
  selectedSkin: BottleSkinId
): AssetEntry[] {
  const seen = new Set<string>();
  const entries: AssetEntry[] = [];

  const push = (url: string | undefined, label: string) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    entries.push({ url, label });
  };

  // 1. Active theme illustrated background (if selected)
  if (activeTheme.bgImage) {
    push(activeTheme.bgImage, 'Loading World Backdrop...');
  }

  // 2. Equipped bottle skin + classic fallback (glass, liquid mask, showcase)
  const prioritySkins: BottleSkinId[] = [selectedSkin, 'classic'];
  for (const skinId of prioritySkins) {
    const sp = BOTTLE_SKIN_SPRITES[skinId];
    if (sp) {
      push(sp.maskSrc, 'Loading Bottle Vessels...');
      push(sp.glassSrc, 'Loading Bottle Vessels...');
      push(sp.previewSrc, 'Loading Bottle Vessels...');
    }
  }

  // 3. All Main Menu & HUD button/currency/reward sprites
  for (const url of Object.values(UI_SPRITES)) {
    push(url, 'Loading Game Icons & Buttons...');
  }

  // 4. Remaining bottle vessel skins (lightweight WebPs so Shop & gameplay skins never stall)
  for (const sp of Object.values(BOTTLE_SKIN_SPRITES)) {
    push(sp.maskSrc, 'Loading Bottle Collection...');
    push(sp.glassSrc, 'Loading Bottle Collection...');
    push(sp.previewSrc, 'Loading Bottle Collection...');
  }

  return entries;
}

export function getSecondaryAssetUrls(activeThemeId: string): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const theme of GAME_THEMES) {
    if (theme.bgImage && theme.id !== activeThemeId && !seen.has(theme.bgImage)) {
      seen.add(theme.bgImage);
      urls.push(theme.bgImage);
    }
  }
  return urls;
}

export async function preloadCriticalAssets(
  activeTheme: GameTheme,
  selectedSkin: BottleSkinId,
  onProgress?: (progress: PreloadProgress) => void
): Promise<PreloadProgress> {
  const entries = getCriticalAssetEntries(activeTheme, selectedSkin);
  const total = entries.length;

  if (total === 0) {
    const done: PreloadProgress = {
      loaded: 0,
      total: 0,
      percent: 100,
      statusLabel: 'Ready!',
      failedUrls: [],
    };
    onProgress?.(done);
    return done;
  }

  let loaded = 0;
  const failedUrls: string[] = [];

  onProgress?.({
    loaded: 0,
    total,
    percent: 0,
    statusLabel: 'Loading Game Assets...',
    failedUrls: [],
  });

  await Promise.all(
    entries.map(async (entry) => {
      const ok = await preloadImage(entry.url);
      loaded += 1;
      if (!ok) {
        failedUrls.push(entry.url);
      }
      const percent = Math.round((loaded / total) * 100);
      onProgress?.({
        loaded,
        total,
        percent,
        statusLabel: loaded === total ? 'Assets Ready!' : entry.label,
        failedUrls: [...failedUrls],
      });
    })
  );

  return {
    loaded,
    total,
    percent: 100,
    statusLabel: 'Assets Ready!',
    failedUrls,
  };
}

export function preloadSecondaryAssets(activeThemeId: string): void {
  const urls = getSecondaryAssetUrls(activeThemeId);
  if (urls.length === 0 || typeof window === 'undefined') return;

  const startWarmup = () => {
    void Promise.all(urls.map((url) => preloadImage(url)));
  };

  const ric = (window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  }).requestIdleCallback;

  if (typeof ric === 'function') {
    ric(startWarmup, { timeout: 600 });
  } else {
    window.setTimeout(startWarmup, 60);
  }
}
