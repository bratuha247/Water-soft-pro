import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_AD_CONFIG,
  GOOGLE_TEST_ADMOB_IDS,
  PRODUCTION_ADMOB_IDS,
  areProductionAdMobIdsConfigured,
  hasConfiguredAdMobCredentials,
  isGoogleTestAdId,
  isValidAdMobAppId,
  isValidAdMobUnitId,
} from './AdConfiguration';
import { AdManager } from './AdManager';
import { AdMobPluginLike, AdMobService } from './AdMobService';
import { RewardManager } from './RewardManager';

function createMockAdMobPlugin(options?: {
  rewardAmount?: number;
  failShowInterstitial?: boolean;
  failShowRewarded?: boolean;
}) {
  const calls: Array<{ method: string; args: unknown }> = [];
  const listeners = new Map<string, Array<(info?: unknown) => void>>();
  let removedListenerCount = 0;

  const plugin: AdMobPluginLike = {
    async initialize(opts) {
      calls.push({ method: 'initialize', args: opts });
    },
    async setApplicationMuted(opts) {
      calls.push({ method: 'setApplicationMuted', args: opts });
    },
    async showBanner(opts) {
      calls.push({ method: 'showBanner', args: opts });
    },
    async hideBanner() {
      calls.push({ method: 'hideBanner', args: null });
    },
    async removeBanner() {
      calls.push({ method: 'removeBanner', args: null });
    },
    async prepareInterstitial(opts) {
      calls.push({ method: 'prepareInterstitial', args: opts });
      return { adUnitId: opts.adId };
    },
    async showInterstitial(opts) {
      calls.push({ method: 'showInterstitial', args: opts });
      if (options?.failShowInterstitial) {
        const cbs = listeners.get('interstitialAdFailedToShow') ?? [];
        cbs.forEach((cb) => cb({ code: 1, message: 'Show error' }));
      } else {
        const cbs = listeners.get('interstitialAdDismissed') ?? [];
        cbs.forEach((cb) => cb());
      }
    },
    async prepareRewardVideoAd(opts) {
      calls.push({ method: 'prepareRewardVideoAd', args: opts });
      return { adUnitId: opts.adId };
    },
    async showRewardVideoAd(opts) {
      calls.push({ method: 'showRewardVideoAd', args: opts });
      if (options?.failShowRewarded) {
        const cbs = listeners.get('onRewardedVideoAdFailedToShow') ?? [];
        cbs.forEach((cb) => cb({ code: 2, message: 'Video failed' }));
        return { type: '', amount: 0 };
      }
      const amt = options?.rewardAmount ?? 1;
      if (amt > 0) {
        const rewardCbs = listeners.get('onRewardedVideoAdReward') ?? [];
        rewardCbs.forEach((cb) => cb({ type: 'coins', amount: amt }));
      }
      return { type: amt > 0 ? 'coins' : '', amount: amt };
    },
    async loadAppOpen(opts) {
      calls.push({ method: 'loadAppOpen', args: opts });
      return { adUnitId: opts.adId };
    },
    async showAppOpen(opts) {
      calls.push({ method: 'showAppOpen', args: opts });
    },
    async addListener(eventName, cb) {
      const list = listeners.get(eventName) ?? [];
      list.push(cb);
      listeners.set(eventName, list);
      return {
        remove: async () => {
          removedListenerCount += 1;
          const arr = listeners.get(eventName) ?? [];
          listeners.set(
            eventName,
            arr.filter((fn) => fn !== cb)
          );
        },
      };
    },
  };

  return {
    plugin,
    calls,
    emit(eventName: string, payload?: unknown) {
      const cbs = listeners.get(eventName) ?? [];
      cbs.forEach((cb) => cb(payload));
    },
    getRemovedListenerCount: () => removedListenerCount,
  };
}

