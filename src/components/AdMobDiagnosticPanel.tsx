import React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  EyeOff,
  Loader2,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  Terminal,
  Trash2,
} from 'lucide-react';
import { GOOGLE_TEST_ADMOB_IDS } from '../ads/AdConfiguration';
import { adManager, AdDiagnosticTestResult } from '../ads/AdManager';
import {
  AdCallbackLogEntry,
  AdDiagnosticFormat,
  AdFormatStatus,
  AdMobDiagnostics,
} from '../ads/AdMobService';
import { GameTheme } from '../types/game';

interface AdMobDiagnosticPanelProps {
  personalizedAds: boolean;
  theme: GameTheme;
  onConfigChanged?: () => void;
  onLockPanel: () => void;
}

type LogFilter = 'all' | 'errors' | 'banner' | 'interstitial' | 'rewarded';

const STATUS_LABELS: Record<AdFormatStatus, string> = {
  idle: 'Idle',
  loading: 'Loading',
  loaded: 'Loaded',
  showing: 'Showing',
  showed: 'Showed',
  hidden: 'Hidden',
  dismissed: 'Dismissed',
  failed: 'Failed',
};

function formatClockTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

function parseDeviceIds(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const AdMobDiagnosticPanel: React.FC<AdMobDiagnosticPanelProps> = ({
  personalizedAds,
  theme,
  onConfigChanged,
  onLockPanel,
}) => {
  const [diagnostics, setDiagnostics] = React.useState<AdMobDiagnostics>(() =>
    adManager.getDiagnostics()
  );
  const [useGoogleTestIds, setUseGoogleTestIds] = React.useState(true);
  const [testDevicesInput, setTestDevicesInput] = React.useState(() =>
    adManager.getConfig().testingDevices.join(', ')
  );
  const [pendingAction, setPendingAction] = React.useState<string | null>(null);
  const [lastActionResult, setLastActionResult] =
    React.useState<AdDiagnosticTestResult | null>(null);
  const [logFilter, setLogFilter] = React.useState<LogFilter>('all');
  const [copyFeedback, setCopyFeedback] = React.useState<string | null>(null);
  const [fallbackReportText, setFallbackReportText] = React.useState<string | null>(
    null
  );

  React.useEffect(() => {
    setDiagnostics(adManager.getDiagnostics());
    return adManager.subscribeDiagnostics((next) => {
      setDiagnostics(next);
    });
  }, []);

  const parsedTestDevices = React.useMemo(
    () => parseDeviceIds(testDevicesInput),
    [testDevicesInput]
  );

  const activeCfg = adManager.getConfig();
  const targetAppId = useGoogleTestIds
    ? GOOGLE_TEST_ADMOB_IDS.ADMOB_APP_ID
    : activeCfg.ADMOB_APP_ID;
  const targetBannerId = useGoogleTestIds
    ? GOOGLE_TEST_ADMOB_IDS.ADMOB_BANNER_ID
    : activeCfg.ADMOB_BANNER_ID;
  const targetInterstitialId = useGoogleTestIds
    ? GOOGLE_TEST_ADMOB_IDS.ADMOB_INTERSTITIAL_ID
    : activeCfg.ADMOB_INTERSTITIAL_ID;
  const targetRewardedId = useGoogleTestIds
    ? GOOGLE_TEST_ADMOB_IDS.ADMOB_REWARDED_ID
    : activeCfg.ADMOB_REWARDED_ID;

  const execOptions = {
    useGoogleTestIds,
    personalizedAds,
    testingDevices: parsedTestDevices,
  };

  const runAction = async (
    actionKey: string,
    fn: () => Promise<AdDiagnosticTestResult>
  ) => {
    setPendingAction(actionKey);
    try {
      const res = await fn();
      setLastActionResult(res);
    } finally {
      setPendingAction(null);
    }
  };

  const handleApplyDevicesAndInit = async () => {
    adManager.updateConfig({ testingDevices: parsedTestDevices }, true);
    onConfigChanged?.();
    await runAction('init', () => adManager.runDiagnosticInitialize(execOptions));
  };

  const handleCopyLog = async () => {
    const report = adManager.formatDiagnosticReport({
      useGoogleTestIds,
      personalizedAds,
    });
    setFallbackReportText(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
        setCopyFeedback('Copied');
        window.setTimeout(() => setCopyFeedback(null), 2200);
        return;
      }
    } catch {
      // Fallback below
    }
    setFallbackReportText(report);
    setCopyFeedback('Ready below');
    window.setTimeout(() => setCopyFeedback(null), 2500);
  };

  const filteredLogs = React.useMemo(() => {
    return diagnostics.callbackLogs.filter((entry) => {
      if (logFilter === 'all') return true;
      if (logFilter === 'errors') return entry.level === 'error';
      return entry.format === logFilter;
    });
  }, [diagnostics.callbackLogs, logFilter]);

  const errorCount = React.useMemo(
    () => diagnostics.callbackLogs.filter((l) => l.level === 'error').length,
    [diagnostics.callbackLogs]
  );

  const renderStatusText = (format: AdDiagnosticFormat) => {
    const snap = diagnostics.formats[format];
    const label = STATUS_LABELS[snap.status];

    if (snap.status === 'failed') {
      return (
        <span className="inline-flex items-center gap-1 text-rose-300 font-semibold">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>
            {label}
            {snap.lastError?.code !== undefined ? ` (Code ${snap.lastError.code})` : ''}
          </span>
        </span>
      );
    }
    if (snap.status === 'loaded' || snap.status === 'showed') {
      return (
        <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    if (snap.status === 'loading' || snap.status === 'showing') {
      return (
        <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
          <span>{label}</span>
        </span>
      );
    }
    if (snap.status === 'hidden' || snap.status === 'dismissed') {
      return (
        <span className="inline-flex items-center gap-1 text-sky-200 font-semibold">
          <EyeOff className="w-3.5 h-3.5 shrink-0" />
          <span>{label}</span>
        </span>
      );
    }
    return <span className="text-white/60 font-medium">{label}</span>;
  };

  const renderLogRow = (entry: AdCallbackLogEntry) => {
    const toneClass =
      entry.level === 'error'
        ? 'text-rose-300'
        : entry.level === 'success'
        ? 'text-emerald-300'
        : entry.level === 'warn'
        ? 'text-amber-300'
        : 'text-sky-200';

    return (
      <div
        key={entry.id}
        className="py-2 border-b border-white/10 last:border-b-0 space-y-0.5 text-[11px]"
      >
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
          <span className="text-white/45">{formatClockTime(entry.timestamp)}</span>
          <span aria-hidden="true" className="text-white/25">
            ·
          </span>
          <span className="uppercase text-white/80 font-semibold">{entry.format}</span>
          <span aria-hidden="true" className="text-white/25">
            ·
          </span>
          <span className={toneClass}>{entry.event}</span>
          {entry.errorCode !== undefined && (
            <>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="text-rose-300 font-semibold">
                Code {entry.errorCode}
              </span>
            </>
          )}
        </div>
        <div className="text-white/90 leading-snug break-words">{entry.message}</div>
        {(entry.adUnitId || entry.details) && (
          <div className="text-[10px] font-mono tabular-nums text-white/50 break-all">
            {entry.adUnitId}
            {entry.adUnitId && entry.details ? ' · ' : ''}
            {entry.details}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      data-testid="admob-diagnostic-panel"
      className="pt-3 border-t border-white/15 space-y-4"
    >
      {/* Header & Lock */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-sm font-bold text-white">
            <Terminal className="w-4 h-4 text-sky-300 shrink-0" />
            <span>AdMob Callback Diagnostics</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/65 tabular-nums">
            <span>
              {diagnostics.isNativePlatform ? 'Android Native' : 'Web Browser Bridge'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{useGoogleTestIds ? 'Google Test IDs' : 'Active IDs'}</span>
            <span aria-hidden="true">·</span>
            <span>{personalizedAds ? 'Personalized' : 'NPA Enforced'}</span>
            <span aria-hidden="true">·</span>
            <span>{diagnostics.initialized ? 'SDK Ready' : 'SDK Uninitialized'}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onLockPanel}
          className="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Hide Debug</span>
        </button>
      </div>

      {!diagnostics.isNativePlatform && (
        <div className="p-3 rounded-xl border border-white/15 bg-black/30 text-xs text-white/75 leading-relaxed">
          Browser preview uses the Capacitor Web Bridge: button calls trace bridge
          invocations here, while real AdMob native load/show/reward callbacks emit when
          running the Android APK on physical hardware.
        </div>
      )}

      {/* Safety Target & Test Devices */}
      <div className="pt-3 border-t border-white/10 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white">Diagnostic Ad Unit Mode</span>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
            <button
              type="button"
              onClick={() => setUseGoogleTestIds(true)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                useGoogleTestIds
                  ? 'bg-emerald-500/25 text-emerald-100'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Google Test IDs
            </button>
            <button
              type="button"
              onClick={() => setUseGoogleTestIds(false)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                !useGoogleTestIds
                  ? 'bg-amber-500/25 text-amber-100'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              Active Configured IDs
            </button>
          </div>
        </div>

        {!useGoogleTestIds && (
          <div className="p-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 text-[11px] text-amber-100 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Testing active production unit IDs directly. Enter your device&apos;s
              hashed Test Device ID from Android Logcat below to avoid invalid ad
              traffic.
            </span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="admob-testing-devices"
            className="block text-xs font-semibold text-white/80"
          >
            Android Test Device IDs (comma-separated)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="admob-testing-devices"
              type="text"
              value={testDevicesInput}
              onChange={(e) => setTestDevicesInput(e.target.value)}
              placeholder="e.g. 33BE2250B43518CCDA7DE426D04EE231"
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-900 border border-white/15 text-xs font-mono text-white placeholder:text-white/35"
            />
            <button
              type="button"
              disabled={pendingAction !== null}
              onClick={() => void handleApplyDevicesAndInit()}
              className="min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: theme.accentColor,
                color: theme.accentText,
              }}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  pendingAction === 'init' ? 'animate-spin' : ''
                }`}
              />
              <span>
                {pendingAction === 'init' ? 'Initializing...' : 'Apply & Re-Init SDK'}
              </span>
            </button>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-white/50 truncate">
            Target App ID: {targetAppId}
          </div>
        </div>
      </div>

      {/* Per-Format Load & Show Diagnostic Matrix */}
      <div className="pt-3 border-t border-white/10 divide-y divide-white/10">
        {/* Banner */}
        <div className="py-3 first:pt-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>Banner</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                {renderStatusText('banner')}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-white/55 mt-0.5 break-all">
                {targetBannerId}
                {diagnostics.formats.banner.bannerSize &&
                  ` · ${diagnostics.formats.banner.bannerSize.width}×${diagnostics.formats.banner.bannerSize.height}dp`}
              </div>
              {diagnostics.formats.banner.lastError && (
                <div className="text-[11px] text-rose-300 mt-0.5">
                  {diagnostics.formats.banner.lastError.message}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={pendingAction !== null}
                onClick={() =>
                  void runAction('banner-show', () =>
                    adManager.runDiagnosticBannerAction('show', execOptions)
                  )
                }
                className="min-h-[44px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {pendingAction === 'banner-show' ? 'Loading...' : 'Show Banner'}
                </span>
              </button>
              <button
                type="button"
                disabled={pendingAction !== null}
                onClick={() =>
                  void runAction('banner-hide', () =>
                    adManager.runDiagnosticBannerAction('hide', execOptions)
                  )
                }
                className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                Hide
              </button>
              <button
                type="button"
                disabled={pendingAction !== null}
                onClick={() =>
                  void runAction('banner-remove', () =>
                    adManager.runDiagnosticBannerAction('remove', execOptions)
                  )
                }
                className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </div>
        </div>

        {/* Interstitial */}
        <div className="py-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>Interstitial</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                {renderStatusText('interstitial')}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-white/55 mt-0.5 break-all">
                {targetInterstitialId}
                {diagnostics.formats.interstitial.lastEvent &&
                  ` · ${diagnostics.formats.interstitial.lastEvent}`}
              </div>
              {diagnostics.formats.interstitial.lastError && (
                <div className="text-[11px] text-rose-300 mt-0.5">
                  {diagnostics.formats.interstitial.lastError.message}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={pendingAction !== null}
                onClick={() =>
                  void runAction('inter-load', () =>
                    adManager.runDiagnosticInterstitialAction('prepare', execOptions)
                  )
                }
                className="min-h-[44px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {pendingAction === 'inter-load' ? 'Loading...' : 'Load Interstitial'}
              </button>
              <button
                type="button"
                disabled={pendingAction !== null}
                onClick={() =>
                  void runAction('inter-show', () =>
                    adManager.runDiagnosticInterstitialAction('show', execOptions)
                  )
                }
                className="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {pendingAction === 'inter-show' ? 'Showing...' : 'Show Interstitial'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Rewarded */}
        <div className="py-3 last:pb-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-2">
                <span>Rewarded Video</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                {renderStatusText('rewarded')}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-white/55 mt-0.5 break-all">
                {targetRewardedId}
                {diagnostics.formats.rewarded.lastReward &&
                  ` · Earned ${diagnostics.formats.rewarded.lastReward.amount} ${diagnostics.formats.rewarded.lastReward.type}`}
              </div>
              {diagnostics.formats.rewarded.lastError && (
                <div className="text-[11px] text-rose-300 mt-0.5">
                  {diagnostics.formats.rewarded.lastError.message}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={pendingAction !== null}
                onClick={() =>
                  void runAction('reward-load', () =>
                    adManager.runDiagnosticRewardedAction('prepare', execOptions)
                  )
                }
                className="min-h-[44px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {pendingAction === 'reward-load' ? 'Loading...' : 'Load Rewarded'}
              </button>
              <button
                type="button"
                disabled={pendingAction !== null}
                onClick={() =>
                  void runAction('reward-show', () =>
                    adManager.runDiagnosticRewardedAction('show', execOptions)
                  )
                }
                className="min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {pendingAction === 'reward-show' ? 'Showing...' : 'Show Rewarded'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {lastActionResult && (
        <div
          className={`p-2.5 rounded-xl border text-xs ${
            lastActionResult.ok
              ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-100'
              : 'border-rose-400/35 bg-rose-500/10 text-rose-100'
          }`}
        >
          {lastActionResult.summary}
        </div>
      )}

      {/* Callback Event Stream & Export */}
      <div className="pt-3 border-t border-white/10 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-white tabular-nums">
            Live Callback Log · {diagnostics.callbackLogs.length} events
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleCopyLog()}
              className="min-h-[44px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copyFeedback ? (
                <Check className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <ClipboardCopy className="w-3.5 h-3.5" />
              )}
              <span>{copyFeedback ?? 'Copy Log'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                adManager.clearDiagnosticLogs();
                setFallbackReportText(null);
              }}
              className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
          {(
            [
              ['all', `All (${diagnostics.callbackLogs.length})`],
              ['errors', `Errors (${errorCount})`],
              ['banner', 'Banner'],
              ['interstitial', 'Interstitial'],
              ['rewarded', 'Rewarded'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLogFilter(key)}
              className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                logFilter === key
                  ? 'bg-white/20 text-white'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Monospace Log Stream */}
        <div
          data-testid="admob-callback-log"
          className="max-h-60 overflow-y-auto custom-scroll rounded-xl border border-white/10 bg-black/50 px-3 py-2"
        >
          {filteredLogs.length === 0 ? (
            <div className="py-6 text-center text-xs text-white/50">
              No callback events recorded yet. Trigger a Load, Show, or Re-Init action
              above.
            </div>
          ) : (
            filteredLogs.map(renderLogRow)
          )}
        </div>

        {fallbackReportText && (
          <div className="space-y-1">
            <div className="text-[11px] text-white/65">
              Clipboard access unavailable — select and copy report manually:
            </div>
            <textarea
              readOnly
              value={fallbackReportText}
              rows={5}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full p-2.5 rounded-xl bg-slate-950 border border-white/15 text-[11px] font-mono text-white/90"
            />
          </div>
        )}
      </div>
    </div>
  );
};
