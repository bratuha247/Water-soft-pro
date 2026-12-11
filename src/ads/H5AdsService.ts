import { AdConfigState, hasConfiguredH5Credentials } from './AdConfiguration';

type AdBreakFn = (opts: {
  type: 'next' | 'reward' | 'start' | 'pause' | 'browse';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: { breakStatus: string }) => void;
}) => void;

export class H5AdsService {
  private configured = false;

  public isAvailable(config: AdConfigState): boolean {
    if (typeof window === 'undefined') return false;
    if (!hasConfiguredH5Credentials(config)) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const w = window as unknown as { adBreak?: AdBreakFn; adConfig?: unknown };
    return typeof w.adBreak === 'function';
  }

  public initialize(config: AdConfigState, soundEnabled: boolean): void {
    if (this.configured || typeof window === 'undefined') return;
    if (!hasConfiguredH5Credentials(config)) return;
    const w = window as unknown as {
      adConfig?: (opts: { preloadAdBreaks?: string; sound?: string }) => void;
    };
    if (typeof w.adConfig === 'function') {
      w.adConfig({
        preloadAdBreaks: 'on',
        sound: soundEnabled ? 'on' : 'off',
      });
      this.configured = true;
    }
  }

  public showInterstitial(config: AdConfigState, placementName: string): Promise<boolean> {
    if (!this.isAvailable(config)) return Promise.resolve(false);
    const w = window as unknown as { adBreak?: AdBreakFn };
    if (!w.adBreak) return Promise.resolve(false);

    return new Promise((resolve) => {
      w.adBreak!({
        type: 'next',
        name: placementName,
        adBreakDone: (info) => {
          resolve(info?.breakStatus === 'viewed');
        },
      });
    });
  }

  public showRewarded(
    config: AdConfigState,
    placementName: string
  ): Promise<{ rewarded: boolean; receiptId: string | null }> {
    if (!this.isAvailable(config)) {
      return Promise.resolve({ rewarded: false, receiptId: null });
    }
    const w = window as unknown as { adBreak?: AdBreakFn };
    if (!w.adBreak) {
      return Promise.resolve({ rewarded: false, receiptId: null });
    }

    return new Promise((resolve) => {
      let granted = false;
      w.adBreak!({
        type: 'reward',
        name: placementName,
        beforeReward: (showAdFn) => {
          showAdFn();
        },
        adViewed: () => {
          granted = true;
        },
        adDismissed: () => {
          granted = false;
        },
        adBreakDone: () => {
          resolve({
            rewarded: granted,
            receiptId: granted
              ? `h5-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
              : null,
          });
        },
      });
    });
  }
}
