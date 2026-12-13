import React, { useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Box,
  CircleDot,
  Layers,
  RotateCcw,
  Sun,
  Upload,
  UserRound,
  Zap,
} from 'lucide-react';
import { BACKDROP_PRESETS, SKIN_TONE_PRESETS, STUDIO_PRESETS } from '../../data/presets';
import { useStudioStore } from '../../store/useStudioStore';
import type {
  BackdropPresetId,
  LashStyle,
  ReflectorSurface,
  SidebarTab,
  SkinToneId,
  SpeedlightAimMode,
  UmbrellaModifier,
} from '../../types/studio';
import {
  REFLECTOR_PROPS,
  UMBRELLA_OPTICS,
  computeReflectorBounce,
  distanceFromSubjectFt,
} from '../../utils/lightingPhysics';
import {
  evaluatePresetForKit,
  hasBackdrop,
  hasKeyModifier,
  hasReflectorSurface,
  isAnyKeyLightOwned,
  isReflectorOwned,
} from '../../utils/kitMatcher';

interface SliderRowProps {
  id?: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  testId?: string;
}

const SliderRow: React.FC<SliderRowProps> = ({
  id,
  label,
  valueText,
  min,
  max,
  step = 1,
  value,
  onChange,
  hint,
  testId,
}) => {
  const reactId = useId();
  const sliderId = id ?? testId ?? `slider-${reactId.replace(/:/g, '')}`;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <label htmlFor={sliderId} className="font-medium text-zinc-300">
          {label}
        </label>
        <span className="font-mono text-[11px] tabular-nums text-amber-200">{valueText}</span>
      </div>
      <input
        id={sliderId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={testId}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider"
      />
      {hint && <p className="text-[10px] leading-snug text-studio-muted">{hint}</p>}
    </div>
  );
};

