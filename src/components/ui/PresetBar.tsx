import React, { useState, useRef, useEffect } from 'react';
import {
  Cone,
  Download,
  FileJson,
  Image as ImageIcon,
  Map,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  BEAUTY_PRESET_ORDER,
  PORTRAIT_PRESET_ORDER,
  STUDIO_PRESETS,
} from '../../data/presets';
import { useStudioStore } from '../../store/useStudioStore';
import type { PresetId } from '../../types/studio';
import { exportSetupCardPng, exportSetupJson } from '../../utils/exportSetupCard';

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

  const [exportOpen, setExportOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const renderPresetButton = (id: PresetId) => {
    const p = STUDIO_PRESETS[id];
    const isActive = activePreset === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => applyPreset(id)}
        data-testid={`preset-${id}`}
        title={`${p.name} — ${p.description}`}
        className={`rounded-md border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition ${
          isActive
            ? 'border-studio-accent/70 bg-studio-accent/20 text-amber-100 shadow-[0_0_12px_rgba(228,179,99,0.16)]'
            : 'border-transparent bg-transparent text-zinc-300 hover:border-studio-border hover:bg-studio-surface hover:text-zinc-100'
        }`}
      >
        {p.shortName}
      </button>
    );
  };

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-studio-border bg-studio-panel px-3 py-1.5">
      {/* Brand Title */}
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-studio-accent/40 bg-gradient-to-br from-amber-500/20 to-amber-900/10 text-studio-accent">
          <Sparkles className="h-3.5 w-3.5" />
        </div>
        <div className="leading-tight">
          <h1 className="text-xs font-semibold tracking-tight text-zinc-100 sm:text-sm">
            LumiLash Studio
          </h1>
          <p className="text-[10px] text-studio-muted">
            Portrait &amp; Beauty Lighting Simulator
          </p>
        </div>
      </div>

      {/* Grouped Presets: Beauty / Lash + Portrait */}
      <nav
        className="flex flex-wrap items-center gap-2"
        aria-label="Studio Lighting Presets"
        data-testid="preset-bar"
      >
        <div className="flex items-center gap-1 rounded-lg border border-studio-border/90 bg-studio-bg/85 p-0.5">
          <span className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-studio-accent/90">
            Beauty / Lash
          </span>
          <div className="h-3.5 w-px bg-studio-border/80" />
          {BEAUTY_PRESET_ORDER.map(renderPresetButton)}
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-studio-border/90 bg-studio-bg/85 p-0.5">
          <span className="px-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-sky-300/90">
            Portrait
          </span>
          <div className="h-3.5 w-px bg-studio-border/80" />
          {PORTRAIT_PRESET_ORDER.map(renderPresetButton)}
        </div>
      </nav>

      {/* Right Utility Actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowLightCones(!showLightCones)}
          className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
            showLightCones
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
              : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
          }`}
          title="Toggle 3D Light Beam Cones"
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
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Reset</span>
        </button>

        {/* Export Setup Card Dropdown */}
        <div className="relative" ref={menuRef}>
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
                  exportSetupCardPng(getSnapshot(), activePreset);
                  setExportOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 transition hover:bg-studio-surface"
              >
                <ImageIcon className="h-4 w-4 text-studio-accent" />
                <div>
                  <div className="font-medium">Download PNG Card</div>
                  <div className="text-[10px] text-studio-muted">
                    Preview + 2D floorplan + specs
                  </div>
                </div>
              </button>
              <button
                type="button"
                data-testid="export-json-btn"
                onClick={() => {
                  exportSetupJson(getSnapshot(), activePreset);
                  setExportOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs text-zinc-200 transition hover:bg-studio-surface"
              >
                <FileJson className="h-4 w-4 text-sky-400" />
                <div>
                  <div className="font-medium">Download JSON Data</div>
                  <div className="text-[10px] text-studio-muted">
                    Exact gear coordinates &amp; angles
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
        >
          {sidebarOpen ? (
            <PanelRightClose className="h-4 w-4" />
          ) : (
            <PanelRightOpen className="h-4 w-4" />
          )}
        </button>
      </div>
    </header>
  );
};
