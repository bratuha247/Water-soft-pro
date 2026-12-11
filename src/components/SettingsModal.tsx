import React from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, RotateCcw, ShieldCheck, Sliders, Trash2, X } from 'lucide-react';
import { LANGUAGE_NAMES } from '../data/i18n';
import {
  AdConfigState,
  areProductionAdMobIdsConfigured,
  hasConfiguredAdMobCredentials,
  isGoogleTestAdId,
  isValidAdMobAppId,
  isValidAdMobUnitId,
} from '../ads/AdConfiguration';
import { AdDiagnosticTestResult, adManager } from '../ads/AdManager';
import { AdMobDiagnosticPanel } from './AdMobDiagnosticPanel';
import { GameSettings, GameTheme, LanguageCode } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  theme: GameTheme;
  onUpdateSettings: (next: GameSettings) => void;
  onAdConfigUpdated?: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  theme,
  onUpdateSettings,
  onAdConfigUpdated,
  onResetProgress,
  onClose,
}) => {
  const [confirmReset, setConfirmReset] = React.useState(false);
  const [showAdMobPanel, setShowAdMobPanel] = React.useState(false);
  const [adConfigDraft, setAdConfigDraft] = React.useState<AdConfigState>(() =>
    adManager.getConfig()
  );
  const [adConfigMessage, setAdConfigMessage] = React.useState<string | null>(null);
  const [testResult, setTestResult] = React.useState<AdDiagnosticTestResult | null>(null);
  const [runningTest, setRunningTest] = React.useState<string | null>(null);
  const [diagnosticsUnlocked, setDiagnosticsUnlocked] = React.useState(false);
  const [unlockTapCount, setUnlockTapCount] = React.useState(0);
  const unlockTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (unlockTimerRef.current !== null) {
        window.clearTimeout(unlockTimerRef.current);
      }
    };
  }, []);

  const handleAdMobHeaderTap = () => {
    if (diagnosticsUnlocked) return;
    if (unlockTimerRef.current !== null) {
      window.clearTimeout(unlockTimerRef.current);
    }
    setUnlockTapCount((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        setDiagnosticsUnlocked(true);
        return 0;
      }
      unlockTimerRef.current = window.setTimeout(() => {
        setUnlockTapCount(0);
      }, 2200);
      return next;
    });
  };

  const toggle = (key: keyof GameSettings) => {
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  const handleSaveAdMobConfig = () => {
    adManager.updateConfig(adConfigDraft, true);
    onAdConfigUpdated?.();
    const valid = hasConfiguredAdMobCredentials(adConfigDraft);
    const prod = areProductionAdMobIdsConfigured(adConfigDraft);
    setAdConfigMessage(
      !adConfigDraft.adsEnabled
        ? 'AdMob ads disabled and saved.'
        : !valid
        ? 'Saved, but one or more AdMob IDs do not match standard AdMob format.'
        : prod
        ? 'Production AdMob IDs saved and active.'
        : 'Google Official Test AdMob IDs saved and active.'
    );
  };

  const handleResetAdMobTestIds = () => {
    const testCfg = adManager.resetToGoogleTestIds();
    setAdConfigDraft(testCfg);
    onAdConfigUpdated?.();
    setAdConfigMessage('Switched temporarily to official Google Test AdMob IDs.');
  };

  const handleRestoreProductionIds = () => {
    const prodCfg = adManager.restoreProductionIds();
    setAdConfigDraft(prodCfg);
    onAdConfigUpdated?.();
    setAdConfigMessage('Restored production Water Sort Pro AdMob IDs.');
  };

  const handleRunAdTest = async (
    placement: 'initialize' | 'banner' | 'interstitial' | 'rewarded'
  ) => {
    setRunningTest(placement);
    adManager.updateConfig(adConfigDraft, true);
    onAdConfigUpdated?.();
    const res = await adManager.runDiagnosticPlacementTest(
      placement,
      settings.personalizedAds
    );
    setTestResult(res);
    setRunningTest(null);
  };

  const runtimeEnv = adManager.getRuntimeEnvironment();
  const isProdIds = areProductionAdMobIdsConfigured(adConfigDraft);
  const isConfigured = hasConfiguredAdMobCredentials(adConfigDraft);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 text-white"
    >
      <div
        className="w-full max-w-xl max-h-[90vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl bg-slate-950/95"
        style={{
          backgroundImage: `linear-gradient(${theme.surfaceBg}, ${theme.surfaceBg})`,
          borderColor: theme.surfaceBorder,
        }}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            Settings & Privacy
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 custom-scroll space-y-5">
          {/* Audio & Haptics */}
          <section className="space-y-3">
            <h3 className="font-display font-bold text-sm text-white/80">
              Audio & Haptics
            </h3>

            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Sound Effects</span>
                <button
                  type="button"
                  onClick={() => toggle('soundEnabled')}
                  className="min-h-[36px] px-4 rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: settings.soundEnabled
                      ? theme.accentColor
                      : 'rgba(255,255,255,0.12)',
                    color: settings.soundEnabled ? theme.accentText : '#FFFFFF',
                  }}
                >
                  {settings.soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <label className="flex items-center justify-between gap-3 text-xs text-white/70">
                <span>SFX Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      soundVolume: parseFloat(e.target.value),
                    })
                  }
                  className="w-40 accent-sky-400"
                />
              </label>

              <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                <span className="text-sm font-semibold">Background Music</span>
                <button
                  type="button"
                  onClick={() => toggle('musicEnabled')}
                  className="min-h-[36px] px-4 rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: settings.musicEnabled
                      ? theme.accentColor
                      : 'rgba(255,255,255,0.12)',
                    color: settings.musicEnabled ? theme.accentText : '#FFFFFF',
                  }}
                >
                  {settings.musicEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
              <label className="flex items-center justify-between gap-3 text-xs text-white/70">
                <span>Music Volume</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      musicVolume: parseFloat(e.target.value),
                    })
                  }
                  className="w-40 accent-sky-400"
                />
              </label>

              <div className="border-t border-white/10 pt-3 flex items-center justify-between">
                <span className="text-sm font-semibold">Haptic Vibration</span>
                <button
                  type="button"
                  onClick={() => toggle('vibrationEnabled')}
                  className="min-h-[36px] px-4 rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: settings.vibrationEnabled
                      ? theme.accentColor
                      : 'rgba(255,255,255,0.12)',
                    color: settings.vibrationEnabled ? theme.accentText : '#FFFFFF',
                  }}
                >
                  {settings.vibrationEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </section>

          {/* Accessibility & Gameplay */}
          <section className="space-y-3">
            <h3 className="font-display font-bold text-sm text-white/80">
              Accessibility & Display
            </h3>
            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Colorblind Mode</div>
                  <div className="text-xs text-white/60">
                    Show distinct geometric symbols on every liquid layer
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggle('colorblindMode')}
                  className="min-h-[36px] px-4 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                  style={{
                    backgroundColor: settings.colorblindMode
                      ? theme.accentColor
                      : 'rgba(255,255,255,0.12)',
                    color: settings.colorblindMode ? theme.accentText : '#FFFFFF',
                  }}
                >
                  {settings.colorblindMode ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
                <label htmlFor="lang-select" className="text-sm font-semibold">
                  Language
                </label>
                <select
                  id="lang-select"
                  value={settings.language}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      language: e.target.value as LanguageCode,
                    })
                  }
                  className="min-h-[40px] px-3 rounded-xl bg-slate-900 border border-white/20 text-sm text-white"
                >
                  {(Object.keys(LANGUAGE_NAMES) as LanguageCode[]).map((code) => (
                    <option key={code} value={code}>
                      {LANGUAGE_NAMES[code]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">Animation Speed</span>
                <div className="flex gap-1.5">
                  {(['normal', 'fast', 'reduced'] as const).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({ ...settings, animationSpeed: spd })
                      }
                      className="min-h-[36px] px-3 rounded-xl text-xs font-semibold capitalize cursor-pointer"
                      style={{
                        backgroundColor:
                          settings.animationSpeed === spd
                            ? theme.accentColor
                            : 'rgba(255,255,255,0.1)',
                        color:
                          settings.animationSpeed === spd
                            ? theme.accentText
                            : '#FFFFFF',
                      }}
                    >
                      {spd}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Advertising Preferences, Consent & Privacy */}
          <section className="space-y-3">
            <h3 className="font-display font-bold text-sm text-white/80 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Advertising Preferences & Privacy</span>
            </h3>
            <div className="p-3.5 rounded-2xl bg-black/25 border border-white/10 space-y-3 text-xs text-white/75">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">
                    Rewarded Ad Consent
                  </div>
                  <div>Allow optional rewarded videos when requested by you</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggle('adConsentGranted')}
                  className="min-h-[36px] px-4 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                  style={{
                    backgroundColor: settings.adConsentGranted
                      ? theme.accentColor
                      : 'rgba(255,255,255,0.12)',
                    color: settings.adConsentGranted ? theme.accentText : '#FFFFFF',
                  }}
                >
                  {settings.adConsentGranted ? 'Granted' : 'Declined'}
                </button>
              </div>

              <div className="border-t border-white/10 pt-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">
                    Personalized Ads
                  </div>
                  <div>Off = Non-Personalized Ads (NPA) enforced</div>
                </div>
                <button
                  type="button"
                  onClick={() => toggle('personalizedAds')}
                  className="min-h-[36px] px-4 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                  style={{
                    backgroundColor: settings.personalizedAds
                      ? theme.accentColor
                      : 'rgba(255,255,255,0.12)',
                    color: settings.personalizedAds ? theme.accentText : '#FFFFFF',
                  }}
                >
                  {settings.personalizedAds ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="border-t border-white/10 pt-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleAdMobHeaderTap}
                    data-testid="admob-status-header"
                    className="text-left min-h-[44px] py-1 pr-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
                  >
                    <div className="font-semibold text-white">
                      Google AdMob SDK Status
                    </div>
                    <p className="text-white/65 tabular-nums mt-0.5">
                      Runtime: {runtimeEnv === 'capacitor_android' ? 'Capacitor Android Native' : 'Web Browser Bridge'} ·{' '}
                      {!adConfigDraft.adsEnabled
                        ? 'Disabled'
                        : isProdIds
                        ? 'Production IDs Active'
                        : isConfigured
                        ? 'Google Official Test IDs Active'
                        : 'Incomplete IDs'}
                    </p>
                    {!diagnosticsUnlocked && unlockTapCount >= 2 && (
                      <p className="text-[11px] text-sky-300 mt-0.5 tabular-nums">
                        Tap {5 - unlockTapCount} more{' '}
                        {5 - unlockTapCount === 1 ? 'time' : 'times'} for callback
                        diagnostics
                      </p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdMobPanel((v) => !v)}
                    aria-expanded={showAdMobPanel}
                    className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Configure &amp; Test AdMob</span>
                    {showAdMobPanel ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {showAdMobPanel && (
                  <div className="p-3 rounded-xl bg-black/35 border border-white/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={adConfigDraft.adsEnabled}
                          onChange={(e) =>
                            setAdConfigDraft((prev) => ({
                              ...prev,
                              adsEnabled: e.target.checked,
                            }))
                          }
                          className="accent-sky-400 w-4 h-4"
                        />
                        <span>Enable AdMob SDK</span>
                      </label>
                      <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={adConfigDraft.testMode}
                          onChange={(e) =>
                            setAdConfigDraft((prev) => ({
                              ...prev,
                              testMode: e.target.checked,
                            }))
                          }
                          className="accent-amber-400 w-4 h-4"
                        />
                        <span>Google Test Mode (isTesting)</span>
                      </label>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label htmlFor="admob-app-id" className="block text-[11px] font-semibold text-white/75 mb-1">
                          AdMob App ID {isGoogleTestAdId(adConfigDraft.ADMOB_APP_ID) ? '(Google Test ID)' : '(Production ID)'}
                        </label>
                        <input
                          id="admob-app-id"
                          type="text"
                          value={adConfigDraft.ADMOB_APP_ID}
                          onChange={(e) =>
                            setAdConfigDraft((prev) => ({ ...prev, ADMOB_APP_ID: e.target.value }))
                          }
                          placeholder="ca-app-pub-xxxxxxxxxxxxxxxx~yyyyyyyyyy"
                          className={`w-full px-3 py-2 rounded-lg bg-slate-900 border text-xs font-mono text-white ${
                            isValidAdMobAppId(adConfigDraft.ADMOB_APP_ID)
                              ? 'border-white/20'
                              : 'border-rose-400/70'
                          }`}
                        />
                      </div>

                      <div>
                        <label htmlFor="admob-banner-id" className="block text-[11px] font-semibold text-white/75 mb-1">
                          Banner Ad Unit ID {isGoogleTestAdId(adConfigDraft.ADMOB_BANNER_ID) ? '(Google Test ID)' : '(Production ID)'}
                        </label>
                        <input
                          id="admob-banner-id"
                          type="text"
                          value={adConfigDraft.ADMOB_BANNER_ID}
                          onChange={(e) =>
                            setAdConfigDraft((prev) => ({ ...prev, ADMOB_BANNER_ID: e.target.value }))
                          }
                          placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                          className={`w-full px-3 py-2 rounded-lg bg-slate-900 border text-xs font-mono text-white ${
                            isValidAdMobUnitId(adConfigDraft.ADMOB_BANNER_ID)
                              ? 'border-white/20'
                              : 'border-rose-400/70'
                          }`}
                        />
                      </div>

                      <div>
                        <label htmlFor="admob-interstitial-id" className="block text-[11px] font-semibold text-white/75 mb-1">
                          Interstitial Ad Unit ID {isGoogleTestAdId(adConfigDraft.ADMOB_INTERSTITIAL_ID) ? '(Google Test ID)' : '(Production ID)'}
                        </label>
                        <input
                          id="admob-interstitial-id"
                          type="text"
                          value={adConfigDraft.ADMOB_INTERSTITIAL_ID}
                          onChange={(e) =>
                            setAdConfigDraft((prev) => ({
                              ...prev,
                              ADMOB_INTERSTITIAL_ID: e.target.value,
                            }))
                          }
                          placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                          className={`w-full px-3 py-2 rounded-lg bg-slate-900 border text-xs font-mono text-white ${
                            isValidAdMobUnitId(adConfigDraft.ADMOB_INTERSTITIAL_ID)
                              ? 'border-white/20'
                              : 'border-rose-400/70'
                          }`}
                        />
                      </div>

                      <div>
                        <label htmlFor="admob-rewarded-id" className="block text-[11px] font-semibold text-white/75 mb-1">
                          Rewarded Video Ad Unit ID {isGoogleTestAdId(adConfigDraft.ADMOB_REWARDED_ID) ? '(Google Test ID)' : '(Production ID)'}
                        </label>
                        <input
                          id="admob-rewarded-id"
                          type="text"
                          value={adConfigDraft.ADMOB_REWARDED_ID}
                          onChange={(e) =>
                            setAdConfigDraft((prev) => ({
                              ...prev,
                              ADMOB_REWARDED_ID: e.target.value,
                            }))
                          }
                          placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                          className={`w-full px-3 py-2 rounded-lg bg-slate-900 border text-xs font-mono text-white ${
                            isValidAdMobUnitId(adConfigDraft.ADMOB_REWARDED_ID)
                              ? 'border-white/20'
                              : 'border-rose-400/70'
                          }`}
                        />
                      </div>

                      <div>
                        <label htmlFor="admob-app-open-id" className="block text-[11px] font-semibold text-white/75 mb-1">
                          App Open Ad Unit ID (Optional)
                        </label>
                        <input
                          id="admob-app-open-id"
                          type="text"
                          value={adConfigDraft.ADMOB_APP_OPEN_ID}
                          onChange={(e) =>
                            setAdConfigDraft((prev) => ({
                              ...prev,
                              ADMOB_APP_OPEN_ID: e.target.value,
                            }))
                          }
                          placeholder="ca-app-pub-xxxxxxxxxxxxxxxx/yyyyyyyyyy"
                          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-white/20 text-xs font-mono text-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleSaveAdMobConfig}
                        className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold cursor-pointer"
                        style={{
                          backgroundColor: theme.accentColor,
                          color: theme.accentText,
                        }}
                      >
                        Save AdMob IDs
                      </button>
                      <button
                        type="button"
                        onClick={handleRestoreProductionIds}
                        className="min-h-[38px] px-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Restore Production IDs</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleResetAdMobTestIds}
                        className="min-h-[38px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Use Google Test IDs</span>
                      </button>
                    </div>

                    {adConfigMessage && (
                      <p className="text-[11px] text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{adConfigMessage}</span>
                      </p>
                    )}

                    <div className="border-t border-white/10 pt-2.5 space-y-2">
                      <div className="text-[11px] font-semibold text-white/80">
                        AdMob SDK Placement Test Suite
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                        {(
                          [
                            ['initialize', 'Test SDK Init'],
                            ['banner', 'Test Banner'],
                            ['interstitial', 'Test Interstitial'],
                            ['rewarded', 'Test Rewarded'],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            disabled={runningTest !== null}
                            onClick={() => void handleRunAdTest(key)}
                            className="min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {runningTest === key ? 'Testing...' : label}
                          </button>
                        ))}
                      </div>
                      {testResult && (
                        <div
                          className={`p-2.5 rounded-lg border text-[11px] ${
                            testResult.ok
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                              : 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                          }`}
                        >
                          {testResult.summary}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {diagnosticsUnlocked && (
                  <AdMobDiagnosticPanel
                    personalizedAds={settings.personalizedAds}
                    theme={theme}
                    onConfigChanged={() => {
                      setAdConfigDraft(adManager.getConfig());
                      onAdConfigUpdated?.();
                    }}
                    onLockPanel={() => {
                      setDiagnosticsUnlocked(false);
                      setUnlockTapCount(0);
                    }}
                  />
                )}

                <p className="text-white/60">
                  All mission progress, themes, currencies, and statistics are saved
                  locally on your device for offline gameplay. Ads never appear during
                  active puzzle solving and are limited to at most 1 interstitial per 3
                  completed levels and 120 seconds.
                </p>
              </div>
            </div>
          </section>

          {/* Reset Progress */}
          <section className="pt-1">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[46px] rounded-2xl border border-rose-500/40 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Reset All Game Progress</span>
              </button>
            ) : (
              <div className="p-4 rounded-2xl border border-rose-500/50 bg-rose-950/60 space-y-3 text-center">
                <p className="text-sm font-semibold text-rose-100">
                  Erase all missions, currencies, skins, and stats permanently?
                </p>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[42px] rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
