import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  RewardAdPluginEvents,
  type AdLoadInfo,
  type AdMobBannerSize,
  type AdMobError,
  type AdMobInitializationOptions,
  type AdMobRevenueData,
  type AdMobRewardItem,
  type AdOptions,
  type AdShowOptions,
  type ApplicationMutedOptions,
  type BannerAdOptions,
  type RewardAdOptions,
} from '@capacitor-community/admob';
import {
  AdConfigState,
  hasConfiguredAdMobCredentials,
  isValidAdMobUnitId,
} from './AdConfiguration';

export interface AdMobPluginLike {
  initialize(options?: AdMobInitializationOptions): Promise<void>;
  setApplicationMuted?(options: ApplicationMutedOptions): Promise<void>;
  showBanner(options: BannerAdOptions): Promise<void>;
  hideBanner(): Promise<void>;
  resumeBanner?(): Promise<void>;
  removeBanner?(): Promise<void>;
  getBannerSize?(): Promise<AdMobBannerSize>;
  prepareInterstitial(options: AdOptions): Promise<AdLoadInfo | void>;
  showInterstitial(options?: AdShowOptions): Promise<void>;
  prepareRewardVideoAd(options: RewardAdOptions): Promise<AdLoadInfo | void>;
  showRewardVideoAd(options?: AdShowOptions): Promise<AdMobRewardItem>;
  loadAppOpen?(options: AdOptions): Promise<AdLoadInfo | void>;
  showAppOpen?(options?: AdShowOptions): Promise<void>;
  addListener?: (
    eventName: string,
    listenerFunc: (info?: unknown) => void
  ) => Promise<PluginListenerHandle> | PluginListenerHandle;
}

export type AdDiagnosticFormat = 'sdk' | 'banner' | 'interstitial' | 'rewarded';

export type AdCallbackLogLevel = 'info' | 'success' | 'warn' | 'error';

export type AdFormatStatus =
  | 'idle'
  | 'loading'
  | 'loaded'
  | 'showing'
  | 'showed'
  | 'hidden'
  | 'dismissed'
  | 'failed';

export interface AdFormatStateSnapshot {
  status: AdFormatStatus;
  lastEvent: string | null;
  lastTimestamp: number | null;
  lastAdUnitId: string | null;
  lastError: { code?: number; message: string } | null;
  bannerSize: { width: number; height: number } | null;
  lastReward: AdMobRewardItem | null;
}

export interface AdCallbackLogEntry {
  id: string;
  timestamp: number;
  format: AdDiagnosticFormat;
  event: string;
  level: AdCallbackLogLevel;
  message: string;
  adUnitId?: string;
  errorCode?: number;
  details?: string;
}

export interface AdMobDiagnostics {
  initialized: boolean;
  isNativePlatform: boolean;
  bannerVisible: boolean;
  interstitialPrepared: boolean;
  rewardedPrepared: boolean;
  lastEvent: string | null;
  lastError: string | null;
  formats: Record<AdDiagnosticFormat, AdFormatStateSnapshot>;
  callbackLogs: AdCallbackLogEntry[];
}

export interface AdMobRewardResult {
  rewarded: boolean;
  receiptId: string | null;
  rewardItem?: AdMobRewardItem | null;
  error?: string;
}

const MAX_CALLBACK_LOGS = 100;

function createEmptyFormatSnapshot(): AdFormatStateSnapshot {
  return {
    status: 'idle',
    lastEvent: null,
    lastTimestamp: null,
    lastAdUnitId: null,
    lastError: null,
    bannerSize: null,
    lastReward: null,
  };
}

export class AdMobService {
  private readonly plugin: AdMobPluginLike;
  private readonly checkNativePlatform: () => boolean;

  private initialized = false;
  private bannerVisible = false;
  private interstitialPrepared = false;
  private interstitialPreparedKey: string | null = null;
  private rewardedPrepared = false;
  private rewardedPreparedKey: string | null = null;
  private lastEvent: string | null = null;
  private lastError: string | null = null;
  private persistentListeners: PluginListenerHandle[] = [];
  private listenersAttached = false;
  private attachingPromise: Promise<void> | null = null;
  private logSeq = 0;

  private callbackLogs: AdCallbackLogEntry[] = [];
  private formatStates: Record<AdDiagnosticFormat, AdFormatStateSnapshot> = {
    sdk: createEmptyFormatSnapshot(),
    banner: createEmptyFormatSnapshot(),
    interstitial: createEmptyFormatSnapshot(),
    rewarded: createEmptyFormatSnapshot(),
  };
  private diagnosticSubscribers = new Set<(diagnostics: AdMobDiagnostics) => void>();

  constructor(deps?: {
    plugin?: AdMobPluginLike;
    isNativePlatform?: () => boolean;
  }) {
    this.plugin = deps?.plugin ?? (AdMob as unknown as AdMobPluginLike);
    this.checkNativePlatform =
      deps?.isNativePlatform ?? (() => Capacitor.isNativePlatform());
  }

