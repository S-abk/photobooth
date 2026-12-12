import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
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
import { LASH_PRESETS, PRESET_ORDER } from '../../data/presets';
import { useStudioStore } from '../../store/useStudioStore';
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

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-studio-border bg-studio-panel px-3 py-2">
      {/* Brand Title */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-studio-accent/40 bg-gradient-to-br from-amber-500/20 to-amber-900/10 text-studio-accent">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="leading-tight">
          <h1 className="text-sm font-semibold tracking-tight text-zinc-100">
            LumiLash Studio
          </h1>
          <p className="text-[10px] text-studio-muted">
            3D Lash Beauty Lighting Simulator
          </p>
        </div>
      </div>

      {/* 3 One-Click Lash Shoot Presets */}
      <nav
        className="flex flex-wrap items-center gap-1.5"
        aria-label="Lash Shoot Presets"
        data-testid="preset-bar"
      >
        {PRESET_ORDER.map((id) => {
          const p = LASH_PRESETS[id];
          const isActive = activePreset === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => applyPreset(id)}
              data-testid={`preset-${id}`}
              title={p.description}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'border-studio-accent/70 bg-studio-accent/20 text-amber-100 shadow-[0_0_16px_rgba(228,179,99,0.16)]'
                  : 'border-studio-border bg-studio-bg/80 text-zinc-300 hover:border-zinc-600 hover:bg-studio-surface hover:text-zinc-100'
              }`}
            >
              {p.shortName}
            </button>
          );
        })}
      </nav>

      {/* Right Utility Actions */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setShowLightCones(!showLightCones)}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
            showLightCones
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
              : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
          }`}
          title="Toggle 3D Light Beam Cones"
        >
          <Cone className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Cones</span>
        </button>

        <button
          type="button"
          onClick={() => setShowFloorplan(!showFloorplan)}
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
            showFloorplan
              ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
              : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
          }`}
          title="Toggle 2D Top-Down Floorplan"
        >
          <Map className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Floorplan</span>
        </button>

        <button
          type="button"
          onClick={resetPreset}
          data-testid="reset-preset-btn"
          className="flex items-center gap-1.5 rounded-lg border border-studio-border bg-studio-bg px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 transition hover:border-zinc-500 hover:bg-studio-surface hover:text-white"
          title="Reset current preset positions & settings"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Reset Preset</span>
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
            <span>Export Setup Card</span>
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
                    Exact gear coordinates & angles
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

// Keep icon import cleanly referenced if needed
void Camera;