test('AdConfiguration uses Water Sort Pro real production AdMob IDs cleanly', () => {
  assert.equal(DEFAULT_AD_CONFIG.adsEnabled, true);
  assert.equal(DEFAULT_AD_CONFIG.testMode, false);
  assert.equal(DEFAULT_AD_CONFIG.ADMOB_APP_ID, 'ca-app-pub-9868489587964333~9104199827');
  assert.equal(DEFAULT_AD_CONFIG.ADMOB_BANNER_ID, 'ca-app-pub-9868489587964333/7692266999');
  assert.equal(
    DEFAULT_AD_CONFIG.ADMOB_INTERSTITIAL_ID,
    'ca-app-pub-9868489587964333/8057877313'
  );
  assert.equal(
    DEFAULT_AD_CONFIG.ADMOB_REWARDED_ID,
    'ca-app-pub-9868489587964333/6243453952'
  );

  assert.equal(hasConfiguredAdMobCredentials(DEFAULT_AD_CONFIG), true);
  assert.equal(areProductionAdMobIdsConfigured(DEFAULT_AD_CONFIG), true);
  assert.equal(isGoogleTestAdId(PRODUCTION_ADMOB_IDS.ADMOB_BANNER_ID), false);
  assert.equal(isGoogleTestAdId(GOOGLE_TEST_ADMOB_IDS.ADMOB_BANNER_ID), true);

  assert.equal(isValidAdMobAppId(DEFAULT_AD_CONFIG.ADMOB_APP_ID), true);
  assert.equal(isValidAdMobUnitId(DEFAULT_AD_CONFIG.ADMOB_BANNER_ID), true);
  assert.equal(isValidAdMobUnitId(DEFAULT_AD_CONFIG.ADMOB_INTERSTITIAL_ID), true);
  assert.equal(isValidAdMobUnitId(DEFAULT_AD_CONFIG.ADMOB_REWARDED_ID), true);
  assert.equal(isValidAdMobUnitId('invalid-id'), false);
});

test('RewardManager validates completion callbacks and blocks duplicate receipts', () => {
  const rm = new RewardManager();
  const denied = rm.validateAndConsumeReward('bonus_coins_100', false, null);
  assert.equal(denied.granted, false);

  const ok = rm.validateAndConsumeReward('bonus_coins_100', true, 'rcpt-123');
  assert.equal(ok.granted, true);

  const dup = rm.validateAndConsumeReward('bonus_coins_100', true, 'rcpt-123');
  assert.equal(dup.granted, false);
});

test('AdMobService executes Banner, Interstitial, and Rewarded lifecycle with production IDs and NPA', async () => {
  const mock = createMockAdMobPlugin({ rewardAmount: 10 });
  const service = new AdMobService({
    plugin: mock.plugin,
    isNativePlatform: () => true,
  });

  const bannerOk = await service.showMainMenuBanner(DEFAULT_AD_CONFIG, false);
  assert.equal(bannerOk, true);
  const bannerCall = mock.calls.find((c) => c.method === 'showBanner');
  assert.deepEqual(bannerCall?.args, {
    adId: PRODUCTION_ADMOB_IDS.ADMOB_BANNER_ID,
    adSize: 'ADAPTIVE_BANNER',
    position: 'BOTTOM_CENTER',
    margin: 0,
    isTesting: false,
    npa: true,
  });

  await service.hideBanner();
  assert.ok(mock.calls.some((c) => c.method === 'hideBanner'));

  const interOk = await service.showInterstitial(DEFAULT_AD_CONFIG, true);
  assert.equal(interOk, true);
  const interPrepareCalls = mock.calls.filter((c) => c.method === 'prepareInterstitial');
  assert.deepEqual(interPrepareCalls[interPrepareCalls.length - 1]?.args, {
    adId: PRODUCTION_ADMOB_IDS.ADMOB_INTERSTITIAL_ID,
    isTesting: false,
    npa: false,
    immersiveMode: true,
  });

  const rewardRes = await service.showRewarded(DEFAULT_AD_CONFIG, false);
  assert.equal(rewardRes.rewarded, true);
  assert.ok(rewardRes.receiptId?.startsWith('admob-'));
  const rewardPrepareCalls = mock.calls.filter((c) => c.method === 'prepareRewardVideoAd');
  assert.deepEqual(rewardPrepareCalls[rewardPrepareCalls.length - 1]?.args, {
    adId: PRODUCTION_ADMOB_IDS.ADMOB_REWARDED_ID,
    isTesting: false,
    npa: true,
    immersiveMode: true,
  });
  assert.ok(mock.getRemovedListenerCount() >= 2);
  await service.dispose();
});

