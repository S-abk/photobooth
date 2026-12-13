import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Move, RotateCw, X, Eye } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { getCanvasGlOptions, getWebGLCapabilities } from '../../utils/webglSupport';
import { CanvasErrorBoundary } from '../common/ErrorBoundaries';
import { StudioSceneContent } from '../scene/StudioSceneContent';
import { FloorplanOverlay } from './FloorplanOverlay';
import { WebGLFallbackView } from './WebGLFallbackView';

type StudioCamPreset = 'three-quarter' | 'side' | 'overhead' | 'low-floor';

const STUDIO_CAM_VIEWS: Record<
  StudioCamPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  'three-quarter': { pos: [8.4, 7.2, 10.6], target: [0, 4.1, 0.3] },
  side: { pos: [12.4, 4.4, 1.8], target: [0, 3.6, 1.5] },
  overhead: { pos: [0.01, 14.8, 4.2], target: [0, 2.5, 0.2] },
  'low-floor': { pos: [11.8, 1.55, 4.4], target: [0, 1.05, 1.7] },
};

const StudioOrbitController: React.FC<{
  camPresetTrigger: { preset: StudioCamPreset; nonce: number };
}> = ({ camPresetTrigger }) => {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);
  const { camera } = useThree();

  const animatingRef = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...STUDIO_CAM_VIEWS['three-quarter'].pos));
  const desiredTarget = useRef(new THREE.Vector3(...STUDIO_CAM_VIEWS['three-quarter'].target));

  useEffect(() => {
    if (camPresetTrigger.nonce === 0) return;
    const cfg = STUDIO_CAM_VIEWS[camPresetTrigger.preset];
    desiredPos.current.set(...cfg.pos);
    desiredTarget.current.set(...cfg.target);
    animatingRef.current = true;
  }, [camPresetTrigger]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const alpha = 1 - Math.exp(-8 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPos.current, alpha);
    controlsRef.current.target.lerp(desiredTarget.current, alpha);
    controlsRef.current.update();
    if (camera.position.distanceTo(desiredPos.current) < 0.03) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingGizmo}
      target={[0, 4.1, 0.2]}
      enableDamping
      dampingFactor={0.08}
      minDistance={3.2}
      maxDistance={22}
      maxPolarAngle={Math.PI * 0.49}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
};

