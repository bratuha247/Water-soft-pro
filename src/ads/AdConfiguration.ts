export interface AdConfigState {
  // Google AdMob IDs
  ADMOB_APP_ID: string;
  ADMOB_BANNER_ID: string;
  ADMOB_INTERSTITIAL_ID: string;
  ADMOB_REWARDED_ID: string;
  ADMOB_APP_OPEN_ID: string;

  // Optional list of physical Android test device hashed IDs for Google AdMob SDK
  testingDevices: string[];

  // Separate Google H5 Games Ads configuration for browser runtime
  H5_AD_CLIENT: string;
  H5_AD_CHANNEL: string;

  // Activation switches
  adsEnabled: boolean;
  testMode: boolean;

  // Intelligent frequency caps
  maxInterstitialPerCompletedLevels: number;
  minInterstitialIntervalMs: number;
}

/**
 * Water Sort Pro production AdMob IDs.
 */
export const PRODUCTION_ADMOB_IDS = {
  ADMOB_APP_ID: 'ca-app-pub-9868489587964333~9104199827',
  ADMOB_BANNER_ID: 'ca-app-pub-9868489587964333/7692266999',
  ADMOB_INTERSTITIAL_ID: 'ca-app-pub-9868489587964333/8057877313',
  ADMOB_REWARDED_ID: 'ca-app-pub-9868489587964333/6243453952',
  ADMOB_APP_OPEN_ID: '',
} as const;

/**
 * Official Google Mobile Ads (Android) test IDs for optional QA testing.
 */
export const GOOGLE_TEST_ADMOB_IDS = {
  ADMOB_APP_ID: 'ca-app-pub-3940256099942544~3347511713',
  ADMOB_BANNER_ID: 'ca-app-pub-3940256099942544/6300978111',
  ADMOB_INTERSTITIAL_ID: 'ca-app-pub-3940256099942544/1033173712',
  ADMOB_REWARDED_ID: 'ca-app-pub-3940256099942544/5224354917',
  ADMOB_APP_OPEN_ID: 'ca-app-pub-3940256099942544/9257395921',
} as const;

// v2 ensures devices that cached earlier v1 Google test IDs seamlessly adopt production IDs
export const AD_CONFIG_STORAGE_KEY = 'water_sort_pro_admob_config_v2';

function readViteEnv(key: string): string | undefined {
  try {
    const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
    const val = meta?.env?.[key];
    return typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;
  } catch {
    return undefined;
  }
}

function readBoolEnv(key: string, fallback: boolean): boolean {
  const raw = readViteEnv(key);
  if (raw === undefined) return fallback;
  return raw.toLowerCase() !== 'false' && raw !== '0';
}

