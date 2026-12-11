import {
  AdConfigState,
  GOOGLE_TEST_ADMOB_IDS,
  areProductionAdMobIdsConfigured,
  hasConfiguredAdMobCredentials,
  hasConfiguredH5Credentials,
  clearPersistedAdConfig,
  loadPersistedAdConfig,
  savePersistedAdConfig,
} from './AdConfiguration';
import { AdMobDiagnostics, AdMobService } from './AdMobService';
import { H5AdsService } from './H5AdsService';
import { RewardManager, RewardOutcome, RewardPlacement } from './RewardManager';

export type AdRuntimeEnvironment = 'capacitor_android' | 'web_browser';

export interface AdDiagnosticTestResult {
  ok: boolean;
  placement: 'banner' | 'interstitial' | 'rewarded' | 'initialize';
  runtime: AdRuntimeEnvironment;
  summary: string;
  diagnostics: AdMobDiagnostics;
}

export interface DiagnosticExecutionOptions {
  useGoogleTestIds: boolean;
  personalizedAds: boolean;
  testingDevices?: string[];
}

export class AdManager {
  private config: AdConfigState;
  private adMob: AdMobService;
  private h5: H5AdsService;
  private rewardManager: RewardManager;

  private levelsCompletedSinceInterstitial = 0;
  private lastInterstitialAt = 0;
  private isGameplayActive = false;

  constructor(deps?: {
    initialConfig?: AdConfigState;
    adMob?: AdMobService;
    h5?: H5AdsService;
    rewardManager?: RewardManager;
  }) {
    this.config = deps?.initialConfig
      ? { ...deps.initialConfig }
      : loadPersistedAdConfig();
    this.adMob = deps?.adMob ?? new AdMobService();
    this.h5 = deps?.h5 ?? new H5AdsService();
    this.rewardManager = deps?.rewardManager ?? new RewardManager();
  }

  public getRuntimeEnvironment(): AdRuntimeEnvironment {
    return this.adMob.isNative() ? 'capacitor_android' : 'web_browser';
  }

  public getConfig(): AdConfigState {
    return {
      ...this.config,
      testingDevices: [...this.config.testingDevices],
    };
  }

  public updateConfig(partial: Partial<AdConfigState>, persist = true): void {
    this.config = {
      ...this.config,
      ...partial,
      testingDevices: partial.testingDevices
        ? [...partial.testingDevices]
        : [...this.config.testingDevices],
    };
    if (persist) {
      savePersistedAdConfig(this.config);
    }
  }

  public restoreProductionIds(): AdConfigState {
    const fresh = clearPersistedAdConfig();
    this.config = fresh;
    return this.getConfig();
  }

  public resetToGoogleTestIds(): AdConfigState {
    this.updateConfig(
      {
        ...GOOGLE_TEST_ADMOB_IDS,
        adsEnabled: true,
        testMode: true,
      },
      true
    );
    return this.getConfig();
  }

  public async initialize(options?: {
    soundEnabled?: boolean;
    personalizedAds?: boolean;
    allowWebStub?: boolean;
  }): Promise<boolean> {
    if (hasConfiguredH5Credentials(this.config)) {
      this.h5.initialize(this.config, options?.soundEnabled ?? true);
    }
    return this.adMob.initialize(this.config, {
      soundEnabled: options?.soundEnabled,
      personalizedAds: options?.personalizedAds,
      allowWebStub: options?.allowWebStub,
    });
  }

  public syncAudioSettings(soundEnabled: boolean): void {
    void this.adMob.setSoundMuted(!soundEnabled);
  }

  public setGameplayActive(active: boolean): void {
    this.isGameplayActive = active;
    if (active && this.getRuntimeEnvironment() === 'capacitor_android') {
      void this.adMob.hideBanner();
    }
  }

  public isAdMobConfigured(): boolean {
    return hasConfiguredAdMobCredentials(this.config);
  }

  public isProductionAdMobConfigured(): boolean {
    return areProductionAdMobIdsConfigured(this.config);
  }

  public isMonetizationConfigured(): boolean {
    const env = this.getRuntimeEnvironment();
    return env === 'capacitor_android'
      ? hasConfiguredAdMobCredentials(this.config)
      : hasConfiguredAdMobCredentials(this.config) ||
          hasConfiguredH5Credentials(this.config);
  }