export const StudioViewport: React.FC = () => {
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const keyModifier = useStudioStore((s) => s.keyLight.modifier);
  const selectGear = useStudioStore((s) => s.selectGear);
  const gizmoMode = useStudioStore((s) => s.gizmoMode);
  const setGizmoMode = useStudioStore((s) => s.setGizmoMode);
  const showFloorplan = useStudioStore((s) => s.showFloorplan);

  const webgl = useMemo(() => getWebGLCapabilities(), []);
  const glOptions = useMemo(
    () => getCanvasGlOptions(webgl, { preserveDrawingBuffer: false, toneMappingExposure: 1.06 }),
    [webgl]
  );
  const [contextLost, setContextLost] = useState(false);

  const [camTrigger, setCamTrigger] = useState<{ preset: StudioCamPreset; nonce: number }>({
    preset: 'three-quarter',
    nonce: 0,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'w') setGizmoMode('translate');
      else if (e.key.toLowerCase() === 'e') setGizmoMode('rotate');
      else if (e.key === 'Escape') selectGear(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setGizmoMode, selectGear]);

  const gearLabel =
    selectedGear === 'key'
      ? keyModifier === 'window-light'
        ? 'Window Light'
        : keyModifier === 'beauty-dish'
          ? 'Beauty Dish'
          : keyModifier === 'octabox'
            ? '40" Octabox'
            : 'Key Umbrella'
      : selectedGear === 'speedlight'
        ? 'Speedlight'
        : selectedGear === 'reflector'
          ? 'Reflector'
          : selectedGear === 'camera'
            ? 'Studio Camera'
            : null;

  const canRender3D = webgl.supported && !contextLost;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#090b0f]" data-testid="studio-viewport">
      {canRender3D ? (
        <CanvasErrorBoundary
          viewportName="StudioViewport"
          fallback={(msg) => <WebGLFallbackView mode="studio" reason={msg} />}
        >
          <Canvas
            shadows
            dpr={webgl.dpr}
            camera={{ position: STUDIO_CAM_VIEWS['three-quarter'].pos, fov: 40, near: 0.1, far: 60 }}
            gl={glOptions}
            onCreated={({ gl }) => {
              const handleLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              gl.domElement.addEventListener('webglcontextlost', handleLost, false);
            }}
            onPointerMissed={() => selectGear(null)}
          >
            <StudioSceneContent mode="studio" />
            <StudioOrbitController camPresetTrigger={camTrigger} />
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <WebGLFallbackView
          mode="studio"
          reason={contextLost ? 'WebGL context was lost by the browser GPU driver.' : undefined}
        />
      )}

      {/* Top-Left Studio Viewport HUD & Quick Angles (when 3D is active) */}
      {canRender3D && (
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <div className="pointer-events-auto flex items-center gap-2 rounded-lg border border-studio-border/90 bg-[#0d1016]/85 px-2.5 py-1.5 backdrop-blur-md">
            <Eye className="h-3.5 w-3.5 text-studio-accent" />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-200">
              3D Studio View
            </span>
            {webgl.isSoftwareRenderer && (
              <span
                className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9.5px] text-amber-200"
                title={`Running in compatibility mode (${webgl.renderer})`}
                data-testid="software-webgl-badge"
              >
                Compat Mode
              </span>
            )}
            <div className="mx-1 h-3.5 w-px bg-studio-border" />
            {(
              [
                ['three-quarter', '3/4'],
                ['side', 'Side'],
                ['overhead', 'Top'],
                ['low-floor', 'Floor'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`studio-cam-${id}`}
                onClick={() => setCamTrigger((p) => ({ preset: id, nonce: p.nonce + 1 }))}
                className="rounded px-1.5 py-0.5 text-[10px] font-medium text-zinc-400 transition hover:bg-studio-surface hover:text-zinc-100"
              >
                {label}
              </button>
            ))}
          </div>

          {gearLabel && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-[#0d1420]/90 px-2.5 py-1.5 backdrop-blur-md">
              <span className="text-[11px] font-semibold text-sky-300">{gearLabel}</span>
              {selectedGear !== 'camera' && (
                <>
                  <div className="mx-1 h-3.5 w-px bg-sky-500/30" />
                  <button
                    type="button"
                    onClick={() => setGizmoMode('translate')}
                    className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                      gizmoMode === 'translate'
                        ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                    title="Move Position (W)"
                  >
                    <Move className="h-3 w-3" /> Move
                  </button>
                  <button
                    type="button"
                    onClick={() => setGizmoMode('rotate')}
                    className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                      gizmoMode === 'rotate'
                        ? 'bg-sky-500/25 text-sky-200 ring-1 ring-sky-400/50'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                    title="Tilt / Feather Angle (E)"
                  >
                    <RotateCw className="h-3 w-3" /> Tilt
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => selectGear(null)}
                className="ml-0.5 rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                title="Deselect (Esc)"
                aria-label="Deselect gear"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      )}

      {canRender3D && (
        <div className="pointer-events-none absolute bottom-3 right-3 hidden rounded-md border border-studio-border/60 bg-[#0d1016]/75 px-2.5 py-1 text-[10px] text-studio-muted backdrop-blur-sm xl:block">
          Click any stand or modifier to drag in 3D · Drag to orbit · Scroll to zoom
        </div>
      )}

      {/* Toggleable 2D Top-Down Floorplan Inset (when 3D is active; in fallback mode it is already shown centered) */}
      {canRender3D && showFloorplan && (
        <div className="pointer-events-none absolute bottom-3 left-3">
          <FloorplanOverlay />
        </div>
      )}
    </div>
  );
};
