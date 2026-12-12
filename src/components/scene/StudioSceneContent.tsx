import React, { useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { TransformControls } from '@react-three/drei';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { animatedStudioState, stepAnimatedStudioState } from '../../store/animatedStudioState';
import { useStudioStore } from '../../store/useStudioStore';
import { isReflectorOwned, isStrobeOwned } from '../../utils/kitMatcher';
import { BackdropSweep } from './BackdropSweep';
import { BeautySubject } from '../subject/BeautySubject';
import { StrobeUmbrella } from '../gear/StrobeUmbrella';
import { SpeedlightUnit } from '../gear/SpeedlightUnit';
import { ReflectorRig } from '../gear/ReflectorRig';
import { StudioCameraRig } from '../gear/StudioCameraRig';

let rectAreaLightLibInitialized = false;

interface StudioSceneContentProps {
  mode: 'studio' | 'preview';
}

/**
 * Interactive 3D TransformControls proxy attached to whichever lighting gear
 * is currently selected in the Main Studio Viewport.
 * Supports dragging X/Y/Z position AND rotating vertical tilt / feather / reflector angle.
 */
const GearTransformGizmo: React.FC = () => {
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const availableKit = useStudioStore((s) => s.availableKit);
  const gizmoMode = useStudioStore((s) => s.gizmoMode);
  const setIsDraggingGizmo = useStudioStore((s) => s.setIsDraggingGizmo);
  const updateKeyLight = useStudioStore((s) => s.updateKeyLight);
  const updateSpeedlight = useStudioStore((s) => s.updateSpeedlight);
  const updateReflector = useStudioStore((s) => s.updateReflector);

  const [proxyObj, setProxyObj] = useState<THREE.Object3D | null>(null);
  const proxyRef = useRef<THREE.Object3D | null>(null);
  const draggingRef = useRef(false);
  const dragStartEuler = useRef(new THREE.Euler());
  const dragStartValues = useRef<{ a: number; b: number }>({ a: 0, b: 0 });

  const handleProxyRef = (node: THREE.Object3D | null) => {
    proxyRef.current = node;
    setProxyObj(node);
  };

  // Keep proxy synced with selected gear position when not actively dragging
  useFrame(() => {
    if (!proxyRef.current || draggingRef.current) return;
    if (selectedGear === 'key') {
      proxyRef.current.position.set(...animatedStudioState.keyPos);
      proxyRef.current.rotation.set(0, 0, 0);
    } else if (selectedGear === 'speedlight') {
      proxyRef.current.position.set(...animatedStudioState.speedPos);
      proxyRef.current.rotation.set(0, 0, 0);
    } else if (selectedGear === 'reflector') {
      proxyRef.current.position.set(...animatedStudioState.refPos);
      proxyRef.current.rotation.set(0, 0, 0);
    }
  });

  if (
    !selectedGear ||
    selectedGear === 'camera' ||
    (selectedGear === 'key' && !isStrobeOwned(availableKit)) ||
    (selectedGear === 'speedlight' && !availableKit.speedlight) ||
    (selectedGear === 'reflector' && !isReflectorOwned(availableKit))
  ) {
    return null;
  }

  const handleMouseDown = () => {
    draggingRef.current = true;
    setIsDraggingGizmo(true);
    const s = useStudioStore.getState();
    if (proxyRef.current) {
      dragStartEuler.current.copy(proxyRef.current.rotation);
    }
    if (selectedGear === 'key') {
      dragStartValues.current = {
        a: s.keyLight.verticalTilt,
        b: s.keyLight.horizontalFeather,
      };
    } else if (selectedGear === 'speedlight') {
      dragStartValues.current = {
        a: s.speedlight.aimOffsetPitch,
        b: s.speedlight.aimOffsetYaw,
      };
    } else if (selectedGear === 'reflector') {
      dragStartValues.current = {
        a: s.reflector.tiltAngle,
        b: s.reflector.yawAngle,
      };
    }
  };

  const handleMouseUp = () => {
    draggingRef.current = false;
    setIsDraggingGizmo(false);
    if (proxyRef.current) {
      proxyRef.current.rotation.set(0, 0, 0);
    }
  };

  const handleObjectChange = () => {
    if (!proxyRef.current || !draggingRef.current) return;

    if (gizmoMode === 'translate') {
      const p = proxyRef.current.position;
      const x = THREE.MathUtils.clamp(Number(p.x.toFixed(2)), -6, 6);
      const y = THREE.MathUtils.clamp(Number(p.y.toFixed(2)), 1.5, 9.5);
      const z = THREE.MathUtils.clamp(Number(p.z.toFixed(2)), -3.6, 6.5);
      proxyRef.current.position.set(x, y, z);

      if (selectedGear === 'key') {
        updateKeyLight({ position: [x, y, z] });
      } else if (selectedGear === 'speedlight') {
        updateSpeedlight({ position: [x, y, z] });
      } else if (selectedGear === 'reflector') {
        updateReflector({ position: [x, y, z] });
      }
    } else {
      // Rotate gizmo adjusts pitch/tilt and horizontal feather/yaw!
      const dxDeg = THREE.MathUtils.radToDeg(proxyRef.current.rotation.x - dragStartEuler.current.x);
      const dyDeg = THREE.MathUtils.radToDeg(proxyRef.current.rotation.y - dragStartEuler.current.y);

      if (selectedGear === 'key') {
        updateKeyLight({
          verticalTilt: Math.round(
            THREE.MathUtils.clamp(dragStartValues.current.a - dxDeg, -60, 30)
          ),
          horizontalFeather: Math.round(
            THREE.MathUtils.clamp(dragStartValues.current.b + dyDeg, -30, 30)
          ),
        });
      } else if (selectedGear === 'speedlight') {
        updateSpeedlight({
          aimOffsetPitch: Math.round(
            THREE.MathUtils.clamp(dragStartValues.current.a - dxDeg, -35, 35)
          ),
          aimOffsetYaw: Math.round(
            THREE.MathUtils.clamp(dragStartValues.current.b + dyDeg, -35, 35)
          ),
        });
      } else if (selectedGear === 'reflector') {
        updateReflector({
          tiltAngle: Math.round(
            THREE.MathUtils.clamp(dragStartValues.current.a + dxDeg, -45, 80)
          ),
          yawAngle: Math.round(
            THREE.MathUtils.clamp(dragStartValues.current.b + dyDeg, -90, 90)
          ),
        });
      }
    }
  };

  return (
    <>
      <object3D ref={handleProxyRef} />
      {proxyObj && (
        <TransformControls
          object={proxyObj}
          mode={gizmoMode}
          size={0.8}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onObjectChange={handleObjectChange}
        />
      )}
    </>
  );
};

export const StudioSceneContent: React.FC<StudioSceneContentProps> = ({ mode }) => {
  useEffect(() => {
    if (!rectAreaLightLibInitialized) {
      RectAreaLightUniformsLib.init();
      rectAreaLightLibInitialized = true;
    }
  }, []);

  // Advance smooth shared preset interpolation
  useFrame((_, delta) => {
    stepAnimatedStudioState(delta);
  });

  return (
    <>
      {/* Studio background void */}
      <color attach="background" args={['#090b0f']} />

      {/*
        Ambient lighting:
        - In 'preview' (Camera POV): ultra-low studio darkroom base (0.07) so key/bounce/rim
          contrast, brow shadow falloff, and backdrop separation remain photometrically honest.
        - In 'studio' (3D Room View): subtle overhead worklight (0.28) so matte-black stands,
          umbrella backs, and camera tripod remain easy to see and grab.
      */}
      <ambientLight intensity={mode === 'studio' ? 0.3 : 0.11} color="#dbe4f3" />
      {mode === 'studio' && (
        <hemisphereLight args={['#a9bad6', '#161922', 0.28]} position={[0, 12, 0]} />
      )}

      {/* Stage Backdrop Sweep (4 ft behind subject) */}
      <BackdropSweep mode={mode} />

      {/* Centered Beauty Head/Bust Subject (GLB-swappable) */}
      <BeautySubject mode={mode} />

      {/* Interactive 3-Piece Studio Lighting Kit */}
      <StrobeUmbrella mode={mode} />
      <SpeedlightUnit mode={mode} />
      <ReflectorRig mode={mode} />

      {/* Physical Studio Camera on Tripod (Studio View only) */}
      {mode === 'studio' && <StudioCameraRig />}

      {/* Interactive 3D Drag/Rotate Gizmo for Selected Gear */}
      {mode === 'studio' && <GearTransformGizmo />}
    </>
  );
};
