import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Check,
  Cone,
  Download,
  FileJson,
  Filter,
  Image as ImageIcon,
  Link2,
  Map,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ALL_PRESET_ORDER,
  BEAUTY_PRESET_ORDER,
  PORTRAIT_PRESET_ORDER,
  STUDIO_PRESETS,
} from '../../data/presets';
import { useStudioStore } from '../../store/useStudioStore';
import type { PresetId, PresetKitEvaluation } from '../../types/studio';
import { exportSetupCardPng, exportSetupJson } from '../../utils/exportSetupCard';
import {
  countOwnedGearPieces,
  evaluatePresetForKit,
  isFullKit,
} from '../../utils/kitMatcher';
import { copyShareableSetupLink } from '../../utils/shareableUrl';

interface KitCheckboxRowProps {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  testId: string;
  hint?: string;
  compact?: boolean;
}

const KitCheckboxRow: React.FC<KitCheckboxRowProps> = ({
  label,
  checked,
  disabled = false,
  onChange,
  testId,
  hint,
  compact = false,
}) => (
  <label
    className={`flex select-none items-center gap-2 rounded-md border transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-amber-400 ${
      compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-[11.5px]'
    } ${
      disabled
        ? 'cursor-not-allowed border-studio-border/40 bg-studio-bg/35 text-zinc-600'
        : checked
          ? 'cursor-pointer border-studio-accent/45 bg-studio-accent/10 text-zinc-100 hover:border-studio-accent/70'
          : 'cursor-pointer border-studio-border/80 bg-studio-bg/75 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
    }`}
  >
    <input
      type="checkbox"
      checked={checked}
      disabled={disabled}
      data-testid={testId}
      onChange={(e) => onChange(e.target.checked)}
      className="sr-only"
    />
    <span
      className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded border transition ${
        disabled
          ? 'border-zinc-700 bg-zinc-900/50 text-transparent'
          : checked
            ? 'border-studio-accent bg-studio-accent text-zinc-950'
            : 'border-zinc-600 bg-studio-panel text-transparent'
      }`}
    >
      <Check className="h-2.5 w-2.5 stroke-[3]" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block font-medium leading-tight">{label}</span>
      {hint && <span className="block text-[9.5px] text-studio-muted">{hint}</span>}
    </span>
  </label>
);

export const PresetBar: React.FC = () => {
  const activePreset = useStudioStore((s) => s.activePreset);
  const applyPreset = useStudioStore((s) => s.applyPreset);
  const resetPreset = useStudioStore((s) => s.resetPreset);
  const showLightCones = useStudioStore((s) => s.showLightCones);
  const setShowLightCones = useStudioStore((s) => s.setShowLightCones);
  const showFloorplan = useStudioStore((s) => s.showFloorplan);
  const setShowFloorplan = useStudioStore((s) => s.setShowFloorplan);
  const sidebarOpen = useStudioStore((s) => s.sidebarOpen);
  const setSidebarOpen = useStudioStore((s) => s.setSidebarOpen);
  const getSnapshot = useStudioStore((s) => s.getSnapshot);

  const availableKit = useStudioStore((s) => s.availableKit);
  const customSubject = useStudioStore((s) => s.customSubject);
  const updateAvailableKit = useStudioStore((s) => s.updateAvailableKit);
  const resetAvailableKit = useStudioStore((s) => s.resetAvailableKit);
  const myKitOnlyFilter = useStudioStore((s) => s.myKitOnlyFilter);
  const setMyKitOnlyFilter = useStudioStore((s) => s.setMyKitOnlyFilter);
  const myKitDrawerOpen = useStudioStore((s) => s.myKitDrawerOpen);
  const setMyKitDrawerOpen = useStudioStore((s) => s.setMyKitDrawerOpen);

  const [exportOpen, setExportOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [shareGlbNotice, setShareGlbNotice] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const kitMenuRef = useRef<HTMLDivElement>(null);
  const shareTimerRef = useRef<number | null>(null);
  const glbNoticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
      if (glbNoticeTimerRef.current) window.clearTimeout(glbNoticeTimerRef.current);
    };
  }, []);

  const handleShareLink = async () => {
    await copyShareableSetupLink(activePreset, getSnapshot());
    setShareCopied(true);
    if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(() => setShareCopied(false), 2400);

    if (customSubject.url) {
      setShareGlbNotice(true);
      if (glbNoticeTimerRef.current) window.clearTimeout(glbNoticeTimerRef.current);
      glbNoticeTimerRef.current = window.setTimeout(() => setShareGlbNotice(false), 4500);
    } else {
      setShareGlbNotice(false);
    }
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (exportMenuRef.current && !exportMenuRef.current.contains(target)) {
        setExportOpen(false);
      }
      if (kitMenuRef.current && !kitMenuRef.current.contains(target)) {
        setMyKitDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [setMyKitDrawerOpen]);

  const evaluations = useMemo(() => {
    const map = {} as Record<PresetId, PresetKitEvaluation>;
    for (const id of ALL_PRESET_ORDER) {
      map[id] = evaluatePresetForKit(id, availableKit);
    }
    return map;
  }, [availableKit]);

  const kitSummaryCounts = useMemo(() => {
    let ready = 0;
    let adapted = 0;
    let missingKey = 0;
    for (const id of ALL_PRESET_ORDER) {
      const st = evaluations[id].status;
      if (st === 'ready') ready += 1;
      else if (st === 'adapted') adapted += 1;
      else missingKey += 1;
    }
    return { ready, adapted, missingKey };
  }, [evaluations]);

  const ownedCounts = useMemo(() => countOwnedGearPieces(availableKit), [availableKit]);
  const fullKit = useMemo(() => isFullKit(availableKit), [availableKit]);

  const visibleBeautyPresets = useMemo(
    () =>
      BEAUTY_PRESET_ORDER.filter(
        (id) => !myKitOnlyFilter || evaluations[id].status !== 'missing-key'
      ),
    [myKitOnlyFilter, evaluations]
  );

  const visiblePortraitPresets = useMemo(
    () =>
      PORTRAIT_PRESET_ORDER.filter(
        (id) => !myKitOnlyFilter || evaluations[id].status !== 'missing-key'
      ),
    [myKitOnlyFilter, evaluations]
  );

  const renderPresetButton = (id: PresetId) => {
    const p = STUDIO_PRESETS[id];
    const evalInfo = evaluations[id];
    const isActive = activePreset === id;

    const statusDotClass =
      evalInfo.status === 'ready'
        ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]'
        : evalInfo.status === 'adapted'
          ? 'bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.6)]'
          : 'bg-rose-400/80';

    const statusTooltip =
      evalInfo.status === 'ready'
        ? `Ready with your kit — ${p.name}: ${p.description}`
        : evalInfo.status === 'adapted'
          ? `Adapted (Missing: ${evalInfo.missingItems.join(', ')}) — ${evalInfo.adaptationNotes.join(' ')}`
          : `Needs Gear (Missing: ${evalInfo.missingItems.join(', ')}) — ${evalInfo.adaptationNotes.join(' ')}`;

    const isDimmed = evalInfo.status === 'missing-key' && !isActive;

    return (
      <button
        key={id}
        type="button"
        onClick={() => applyPreset(id)}
        data-testid={`preset-${id}`}
        data-kit-status={evalInfo.status}
        title={statusTooltip}
        className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition ${
          isActive
            ? evalInfo.status === 'missing-key'
              ? 'border-rose-400/60 bg-rose-500/15 text-rose-100'
              : 'border-studio-accent/70 bg-studio-accent/20 text-amber-100 shadow-[0_0_12px_rgba(228,179,99,0.16)]'
            : isDimmed
              ? 'border-transparent bg-transparent text-zinc-500 opacity-55 hover:border-rose-500/35 hover:bg-studio-surface/50 hover:text-zinc-300 hover:opacity-90'
              : 'border-transparent bg-transparent text-zinc-300 hover:border-studio-border hover:bg-studio-surface hover:text-zinc-100'
        }`}
      >
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDotClass}`} />
        <span>{p.shortName}</span>
        {evalInfo.status === 'adapted' && (
          <span className="rounded bg-amber-500/20 px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-amber-300">
            Adapted
          </span>
        )}
        {evalInfo.status === 'missing-key' && (
          <span className="rounded bg-rose-500/20 px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-rose-300">
            Needs Gear
          </span>
        )}
        {evalInfo.status === 'ready' && !fullKit && (
          <span className="rounded bg-emerald-500/15 px-1 py-px text-[9px] font-semibold uppercase tracking-wide text-emerald-300">
            Ready
          </span>
        )}
      </button>
    );
  };

  return (
    <header className="flex shrink-0 flex-col border-b border-studio-border bg-studio-panel">
      {/* Row 1: Brand Title + Right Utility Actions (keeps My Kit & Export drawers anchored cleanly on the right) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5">
        {/* Brand Title */}
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-studio-accent/40 bg-gradient-to-br from-amber-500/20 to-amber-900/10 text-studio-accent">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="leading-tight">
            <h1 className="text-xs font-semibold tracking-tight text-zinc-100 sm:text-sm">
              LumiStudio 3D
            </h1>
            <p className="text-[10px] text-studio-muted">
              Portrait &amp; Beauty Lighting Simulator
            </p>
          </div>
        </div>

        {/* Right Utility Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
        {/* My Kit Inventory Drawer Button */}
        <div className="relative" ref={kitMenuRef}>
          <button
            type="button"
            onClick={() => setMyKitDrawerOpen(!myKitDrawerOpen)}
            data-testid="my-kit-btn"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition ${
              myKitDrawerOpen || !fullKit
                ? 'border-studio-accent/65 bg-studio-accent/18 text-amber-100'
                : 'border-studio-border bg-studio-bg text-zinc-200 hover:border-zinc-500 hover:bg-studio-surface'
            }`}
            title="Select the lights, modifiers, and backdrops you own to auto-adapt presets"
          >
            <Briefcase className="h-3.5 w-3.5 text-studio-accent" />
            <span>
              My Kit · {ownedCounts.totalPieces}/{ownedCounts.maxPieces}
            </span>
            {!fullKit && (
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
            )}
          </button>

          {myKitDrawerOpen && (
            <div
              data-testid="my-kit-drawer"
              className="studio-scroll absolute right-0 top-full z-50 mt-1.5 max-h-[82vh] w-[372px] max-w-[92vw] overflow-y-auto rounded-xl border border-studio-border bg-[#11151d] p-3.5 shadow-2xl space-y-3"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between gap-2 border-b border-studio-border/80 pb-2.5">
                <div>
                  <h2 className="text-xs font-semibold text-zinc-100">My Studio Kit</h2>
                  <p className="mt-0.5 text-[10px] text-studio-muted">
                    Check the gear you own to filter &amp; auto-adapt setups
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="reset-kit-btn"
                  onClick={resetAvailableKit}
                  disabled={fullKit}
                  className={`flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                    fullKit
                      ? 'cursor-default border-studio-border/50 bg-studio-bg/40 text-zinc-500'
                      : 'border-studio-border bg-studio-bg text-zinc-200 hover:border-studio-accent/60 hover:text-amber-100'
                  }`}
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset to Full Kit</span>
                </button>
              </div>

              {/* Live Compatibility Summary Pills */}
              <div className="flex items-center gap-1.5 text-[10px] font-medium">
                <span className="flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {kitSummaryCounts.ready} Ready
                </span>
                <span className="flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  {kitSummaryCounts.adapted} Adapted
                </span>
                <span className="flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-rose-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                  {kitSummaryCounts.missingKey} Needs Gear
                </span>
              </div>

              {/* Lights & Modifiers */}
              <div className="space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Lights &amp; Modifiers
                </div>

                {/* Key Strobe + Umbrella & Surfaces */}
                <div className="space-y-1.5">
                  <KitCheckboxRow
                    label="Key Strobe + Umbrella"
                    hint="Primary beauty & portrait light"
                    checked={availableKit.strobeUmbrella}
                    testId="kit-strobe-umbrella"
                    onChange={(checked) =>
                      updateAvailableKit((kit) => ({ ...kit, strobeUmbrella: checked }))
                    }
                  />
                  <div className="grid grid-cols-3 gap-1 pl-3">
                    <KitCheckboxRow
                      compact
                      label="Shoot-Thru"
                      checked={availableKit.umbrellaSurfaces.shootThrough}
                      disabled={!availableKit.strobeUmbrella}
                      testId="kit-umbrella-shootThrough"
                      onChange={(checked) =>
                        updateAvailableKit((kit) => ({
                          ...kit,
                          umbrellaSurfaces: { ...kit.umbrellaSurfaces, shootThrough: checked },
                        }))
                      }
                    />
                    <KitCheckboxRow
                      compact
                      label="White"
                      checked={availableKit.umbrellaSurfaces.whiteBounce}
                      disabled={!availableKit.strobeUmbrella}
                      testId="kit-umbrella-whiteBounce"
                      onChange={(checked) =>
                        updateAvailableKit((kit) => ({
                          ...kit,
                          umbrellaSurfaces: { ...kit.umbrellaSurfaces, whiteBounce: checked },
                        }))
                      }
                    />
                    <KitCheckboxRow
                      compact
                      label="Silver"
                      checked={availableKit.umbrellaSurfaces.silverBounce}
                      disabled={!availableKit.strobeUmbrella}
                      testId="kit-umbrella-silverBounce"
                      onChange={(checked) =>
                        updateAvailableKit((kit) => ({
                          ...kit,
                          umbrellaSurfaces: { ...kit.umbrellaSurfaces, silverBounce: checked },
                        }))
                      }
                    />
                  </div>
                </div>

                {/* Additional Key Light Modifiers & Natural Window Light */}
                <div className="grid grid-cols-2 gap-1.5">
                  <KitCheckboxRow
                    compact
                    label="Beauty Dish"
                    hint='22" parabolic + deflector'
                    checked={availableKit.beautyDish}
                    testId="kit-beauty-dish"
                    onChange={(checked) =>
                      updateAvailableKit((kit) => ({ ...kit, beautyDish: checked }))
                    }
                  />
                  <KitCheckboxRow
                    compact
                    label="Octabox"
                    hint='40" recessed softbox'
                    checked={availableKit.octabox}
                    testId="kit-octabox"
                    onChange={(checked) =>
                      updateAvailableKit((kit) => ({ ...kit, octabox: checked }))
                    }
                  />
                </div>

                <KitCheckboxRow
                  label="Window Natural Light"
                  hint="Zero-strobe 5600K vertical daylight window"
                  checked={availableKit.windowLight}
                  testId="kit-window-light"
                  onChange={(checked) =>
                    updateAvailableKit((kit) => ({ ...kit, windowLight: checked }))
                  }
                />

                {/* Speedlight */}
                <KitCheckboxRow
                  label="Speedlight (Accent / Backdrop)"
                  hint="Hair/lash rim & High-Key white sweep blowout"
                  checked={availableKit.speedlight}
                  testId="kit-speedlight"
                  onChange={(checked) =>
                    updateAvailableKit((kit) => ({ ...kit, speedlight: checked }))
                  }
                />

                {/* Reflector & Surfaces */}
                <div className="space-y-1.5">
                  <KitCheckboxRow
                    label="Bounce Reflector"
                    hint="Clamshell under-chin & shadow fill"
                    checked={availableKit.reflector}
                    testId="kit-reflector"
                    onChange={(checked) =>
                      updateAvailableKit((kit) => ({ ...kit, reflector: checked }))
                    }
                  />
                  <div className="grid grid-cols-3 gap-1 pl-3">
                    <KitCheckboxRow
                      compact
                      label="White"
                      checked={availableKit.reflectorSurfaces.white}
                      disabled={!availableKit.reflector}
                      testId="kit-reflector-white"
                      onChange={(checked) =>
                        updateAvailableKit((kit) => ({
                          ...kit,
                          reflectorSurfaces: { ...kit.reflectorSurfaces, white: checked },
                        }))
                      }
                    />
                    <KitCheckboxRow
                      compact
                      label="Silver"
                      checked={availableKit.reflectorSurfaces.silver}
                      disabled={!availableKit.reflector}
                      testId="kit-reflector-silver"
                      onChange={(checked) =>
                        updateAvailableKit((kit) => ({
                          ...kit,
                          reflectorSurfaces: { ...kit.reflectorSurfaces, silver: checked },
                        }))
                      }
                    />
                    <KitCheckboxRow
                      compact
                      label="Gold"
                      checked={availableKit.reflectorSurfaces.gold}
                      disabled={!availableKit.reflector}
                      testId="kit-reflector-gold"
                      onChange={(checked) =>
                        updateAvailableKit((kit) => ({
                          ...kit,
                          reflectorSurfaces: { ...kit.reflectorSurfaces, gold: checked },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Backdrops */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Seamless Backdrops
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <KitCheckboxRow
                    compact
                    label="Dark Gray"
                    checked={availableKit.backdrops.darkGray}
                    testId="kit-backdrop-darkGray"
                    onChange={(checked) =>
                      updateAvailableKit((kit) => ({
                        ...kit,
                        backdrops: { ...kit.backdrops, darkGray: checked },
                      }))
                    }
                  />
                  <KitCheckboxRow
                    compact
                    label="Warm Beige"
                    checked={availableKit.backdrops.warmBeige}
                    testId="kit-backdrop-warmBeige"
                    onChange={(checked) =>
                      updateAvailableKit((kit) => ({
                        ...kit,
                        backdrops: { ...kit.backdrops, warmBeige: checked },
                      }))
                    }
                  />
                  <KitCheckboxRow
                    compact
                    label="Pure White"
                    checked={availableKit.backdrops.pureWhite}
                    testId="kit-backdrop-pureWhite"
                    onChange={(checked) =>
                      updateAvailableKit((kit) => ({
                        ...kit,
                        backdrops: { ...kit.backdrops, pureWhite: checked },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="border-t border-studio-border/70 pt-2 text-[10px] text-studio-muted">
                Saved automatically in your browser · Unowned gear powers off &amp; hides live.
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowLightCones(!showLightCones)}
          className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
            showLightCones
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
              : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
          }`}
          title="Toggle 3D Light Beam Cones"
          aria-label="Toggle 3D Light Beam Cones"
          aria-pressed={showLightCones}
        >
          <Cone className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Cones</span>
        </button>

        <button
          type="button"
          onClick={() => setShowFloorplan(!showFloorplan)}
          className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
            showFloorplan
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
              : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
          }`}
          title="Toggle 2D Top-Down Floorplan"
          aria-label="Toggle 2D Top-Down Floorplan"
          aria-pressed={showFloorplan}
        >
          <Map className="h-3.5 w-3.5" />
          <span className="hidden xl:inline">Floorplan</span>
        </button>

        <button
          type="button"
          onClick={resetPreset}
          data-testid="reset-preset-btn"
          className="flex items-center gap-1 rounded-lg border border-studio-border bg-studio-bg px-2 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-500 hover:bg-studio-surface hover:text-white"
          title="Reset current preset positions & settings"
          aria-label="Reset current preset"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Reset</span>
        </button>

        {/* Shareable Setup Link Button */}
        <div className="relative">
          <button
            type="button"
            onClick={handleShareLink}
            data-testid="share-link-btn"
            title="Copy shareable link encoding current lighting, pose & camera setup"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition ${
              shareCopied
                ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                : 'border-sky-500/45 bg-sky-500/12 text-sky-200 hover:bg-sky-500/22'
            }`}
          >
            {shareCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-300" />
                <span>Copied!</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                <span>Share Link</span>
              </>
            )}
          </button>

          {shareGlbNotice && (
            <div
              data-testid="share-glb-notice"
              className="absolute right-0 top-full z-50 mt-1.5 w-64 rounded-lg border border-sky-500/40 bg-[#111722] px-2.5 py-2 text-[10.5px] leading-snug text-sky-100 shadow-2xl"
            >
              Shared links preserve all lighting, camera &amp; pose settings using the built-in
              subject (local <span className="font-mono text-sky-300">.glb</span> models stay on
              your device).
            </div>
          )}
        </div>

        {/* Export Setup Card Dropdown */}
        <div className="relative" ref={exportMenuRef}>
          <button
            type="button"
            onClick={() => setExportOpen((o) => !o)}
            data-testid="export-menu-btn"
            className="flex items-center gap-1.5 rounded-lg border border-studio-accent/50 bg-studio-accent/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 transition hover:bg-studio-accent/25"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Card</span>
          </button>

          {exportOpen && (
            <div className="absolute right-0 top-full z-50 mt-1.5 w-56 rounded-xl border border-studio-border bg-[#131720] p-1.5 shadow-2xl">
              <button
                type="button"
                data-testid="export-png-btn"
                onClick={() => {
                  exportSetupCardPng(getSnapshot(), activePreset, availableKit);
                  setExportOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 transition hover:bg-studio-surface"
              >
                <ImageIcon className="h-4 w-4 text-studio-accent" />
                <div>
                  <div className="font-medium">Download PNG Card</div>
                  <div className="text-[10px] text-studio-muted">
                    Preview + 2D floorplan + My Kit notes
                  </div>
                </div>
              </button>
              <button
                type="button"
                data-testid="export-json-btn"
                onClick={() => {
                  exportSetupJson(getSnapshot(), activePreset, availableKit);
                  setExportOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 transition hover:bg-studio-surface"
              >
                <FileJson className="h-4 w-4 text-sky-400" />
                <div>
                  <div className="font-medium">Download JSON Data</div>
                  <div className="text-[10px] text-studio-muted">
                    Coordinates, My Kit &amp; adaptation notes
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>

          {/* Collapsible Sidebar Toggle */}
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            data-testid="toggle-sidebar-btn"
            className="rounded-lg border border-studio-border bg-studio-bg p-1.5 text-zinc-300 transition hover:border-zinc-500 hover:text-white"
            title={sidebarOpen ? 'Collapse Controls Panel' : 'Expand Controls Panel'}
            aria-label={sidebarOpen ? 'Collapse Controls Panel' : 'Expand Controls Panel'}
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Row 2: Dedicated Preset Ribbon (Beauty / Lash + Portrait + My Kit Only Filter) */}
      <nav
        className="flex flex-wrap items-center justify-between gap-1.5 border-t border-studio-border/60 bg-[#0e1118] px-3 py-1"
        aria-label="Studio Lighting Presets"
        data-testid="preset-bar"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-studio-border/90 bg-studio-bg/85 p-0.5">
            <span className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-studio-accent/90">
              Beauty / Lash
            </span>
            <div className="h-3.5 w-px bg-studio-border/80" />
            {visibleBeautyPresets.length > 0 ? (
              visibleBeautyPresets.map(renderPresetButton)
            ) : (
              <span className="px-2 py-1 text-[10px] italic text-zinc-500">Needs Key Light</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-studio-border/90 bg-studio-bg/85 p-0.5">
            <span className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-sky-300/90">
              Portrait
            </span>
            <div className="h-3.5 w-px bg-studio-border/80" />
            {visiblePortraitPresets.length > 0 ? (
              visiblePortraitPresets.map(renderPresetButton)
            ) : (
              <span className="px-2 py-1 text-[10px] italic text-zinc-500">Needs Key Light</span>
            )}
          </div>
        </div>

        {/* Compact My Kit Only Filter Toggle */}
        <button
          type="button"
          onClick={() => setMyKitOnlyFilter(!myKitOnlyFilter)}
          data-testid="my-kit-only-toggle"
          title="Hide presets marked Needs Gear so only setups you can shoot right now are shown"
          className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[10.5px] font-medium whitespace-nowrap transition ${
            myKitOnlyFilter
              ? 'border-emerald-500/55 bg-emerald-500/15 text-emerald-200'
              : 'border-studio-border bg-studio-bg text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
          }`}
        >
          <Filter className="h-3 w-3" />
          <span>My Kit Only</span>
          {kitSummaryCounts.missingKey > 0 && (
            <span className="rounded bg-black/35 px-1 font-mono text-[9.5px] text-zinc-300">
              {myKitOnlyFilter
                ? `${ALL_PRESET_ORDER.length - kitSummaryCounts.missingKey}/${ALL_PRESET_ORDER.length}`
                : `-${kitSummaryCounts.missingKey}`}
            </span>
          )}
        </button>
      </nav>
    </header>
  );
};
