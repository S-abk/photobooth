import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  AlertTriangle,
  Camera,
  Focus,
  Grid3X3,
  Maximize2,
  Minimize2,
  ScanEye,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { CAMERA_HEIGHT_FEET } from '../../data/presets';
import { useStudioStore } from '../../store/useStudioStore';
import type { CameraFramingMode, CameraHeightPreset, FocalLengthMm } from '../../types/studio';
import { evaluatePresetForKit } from '../../utils/kitMatcher';
import { computeStudioCameraTransform } from '../../utils/lightingPhysics';
import { getCanvasGlOptions, getWebGLCapabilities } from '../../utils/webglSupport';
import { CanvasErrorBoundary } from '../common/ErrorBoundaries';
import { StudioSceneContent } from '../scene/StudioSceneContent';
import { WebGLFallbackView } from './WebGLFallbackView';

/** Global accessor to snapshot the Live Camera Preview WebGL canvas for Setup Card PNG export */
let registeredPreviewCanvas: HTMLCanvasElement | null = null;
export function getCameraPreviewCanvas(): HTMLCanvasElement | null {
  return registeredPreviewCanvas;
}

const StudioCameraController: React.FC = () => {
  const cameraState = useStudioStore((s) => s.camera);
  const { camera, gl } = useThree();

  const initializedRef = useRef(false);
  const curPos = useRef(new THREE.Vector3(0, 4.5, 5.4));
  const curLook = useRef(new THREE.Vector3(0, 4.46, 0.28));
  const curFov = useRef(16.07);
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());

  useEffect(() => {
    registeredPreviewCanvas = gl.domElement;
    return () => {
      if (registeredPreviewCanvas === gl.domElement) {
        registeredPreviewCanvas = null;
      }
    };
  }, [gl]);

  useFrame((_, delta) => {
    const tf = computeStudioCameraTransform(cameraState);
    targetPos.current.set(...tf.position);
    targetLook.current.set(...tf.lookAt);

    if (!initializedRef.current) {
      curPos.current.copy(targetPos.current);
      curLook.current.copy(targetLook.current);
      curFov.current = tf.fov;
      initializedRef.current = true;
    } else {
      const alpha = 1 - Math.exp(-9.5 * Math.min(delta, 0.05));
      curPos.current.lerp(targetPos.current, alpha);
      curLook.current.lerp(targetLook.current, alpha);
      curFov.current = THREE.MathUtils.lerp(curFov.current, tf.fov, alpha);
    }

    camera.position.copy(curPos.current);
    camera.lookAt(curLook.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - curFov.current) > 0.01) {
        camera.fov = curFov.current;
        camera.updateProjectionMatrix();
      }
    }

    const targetExposure = 1.08 * Math.pow(2, cameraState.exposureEv);
    gl.toneMappingExposure = THREE.MathUtils.lerp(
      gl.toneMappingExposure,
      targetExposure,
      1 - Math.exp(-14 * Math.min(delta, 0.05))
    );
  });

  return null;
};

interface CameraPreviewProps {
  compact?: boolean;
}