  public isAdNetworkAvailable(): boolean {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return false;
    }
    const env = this.getRuntimeEnvironment();
    return env === 'capacitor_android'
      ? this.adMob.isAvailable(this.config)
      : this.h5.isAvailable(this.config);
  }

  public getDiagnostics(): AdMobDiagnostics {
    return this.adMob.getDiagnostics();
  }

  public subscribeDiagnostics(
    listener: (diagnostics: AdMobDiagnostics) => void
  ): () => void {
    return this.adMob.subscribe(listener);
  }

  public clearDiagnosticLogs(): void {
    this.adMob.clearCallbackLogs();
  }

  /**
   * Builds a non-mutating diagnostic config so QA runs can default safely to
   * Google Official Test IDs without altering saved production ad configuration.
   */
  public resolveDiagnosticConfig(options: {
    useGoogleTestIds: boolean;
    testingDevices?: string[];
  }): AdConfigState {
    const devices = options.testingDevices ?? this.config.testingDevices;
    if (options.useGoogleTestIds) {
      return {
        ...this.config,
        ...GOOGLE_TEST_ADMOB_IDS,
        testingDevices: [...devices],
        adsEnabled: true,
        testMode: true,
      };
    }
    return {
      ...this.config,
      testingDevices: [...devices],
      adsEnabled: true,
      testMode: devices.length > 0 ? true : this.config.testMode,
    };
  }

  public async showMainMenuBanner(personalizedAds: boolean): Promise<boolean> {
    if (this.isGameplayActive) return false;
    if (this.getRuntimeEnvironment() === 'capacitor_android') {
      return this.adMob.showMainMenuBanner(this.config, personalizedAds);
    }
    return false;
  }

  public async hideMainMenuBanner(): Promise<void> {
    if (this.getRuntimeEnvironment() === 'capacitor_android') {
      await this.adMob.hideBanner();
    }
  }

  public canShowInterstitial(now = Date.now()): boolean {
    if (this.isGameplayActive) return false;
    if (!this.isAdNetworkAvailable()) return false;
    if (
      this.levelsCompletedSinceInterstitial <
      this.config.maxInterstitialPerCompletedLevels
    ) {
      return false;
    }
    if (
      this.lastInterstitialAt > 0 &&
      now - this.lastInterstitialAt < this.config.minInterstitialIntervalMs
    ) {
      return false;
    }
    return true;
  }

  public recordLevelCompleted(): void {
    this.levelsCompletedSinceInterstitial += 1;
  }

  public async tryShowLevelTransitionInterstitial(
    personalizedAds: boolean,
    now = Date.now()
  ): Promise<boolean> {
    if (!this.canShowInterstitial(now)) return false;

    const env = this.getRuntimeEnvironment();
    const shown =
      env === 'capacitor_android'
        ? await this.adMob.showInterstitial(this.config, personalizedAds)
        : await this.h5.showInterstitial(this.config, 'level_complete');

    if (shown) {
      this.levelsCompletedSinceInterstitial = 0;
      this.lastInterstitialAt = now;
    }
    return shown;
  }

  public async requestRewardedAd(
    placement: RewardPlacement,
    userConsented: boolean,
    personalizedAds: boolean
  ): Promise<RewardOutcome> {
    if (!userConsented) {
      return {
        granted: false,
        placement,
        receiptId: null,
        reason: 'Rewarded ad declined by user.',
      };
    }

    if (!this.config.adsEnabled) {
      return {
        granted: false,
        placement,
        receiptId: null,
        reason: 'Ads are currently turned off in AdMob configuration.',
      };
    }

    if (!this.isAdNetworkAvailable()) {
      const env = this.getRuntimeEnvironment();
      return {
        granted: false,
        placement,
        receiptId: null,
        reason:
          env === 'web_browser'
            ? 'AdMob native ads run inside the Capacitor Android app (or configure H5_AD_CLIENT for web).'
            : 'Rewarded video unavailable while offline or awaiting valid AdMob unit IDs.',
      };
    }

    if (!this.rewardManager.beginRequest()) {
      return {
        granted: false,
        placement,
        receiptId: null,
        reason: 'Another rewarded request is already active.',
      };
    }

    try {
      const env = this.getRuntimeEnvironment();
      const res =
        env === 'capacitor_android'
          ? await this.adMob.showRewarded(this.config, personalizedAds)
          : await this.h5.showRewarded(this.config, placement);

      return this.rewardManager.validateAndConsumeReward(
        placement,
        res.rewarded,
        res.receiptId
      );
    } finally {
      this.rewardManager.finishRequest();
    }
  }

  public async runDiagnosticInitialize(
    options: DiagnosticExecutionOptions
  ): Promise<AdDiagnosticTestResult> {
    const runtime = this.getRuntimeEnvironment();
    const allowWebStub = runtime === 'web_browser';
    const diagCfg = this.resolveDiagnosticConfig(options);

    const ok = await this.adMob.initialize(diagCfg, {
      forceReinit: true,
      allowWebStub,
      personalizedAds: options.personalizedAds,
      warmup: false,
    });
    return {
      ok,
      placement: 'initialize',
      runtime,
      summary: ok
        ? `SDK initialized (${diagCfg.testMode ? 'Test Mode' : 'Production Mode'}, ${diagCfg.testingDevices.length} test device(s)).`
        : `SDK initialization failed: ${this.adMob.getDiagnostics().lastError ?? 'unknown error'}`,
      diagnostics: this.adMob.getDiagnostics(),
    };
  }

  public async runDiagnosticBannerAction(
    action: 'show' | 'hide' | 'remove',
    options: DiagnosticExecutionOptions
  ): Promise<AdDiagnosticTestResult> {
    const runtime = this.getRuntimeEnvironment();
    const allowWebStub = runtime === 'web_browser';
    const diagCfg = this.resolveDiagnosticConfig(options);

    if (action === 'hide') {
      await this.adMob.hideBanner(allowWebStub);
      return {
        ok: true,
        placement: 'banner',
        runtime,
        summary: 'Banner hidden via hideBanner().',
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    if (action === 'remove') {
      await this.adMob.removeBanner(allowWebStub);
      return {
        ok: true,
        placement: 'banner',
        runtime,
        summary: 'Banner removed via removeBanner().',
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    const ok = await this.adMob.showMainMenuBanner(
      diagCfg,
      options.personalizedAds,
      allowWebStub
    );
    return {
      ok,
      placement: 'banner',
      runtime,
      summary: ok
        ? `Banner requested (${diagCfg.ADMOB_BANNER_ID}).`
        : `Banner request failed: ${this.adMob.getDiagnostics().lastError ?? 'unknown error'}`,
      diagnostics: this.adMob.getDiagnostics(),
    };
  }

  public async runDiagnosticInterstitialAction(
    action: 'prepare' | 'show',
    options: DiagnosticExecutionOptions
  ): Promise<AdDiagnosticTestResult> {
    const runtime = this.getRuntimeEnvironment();
    const allowWebStub = runtime === 'web_browser';
    const diagCfg = this.resolveDiagnosticConfig(options);

    if (action === 'prepare') {
      const ok = await this.adMob.prepareInterstitial(
        diagCfg,
        options.personalizedAds,
        allowWebStub
      );
      return {
        ok,
        placement: 'interstitial',
        runtime,
        summary: ok
          ? `Interstitial load resolved (${diagCfg.ADMOB_INTERSTITIAL_ID}).`
          : `Interstitial load failed: ${this.adMob.getDiagnostics().lastError ?? 'unknown error'}`,
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    const ok = await this.adMob.showInterstitial(
      diagCfg,
      options.personalizedAds,
      allowWebStub,
      { autoPreloadNext: false }
    );
    return {
      ok,
      placement: 'interstitial',
      runtime,
      summary: ok
        ? `Interstitial show completed (${diagCfg.ADMOB_INTERSTITIAL_ID}).`
        : `Interstitial show failed: ${this.adMob.getDiagnostics().lastError ?? 'failed to show'}`,
      diagnostics: this.adMob.getDiagnostics(),
    };
  }

  public async runDiagnosticRewardedAction(
    action: 'prepare' | 'show',
    options: DiagnosticExecutionOptions
  ): Promise<AdDiagnosticTestResult> {
    const runtime = this.getRuntimeEnvironment();
    const allowWebStub = runtime === 'web_browser';
    const diagCfg = this.resolveDiagnosticConfig(options);

    if (action === 'prepare') {
      const ok = await this.adMob.prepareRewarded(
        diagCfg,
        options.personalizedAds,
        allowWebStub
      );
      return {
        ok,
        placement: 'rewarded',
        runtime,
        summary: ok
          ? `Rewarded video load resolved (${diagCfg.ADMOB_REWARDED_ID}).`
          : `Rewarded video load failed: ${this.adMob.getDiagnostics().lastError ?? 'unknown error'}`,
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    const res = await this.adMob.showRewarded(
      diagCfg,
      options.personalizedAds,
      allowWebStub,
      { autoPreloadNext: false }
    );
    return {
      ok: runtime === 'capacitor_android' ? res.rewarded : true,
      placement: 'rewarded',
      runtime,
      summary:
        runtime === 'capacitor_android'
          ? res.rewarded
            ? `Rewarded completed (${res.rewardItem?.amount ?? 1} ${res.rewardItem?.type ?? 'reward'}).`
            : `Rewarded closed/failed: ${res.error ?? 'not earned'}`
          : `Web Bridge: showRewardVideoAd() resolved for ${diagCfg.ADMOB_REWARDED_ID}.`,
      diagnostics: this.adMob.getDiagnostics(),
    };
  }

  public formatDiagnosticReport(options: {
    useGoogleTestIds: boolean;
    personalizedAds: boolean;
  }): string {
    const diag = this.adMob.getDiagnostics();
    const activeCfg = this.resolveDiagnosticConfig({
      useGoogleTestIds: options.useGoogleTestIds,
    });
    const payload = {
      generatedAt: new Date().toISOString(),
      runtime: this.getRuntimeEnvironment(),
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
      diagnosticTargetMode: options.useGoogleTestIds
        ? 'google_test_ids'
        : 'active_configured_ids',
      personalizedAds: options.personalizedAds,
      npa: !options.personalizedAds,
      sdkInitialized: diag.initialized,
      testingDevices: activeCfg.testingDevices,
      targetedIds: {
        appId: activeCfg.ADMOB_APP_ID,
        bannerId: activeCfg.ADMOB_BANNER_ID,
        interstitialId: activeCfg.ADMOB_INTERSTITIAL_ID,
        rewardedId: activeCfg.ADMOB_REWARDED_ID,
      },
      formats: diag.formats,
      callbackLogs: diag.callbackLogs.map((entry) => ({
        time: new Date(entry.timestamp).toISOString(),
        format: entry.format,
        event: entry.event,
        level: entry.level,
        message: entry.message,
        ...(entry.errorCode !== undefined ? { errorCode: entry.errorCode } : {}),
        ...(entry.adUnitId ? { adUnitId: entry.adUnitId } : {}),
        ...(entry.details ? { details: entry.details } : {}),
      })),
    };
    return JSON.stringify(payload, null, 2);
  }

  /**
   * Executes a live SDK verification check for Banner, Interstitial, or Rewarded Video
   * using @capacitor-community/admob on both Capacitor Android native and WebPlugin.
   */
  public async runDiagnosticPlacementTest(
    placement: 'initialize' | 'banner' | 'interstitial' | 'rewarded',
    personalizedAds: boolean
  ): Promise<AdDiagnosticTestResult> {
    const runtime = this.getRuntimeEnvironment();
    const allowWebStub = runtime === 'web_browser';

    if (!hasConfiguredAdMobCredentials(this.config)) {
      return {
        ok: false,
        placement,
        runtime,
        summary: 'AdMob disabled or missing valid App ID / Ad Unit IDs.',
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    if (placement === 'initialize') {
      const ok = await this.adMob.initialize(this.config, {
        forceReinit: true,
        allowWebStub,
      });
      return {
        ok,
        placement,
        runtime,
        summary: ok
          ? `AdMob SDK initialized (${this.config.testMode ? 'Google Test Mode' : 'Production Mode'}) on ${runtime === 'capacitor_android' ? 'Android Native' : 'Web Bridge'}.`
          : `SDK initialization failed: ${this.adMob.getDiagnostics().lastError ?? 'unknown error'}`,
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    if (placement === 'banner') {
      const ok = await this.adMob.showMainMenuBanner(
        this.config,
        personalizedAds,
        allowWebStub
      );
      return {
        ok,
        placement,
        runtime,
        summary: ok
          ? `Adaptive Banner invoked with ID ${this.config.ADMOB_BANNER_ID} (npa=${!personalizedAds}).`
          : `Banner call failed: ${this.adMob.getDiagnostics().lastError ?? 'unknown error'}`,
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    if (placement === 'interstitial') {
      const prepared = await this.adMob.prepareInterstitial(
        this.config,
        personalizedAds,
        allowWebStub
      );
      const shown = prepared
        ? await this.adMob.showInterstitial(this.config, personalizedAds, allowWebStub)
        : false;
      return {
        ok: shown,
        placement,
        runtime,
        summary: shown
          ? `Interstitial prepare + show succeeded for ID ${this.config.ADMOB_INTERSTITIAL_ID}.`
          : `Interstitial check failed: ${this.adMob.getDiagnostics().lastError ?? 'failed to load/show'}`,
        diagnostics: this.adMob.getDiagnostics(),
      };
    }

    const prepared = await this.adMob.prepareRewarded(
      this.config,
      personalizedAds,
      allowWebStub
    );
    const res = prepared
      ? await this.adMob.showRewarded(this.config, personalizedAds, allowWebStub)
      : { rewarded: false, receiptId: null, error: 'Rewarded prepare failed' };
    return {
      ok: runtime === 'capacitor_android' ? res.rewarded : prepared,
      placement,
      runtime,
      summary:
        runtime === 'capacitor_android'
          ? res.rewarded
            ? `Rewarded Video completed (receipt ${res.receiptId}) using ${this.config.ADMOB_REWARDED_ID}.`
            : `Rewarded Video did not complete: ${res.error ?? 'dismissed'}`
          : prepared
          ? `Rewarded SDK bridge prepared & invoked ${this.config.ADMOB_REWARDED_ID} cleanly (native video overlay renders on Android).`
          : `Rewarded SDK check failed: ${res.error ?? 'prepare failed'}`,
      diagnostics: this.adMob.getDiagnostics(),
    };
  }

  public getRewardManager(): RewardManager {
    return this.rewardManager;
  }
}

export const adManager = new AdManager();