export const ControlSidebar: React.FC = () => {
  const sidebarOpen = useStudioStore((s) => s.sidebarOpen);
  const sidebarTab = useStudioStore((s) => s.sidebarTab);
  const setSidebarTab = useStudioStore((s) => s.setSidebarTab);
  const activePreset = useStudioStore((s) => s.activePreset);

  const backdrop = useStudioStore((s) => s.backdrop);
  const setBackdrop = useStudioStore((s) => s.setBackdrop);
  const keyLight = useStudioStore((s) => s.keyLight);
  const updateKeyLight = useStudioStore((s) => s.updateKeyLight);
  const speedlight = useStudioStore((s) => s.speedlight);
  const updateSpeedlight = useStudioStore((s) => s.updateSpeedlight);
  const reflector = useStudioStore((s) => s.reflector);
  const updateReflector = useStudioStore((s) => s.updateReflector);
  const subject = useStudioStore((s) => s.subject);
  const updateSubject = useStudioStore((s) => s.updateSubject);
  const customSubject = useStudioStore((s) => s.customSubject);
  const loadCustomGlbFile = useStudioStore((s) => s.loadCustomGlbFile);
  const clearCustomGlb = useStudioStore((s) => s.clearCustomGlb);
  const updateCustomGlbCalibration = useStudioStore((s) => s.updateCustomGlbCalibration);
  const selectGear = useStudioStore((s) => s.selectGear);
  const availableKit = useStudioStore((s) => s.availableKit);
  const setMyKitDrawerOpen = useStudioStore((s) => s.setMyKitDrawerOpen);

  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!sidebarOpen) {
    return null;
  }

  const tabs: Array<{ id: SidebarTab; label: string; icon: React.ReactNode }> = [
    { id: 'key', label: 'Key', icon: <Sun className="h-3.5 w-3.5" /> },
    { id: 'speedlight', label: 'Speed', icon: <Zap className="h-3.5 w-3.5" /> },
    { id: 'reflector', label: 'Fill', icon: <CircleDot className="h-3.5 w-3.5" /> },
    { id: 'subject', label: 'Subject', icon: <UserRound className="h-3.5 w-3.5" /> },
    { id: 'backdrop', label: 'Stage', icon: <Layers className="h-3.5 w-3.5" /> },
  ];

  const handleTabClick = (id: SidebarTab) => {
    setSidebarTab(id);
    if (id === 'key') selectGear('key');
    else if (id === 'speedlight') selectGear('speedlight');
    else if (id === 'reflector') selectGear('reflector');
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    loadCustomGlbFile(files[0]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const bounce = computeReflectorBounce(keyLight, reflector);
  const keyDistFt = distanceFromSubjectFt(keyLight.position);
  const speedDistFt = distanceFromSubjectFt(speedlight.position);
  const activePresetDef = STUDIO_PRESETS[activePreset];
  const hasCustomGlb = Boolean(customSubject.url);
  const kitEvaluation = evaluatePresetForKit(activePreset, availableKit);
  const strobeOwned = isAnyKeyLightOwned(availableKit);
  const reflectorOwned = isReflectorOwned(availableKit);

  return (
    <aside
      className="flex h-full w-[316px] shrink-0 flex-col border-l border-studio-border bg-studio-panel"
      data-testid="control-sidebar"
    >
      {/* Active Preset Summary Strip */}
      <div className="border-b border-studio-border/80 bg-[#0f1218] px-3.5 py-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-studio-accent">
            Active Setup
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider ${
              activePresetDef.category === 'portrait'
                ? 'bg-sky-500/15 text-sky-300'
                : 'bg-amber-500/15 text-amber-200'
            }`}
          >
            {activePresetDef.category === 'portrait' ? 'Portrait' : 'Beauty / Lash'}
          </span>
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-zinc-100">{activePresetDef.name}</div>
          <span
            data-testid="sidebar-kit-status-badge"
            className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
              kitEvaluation.status === 'ready'
                ? 'bg-emerald-500/15 text-emerald-300'
                : kitEvaluation.status === 'adapted'
                  ? 'bg-amber-500/20 text-amber-200'
                  : 'bg-rose-500/20 text-rose-200'
            }`}
          >
            {kitEvaluation.status === 'ready'
              ? 'Kit Ready'
              : kitEvaluation.status === 'adapted'
                ? 'Adapted'
                : 'Needs Gear'}
          </span>
        </div>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-studio-muted">
          {activePresetDef.tagline}
        </p>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-5 border-b border-studio-border bg-studio-bg/70 p-1 gap-0.5">
        {tabs.map((tab) => {
          const active = sidebarTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`tab-${tab.id}`}
              onClick={() => handleTabClick(tab.id)}
              className={`flex flex-col items-center gap-0.5 rounded-md py-1.5 text-[10px] font-medium transition ${
                active
                  ? 'bg-studio-surface text-amber-200 ring-1 ring-studio-accent/45'
                  : 'text-zinc-400 hover:bg-studio-surface/60 hover:text-zinc-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Scrollable Inspector Body */}
      <div className="studio-scroll flex-1 overflow-y-auto px-3.5 py-3.5 space-y-4">
        {/* === KEY LIGHT & MODIFIER === */}
        {sidebarTab === 'key' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                {keyLight.modifier === 'window-light'
                  ? 'Window Natural Light (Key)'
                  : 'Key Light & Modifier'}
              </h2>
              <span className="rounded bg-studio-bg px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                {keyDistFt.toFixed(2)} ft away
              </span>
            </div>

            {!strobeOwned && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-2 text-[10.5px] text-rose-200">
                <span>No key light enabled in My Kit</span>
                <button
                  type="button"
                  onClick={() => setMyKitDrawerOpen(true)}
                  className="font-semibold text-amber-200 underline underline-offset-2 hover:text-amber-100"
                >
                  Edit My Kit
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-zinc-300">Light Source / Modifier</span>
                <span className="font-mono text-[10px] text-studio-muted">
                  {UMBRELLA_OPTICS[keyLight.modifier].label}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    'shoot-through',
                    'white-bounce',
                    'silver-bounce',
                    'beauty-dish',
                    'octabox',
                    'window-light',
                  ] as UmbrellaModifier[]
                ).map((mod) => {
                  const active = keyLight.modifier === mod;
                  const inKit = hasKeyModifier(availableKit, mod);
                  const isWin = mod === 'window-light';
                  return (
                    <button
                      key={mod}
                      type="button"
                      data-testid={`key-mod-${mod}`}
                      onClick={() => updateKeyLight({ modifier: mod })}
                      title={inKit ? UMBRELLA_OPTICS[mod].description : 'Not checked in My Kit'}
                      className={`rounded-md border px-1.5 py-1.5 text-[10px] font-medium transition ${
                        active
                          ? isWin
                            ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                            : 'border-studio-accent/70 bg-studio-accent/20 text-amber-100'
                          : inKit
                            ? 'border-studio-border bg-studio-bg text-zinc-300 hover:text-zinc-100'
                            : 'border-studio-border/50 bg-studio-bg/40 text-zinc-600 hover:text-zinc-400'
                      }`}
                    >
                      {UMBRELLA_OPTICS[mod].shortLabel}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] leading-snug text-studio-muted">
                {UMBRELLA_OPTICS[keyLight.modifier].description}
              </p>
            </div>

            <SliderRow
              label={keyLight.modifier === 'window-light' ? 'Daylight Intensity' : 'Strobe Power'}
              valueText={`${Math.round(keyLight.power)}%`}
              min={0}
              max={100}
              value={keyLight.power}
              onChange={(v) => updateKeyLight({ power: v })}
              testId="key-power-slider"
            />

            <div className="space-y-3 rounded-lg border border-studio-border/80 bg-studio-bg/60 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                  Aim &amp; Feathering
                </span>
                {keyLight.horizontalFeather !== 0 && (
                  <button
                    type="button"
                    onClick={() => updateKeyLight({ horizontalFeather: 0 })}
                    className="text-[10px] text-sky-400 hover:text-sky-300"
                  >
                    Center Feather
                  </button>
                )}
              </div>

              <SliderRow
                label="Vertical Tilt"
                valueText={
                  keyLight.verticalTilt < 0
                    ? `${Math.abs(keyLight.verticalTilt)}° Down`
                    : keyLight.verticalTilt > 0
                      ? `${keyLight.verticalTilt}° Up`
                      : '0° Level'
                }
                min={-60}
                max={30}
                value={keyLight.verticalTilt}
                onChange={(v) => updateKeyLight({ verticalTilt: v })}
                testId="key-vertical-tilt"
              />

              <SliderRow
                label="Horizontal Feather"
                valueText={
                  keyLight.horizontalFeather === 0
                    ? '0° Direct'
                    : `${keyLight.horizontalFeather > 0 ? '+' : ''}${keyLight.horizontalFeather}°`
                }
                min={-30}
                max={30}
                value={keyLight.horizontalFeather}
                onChange={(v) => updateKeyLight({ horizontalFeather: v })}
                hint="Feather past cheek/eyelids (-30° to +30°) to break specular glare on dewy & deep skin tones."
                testId="key-horizontal-feather"
              />
            </div>

            <div className="space-y-2.5 rounded-lg border border-studio-border/80 bg-studio-bg/60 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                3D Position (Feet)
              </div>
              <SliderRow
                id="key-pos-x"
                label="Left / Right (X)"
                valueText={`${keyLight.position[0] >= 0 ? '+' : ''}${keyLight.position[0].toFixed(2)} ft`}
                min={-5.5}
                max={5.5}
                step={0.05}
                value={keyLight.position[0]}
                onChange={(x) =>
                  updateKeyLight({ position: [x, keyLight.position[1], keyLight.position[2]] })
                }
              />
              <SliderRow
                id="key-pos-y"
                label="Stand Height (Y)"
                valueText={`${keyLight.position[1].toFixed(2)} ft`}
                min={2.5}
                max={8.5}
                step={0.05}
                value={keyLight.position[1]}
                onChange={(y) =>
                  updateKeyLight({ position: [keyLight.position[0], y, keyLight.position[2]] })
                }
              />
              <SliderRow
                id="key-pos-z"
                label="Back / Front (Z)"
                valueText={`${keyLight.position[2].toFixed(2)} ft`}
                min={-1.5}
                max={6.0}
                step={0.05}
                value={keyLight.position[2]}
                onChange={(z) =>
                  updateKeyLight({ position: [keyLight.position[0], keyLight.position[1], z] })
                }
              />
            </div>
          </div>
        )}

        {/* === SPEEDLIGHT (ACCENT / BACKDROP) === */}
        {sidebarTab === 'speedlight' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                Speedlight (Accent / BG)
              </h2>
              <span className="rounded bg-studio-bg px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                {speedDistFt.toFixed(2)} ft
              </span>
            </div>

            {!availableKit.speedlight && (
              <div
                data-testid="speedlight-unowned-notice"
                className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-[10.5px] text-amber-200"
              >
                <span>Speedlight unchecked in My Kit (0%)</span>
                <button
                  type="button"
                  onClick={() => setMyKitDrawerOpen(true)}
                  className="font-semibold text-amber-100 underline underline-offset-2 hover:text-white"
                >
                  Edit Kit
                </button>
              </div>
            )}

            <SliderRow
              label="Flash Power"
              valueText={`${Math.round(speedlight.power)}%`}
              min={0}
              max={100}
              value={speedlight.power}
              onChange={(v) => updateSpeedlight({ power: v })}
              testId="speedlight-power-slider"
            />

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-zinc-300">Aim Target</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['backdrop', 'Backdrop Sweep'],
                    ['subject-rim', 'Subject Rim / Hair'],
                  ] as Array<[SpeedlightAimMode, string]>
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      updateSpeedlight({ aimMode: mode, aimOffsetYaw: 0, aimOffsetPitch: 0 })
                    }
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition ${
                      speedlight.aimMode === mode
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                        : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-lg border border-studio-border/80 bg-studio-bg/60 p-2.5">
              <SliderRow
                label="Zoom / Beam Width"
                valueText={`${Math.round(speedlight.zoomMm)}mm`}
                min={24}
                max={105}
                step={1}
                value={speedlight.zoomMm}
                onChange={(v) => updateSpeedlight({ zoomMm: v })}
                hint="24mm wide flood for backdrop blowout · 70–105mm tight snoot for hair, jaw & lash rim."
              />
              <div className="grid grid-cols-5 gap-1">
                {[24, 50, 70, 85, 105].map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    onClick={() => updateSpeedlight({ zoomMm: mm })}
                    className={`rounded border py-1 font-mono text-[10px] transition ${
                      Math.round(speedlight.zoomMm) === mm
                        ? 'border-sky-400/60 bg-sky-500/20 text-sky-100'
                        : 'border-studio-border bg-studio-panel text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {mm}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 rounded-lg border border-studio-border/80 bg-studio-bg/60 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                3D Position (Feet)
              </div>
              <SliderRow
                label="Left / Right (X)"
                valueText={`${speedlight.position[0] >= 0 ? '+' : ''}${speedlight.position[0].toFixed(2)} ft`}
                min={-4.5}
                max={4.5}
                step={0.05}
                value={speedlight.position[0]}
                onChange={(x) =>
                  updateSpeedlight({
                    position: [x, speedlight.position[1], speedlight.position[2]],
                  })
                }
              />
              <SliderRow
                label="Stand Height (Y)"
                valueText={`${speedlight.position[1].toFixed(2)} ft`}
                min={1.8}
                max={8.0}
                step={0.05}
                value={speedlight.position[1]}
                onChange={(y) =>
                  updateSpeedlight({
                    position: [speedlight.position[0], y, speedlight.position[2]],
                  })
                }
              />
              <SliderRow
                label="Back / Front (Z)"
                valueText={`${speedlight.position[2].toFixed(2)} ft`}
                min={-3.4}
                max={3.0}
                step={0.05}
                value={speedlight.position[2]}
                onChange={(z) =>
                  updateSpeedlight({
                    position: [speedlight.position[0], speedlight.position[1], z],
                  })
                }
              />
            </div>
          </div>
        )}

        {/* === REFLECTOR (BOUNCE FILL) === */}
        {sidebarTab === 'reflector' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                Reflector (Clamshell / Fill)
              </h2>
              <span className="rounded bg-studio-bg px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                {bounce.bouncePercent}% Bounce
              </span>
            </div>

            {!reflectorOwned && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-[10.5px] text-amber-200">
                <span>Reflector unchecked in My Kit</span>
                <button
                  type="button"
                  onClick={() => setMyKitDrawerOpen(true)}
                  className="font-semibold text-amber-100 underline underline-offset-2 hover:text-white"
                >
                  Edit Kit
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-zinc-300">Reflector Surface</div>
              <div className="grid grid-cols-4 gap-1">
                {(['off', 'white', 'silver', 'gold'] as ReflectorSurface[]).map((surf) => {
                  const active = reflector.surface === surf;
                  const inKit = hasReflectorSurface(availableKit, surf);
                  const swatchBg =
                    surf === 'off'
                      ? '#1f242e'
                      : surf === 'white'
                        ? '#f8fafc'
                        : surf === 'silver'
                          ? 'linear-gradient(135deg, #f8fafc, #94a3b8)'
                          : 'linear-gradient(135deg, #fde68a, #b45309)';
                  return (
                    <button
                      key={surf}
                      type="button"
                      data-testid={`ref-surface-${surf}`}
                      onClick={() => updateReflector({ surface: surf })}
                      title={inKit ? REFLECTOR_PROPS[surf].label : 'Not checked in My Kit'}
                      className={`flex flex-col items-center gap-1 rounded-md border py-1.5 text-[10.5px] font-medium transition ${
                        active
                          ? 'border-studio-accent/70 bg-studio-accent/20 text-amber-100'
                          : inKit
                            ? 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
                            : 'border-studio-border/50 bg-studio-bg/40 text-zinc-600 hover:text-zinc-400'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/25"
                        style={{ background: swatchBg }}
                      />
                      <span>{REFLECTOR_PROPS[surf].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-studio-border/80 bg-studio-bg/70 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-studio-muted">Calculated Bounce Output</span>
                <span className="font-mono font-semibold text-amber-200">
                  {bounce.bouncePercent}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1e2430]">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${bounce.bouncePercent}%`,
                    backgroundColor:
                      reflector.surface === 'gold'
                        ? '#f59e0b'
                        : reflector.surface === 'silver'
                          ? '#7dd3fc'
                          : '#e2e8f0',
                  }}
                />
              </div>
              <div className="flex justify-between font-mono text-[10px] text-studio-muted">
                <span>Key→Ref: {bounce.distanceToKeyFt.toFixed(1)} ft</span>
                <span>Ref→Eye: {bounce.distanceToSubjectFt.toFixed(1)} ft</span>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-studio-border/80 bg-studio-bg/60 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Orientation
              </div>
              <SliderRow
                label="Tilt Angle"
                valueText={`${reflector.tiltAngle >= 0 ? '+' : ''}${reflector.tiltAngle}° ${
                  reflector.tiltAngle > 0 ? 'Up' : reflector.tiltAngle < 0 ? 'Down' : ''
                }`}
                min={-45}
                max={80}
                value={reflector.tiltAngle}
                onChange={(v) => updateReflector({ tiltAngle: v })}
              />
              <SliderRow
                label="Horizontal Yaw"
                valueText={`${reflector.yawAngle >= 0 ? '+' : ''}${reflector.yawAngle}°`}
                min={-90}
                max={90}
                value={reflector.yawAngle}
                onChange={(v) => updateReflector({ yawAngle: v })}
              />
            </div>

            <div className="space-y-2.5 rounded-lg border border-studio-border/80 bg-studio-bg/60 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                3D Position (Feet)
              </div>
              <SliderRow
                label="Left / Right (X)"
                valueText={`${reflector.position[0] >= 0 ? '+' : ''}${reflector.position[0].toFixed(2)} ft`}
                min={-4.5}
                max={4.5}
                step={0.05}
                value={reflector.position[0]}
                onChange={(x) =>
                  updateReflector({
                    position: [x, reflector.position[1], reflector.position[2]],
                  })
                }
              />
              <SliderRow
                label="Height (Y)"
                valueText={`${reflector.position[1].toFixed(2)} ft`}
                min={2.2}
                max={6.5}
                step={0.05}
                value={reflector.position[1]}
                onChange={(y) =>
                  updateReflector({
                    position: [reflector.position[0], y, reflector.position[2]],
                  })
                }
              />
              <SliderRow
                label="Back / Front (Z)"
                valueText={`${reflector.position[2].toFixed(2)} ft`}
                min={-0.5}
                max={4.0}
                step={0.05}
                value={reflector.position[2]}
                onChange={(z) =>
                  updateReflector({
                    position: [reflector.position[0], reflector.position[1], z],
                  })
                }
              />
            </div>
          </div>
        )}

        {/* === SUBJECT, CUSTOM GLB, SKIN, LASHES & POSE === */}
        {sidebarTab === 'subject' && (
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Portrait &amp; Beauty Subject
            </h2>

            {/* Drag-and-Drop Custom Subject (.glb / .gltf) Loader */}
            <div className="space-y-2 rounded-lg border border-studio-border/90 bg-studio-bg/70 p-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-300">
                  <Box className="h-3.5 w-3.5 text-studio-accent" />
                  Custom Subject (.glb / .gltf)
                </span>
                {hasCustomGlb && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9.5px] text-emerald-300">
                    Active
                  </span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".glb,.gltf"
                aria-label="Upload custom 3D subject model (.glb or .gltf)"
                data-testid="glb-file-input"
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />

              <div
                role="button"
                tabIndex={0}
                data-testid="glb-dropzone"
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed px-2.5 py-2.5 text-center transition ${
                  isDragOver
                    ? 'border-studio-accent bg-studio-accent/15 text-amber-100'
                    : 'border-studio-border bg-studio-panel/70 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200'
                }`}
              >
                <Upload className="h-4 w-4 text-studio-accent" />
                <span className="text-[11px] font-medium">
                  {hasCustomGlb
                    ? `Loaded: ${customSubject.fileName}`
                    : 'Drop .glb / .gltf head or click to browse'}
                </span>
                <span className="text-[9.5px] text-studio-muted">
                  Auto-scales &amp; aligns eyes near 4.5 ft · Local browser only
                </span>
              </div>

              {customSubject.error && (
                <div
                  data-testid="glb-error-msg"
                  className="flex items-start gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-2 py-1.5 text-[10.5px] leading-snug text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  <span>{customSubject.error}</span>
                </div>
              )}

              {hasCustomGlb && (
                <div className="space-y-2.5 border-t border-studio-border/70 pt-2">
                  <SliderRow
                    label="Custom Model Scale"
                    valueText={`${customSubject.scale.toFixed(2)}×`}
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={customSubject.scale}
                    onChange={(scale) => updateCustomGlbCalibration({ scale })}
                    testId="glb-scale-slider"
                  />
                  <SliderRow
                    label="Eye-Line Height Offset"
                    valueText={`${customSubject.heightOffset >= 0 ? '+' : ''}${customSubject.heightOffset.toFixed(2)} ft`}
                    min={-0.5}
                    max={0.5}
                    step={0.02}
                    value={customSubject.heightOffset}
                    onChange={(heightOffset) => updateCustomGlbCalibration({ heightOffset })}
                    testId="glb-height-slider"
                  />
                  <button
                    type="button"
                    data-testid="reset-procedural-btn"
                    onClick={clearCustomGlb}
                    className="flex w-full items-center justify-center gap-1.5 rounded-md border border-studio-border bg-studio-panel px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 transition hover:border-zinc-500 hover:bg-studio-surface"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-studio-accent" />
                    Reset to Procedural Subject
                  </button>
                </div>
              )}
            </div>

            {/* Procedural Skin & Lash Controls (dimmed note when custom GLB overrides procedural mesh) */}
            <div className={`space-y-3.5 ${hasCustomGlb ? 'opacity-55' : ''}`}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-zinc-300">Skin Tone Preset</span>
                  {hasCustomGlb && (
                    <span className="text-[9.5px] text-studio-muted">Procedural only</span>
                  )}
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['light', 'medium', 'tan', 'deep'] as SkinToneId[]).map((tone) => {
                    const p = SKIN_TONE_PRESETS[tone];
                    const active = subject.skinTone === tone;
                    return (
                      <button
                        key={tone}
                        type="button"
                        data-testid={`skin-${tone}`}
                        onClick={() => updateSubject({ skinTone: tone })}
                        className={`flex flex-col items-center gap-1 rounded-lg border py-2 text-[10.5px] font-medium transition ${
                          active
                            ? 'border-studio-accent bg-studio-accent/20 text-amber-100'
                            : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <span
                          className="h-5 w-5 rounded-full border border-white/20 shadow-inner"
                          style={{ backgroundColor: p.swatch }}
                        />
                        <span>{p.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SliderRow
                label="Skin Oil / Specular Glare"
                valueText={
                  subject.skinOil < 25
                    ? `${subject.skinOil}% Matte`
                    : subject.skinOil > 65
                      ? `${subject.skinOil}% Dewy`
                      : `${subject.skinOil}% Satin`
                }
                min={0}
                max={100}
                value={subject.skinOil}
                onChange={(v) => updateSubject({ skinOil: v })}
                hint="Weighted higher on eyelids, nose bridge, forehead & cheekbones to test umbrella feathering."
                testId="skin-oil-slider"
              />

              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-zinc-300">Eyelash Style</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['classic', 'wispy', 'volume'] as LashStyle[]).map((style) => (
                    <button
                      key={style}
                      type="button"
                      data-testid={`lash-${style}`}
                      onClick={() => updateSubject({ lashStyle: style })}
                      className={`rounded-md border py-1.5 text-[11px] font-medium capitalize transition ${
                        subject.lashStyle === style
                          ? 'border-studio-accent/70 bg-studio-accent/20 text-amber-100'
                          : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Separate Pose Controls (Head Rotation & Chin Tilt work on BOTH procedural & custom .glb!) */}
            <div className="space-y-3 rounded-lg border border-studio-border/80 bg-studio-bg/60 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                Head Pose &amp; Lash-Mapping Gaze
              </div>

              <SliderRow
                label="Head Rotation (Yaw)"
                valueText={`${subject.headYaw > 0 ? '+' : ''}${subject.headYaw}°`}
                min={-45}
                max={45}
                value={subject.headYaw}
                onChange={(v) => updateSubject({ headYaw: v })}
                testId="head-yaw-slider"
              />

              <SliderRow
                label="Chin Tilt (Head Pitch)"
                valueText={
                  subject.chinTilt > 0
                    ? `+${subject.chinTilt}° Lift`
                    : subject.chinTilt < 0
                      ? `${subject.chinTilt}° Down`
                      : '0° Level'
                }
                min={-15}
                max={15}
                value={subject.chinTilt}
                onChange={(v) => updateSubject({ chinTilt: v })}
                testId="chin-tilt-slider"
              />

              <div className="space-y-2 border-t border-studio-border/70 pt-2.5">
                <SliderRow
                  label="Eyelid / Downward Gaze"
                  valueText={
                    subject.eyelidClosure <= 5
                      ? `${subject.eyelidClosure}% Open`
                      : `${subject.eyelidClosure}% Lowered`
                  }
                  min={0}
                  max={75}
                  value={subject.eyelidClosure}
                  onChange={(v) => updateSubject({ eyelidClosure: v })}
                  hint="Lower upper lid for relaxed lash-mapping & eyelid glare inspection."
                  testId="eyelid-gaze-slider"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    data-testid="gaze-open"
                    onClick={() => updateSubject({ eyelidClosure: 0 })}
                    className={`rounded-md border py-1 text-[10.5px] font-medium transition ${
                      subject.eyelidClosure <= 5
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                        : 'border-studio-border bg-studio-panel text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Open (0%)
                  </button>
                  <button
                    type="button"
                    data-testid="gaze-relaxed"
                    onClick={() => updateSubject({ eyelidClosure: 70 })}
                    className={`rounded-md border py-1 text-[10.5px] font-medium transition ${
                      subject.eyelidClosure >= 65
                        ? 'border-sky-400/70 bg-sky-500/20 text-sky-100'
                        : 'border-studio-border bg-studio-panel text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    Relaxed Lid (70%)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === BACKDROP & STAGE === */}
        {sidebarTab === 'backdrop' && (
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
              Backdrop Sweep &amp; Stage
            </h2>

            <div className="space-y-2">
              {(['dark-gray', 'warm-beige', 'pure-white'] as BackdropPresetId[]).map((bdId) => {
                const bd = BACKDROP_PRESETS[bdId];
                const active = backdrop === bdId;
                const inKit = hasBackdrop(availableKit, bdId);
                return (
                  <button
                    key={bdId}
                    type="button"
                    data-testid={`backdrop-${bdId}`}
                    onClick={() => setBackdrop(bdId)}
                    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-studio-accent/70 bg-studio-accent/15 text-amber-100'
                        : inKit
                          ? 'border-studio-border bg-studio-bg text-zinc-300 hover:border-zinc-600'
                          : 'border-studio-border/50 bg-studio-bg/45 text-zinc-500 hover:border-zinc-600'
                    }`}
                  >
                    <span
                      className="h-6 w-6 shrink-0 rounded-md border border-white/20 shadow-inner"
                      style={{ backgroundColor: bd.swatch }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold">{bd.label}</span>
                        {!inKit && (
                          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[9px] text-zinc-400">
                            Not in Kit
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-studio-muted">
                        Seamless paper cyclorama · 4.0 ft behind subject
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-studio-border/80 bg-studio-bg/60 p-3 text-[11px] leading-relaxed text-studio-muted space-y-1.5">
              <div className="font-semibold text-zinc-300">Stage Calibration</div>
              <p>
                Subject bust is centered at <span className="font-mono text-zinc-200">(0, 0)</span>{' '}
                with eye level at <span className="font-mono text-zinc-200">4.50 ft</span>, exactly{' '}
                <span className="font-mono text-amber-200">4.0 ft</span> in front of the backdrop
                sweep.
              </p>
              <p className="text-[10px]">
                Tip: Drag and drop any custom <span className="font-mono text-zinc-300">.glb</span>{' '}
                or <span className="font-mono text-zinc-300">.gltf</span> portrait bust in the{' '}
                <span className="text-zinc-200">Subject</span> tab to test real client or scanned
                models under all 10 lighting setups.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Persistent Quick Skin Tone Switcher Footer for rapid A/B comparison */}
      <div className="border-t border-studio-border bg-[#0f1218] px-3.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-studio-muted">
            Quick Skin A/B
          </span>
          <div className="flex items-center gap-1.5">
            {(['light', 'medium', 'tan', 'deep'] as SkinToneId[]).map((tone) => {
              const p = SKIN_TONE_PRESETS[tone];
              const active = subject.skinTone === tone;
              return (
                <button
                  key={tone}
                  type="button"
                  data-testid={`quick-skin-${tone}`}
                  onClick={() => updateSubject({ skinTone: tone })}
                  title={`Skin Tone: ${p.label}`}
                  aria-label={`Skin Tone: ${p.label}`}
                  aria-pressed={active}
                  className={`h-5 w-5 rounded-full border transition ${
                    active
                      ? 'scale-110 border-amber-300 ring-2 ring-amber-400/40'
                      : 'border-white/20 opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: p.swatch }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
