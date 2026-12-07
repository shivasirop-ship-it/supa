import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Palette,
  Radio,
  RefreshCw,
  Rocket,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { MainTab, RemoteOtaConfig, SystemConfig } from '../types';
import { CLUB_THEMES, ClubThemeId, useClubTheme } from '../utils/clubTheme';

interface AdminLiveUpdatesPanelProps {
  systemConfig: SystemConfig;
  onSaveSystemConfig: (next: SystemConfig) => void;
  onToast: (msg: string) => void;
}

const DEFAULT_OTA: RemoteOtaConfig = {
  versionTag: 'v2.5',
  releaseHeadline: 'DQR Live Studio Connected',
  releaseMessage: 'New themes, live features, and leaderboard updates sync automatically without reloading files.',
  releaseBadge: 'LIVE OTA',
  bannerTone: 'accent',
  showBanner: false,
  pushNonce: 0,
  defaultClubThemeId: null,
  forceThemeOverride: false,
  customCss: '',
  hiddenTabs: [],
};

const CONTROLLABLE_TABS: { id: MainTab; label: string }[] = [
  { id: 'hall-of-fame', label: 'Hall of Fame' },
  { id: 'ascension', label: 'Ascension' },
  { id: 'territories', label: 'Territories' },
  { id: 'newspaper', label: 'Newspaper' },
  { id: 'system', label: 'System' },
  { id: 'extra-enjoy', label: 'Community' },
  { id: 'live-quiz', label: 'Live Arena' },
  { id: 'connect', label: 'DQR CONNECT' },
];

const THEME_IDS: ClubThemeId[] = [
  'obsidian',
  'parchment',
  'emerald',
  'sovereign',
  'strategist',
  'atelier',
  'apple',
  'chesscom',
];