test('AdMobService rejects reward when video closes early or fails to show', async () => {
  const closedEarly = new AdMobService({
    plugin: createMockAdMobPlugin({ rewardAmount: 0 }).plugin,
    isNativePlatform: () => true,
  });
  const earlyRes = await closedEarly.showRewarded(DEFAULT_AD_CONFIG, true);
  assert.equal(earlyRes.rewarded, false);

  const showFailed = new AdMobService({
    plugin: createMockAdMobPlugin({ failShowRewarded: true }).plugin,
    isNativePlatform: () => true,
  });
  const failRes = await showFailed.showRewarded(DEFAULT_AD_CONFIG, true);
  assert.equal(failRes.rewarded, false);
});

test('AdManager enforces gameplay safety, frequency caps, and consent rules on Android', async () => {
  const mock = createMockAdMobPlugin({ rewardAmount: 1 });
  const service = new AdMobService({
    plugin: mock.plugin,
    isNativePlatform: () => true,
  });
  const mgr = new AdManager({
    initialConfig: { ...DEFAULT_AD_CONFIG },
    adMob: service,
  });

  assert.equal(mgr.isMonetizationConfigured(), true);
  assert.equal(mgr.isProductionAdMobConfigured(), true);
  assert.equal(mgr.isAdNetworkAvailable(), true);

  // Never shows banner or interstitial during active gameplay
  mgr.setGameplayActive(true);
  assert.equal(await mgr.showMainMenuBanner(true), false);
  assert.equal(mgr.canShowInterstitial(1_000_000), false);

  // Respects 3-level cap & 120s cooldown outside gameplay
  mgr.setGameplayActive(false);
  mgr.recordLevelCompleted();
  mgr.recordLevelCompleted();
  assert.equal(mgr.canShowInterstitial(1_000_000), false);

  mgr.recordLevelCompleted();
  assert.equal(mgr.canShowInterstitial(1_000_000), true);
  const shown = await mgr.tryShowLevelTransitionInterstitial(true, 1_000_000);
  assert.equal(shown, true);

  // Immediately after interstitial, 3 levels + 120s cooldown blocks repeat
  mgr.recordLevelCompleted();
  mgr.recordLevelCompleted();
  mgr.recordLevelCompleted();
  assert.equal(mgr.canShowInterstitial(1_050_000), false);
  assert.equal(mgr.canShowInterstitial(1_130_000), true);

  // Rewarded requires consent and respects disabled switch
  const declined = await mgr.requestRewardedAd('free_hint', false, false);
  assert.equal(declined.granted, false);

  const granted = await mgr.requestRewardedAd('free_hint', true, false);
  assert.equal(granted.granted, true);

  mgr.updateConfig({ adsEnabled: false }, false);
  assert.equal(mgr.isMonetizationConfigured(), false);
  const disabledRes = await mgr.requestRewardedAd('free_hint', true, false);
  assert.equal(disabledRes.granted, false);
});

