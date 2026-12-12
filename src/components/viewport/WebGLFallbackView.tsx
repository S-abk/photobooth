import React from 'react';
import { CameraOff, MonitorOff } from 'lucide-react';
import {
  BACKDROP_PRESETS,
  CAMERA_HEIGHT_FEET,
  SKIN_TONE_PRESETS,
  STUDIO_PRESETS,
} from '../../data/presets';
import { useStudioStore } from '../../store/useStudioStore';
import { isReflectorOwned, isStrobeOwned } from '../../utils/kitMatcher';
import {
  REFLECTOR_PROPS,
  UMBRELLA_OPTICS,
  computeReflectorBounce,
  computeStudioCameraTransform,
  distanceFromSubjectFt,
} from '../../utils/lightingPhysics';
import { FloorplanOverlay } from './FloorplanOverlay';

interface WebGLFallbackProps {
  mode: 'studio' | 'preview';
  reason?: string;
}

/**
 * Clean dark-studio fallback panel displayed inside a viewport when WebGL is unavailable
 * or a context fails to initialize. Keeps Presets, Sidebar Controls, Quick Skin A/B,
 * interactive 2D Floorplan, and Export Card (JSON) fully usable.
 */
export const WebGLFallbackView: React.FC<WebGLFallbackProps> = ({ mode, reason }) => {
  const activePreset = useStudioStore((s) => s.activePreset);
  const backdrop = useStudioStore((s) => s.backdrop);
  const keyLight = useStudioStore((s) => s.keyLight);
  const speedlight = useStudioStore((s) => s.speedlight);
  const reflector = useStudioStore((s) => s.reflector);
  const subject = useStudioStore((s) => s.subject);
  const camera = useStudioStore((s) => s.camera);
  const availableKit = useStudioStore((s) => s.availableKit);

  const preset = STUDIO_PRESETS[activePreset];
  const bounce = computeReflectorBounce(keyLight, reflector);
  const camTf = computeStudioCameraTransform(camera);
  const strobeOwned = isStrobeOwned(availableKit);
  const reflectorOwned = isReflectorOwned(availableKit);

  if (mode === 'studio') {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-4 overflow-y-auto bg-[#090b0f] p-5 text-center"
        data-testid="studio-webgl-fallback"
      >
        <div className="max-w-md rounded-xl border border-studio-border bg-studio-panel/90 px-4 py-3 text-left shadow-xl">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300">
              <MonitorOff className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xs font-semibold text-zinc-100">
                3D Studio View Unavailable (WebGL Disabled)
              </h2>
              <p className="text-[11px] leading-relaxed text-studio-muted">
                WebGL is unavailable on this browser or GPU. You can still explore all 10 presets,
                customize My Kit, adjust lighting &amp; subject controls, inspect gear distances on
                the interactive 2D Floorplan below, and export JSON setup cards.
              </p>
              {reason && (
                <p className="font-mono text-[10px] text-amber-300/80">{reason}</p>
              )}
            </div>
          </div>
        </div>

        {/* Interactive 2D Top-Down Floorplan remains live & clickable */}
        <FloorplanOverlay expanded />
      </div>
    );
  }

  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center bg-[#0a0c11] p-4"
      data-testid="preview-webgl-fallback"
    >
      <div className="w-full max-w-sm rounded-xl border border-studio-border bg-studio-panel/90 p-4 shadow-xl space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/15 text-sky-300">
            <CameraOff className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-zinc-100">
              Live 3D Preview Unavailable
            </div>
            <div className="text-[10.5px] text-studio-muted">
              Showing live lighting &amp; camera telemetry
            </div>
          </div>
        </div>

        <div className="divide-y divide-studio-border/70 rounded-lg border border-studio-border/80 bg-studio-bg/80 px-3 py-1 font-mono text-[10.5px]">
          <div className="flex justify-between py-1.5">
            <span className="text-studio-muted">Preset</span>
            <span className="text-amber-200">{preset.name}</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-studio-muted">Backdrop</span>
            <span className="text-zinc-200">{BACKDROP_PRESETS[backdrop].label} (4.0 ft)</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-studio-muted">Key Light</span>
            <span
              className={strobeOwned ? 'text-zinc-200' : 'text-zinc-500'}
              data-testid="fallback-key-telemetry"
            >
              {strobeOwned
                ? `${UMBRELLA_OPTICS[keyLight.modifier].label} · ${Math.round(keyLight.power)}% · ${distanceFromSubjectFt(keyLight.position).toFixed(1)} ft`
                : '0% · Not in My Kit'}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-studio-muted">Speedlight</span>
            <span
              className={
                availableKit.speedlight && speedlight.power > 0 ? 'text-zinc-200' : 'text-zinc-500'
              }
              data-testid="fallback-speedlight-telemetry"
            >
              {!availableKit.speedlight
                ? '0% · Disabled (Not in Kit)'
                : speedlight.power <= 0
                  ? '0% · Off'
                  : `${Math.round(speedlight.power)}% · ${Math.round(speedlight.zoomMm)}mm · ${speedlight.aimMode === 'backdrop' ? 'Backdrop' : 'Rim'}`}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-studio-muted">Reflector</span>
            <span
              className={
                reflectorOwned && reflector.surface !== 'off' ? 'text-zinc-200' : 'text-zinc-500'
              }
            >
              {!reflectorOwned
                ? 'Off · Not in My Kit'
                : `${REFLECTOR_PROPS[reflector.surface].label} (${bounce.bouncePercent}% fill)`}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-studio-muted">Subject</span>
            <span className="text-zinc-200">
              {SKIN_TONE_PRESETS[subject.skinTone].label} · {subject.lashStyle} · Yaw{' '}
              {subject.headYaw}°
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-studio-muted">Camera</span>
            <span className="text-sky-200">
              {camera.focalLength}mm · {CAMERA_HEIGHT_FEET[camera.heightPreset].label} · ISO{' '}
              {camTf.isoEquivalent}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