export function AdminLiveUpdatesPanel({
  systemConfig,
  onSaveSystemConfig,
  onToast,
}: AdminLiveUpdatesPanelProps) {
  const { theme } = useClubTheme();
  const [draft, setDraft] = useState<RemoteOtaConfig>(() => ({
    ...DEFAULT_OTA,
    ...(systemConfig.remoteOta || {}),
  }));

  useEffect(() => {
    setDraft({
      ...DEFAULT_OTA,
      ...(systemConfig.remoteOta || {}),
    });
  }, [systemConfig.remoteOta]);

  const buildId =
    typeof __DQR_BUILD_ID__ !== 'undefined' ? __DQR_BUILD_ID__ : 'dev-local';
  const builtAt =
    typeof __DQR_BUILT_AT__ !== 'undefined' ? __DQR_BUILT_AT__ : '';

  const toggleHiddenTab = (tabId: MainTab) => {
    const current = draft.hiddenTabs || [];
    const next = current.includes(tabId)
      ? current.filter((t) => t !== tabId)
      : [...current, tabId];
    setDraft((prev) => ({ ...prev, hiddenTabs: next }));
  };

  const handleSaveDraftOnly = () => {
    onSaveSystemConfig({
      ...systemConfig,
      remoteOta: {
        ...draft,
      },
    });
    onToast('Live OTA settings saved silently to Supabase.');
  };

  const handlePushLiveUpdate = () => {
    const nextNonce = (systemConfig.remoteOta?.pushNonce || draft.pushNonce || 0) + 1;
    const nextOta: RemoteOtaConfig = {
      ...draft,
      pushNonce: nextNonce,
      pushedAt: Date.now(),
    };
    setDraft(nextOta);
    onSaveSystemConfig({
      ...systemConfig,
      remoteOta: nextOta,
    });
    onToast(
      `Live OTA Update #${nextNonce} pushed to all open browsers & installed PWAs.`
    );
  };

  const handleClearBannerAndCss = () => {
    const nextOta: RemoteOtaConfig = {
      ...draft,
      showBanner: false,
      customCss: '',
      hiddenTabs: [],
      forceThemeOverride: false,
    };
    setDraft(nextOta);
    onSaveSystemConfig({
      ...systemConfig,
      remoteOta: nextOta,
    });
    onToast('Cleared live OTA banner, CSS overrides, and tab hides.');
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Top Status & Quick Push Card */}
      <div className={`rounded-2xl border p-6 ${theme.panelClass}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className={`inline-flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] uppercase ${theme.accentTextClass}`}>
              <Radio className="h-3.5 w-3.5" />
              <span>Zero-Deploy Cloud OTA Sync</span>
            </p>
            <h2 className={`mt-1.5 font-display text-2xl font-bold ${theme.headingClass}`}>
              Live Auto-Updates (No File Redeploy Needed)
            </h2>
            <p className={`mt-1.5 text-xs leading-relaxed sm:text-sm ${theme.mutedTextClass}`}>
              Push banners, default club themes, live tab visibility controls, and
              custom CSS hotfixes straight over Supabase Realtime to every active
              member browser and installed PWA immediately—without uploading or
              redeploying files.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSaveDraftOnly}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all hover:-translate-y-px cursor-pointer ${theme.secondaryCtaClass}`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Save Quietly</span>
            </button>
            <button
              type="button"
              onClick={handlePushLiveUpdate}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow transition-all hover:-translate-y-px cursor-pointer ${theme.loginBtnClass}`}
            >
              <Rocket className="h-3.5 w-3.5" />
              <span>Push Live Update to All Devices</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className={`rounded-xl border p-3.5 ${theme.panelAltClass}`}>
            <p className={`font-mono text-[10px] uppercase tracking-wider ${theme.mutedTextClass}`}>
              Active Bundle Stamp
            </p>
            <p className={`mt-1 truncate font-mono text-xs font-bold ${theme.headingClass}`}>
              {buildId}
            </p>
            {builtAt && (
              <p className={`mt-0.5 truncate text-[11px] ${theme.mutedTextClass}`}>
                Built: {new Date(builtAt).toLocaleString()}
              </p>
            )}
          </div>
          <div className={`rounded-xl border p-3.5 ${theme.panelAltClass}`}>
            <p className={`font-mono text-[10px] uppercase tracking-wider ${theme.mutedTextClass}`}>
              Last Cloud OTA Push
            </p>
            <p className={`mt-1 font-mono text-xs font-bold ${theme.accentTextClass}`}>
              Push #{systemConfig.remoteOta?.pushNonce || 0} ·{' '}
              {draft.versionTag || 'v2.5'}
            </p>
            <p className={`mt-0.5 text-[11px] ${theme.mutedTextClass}`}>
              {systemConfig.remoteOta?.pushedAt
                ? new Date(systemConfig.remoteOta.pushedAt).toLocaleString()
                : 'No OTA push broadcast yet'}
            </p>
          </div>
          <div className={`rounded-xl border p-3.5 ${theme.panelAltClass}`}>
            <p className={`font-mono text-[10px] uppercase tracking-wider ${theme.mutedTextClass}`}>
              PWA &amp; Build Auto-Refresh
            </p>
            <p className={`mt-1 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-400`}>
              <RefreshCw className="h-3 w-3" />
              <span>Auto-Apply Active (60s + Focus)</span>
            </p>
            <p className={`mt-0.5 text-[11px] ${theme.mutedTextClass}`}>
              Checks SW &amp; /version.json automatically
            </p>
          </div>
        </div>
      </div>

      {/* Main Editor Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Live Broadcast & Release Banner */}
        <div className={`rounded-2xl border p-6 lg:col-span-6 ${theme.panelClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className={`inline-flex items-center gap-2 font-display text-lg font-bold ${theme.headingClass}`}>
              <Sparkles className={`h-4 w-4 ${theme.accentTextClass}`} />
              <span>1. Live Release Banner &amp; Toast</span>
            </h3>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={draft.showBanner}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, showBanner: e.target.checked }))
                }
                className="h-4 w-4 rounded"
              />
              <span>Show Top Banner</span>
            </label>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${theme.mutedTextClass}`}>
                Version Tag
              </label>
              <input
                type="text"
                value={draft.versionTag}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, versionTag: e.target.value }))
                }
                placeholder="e.g. v2.5"
                className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${theme.mutedTextClass}`}>
                Badge Label
              </label>
              <input
                type="text"
                value={draft.releaseBadge || ''}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, releaseBadge: e.target.value }))
                }
                placeholder="LIVE UPDATE"
                className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
              />
            </div>
            <div>
              <label className={`mb-1 block text-[11px] font-semibold ${theme.mutedTextClass}`}>
                Banner Tone
              </label>
              <select
                value={draft.bannerTone || 'accent'}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    bannerTone: e.target.value as RemoteOtaConfig['bannerTone'],
                  }))
                }
                className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
              >
                <option value="accent">Club Theme Accent</option>
                <option value="emerald">Emerald Live</option>
                <option value="amber">Gold Notice</option>
                <option value="rose">Urgent Crimson</option>
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className={`mb-1 block text-[11px] font-semibold ${theme.mutedTextClass}`}>
              Headline
            </label>
            <input
              type="text"
              value={draft.releaseHeadline}
              onChange={(e) =>
                setDraft((p) => ({ ...p, releaseHeadline: e.target.value }))
              }
              placeholder="e.g. Weekly Quiz Finals & New Themes Live"
              className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
            />
          </div>

          <div className="mt-3">
            <label className={`mb-1 block text-[11px] font-semibold ${theme.mutedTextClass}`}>
              Details Message
            </label>
            <textarea
              rows={3}
              value={draft.releaseMessage}
              onChange={(e) =>
                setDraft((p) => ({ ...p, releaseMessage: e.target.value }))
              }
              placeholder="Short description shown in the live announcement bar..."
              className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
            />
          </div>
        </div>

        {/* Right: Remote Theme Push & Live Tab Controls */}
        <div className={`rounded-2xl border p-6 lg:col-span-6 ${theme.panelClass}`}>
          <h3 className={`inline-flex items-center gap-2 font-display text-lg font-bold ${theme.headingClass}`}>
            <Palette className={`h-4 w-4 ${theme.accentTextClass}`} />
            <span>2. Theme Push &amp; Tab Controls</span>
          </h3>

          <div className="mt-4">
            <label className={`mb-1 block text-[11px] font-semibold ${theme.mutedTextClass}`}>
              Remote Default Club Theme
            </label>
            <select
              value={draft.defaultClubThemeId || ''}
              onChange={(e) =>
                setDraft((p) => ({
                  ...p,
                  defaultClubThemeId: (e.target.value || null) as ClubThemeId | null,
                }))
              }
              className={`w-full rounded-xl border px-3 py-2 text-xs ${theme.inputClass}`}
            >
              <option value="">Keep Each Member&apos;s Own Choice</option>
              {THEME_IDS.map((tid) => (
                <option key={tid} value={tid}>
                  {CLUB_THEMES[tid].name} — {CLUB_THEMES[tid].tagline}
                </option>
              ))}
            </select>
            <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={Boolean(draft.forceThemeOverride)}
                disabled={!draft.defaultClubThemeId}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    forceThemeOverride: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded"
              />
              <span className={draft.defaultClubThemeId ? '' : 'opacity-50'}>
                Switch all connected devices to this theme on next Push Live Update
              </span>
            </label>
          </div>

          <div className="mt-5">
            <p className={`mb-2 text-[11px] font-semibold ${theme.mutedTextClass}`}>
              Live Tab Visibility (Toggle without redeploying)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CONTROLLABLE_TABS.map((t) => {
                const isHidden = (draft.hiddenTabs || []).includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleHiddenTab(t.id)}
                    className={`inline-flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition-all cursor-pointer ${
                      isHidden
                        ? 'border-rose-500/40 bg-rose-500/10 text-rose-400 line-through'
                        : theme.panelAltClass
                    }`}
                  >
                    <span className="truncate">{t.label}</span>
                    {isHidden ? (
                      <EyeOff className="h-3 w-3 shrink-0" />
                    ) : (
                      <Eye className="h-3 w-3 shrink-0 opacity-70" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Live CSS Hotfix Injector */}
      <div className={`rounded-2xl border p-6 ${theme.panelClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className={`inline-flex items-center gap-2 font-display text-lg font-bold ${theme.headingClass}`}>
              <Wand2 className={`h-4 w-4 ${theme.accentTextClass}`} />
              <span>3. Live CSS Hotfix (Instant Visual Tweaks)</span>
            </h3>
            <p className={`mt-1 text-xs ${theme.mutedTextClass}`}>
              Optional CSS injected live into every device—useful for quick font,
              spacing, or color tweaks without rebuilding or deploying files.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearBannerAndCss}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${theme.secondaryCtaClass}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Overrides</span>
          </button>
        </div>
        <textarea
          rows={4}
          value={draft.customCss || ''}
          onChange={(e) =>
            setDraft((p) => ({ ...p, customCss: e.target.value }))
          }
          spellCheck={false}
          placeholder={`/* Example: customize heading letter spacing or hide a section live */\nheader { backdrop-filter: blur(18px); }`}
          className={`mt-3 w-full rounded-xl border px-3.5 py-2.5 font-mono text-xs ${theme.inputClass}`}
        />
      </div>
    </div>
  );
}