export const CameraPreview: React.FC<CameraPreviewProps> = ({ compact = false }) => {
  const cameraState = useStudioStore((s) => s.camera);
  const updateCamera = useStudioStore((s) => s.updateCamera);
  const previewLayout = useStudioStore((s) => s.previewLayout);
  const setPreviewLayout = useStudioStore((s) => s.setPreviewLayout);
  const activePreset = useStudioStore((s) => s.activePreset);
  const availableKit = useStudioStore((s) => s.availableKit);

  const webgl = useMemo(() => getWebGLCapabilities(), []);
  const glOptions = useMemo(
    () => getCanvasGlOptions(webgl, { preserveDrawingBuffer: true, toneMappingExposure: 1.08 }),
    [webgl]
  );
  const [contextLost, setContextLost] = useState(false);

  const kitEvaluation = useMemo(
    () => evaluatePresetForKit(activePreset, availableKit),
    [activePreset, availableKit]
  );
  const bannerKey = `${activePreset}:${kitEvaluation.status}:${kitEvaluation.adaptationNotes.join('|')}`;
  const [dismissedBannerKey, setDismissedBannerKey] = useState<string | null>(null);
  const showAdaptationBanner =
    kitEvaluation.status === 'adapted' &&
    kitEvaluation.adaptationNotes.length > 0 &&
    dismissedBannerKey !== bannerKey;
  const showMissingBanner =
    kitEvaluation.status === 'missing-key' &&
    kitEvaluation.adaptationNotes.length > 0 &&
    dismissedBannerKey !== bannerKey;

  const tf = computeStudioCameraTransform(cameraState);
  const evText =
    cameraState.exposureEv > 0
      ? `+${cameraState.exposureEv.toFixed(1)} EV`
      : `${cameraState.exposureEv.toFixed(1)} EV`;

  const focalOptions: Array<{ value: FocalLengthMm; label: string }> = [
    { value: 35, label: '35mm' },
    { value: 50, label: '50mm' },
    { value: 85, label: '85mm' },
    { value: 105, label: '105mm' },
  ];

  const heightOptions: Array<{ value: CameraHeightPreset; label: string }> = [
    { value: 'low', label: 'Low' },
    { value: 'eye-level', label: 'Eye-Level' },
    { value: 'high', label: 'High' },
  ];

  const framingOptions: Array<{ value: CameraFramingMode; label: string; icon: React.ReactNode }> = [
    { value: 'headshot', label: 'Headshot', icon: <User className="h-3 w-3" /> },
    { value: 'beauty-closeup', label: 'Beauty Close-Up', icon: <Focus className="h-3 w-3" /> },
    { value: 'tight-eye-macro', label: 'Tight Eye Macro', icon: <ScanEye className="h-3 w-3" /> },
  ];

  const framingBadge =
    cameraState.framing === 'tight-eye-macro'
      ? 'Tight Eye Macro'
      : cameraState.framing === 'beauty-closeup'
        ? 'Beauty Close-Up'
        : 'Headshot';

  const canRender3D = webgl.supported && !contextLost;

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden bg-[#0c0e13]"
      data-testid="camera-preview-panel"
    >
      {/* Preview Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-studio-border bg-studio-panel px-3 py-2">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              canRender3D
                ? 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.8)]'
                : 'bg-amber-400'
            }`}
          />
          <Camera className="h-3.5 w-3.5 text-zinc-300" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-200">
            Camera Preview
          </span>
        </div>

        {/* Framing Mode Toggle: Headshot | Beauty Close-Up | Tight Eye Macro */}
        <div className="flex items-center gap-1.5">
          <div
            className="flex rounded-md border border-studio-border bg-studio-bg p-0.5"
            data-testid="framing-toggle"
          >
            {framingOptions.map((opt) => {
              const active = cameraState.framing === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateCamera({ framing: opt.value })}
                  data-testid={`framing-${opt.value}`}
                  className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap transition ${
                    active
                      ? 'bg-studio-accent/20 text-amber-200 ring-1 ring-studio-accent/50'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => updateCamera({ showGuides: !cameraState.showGuides })}
            className={`rounded-md border p-1 transition ${
              cameraState.showGuides
                ? 'border-studio-accent/50 bg-studio-accent/15 text-amber-200'
                : 'border-studio-border bg-studio-bg text-zinc-400 hover:text-zinc-200'
            }`}
            title="Toggle Composition & Eye-Line Guides"
            aria-label="Toggle Composition & Eye-Line Guides"
            aria-pressed={cameraState.showGuides}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setPreviewLayout(previewLayout === 'split' ? 'pip' : 'split')}
            className="rounded-md border border-studio-border bg-studio-bg p-1 text-zinc-400 transition hover:text-zinc-200"
            title={previewLayout === 'split' ? 'Switch to Picture-in-Picture' : 'Dock Split-Screen'}
            aria-label={
              previewLayout === 'split' ? 'Switch to Picture-in-Picture' : 'Dock Split-Screen'
            }
          >
            {previewLayout === 'split' ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Dismissible 1-Line Kit Adaptation / Missing Gear Banner (visible in BOTH 3D & WebGL-fallback views) */}
      {showAdaptationBanner && (
        <div
          data-testid="kit-adaptation-banner"
          className="flex items-center gap-2 border-b border-amber-500/35 bg-amber-500/12 px-3 py-1.5 text-[11px] text-amber-100"
          title={kitEvaluation.adaptationNotes.join(' ')}
        >
          <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-amber-200">
            Kit Adapted
          </span>
          <span className="min-w-0 flex-1 truncate text-amber-100/95">
            {kitEvaluation.adaptationNotes.join(' · ')}
          </span>
          <button
            type="button"
            data-testid="dismiss-adaptation-banner"
            onClick={() => setDismissedBannerKey(bannerKey)}
            className="shrink-0 rounded p-0.5 text-amber-300/80 transition hover:bg-amber-500/20 hover:text-amber-100"
            title="Dismiss adaptation note"
            aria-label="Dismiss kit adaptation note"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showMissingBanner && (
        <div
          data-testid="kit-missing-banner"
          className="flex items-center gap-2 border-b border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-[11px] text-rose-100"
          title={kitEvaluation.adaptationNotes.join(' ')}
        >
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-300" />
          <span className="shrink-0 rounded bg-rose-500/20 px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-wider text-rose-200">
            Needs Gear
          </span>
          <span className="min-w-0 flex-1 truncate text-rose-100/95">
            {kitEvaluation.adaptationNotes.join(' · ')}
          </span>
          <button
            type="button"
            data-testid="dismiss-missing-banner"
            onClick={() => setDismissedBannerKey(bannerKey)}
            className="shrink-0 rounded p-0.5 text-rose-300/80 transition hover:bg-rose-500/20 hover:text-rose-100"
            title="Dismiss gear notice"
            aria-label="Dismiss missing gear notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Live WebGL Camera Viewfinder (with per-viewport ErrorBoundary & non-WebGL Fallback) */}
      <div className="relative flex-1 min-h-0 bg-black" data-testid="camera-preview-canvas-wrap">
        {canRender3D ? (
          <CanvasErrorBoundary
            viewportName="CameraPreview"
            fallback={(msg) => <WebGLFallbackView mode="preview" reason={msg} />}
          >
            <Canvas
              shadows
              dpr={webgl.dpr}
              camera={{ position: [0, 4.5, 5.4], fov: 16.07, near: 0.1, far: 40 }}
              gl={glOptions}
              onCreated={({ gl }) => {
                const handleLost = (e: Event) => {
                  e.preventDefault();
                  setContextLost(true);
                };
                gl.domElement.addEventListener('webglcontextlost', handleLost, false);
              }}
            >
              <StudioSceneContent mode="preview" />
              <StudioCameraController />
            </Canvas>
          </CanvasErrorBoundary>
        ) : (
          <WebGLFallbackView
            mode="preview"
            reason={contextLost ? 'WebGL context lost.' : undefined}
          />
        )}

        {/* Camera Telemetry Badge Overlay (when 3D is active) */}
        {canRender3D && (
          <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-zinc-200/90">
            <span className="rounded bg-black/65 px-1.5 py-0.5 backdrop-blur-sm">
              {cameraState.focalLength}mm
            </span>
            <span className="rounded bg-black/65 px-1.5 py-0.5 backdrop-blur-sm">
              {framingBadge}
            </span>
            <span className="rounded bg-black/65 px-1.5 py-0.5 backdrop-blur-sm">
              {CAMERA_HEIGHT_FEET[cameraState.heightPreset].label}
            </span>
            <span className="rounded bg-black/65 px-1.5 py-0.5 text-amber-300 backdrop-blur-sm">
              ISO {tf.isoEquivalent} ({evText})
            </span>
          </div>
        )}

        {/* Optional Viewfinder Framing / Eye-Line Reticle */}
        {canRender3D && cameraState.showGuides && (
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/15" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/15" />
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/15" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/15" />
            <div className="absolute inset-x-6 top-[48%] flex items-center justify-between">
              <span className="h-px w-6 bg-amber-400/60" />
              <span className="h-3 w-3 rounded-full border border-amber-400/50" />
              <span className="h-px w-6 bg-amber-400/60" />
            </div>
          </div>
        )}
      </div>

      {/* Camera Preview Bottom Control Deck */}
      <div
        className={`border-t border-studio-border bg-studio-panel ${
          compact ? 'px-2.5 py-2 space-y-2' : 'px-3.5 py-2.5 space-y-2.5'
        }`}
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-studio-muted">
                Focal Length
              </span>
              <span className="font-mono text-[10px] text-zinc-300">
                {tf.fov.toFixed(1)}° vFOV
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {focalOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateCamera({ focalLength: opt.value })}
                  data-testid={`focal-${opt.value}`}
                  className={`rounded-md border px-1 py-1 text-[10px] font-medium transition ${
                    cameraState.focalLength === opt.value
                      ? 'border-studio-accent/60 bg-studio-accent/20 text-amber-200'
                      : 'border-studio-border bg-studio-bg text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-studio-muted">
                Camera Height
              </span>
              <span className="font-mono text-[10px] text-zinc-300">
                {CAMERA_HEIGHT_FEET[cameraState.heightPreset].y.toFixed(2)} ft
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {heightOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateCamera({ heightPreset: opt.value })}
                  className={`rounded-md border px-1.5 py-1 text-[10px] font-medium transition ${
                    cameraState.heightPreset === opt.value
                      ? 'border-studio-accent/60 bg-studio-accent/20 text-amber-200'
                      : 'border-studio-border bg-studio-bg text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="camera-exposure-slider"
            className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-studio-muted"
          >
            Exposure / ISO
          </label>
          <input
            id="camera-exposure-slider"
            type="range"
            min={-2}
            max={2}
            step={0.1}
            value={cameraState.exposureEv}
            onChange={(e) => updateCamera({ exposureEv: parseFloat(e.target.value) })}
            className="studio-slider flex-1"
            aria-label="Exposure Compensation"
          />
          <span className="w-24 shrink-0 text-right font-mono text-[11px] tabular-nums text-amber-200">
            {evText} · {tf.isoEquivalent}
          </span>
        </div>
      </div>
    </div>
  );
};