test('AdMob diagnostic panel logs native load/error/size/reward callbacks safely with Google test IDs', async () => {
  const mock = createMockAdMobPlugin({ rewardAmount: 5 });
  const service = new AdMobService({
    plugin: mock.plugin,
    isNativePlatform: () => true,
  });
  const mgr = new AdManager({
    initialConfig: { ...DEFAULT_AD_CONFIG },
    adMob: service,
  });

  const updates: number[] = [];
  const unsub = mgr.subscribeDiagnostics((snap) => updates.push(snap.callbackLogs.length));

  // Diagnostic test IDs must NOT overwrite production config saved in AdManager
  await mgr.runDiagnosticInitialize({
    useGoogleTestIds: true,
    personalizedAds: false,
    testingDevices: ['HASHED_DEVICE_1'],
  });
  assert.equal(mgr.isProductionAdMobConfigured(), true);
  assert.equal(mgr.getConfig().ADMOB_BANNER_ID, PRODUCTION_ADMOB_IDS.ADMOB_BANNER_ID);

  // Banner show + native Loaded / SizeChanged / FailedToLoad callbacks
  await mgr.runDiagnosticBannerAction('show', {
    useGoogleTestIds: true,
    personalizedAds: false,
  });
  const bannerCall = mock.calls.find((c) => c.method === 'showBanner');
  assert.equal(
    (bannerCall?.args as { adId: string }).adId,
    GOOGLE_TEST_ADMOB_IDS.ADMOB_BANNER_ID
  );
  assert.equal((bannerCall?.args as { isTesting: boolean }).isTesting, true);

  mock.emit('bannerAdLoaded');
  mock.emit('bannerAdSizeChanged', { width: 360, height: 60 });
  assert.equal(mgr.getDiagnostics().formats.banner.status, 'loaded');
  assert.deepEqual(mgr.getDiagnostics().formats.banner.bannerSize, { width: 360, height: 60 });

  mock.emit('bannerAdFailedToLoad', { code: 3, message: 'No fill' });
  assert.equal(mgr.getDiagnostics().formats.banner.status, 'failed');
  assert.deepEqual(mgr.getDiagnostics().formats.banner.lastError, {
    code: 3,
    message: 'No fill',
  });

  await mgr.runDiagnosticBannerAction('hide', {
    useGoogleTestIds: true,
    personalizedAds: false,
  });
  assert.equal(mgr.getDiagnostics().formats.banner.status, 'hidden');

  // Separate Interstitial Load -> Show
  await mgr.runDiagnosticInterstitialAction('prepare', {
    useGoogleTestIds: true,
    personalizedAds: false,
  });
  mock.emit('interstitialAdLoaded', {
    adUnitId: GOOGLE_TEST_ADMOB_IDS.ADMOB_INTERSTITIAL_ID,
  });
  assert.equal(mgr.getDiagnostics().formats.interstitial.status, 'loaded');

  const preShowPrepareCount = mock.calls.filter(
    (c) => c.method === 'prepareInterstitial'
  ).length;
  await mgr.runDiagnosticInterstitialAction('show', {
    useGoogleTestIds: true,
    personalizedAds: false,
  });
  // Separate Show should NOT trigger extra auto-preload in diagnostic mode
  assert.equal(
    mock.calls.filter((c) => c.method === 'prepareInterstitial').length,
    preShowPrepareCount
  );
  assert.equal(mgr.getDiagnostics().formats.interstitial.status, 'dismissed');

  // Separate Rewarded Load -> Show
  await mgr.runDiagnosticRewardedAction('prepare', {
    useGoogleTestIds: true,
    personalizedAds: false,
  });
  mock.emit('onRewardedVideoAdLoaded', {
    adUnitId: GOOGLE_TEST_ADMOB_IDS.ADMOB_REWARDED_ID,
  });
  const rewardAction = await mgr.runDiagnosticRewardedAction('show', {
    useGoogleTestIds: true,
    personalizedAds: false,
  });
  assert.equal(rewardAction.ok, true);
  assert.deepEqual(mgr.getDiagnostics().formats.rewarded.lastReward, {
    type: 'coins',
    amount: 5,
  });

  // Report formatting & clearing
  const reportJson = JSON.parse(
    mgr.formatDiagnosticReport({ useGoogleTestIds: true, personalizedAds: false })
  ) as {
    diagnosticTargetMode: string;
    callbackLogs: Array<{ event: string; errorCode?: number }>;
  };
  assert.equal(reportJson.diagnosticTargetMode, 'google_test_ids');
  assert.ok(reportJson.callbackLogs.some((l) => l.errorCode === 3));
  assert.ok(updates.length >= 5);

  mgr.clearDiagnosticLogs();
  assert.equal(mgr.getDiagnostics().callbackLogs.length, 0);
  unsub();
  await service.dispose();
});