  public isNative(): boolean {
    try {
      return Boolean(this.checkNativePlatform());
    } catch {
      return false;
    }
  }

  public isAvailable(config: AdConfigState): boolean {
    return (
      hasConfiguredAdMobCredentials(config) &&
      this.isNative() &&
      (typeof navigator === 'undefined' || navigator.onLine !== false)
    );
  }

  public subscribe(listener: (diagnostics: AdMobDiagnostics) => void): () => void {
    this.diagnosticSubscribers.add(listener);
    return () => {
      this.diagnosticSubscribers.delete(listener);
    };
  }

  public clearCallbackLogs(): void {
    this.callbackLogs = [];
    this.emitDiagnostics();
  }

  public getDiagnostics(): AdMobDiagnostics {
    return {
      initialized: this.initialized,
      isNativePlatform: this.isNative(),
      bannerVisible: this.bannerVisible,
      interstitialPrepared: this.interstitialPrepared,
      rewardedPrepared: this.rewardedPrepared,
      lastEvent: this.lastEvent,
      lastError: this.lastError,
      formats: {
        sdk: { ...this.formatStates.sdk },
        banner: { ...this.formatStates.banner },
        interstitial: { ...this.formatStates.interstitial },
        rewarded: { ...this.formatStates.rewarded },
      },
      callbackLogs: [...this.callbackLogs],
    };
  }