function readDeviceListEnv(key: string): string[] {
  const raw = readViteEnv(key);
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function createEnvAdConfig(): AdConfigState {
  return {
    ADMOB_APP_ID:
      readViteEnv('VITE_ADMOB_APP_ID') ?? PRODUCTION_ADMOB_IDS.ADMOB_APP_ID,
    ADMOB_BANNER_ID:
      readViteEnv('VITE_ADMOB_BANNER_ID') ?? PRODUCTION_ADMOB_IDS.ADMOB_BANNER_ID,
    ADMOB_INTERSTITIAL_ID:
      readViteEnv('VITE_ADMOB_INTERSTITIAL_ID') ??
      PRODUCTION_ADMOB_IDS.ADMOB_INTERSTITIAL_ID,
    ADMOB_REWARDED_ID:
      readViteEnv('VITE_ADMOB_REWARDED_ID') ?? PRODUCTION_ADMOB_IDS.ADMOB_REWARDED_ID,
    ADMOB_APP_OPEN_ID:
      readViteEnv('VITE_ADMOB_APP_OPEN_ID') ?? PRODUCTION_ADMOB_IDS.ADMOB_APP_OPEN_ID,

    testingDevices: readDeviceListEnv('VITE_ADMOB_TESTING_DEVICES'),

    H5_AD_CLIENT: readViteEnv('VITE_H5_AD_CLIENT') ?? '',
    H5_AD_CHANNEL: readViteEnv('VITE_H5_AD_CHANNEL') ?? '',

    adsEnabled: readBoolEnv('VITE_ADMOB_ENABLED', true),
    testMode: readBoolEnv('VITE_ADMOB_TEST_MODE', false),

    maxInterstitialPerCompletedLevels: 3,
    minInterstitialIntervalMs: 120_000,
  };
}

export const DEFAULT_AD_CONFIG: AdConfigState = createEnvAdConfig();

export function loadPersistedAdConfig(): AdConfigState {
  const base = createEnvAdConfig();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(AD_CONFIG_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AdConfigState>;
    return {
      ...base,
      ADMOB_APP_ID:
        typeof parsed.ADMOB_APP_ID === 'string' && parsed.ADMOB_APP_ID.trim()
          ? parsed.ADMOB_APP_ID.trim()
          : base.ADMOB_APP_ID,
      ADMOB_BANNER_ID:
        typeof parsed.ADMOB_BANNER_ID === 'string' && parsed.ADMOB_BANNER_ID.trim()
          ? parsed.ADMOB_BANNER_ID.trim()
          : base.ADMOB_BANNER_ID,
      ADMOB_INTERSTITIAL_ID:
        typeof parsed.ADMOB_INTERSTITIAL_ID === 'string' &&
        parsed.ADMOB_INTERSTITIAL_ID.trim()
          ? parsed.ADMOB_INTERSTITIAL_ID.trim()
          : base.ADMOB_INTERSTITIAL_ID,
      ADMOB_REWARDED_ID:
        typeof parsed.ADMOB_REWARDED_ID === 'string' && parsed.ADMOB_REWARDED_ID.trim()
          ? parsed.ADMOB_REWARDED_ID.trim()
          : base.ADMOB_REWARDED_ID,
      ADMOB_APP_OPEN_ID:
        typeof parsed.ADMOB_APP_OPEN_ID === 'string'
          ? parsed.ADMOB_APP_OPEN_ID.trim()
          : base.ADMOB_APP_OPEN_ID,
      testingDevices: Array.isArray(parsed.testingDevices)
        ? parsed.testingDevices.filter(
            (x): x is string => typeof x === 'string' && x.trim().length > 0
          )
        : base.testingDevices,
      adsEnabled:
        typeof parsed.adsEnabled === 'boolean' ? parsed.adsEnabled : base.adsEnabled,
      testMode:
        typeof parsed.testMode === 'boolean' ? parsed.testMode : base.testMode,
    };
  } catch {
    return base;
  }
}

export function savePersistedAdConfig(config: AdConfigState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AD_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPersistedAdConfig(): AdConfigState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(AD_CONFIG_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
  return createEnvAdConfig();
}

export function isGoogleTestAdId(id: string): boolean {
  return id.trim().startsWith('ca-app-pub-3940256099942544');
}

export function isValidAdMobAppId(id: string): boolean {
  return /^ca-app-pub-\d{16}~\d{10}$/.test(id.trim());
}

export function isValidAdMobUnitId(id: string): boolean {
  return /^ca-app-pub-\d{16}\/\d{10}$/.test(id.trim());
}

export function hasConfiguredAdMobCredentials(config: AdConfigState): boolean {
  return Boolean(
    config.adsEnabled &&
      isValidAdMobAppId(config.ADMOB_APP_ID) &&
      isValidAdMobUnitId(config.ADMOB_BANNER_ID) &&
      isValidAdMobUnitId(config.ADMOB_INTERSTITIAL_ID) &&
      isValidAdMobUnitId(config.ADMOB_REWARDED_ID)
  );
}

export function areProductionAdMobIdsConfigured(config: AdConfigState): boolean {
  return (
    hasConfiguredAdMobCredentials(config) &&
    !isGoogleTestAdId(config.ADMOB_APP_ID) &&
    !isGoogleTestAdId(config.ADMOB_BANNER_ID) &&
    !isGoogleTestAdId(config.ADMOB_INTERSTITIAL_ID) &&
    !isGoogleTestAdId(config.ADMOB_REWARDED_ID)
  );
}

export function hasConfiguredH5Credentials(config: AdConfigState): boolean {
  return Boolean(config.adsEnabled && config.H5_AD_CLIENT.trim().length > 0);
}