  private emitDiagnostics(): void {
    if (this.diagnosticSubscribers.size === 0) return;
    const snap = this.getDiagnostics();
    this.diagnosticSubscribers.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // Ignore subscriber UI errors
      }
    });
  }

  private recordEvent(params: {
    format: AdDiagnosticFormat;
    event: string;
    level: AdCallbackLogLevel;
    message: string;
    status?: AdFormatStatus;
    adUnitId?: string;
    errorCode?: number;
    errorMessage?: string;
    bannerSize?: { width: number; height: number };
    rewardItem?: AdMobRewardItem;
    details?: string;
  }): void {
    const now = Date.now();
    this.logSeq += 1;

    const current = this.formatStates[params.format];
    this.formatStates[params.format] = {
      status: params.status ?? current.status,
      lastEvent: params.event,
      lastTimestamp: now,
      lastAdUnitId: params.adUnitId ?? current.lastAdUnitId,
      lastError:
        params.level === 'error'
          ? { code: params.errorCode, message: params.errorMessage ?? params.message }
          : params.status === 'loaded' ||
            params.status === 'showed' ||
            params.status === 'loading'
          ? null
          : current.lastError,
      bannerSize: params.bannerSize ?? current.bannerSize,
      lastReward: params.rewardItem ?? current.lastReward,
    };

    const entry: AdCallbackLogEntry = {
      id: `adlog-${now}-${this.logSeq}`,
      timestamp: now,
      format: params.format,
      event: params.event,
      level: params.level,
      message: params.message,
      adUnitId: params.adUnitId,
      errorCode: params.errorCode,
      details: params.details,
    };

    this.callbackLogs = [entry, ...this.callbackLogs].slice(0, MAX_CALLBACK_LOGS);
    this.emitDiagnostics();
  }

  public async setSoundMuted(muted: boolean): Promise<void> {
    if (!this.plugin.setApplicationMuted) return;
    try {
      await this.plugin.setApplicationMuted({ muted });
    } catch {
      // Ignore on unsupported web stub
    }
  }

  private async attachCoreListeners(): Promise<void> {
    if (this.listenersAttached || !this.plugin.addListener) return;
    if (this.attachingPromise) {
      await this.attachingPromise;
      return;
    }

    this.attachingPromise = (async () => {
      this.listenersAttached = true;

      const bind = async (eventName: string, fn: (info?: unknown) => void) => {
        try {
          const handle = await Promise.resolve(this.plugin.addListener!(eventName, fn));
          if (handle) {
            this.persistentListeners.push(handle);
          }
        } catch {
          // Ignore listener registration errors in restricted environments
        }
      };

      await Promise.all([
        // Banner events
        bind(BannerAdPluginEvents.Loaded, () => {
          this.bannerVisible = true;
          this.lastEvent = 'banner:loaded';
          this.recordEvent({
            format: 'banner',
            event: BannerAdPluginEvents.Loaded,
            level: 'success',
            status: 'loaded',
            message: 'Native callback: Banner ad loaded.',
          });
        }),
        bind(BannerAdPluginEvents.FailedToLoad, (err) => {
          const e = err as AdMobError | undefined;
          const msg = e?.message ?? 'Banner failed to load';
          this.lastError = msg;
          this.lastEvent = 'banner:failed_to_load';
          this.recordEvent({
            format: 'banner',
            event: BannerAdPluginEvents.FailedToLoad,
            level: 'error',
            status: 'failed',
            errorCode: e?.code,
            errorMessage: msg,
            message: `Native callback: Banner failed to load${
              e?.code !== undefined ? ` (code ${e.code})` : ''
            }: ${msg}`,
          });
        }),
        bind(BannerAdPluginEvents.SizeChanged, (info) => {
          const sz = info as AdMobBannerSize | undefined;
          if (sz && typeof sz.width === 'number' && typeof sz.height === 'number') {
            this.recordEvent({
              format: 'banner',
              event: BannerAdPluginEvents.SizeChanged,
              level: 'info',
              bannerSize: { width: sz.width, height: sz.height },
              details: `${sz.width}×${sz.height}dp`,
              message: `Native callback: Banner size changed to ${sz.width}×${sz.height}dp.`,
            });
          }
        }),
        bind(BannerAdPluginEvents.Opened, () => {
          this.lastEvent = 'banner:opened';
          this.recordEvent({
            format: 'banner',
            event: BannerAdPluginEvents.Opened,
            level: 'info',
            message: 'Native callback: Banner overlay opened.',
          });
        }),
        bind(BannerAdPluginEvents.Closed, () => {
          this.lastEvent = 'banner:closed';
          this.recordEvent({
            format: 'banner',
            event: BannerAdPluginEvents.Closed,
            level: 'info',
            message: 'Native callback: Banner overlay closed.',
          });
        }),
        bind(BannerAdPluginEvents.AdImpression, () => {
          this.lastEvent = 'banner:impression';
          this.recordEvent({
            format: 'banner',
            event: BannerAdPluginEvents.AdImpression,
            level: 'success',
            message: 'Native callback: Banner impression recorded.',
          });
        }),
        bind(BannerAdPluginEvents.AdPaid, (info) => {
          const rev = info as AdMobRevenueData | undefined;
          this.recordEvent({
            format: 'banner',
            event: BannerAdPluginEvents.AdPaid,
            level: 'info',
            adUnitId: rev?.adUnitId,
            details: rev
              ? `${rev.valueMicros} micros ${rev.currencyCode}${
                  rev.networkName ? ` · ${rev.networkName}` : ''
                }`
              : undefined,
            message: 'Native callback: Banner revenue event recorded.',
          });
        }),

        // Interstitial events
        bind(InterstitialAdPluginEvents.Loaded, (info) => {
          const loadInfo = info as AdLoadInfo | undefined;
          this.interstitialPrepared = true;
          this.lastEvent = 'interstitial:loaded';
          this.recordEvent({
            format: 'interstitial',
            event: InterstitialAdPluginEvents.Loaded,
            level: 'success',
            status: 'loaded',
            adUnitId: loadInfo?.adUnitId,
            message: `Native callback: Interstitial loaded${
              loadInfo?.adUnitId ? ` (${loadInfo.adUnitId})` : ''
            }.`,
          });
        }),
        bind(InterstitialAdPluginEvents.FailedToLoad, (err) => {
          const e = err as AdMobError | undefined;
          const msg = e?.message ?? 'Interstitial failed to load';
          this.interstitialPrepared = false;
          this.interstitialPreparedKey = null;
          this.lastError = msg;
          this.lastEvent = 'interstitial:failed_to_load';
          this.recordEvent({
            format: 'interstitial',
            event: InterstitialAdPluginEvents.FailedToLoad,
            level: 'error',
            status: 'failed',
            errorCode: e?.code,
            errorMessage: msg,
            message: `Native callback: Interstitial failed to load${
              e?.code !== undefined ? ` (code ${e.code})` : ''
            }: ${msg}`,
          });
        }),
        bind(InterstitialAdPluginEvents.Showed, () => {
          this.lastEvent = 'interstitial:showed';
          this.recordEvent({
            format: 'interstitial',
            event: InterstitialAdPluginEvents.Showed,
            level: 'success',
            status: 'showed',
            message: 'Native callback: Interstitial displayed.',
          });
        }),
        bind(InterstitialAdPluginEvents.FailedToShow, (err) => {
          const e = err as AdMobError | undefined;
          const msg = e?.message ?? 'Interstitial failed to show';
          this.interstitialPrepared = false;
          this.lastError = msg;
          this.lastEvent = 'interstitial:failed_to_show';
          this.recordEvent({
            format: 'interstitial',
            event: InterstitialAdPluginEvents.FailedToShow,
            level: 'error',
            status: 'failed',
            errorCode: e?.code,
            errorMessage: msg,
            message: `Native callback: Interstitial failed to show${
              e?.code !== undefined ? ` (code ${e.code})` : ''
            }: ${msg}`,
          });
        }),
        bind(InterstitialAdPluginEvents.Dismissed, () => {
          this.interstitialPrepared = false;
          this.interstitialPreparedKey = null;
          this.lastEvent = 'interstitial:dismissed';
          this.recordEvent({
            format: 'interstitial',
            event: InterstitialAdPluginEvents.Dismissed,
            level: 'info',
            status: 'dismissed',
            message: 'Native callback: Interstitial dismissed.',
          });
        }),
        bind(InterstitialAdPluginEvents.AdImpression, () => {
          this.lastEvent = 'interstitial:impression';
          this.recordEvent({
            format: 'interstitial',
            event: InterstitialAdPluginEvents.AdImpression,
            level: 'success',
            message: 'Native callback: Interstitial impression recorded.',
          });
        }),

        // Rewarded events
        bind(RewardAdPluginEvents.Loaded, (info) => {
          const loadInfo = info as AdLoadInfo | undefined;
          this.rewardedPrepared = true;
          this.lastEvent = 'rewarded:loaded';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.Loaded,
            level: 'success',
            status: 'loaded',
            adUnitId: loadInfo?.adUnitId,
            message: `Native callback: Rewarded video loaded${
              loadInfo?.adUnitId ? ` (${loadInfo.adUnitId})` : ''
            }.`,
          });
        }),
        bind(RewardAdPluginEvents.FailedToLoad, (err) => {
          const e = err as AdMobError | undefined;
          const msg = e?.message ?? 'Rewarded ad failed to load';
          this.rewardedPrepared = false;
          this.rewardedPreparedKey = null;
          this.lastError = msg;
          this.lastEvent = 'rewarded:failed_to_load';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.FailedToLoad,
            level: 'error',
            status: 'failed',
            errorCode: e?.code,
            errorMessage: msg,
            message: `Native callback: Rewarded failed to load${
              e?.code !== undefined ? ` (code ${e.code})` : ''
            }: ${msg}`,
          });
        }),
        bind(RewardAdPluginEvents.Showed, () => {
          this.lastEvent = 'rewarded:showed';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.Showed,
            level: 'success',
            status: 'showed',
            message: 'Native callback: Rewarded video displayed.',
          });
        }),
        bind(RewardAdPluginEvents.FailedToShow, (err) => {
          const e = err as AdMobError | undefined;
          const msg = e?.message ?? 'Rewarded ad failed to show';
          this.rewardedPrepared = false;
          this.lastError = msg;
          this.lastEvent = 'rewarded:failed_to_show';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.FailedToShow,
            level: 'error',
            status: 'failed',
            errorCode: e?.code,
            errorMessage: msg,
            message: `Native callback: Rewarded failed to show${
              e?.code !== undefined ? ` (code ${e.code})` : ''
            }: ${msg}`,
          });
        }),
        bind(RewardAdPluginEvents.Rewarded, (info) => {
          const item = info as AdMobRewardItem | undefined;
          this.lastEvent = 'rewarded:reward_callback';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.Rewarded,
            level: 'success',
            rewardItem: item,
            details: item ? `${item.amount} ${item.type}` : undefined,
            message: `Native callback: Reward granted${
              item ? ` (${item.amount} ${item.type})` : ''
            }.`,
          });
        }),
        bind(RewardAdPluginEvents.adClicked, () => {
          this.lastEvent = 'rewarded:clicked';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.adClicked,
            level: 'info',
            message: 'Native callback: Rewarded ad clicked.',
          });
        }),
        bind(RewardAdPluginEvents.Dismissed, () => {
          this.rewardedPrepared = false;
          this.rewardedPreparedKey = null;
          this.lastEvent = 'rewarded:dismissed';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.Dismissed,
            level: 'info',
            status: 'dismissed',
            message: 'Native callback: Rewarded video dismissed.',
          });
        }),
        bind(RewardAdPluginEvents.AdImpression, () => {
          this.lastEvent = 'rewarded:impression';
          this.recordEvent({
            format: 'rewarded',
            event: RewardAdPluginEvents.AdImpression,
            level: 'success',
            message: 'Native callback: Rewarded impression recorded.',
          });
        }),
      ]);
    })();

    try {
      await this.attachingPromise;
    } finally {
      this.attachingPromise = null;
    }
  }

  public async dispose(): Promise<void> {
    const handles = [...this.persistentListeners];
    this.persistentListeners = [];
    this.listenersAttached = false;
    await Promise.all(
      handles.map(async (h) => {
        try {
          await h.remove();
        } catch {
          // Ignore cleanup errors
        }
      })
    );
  }

  public async initialize(
    config: AdConfigState,
    options?: {
      soundEnabled?: boolean;
      personalizedAds?: boolean;
      forceReinit?: boolean;
      allowWebStub?: boolean;
      warmup?: boolean;
    }
  ): Promise<boolean> {
    if (!hasConfiguredAdMobCredentials(config)) {
      this.recordEvent({
        format: 'sdk',
        event: 'sdk:invalid_config',
        level: 'error',
        status: 'failed',
        errorMessage: 'AdMob disabled or invalid App/Unit IDs.',
        message: 'SDK init skipped: AdMob disabled or invalid IDs.',
      });
      return false;
    }
    if (!this.isNative() && !options?.allowWebStub) return false;
    if (this.initialized && !options?.forceReinit) return true;

    try {
      this.lastError = null;
      this.recordEvent({
        format: 'sdk',
        event: 'sdk:initializing',
        level: 'info',
        status: 'loading',
        adUnitId: config.ADMOB_APP_ID,
        details: `isTesting=${config.testMode} · devices=${config.testingDevices?.length ?? 0}`,
        message: `Initializing Mobile Ads SDK (${
          config.testMode ? 'Google Test Mode' : 'Production Mode'
        }${
          config.testingDevices?.length
            ? ` · ${config.testingDevices.length} test device(s)`
            : ''
        })...`,
      });

      await this.attachCoreListeners();
      await this.plugin.initialize({
        initializeForTesting: config.testMode,
        testingDevices: config.testingDevices ?? [],
        tagForChildDirectedTreatment: false,
        tagForUnderAgeOfConsent: false,
        maxAdContentRating: MaxAdContentRating.General,
      });
      this.initialized = true;
      this.lastEvent = config.testMode ? 'sdk:initialized_test_mode' : 'sdk:initialized_prod';
      this.recordEvent({
        format: 'sdk',
        event: this.lastEvent,
        level: 'success',
        status: 'loaded',
        adUnitId: config.ADMOB_APP_ID,
        message: `Mobile Ads SDK initialized${
          !this.isNative() ? ' (Web Bridge — real callbacks require Android device)' : ''
        }.`,
      });

      if (options?.soundEnabled !== undefined) {
        await this.setSoundMuted(!options.soundEnabled);
      }

      if (this.isNative() && options?.warmup !== false) {
        const personalized = options?.personalizedAds ?? false;
        void this.prepareInterstitial(config, personalized);
        void this.prepareRewarded(config, personalized);
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AdMob SDK init failed';
      this.lastError = msg;
      this.lastEvent = 'sdk:init_error';
      this.recordEvent({
        format: 'sdk',
        event: 'sdk:init_error',
        level: 'error',
        status: 'failed',
        errorMessage: msg,
        message: `Mobile Ads SDK init error: ${msg}`,
      });
      return false;
    }
  }

  public async showMainMenuBanner(
    config: AdConfigState,
    personalizedAds: boolean,
    allowWebStub = false
  ): Promise<boolean> {
    if (!hasConfiguredAdMobCredentials(config)) return false;
    if (!this.isNative() && !allowWebStub) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.recordEvent({
        format: 'banner',
        event: 'banner:offline',
        level: 'warn',
        status: 'failed',
        errorMessage: 'Device is offline.',
        message: 'Banner request skipped: device is offline.',
      });
      return false;
    }

    try {
      await this.initialize(config, { personalizedAds, allowWebStub });
      this.recordEvent({
        format: 'banner',
        event: 'banner:requesting',
        level: 'info',
        status: 'loading',
        adUnitId: config.ADMOB_BANNER_ID,
        details: `isTesting=${config.testMode} · npa=${!personalizedAds}`,
        message: `Requesting adaptive banner (${config.ADMOB_BANNER_ID})...`,
      });

      await this.plugin.showBanner({
        adId: config.ADMOB_BANNER_ID,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: config.testMode,
        npa: !personalizedAds,
      });
      this.bannerVisible = true;
      this.lastEvent = 'banner:shown';

      if (this.isNative() && this.plugin.getBannerSize) {
        try {
          const sz = await this.plugin.getBannerSize();
          if (sz && typeof sz.width === 'number' && typeof sz.height === 'number') {
            this.formatStates.banner = {
              ...this.formatStates.banner,
              bannerSize: { width: sz.width, height: sz.height },
            };
          }
        } catch {
          // Non-fatal
        }
      }

      this.recordEvent({
        format: 'banner',
        event: 'banner:show_resolved',
        level: 'success',
        status: this.isNative() ? this.formatStates.banner.status : 'loaded',
        adUnitId: config.ADMOB_BANNER_ID,
        message: this.isNative()
          ? 'showBanner() resolved (awaiting native bannerAdLoaded / SizeChanged callbacks).'
          : `Web Bridge: showBanner() invoked for ${config.ADMOB_BANNER_ID}.`,
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to show banner';
      this.lastError = msg;
      this.lastEvent = 'banner:error';
      this.recordEvent({
        format: 'banner',
        event: 'banner:error',
        level: 'error',
        status: 'failed',
        adUnitId: config.ADMOB_BANNER_ID,
        errorMessage: msg,
        message: `showBanner() error: ${msg}`,
      });
      return false;
    }
  }

  public async hideBanner(allowWebStub = false): Promise<void> {
    if (!this.bannerVisible && !this.isNative() && !allowWebStub) return;
    try {
      await this.plugin.hideBanner();
      this.bannerVisible = false;
      this.lastEvent = 'banner:hidden';
      this.recordEvent({
        format: 'banner',
        event: 'banner:hidden',
        level: 'info',
        status: 'hidden',
        message: 'Banner hidden via hideBanner().',
      });
    } catch (err) {
      this.bannerVisible = false;
      this.recordEvent({
        format: 'banner',
        event: 'banner:hide_error',
        level: 'warn',
        message: `hideBanner() error: ${err instanceof Error ? err.message : 'unknown'}`,
      });
    }
  }

  public async removeBanner(allowWebStub = false): Promise<void> {
    if (!this.isNative() && !allowWebStub) return;
    try {
      if (this.plugin.removeBanner) {
        await this.plugin.removeBanner();
      } else {
        await this.plugin.hideBanner();
      }
      this.bannerVisible = false;
      this.lastEvent = 'banner:removed';
      this.recordEvent({
        format: 'banner',
        event: 'banner:removed',
        level: 'info',
        status: 'idle',
        message: 'Banner destroyed via removeBanner().',
      });
    } catch (err) {
      this.bannerVisible = false;
      this.recordEvent({
        format: 'banner',
        event: 'banner:remove_error',
        level: 'warn',
        message: `removeBanner() error: ${err instanceof Error ? err.message : 'unknown'}`,
      });
    }
  }

  public async prepareInterstitial(
    config: AdConfigState,
    personalizedAds: boolean,
    allowWebStub = false
  ): Promise<boolean> {
    if (!hasConfiguredAdMobCredentials(config)) return false;
    if (!this.isNative() && !allowWebStub) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.recordEvent({
        format: 'interstitial',
        event: 'interstitial:offline',
        level: 'warn',
        status: 'failed',
        errorMessage: 'Device is offline.',
        message: 'Interstitial load skipped: device is offline.',
      });
      return false;
    }

    const prepKey = `${config.ADMOB_INTERSTITIAL_ID}|${config.testMode}|${personalizedAds}`;
    try {
      await this.initialize(config, { personalizedAds, allowWebStub, warmup: false });
      this.recordEvent({
        format: 'interstitial',
        event: 'interstitial:loading',
        level: 'info',
        status: 'loading',
        adUnitId: config.ADMOB_INTERSTITIAL_ID,
        details: `isTesting=${config.testMode} · npa=${!personalizedAds}`,
        message: `Loading interstitial (${config.ADMOB_INTERSTITIAL_ID})...`,
      });

      const loadInfo = await this.plugin.prepareInterstitial({
        adId: config.ADMOB_INTERSTITIAL_ID,
        isTesting: config.testMode,
        npa: !personalizedAds,
        immersiveMode: true,
      });
      this.interstitialPrepared = true;
      this.interstitialPreparedKey = prepKey;
      this.lastEvent = 'interstitial:prepared';
      this.recordEvent({
        format: 'interstitial',
        event: 'interstitial:prepare_resolved',
        level: 'success',
        status: 'loaded',
        adUnitId: (loadInfo as AdLoadInfo | undefined)?.adUnitId ?? config.ADMOB_INTERSTITIAL_ID,
        message: this.isNative()
          ? `Interstitial prepared (${
              (loadInfo as AdLoadInfo | undefined)?.adUnitId ?? config.ADMOB_INTERSTITIAL_ID
            }).`
          : `Web Bridge: prepareInterstitial() resolved for ${config.ADMOB_INTERSTITIAL_ID}.`,
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to prepare interstitial';
      this.interstitialPrepared = false;
      this.interstitialPreparedKey = null;
      this.lastError = msg;
      this.lastEvent = 'interstitial:prepare_error';
      this.recordEvent({
        format: 'interstitial',
        event: 'interstitial:prepare_error',
        level: 'error',
        status: 'failed',
        adUnitId: config.ADMOB_INTERSTITIAL_ID,
        errorMessage: msg,
        message: `prepareInterstitial() failed: ${msg}`,
      });
      return false;
    }
  }

  public async showInterstitial(
    config: AdConfigState,
    personalizedAds: boolean,
    allowWebStub = false,
    options?: { autoPreloadNext?: boolean }
  ): Promise<boolean> {
    if (!hasConfiguredAdMobCredentials(config)) return false;
    if (!this.isNative() && !allowWebStub) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

    const prepKey = `${config.ADMOB_INTERSTITIAL_ID}|${config.testMode}|${personalizedAds}`;
    let failedHandle: PluginListenerHandle | null = null;
    try {
      await this.initialize(config, { personalizedAds, allowWebStub, warmup: false });
      if (!this.interstitialPrepared || this.interstitialPreparedKey !== prepKey) {
        this.recordEvent({
          format: 'interstitial',
          event: 'interstitial:auto_prepare',
          level: 'info',
          adUnitId: config.ADMOB_INTERSTITIAL_ID,
          message: 'Interstitial not loaded for current config; preparing first...',
        });
        const ready = await this.prepareInterstitial(config, personalizedAds, allowWebStub);
        if (!ready) return false;
      }

      let showFailed = false;
      if (this.plugin.addListener) {
        failedHandle = await Promise.resolve(
          this.plugin.addListener(InterstitialAdPluginEvents.FailedToShow, (err) => {
            showFailed = true;
            const e = err as AdMobError | undefined;
            this.lastError = e?.message ?? 'Interstitial failed to show';
          })
        );
      }

      this.recordEvent({
        format: 'interstitial',
        event: 'interstitial:showing',
        level: 'info',
        status: 'showing',
        adUnitId: config.ADMOB_INTERSTITIAL_ID,
        message: `Showing interstitial (${config.ADMOB_INTERSTITIAL_ID})...`,
      });

      await this.plugin.showInterstitial({ adId: config.ADMOB_INTERSTITIAL_ID });
      this.interstitialPrepared = false;
      this.interstitialPreparedKey = null;

      if (showFailed) {
        this.lastEvent = 'interstitial:failed_to_show';
        return false;
      }

      this.lastEvent = 'interstitial:shown';
      if (!this.isNative()) {
        this.recordEvent({
          format: 'interstitial',
          event: 'interstitial:show_resolved',
          level: 'success',
          status: 'showed',
          adUnitId: config.ADMOB_INTERSTITIAL_ID,
          message: `Web Bridge: showInterstitial() resolved for ${config.ADMOB_INTERSTITIAL_ID}.`,
        });
      }

      if (this.isNative() && options?.autoPreloadNext !== false) {
        void this.prepareInterstitial(config, personalizedAds);
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Interstitial error';
      this.interstitialPrepared = false;
      this.interstitialPreparedKey = null;
      this.lastError = msg;
      this.lastEvent = 'interstitial:error';
      this.recordEvent({
        format: 'interstitial',
        event: 'interstitial:error',
        level: 'error',
        status: 'failed',
        adUnitId: config.ADMOB_INTERSTITIAL_ID,
        errorMessage: msg,
        message: `showInterstitial() failed: ${msg}`,
      });
      return false;
    } finally {
      if (failedHandle) {
        try {
          await failedHandle.remove();
        } catch {
          // Ignore
        }
      }
    }
  }

  public async prepareRewarded(
    config: AdConfigState,
    personalizedAds: boolean,
    allowWebStub = false
  ): Promise<boolean> {
    if (!hasConfiguredAdMobCredentials(config)) return false;
    if (!this.isNative() && !allowWebStub) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.recordEvent({
        format: 'rewarded',
        event: 'rewarded:offline',
        level: 'warn',
        status: 'failed',
        errorMessage: 'Device is offline.',
        message: 'Rewarded load skipped: device is offline.',
      });
      return false;
    }

    const prepKey = `${config.ADMOB_REWARDED_ID}|${config.testMode}|${personalizedAds}`;
    try {
      await this.initialize(config, { personalizedAds, allowWebStub, warmup: false });
      this.recordEvent({
        format: 'rewarded',
        event: 'rewarded:loading',
        level: 'info',
        status: 'loading',
        adUnitId: config.ADMOB_REWARDED_ID,
        details: `isTesting=${config.testMode} · npa=${!personalizedAds}`,
        message: `Loading rewarded video (${config.ADMOB_REWARDED_ID})...`,
      });

      const loadInfo = await this.plugin.prepareRewardVideoAd({
        adId: config.ADMOB_REWARDED_ID,
        isTesting: config.testMode,
        npa: !personalizedAds,
        immersiveMode: true,
      });
      this.rewardedPrepared = true;
      this.rewardedPreparedKey = prepKey;
      this.lastEvent = 'rewarded:prepared';
      this.recordEvent({
        format: 'rewarded',
        event: 'rewarded:prepare_resolved',
        level: 'success',
        status: 'loaded',
        adUnitId: (loadInfo as AdLoadInfo | undefined)?.adUnitId ?? config.ADMOB_REWARDED_ID,
        message: this.isNative()
          ? `Rewarded video prepared (${
              (loadInfo as AdLoadInfo | undefined)?.adUnitId ?? config.ADMOB_REWARDED_ID
            }).`
          : `Web Bridge: prepareRewardVideoAd() resolved for ${config.ADMOB_REWARDED_ID}.`,
      });
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to prepare rewarded video';
      this.rewardedPrepared = false;
      this.rewardedPreparedKey = null;
      this.lastError = msg;
      this.lastEvent = 'rewarded:prepare_error';
      this.recordEvent({
        format: 'rewarded',
        event: 'rewarded:prepare_error',
        level: 'error',
        status: 'failed',
        adUnitId: config.ADMOB_REWARDED_ID,
        errorMessage: msg,
        message: `prepareRewardVideoAd() failed: ${msg}`,
      });
      return false;
    }
  }

  public async showRewarded(
    config: AdConfigState,
    personalizedAds: boolean,
    allowWebStub = false,
    options?: { autoPreloadNext?: boolean }
  ): Promise<AdMobRewardResult> {
    if (!hasConfiguredAdMobCredentials(config)) {
      return { rewarded: false, receiptId: null, error: 'AdMob credentials not enabled.' };
    }
    if (!this.isNative() && !allowWebStub) {
      return { rewarded: false, receiptId: null, error: 'Native Android runtime required.' };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { rewarded: false, receiptId: null, error: 'Device is offline.' };
    }

    const prepKey = `${config.ADMOB_REWARDED_ID}|${config.testMode}|${personalizedAds}`;
    let rewardHandle: PluginListenerHandle | null = null;
    let failHandle: PluginListenerHandle | null = null;
    try {
      await this.initialize(config, { personalizedAds, allowWebStub, warmup: false });
      if (!this.rewardedPrepared || this.rewardedPreparedKey !== prepKey) {
        this.recordEvent({
          format: 'rewarded',
          event: 'rewarded:auto_prepare',
          level: 'info',
          adUnitId: config.ADMOB_REWARDED_ID,
          message: 'Rewarded video not loaded for current config; preparing first...',
        });
        const ready = await this.prepareRewarded(config, personalizedAds, allowWebStub);
        if (!ready) {
          return {
            rewarded: false,
            receiptId: null,
            error: this.lastError ?? 'Failed to load rewarded video ad.',
          };
        }
      }

      let earnedFromEvent: AdMobRewardItem | null = null;
      let showError: string | null = null;

      if (this.plugin.addListener) {
        rewardHandle = await Promise.resolve(
          this.plugin.addListener(RewardAdPluginEvents.Rewarded, (info) => {
            const item = info as AdMobRewardItem | undefined;
            if (item && typeof item.amount === 'number' && item.amount > 0) {
              earnedFromEvent = item;
            }
          })
        );
        failHandle = await Promise.resolve(
          this.plugin.addListener(RewardAdPluginEvents.FailedToShow, (err) => {
            const e = err as AdMobError | undefined;
            showError = e?.message ?? 'Rewarded ad failed to display.';
          })
        );
      }

      this.recordEvent({
        format: 'rewarded',
        event: 'rewarded:showing',
        level: 'info',
        status: 'showing',
        adUnitId: config.ADMOB_REWARDED_ID,
        message: `Showing rewarded video (${config.ADMOB_REWARDED_ID})...`,
      });

      const result = await this.plugin.showRewardVideoAd({
        adId: config.ADMOB_REWARDED_ID,
      });
      this.rewardedPrepared = false;
      this.rewardedPreparedKey = null;

      if (showError) {
        this.lastError = showError;
        this.lastEvent = 'rewarded:failed_to_show';
        return { rewarded: false, receiptId: null, error: showError };
      }

      const finalReward =
        earnedFromEvent ??
        (result && typeof result.amount === 'number' && result.amount > 0 ? result : null);

      if (finalReward) {
        this.lastEvent = 'rewarded:earned';
        if (this.isNative() && options?.autoPreloadNext !== false) {
          void this.prepareRewarded(config, personalizedAds);
        }
        return {
          rewarded: true,
          receiptId: `admob-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          rewardItem: finalReward,
        };
      }

      this.lastEvent = 'rewarded:closed_no_reward';
      this.recordEvent({
        format: 'rewarded',
        event: 'rewarded:closed_no_reward',
        level: 'warn',
        status: this.isNative() ? 'dismissed' : 'idle',
        adUnitId: config.ADMOB_REWARDED_ID,
        message: this.isNative()
          ? 'Rewarded video closed without reward completion.'
          : `Web Bridge: showRewardVideoAd() resolved with { amount: 0 } (rewarded callbacks emit on Android).`,
      });
      return {
        rewarded: false,
        receiptId: null,
        error: 'Video closed before reward completion.',
      };
    } catch (err) {
      this.rewardedPrepared = false;
      this.rewardedPreparedKey = null;
      const msg = err instanceof Error ? err.message : 'Rewarded video failed';
      this.lastError = msg;
      this.lastEvent = 'rewarded:error';
      this.recordEvent({
        format: 'rewarded',
        event: 'rewarded:error',
        level: 'error',
        status: 'failed',
        adUnitId: config.ADMOB_REWARDED_ID,
        errorMessage: msg,
        message: `showRewardVideoAd() failed: ${msg}`,
      });
      return { rewarded: false, receiptId: null, error: msg };
    } finally {
      await Promise.all(
        [rewardHandle, failHandle].map(async (h) => {
          if (!h) return;
          try {
            await h.remove();
          } catch {
            // Ignore cleanup errors
          }
        })
      );
    }
  }

  public async showAppOpen(config: AdConfigState): Promise<boolean> {
    if (
      !this.isAvailable(config) ||
      !isValidAdMobUnitId(config.ADMOB_APP_OPEN_ID) ||
      !this.plugin.loadAppOpen ||
      !this.plugin.showAppOpen
    ) {
      return false;
    }

    try {
      await this.initialize(config);
      await this.plugin.loadAppOpen({ adId: config.ADMOB_APP_OPEN_ID });
      await this.plugin.showAppOpen({ adId: config.ADMOB_APP_OPEN_ID });
      this.lastEvent = 'app_open:shown';
      return true;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : 'App Open ad failed';
      return false;
    }
  }
}
