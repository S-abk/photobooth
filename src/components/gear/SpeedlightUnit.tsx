import React, { useMemo, useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { animatedStudioState } from '../../store/animatedStudioState';
import { useStudioStore } from '../../store/useStudioStore';
import { computeSpeedlightAim, zoomMmToSpotAngleRad } from '../../utils/lightingPhysics';
import { getWebGLCapabilities } from '../../utils/webglSupport';

interface SpeedlightUnitProps {
  mode: 'studio' | 'preview';
}

const Y_UP = new THREE.Vector3(0, 1, 0);

export const SpeedlightUnit: React.FC<SpeedlightUnitProps> = ({ mode }) => {
  const aimMode = useStudioStore((s) => s.speedlight.aimMode);
  const owned = useStudioStore((s) => s.availableKit.speedlight);
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const selectGear = useStudioStore((s) => s.selectGear);
  const showLightCones = useStudioStore((s) => s.showLightCones);

  const isSelected = owned && mode === 'studio' && selectedGear === 'speedlight';
  const rimShadowSize = useMemo(() => getWebGLCapabilities().rimShadowMapSize, []);

  const rootRef = useRef<THREE.Group>(null);
  const riserRef = useRef<THREE.Mesh>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const lensMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coneRef = useRef<THREE.Mesh>(null);

  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpMat = useMemo(() => new THREE.Matrix4(), []);

  useFrame(() => {
    const pos = animatedStudioState.speedPos;
    const power01 = owned ? animatedStudioState.speedPower / 100 : 0;
    const zoomMm = animatedStudioState.speedZoomMm;

    if (rootRef.current) {
      // In Camera Preview mode, hide powered-off speedlight hardware so 1-Light & Window setups keep a clean sweep
      rootRef.current.visible = owned && (mode === 'studio' || power01 > 0.01);
      rootRef.current.position.set(pos[0], 0, pos[2]);
    }
    if (riserRef.current) {
      const h = Math.max(1.0, pos[1] - 0.25);
      riserRef.current.scale.set(1, h, 1);
      riserRef.current.position.y = h * 0.5;
    }

    const { forward, target } = computeSpeedlightAim({
      power: animatedStudioState.speedPower,
      position: pos,
      aimMode,
      zoomMm,
      aimOffsetYaw: animatedStudioState.speedOffsetYaw,
      aimOffsetPitch: animatedStudioState.speedOffsetPitch,
    });

    if (headGroupRef.current) {
      headGroupRef.current.position.set(0, pos[1], 0);
      tmpMat.lookAt(new THREE.Vector3(0, 0, 0), forward.clone().negate(), Y_UP);
      tmpQuat.setFromRotationMatrix(tmpMat);
      headGroupRef.current.quaternion.copy(tmpQuat);
    }

    const spotAngle = zoomMmToSpotAngleRad(zoomMm);
    // Tighter zoom concentrates Fresnel flux slightly while keeping 24mm 90% strong enough
    // to blow out Pure White High-Key backdrop cleanly!
    const zoomGain = THREE.MathUtils.lerp(1.0, 1.55, (zoomMm - 24) / (105 - 24));
    // Backdrop mode floods the sweep cleanly at 24mm 90% for crisp High-Key blowout;
    // Subject Rim at 20% 105mm creates a sculpted cheek & lash-tip rim highlight.
    const modeScale = aimMode === 'backdrop' ? 210 : 72;

    if (spotRef.current) {
      spotRef.current.position.set(pos[0], pos[1], pos[2]);
      spotTarget.position.copy(target);
      spotTarget.updateMatrixWorld();
      spotRef.current.target = spotTarget;
      spotRef.current.angle = spotAngle;
      spotRef.current.penumbra = THREE.MathUtils.lerp(0.62, 0.35, (zoomMm - 24) / (105 - 24));
      spotRef.current.intensity = power01 * modeScale * zoomGain;
    }

    if (lensMatRef.current) {
      lensMatRef.current.emissiveIntensity = power01 * 5.2;
    }

    if (coneRef.current) {
      const coneLen = aimMode === 'backdrop' ? 3.2 : 3.8;
      const coneRad = Math.tan(spotAngle) * coneLen;
      coneRef.current.scale.set(coneRad, coneLen, coneRad);
      coneRef.current.position.set(0, 0, coneLen * 0.5 + 0.16);
      coneRef.current.visible = mode === 'studio' && showLightCones && power01 > 0.01;
    }
  });

  const handleSelect = (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'studio' || !owned) return;
    e.stopPropagation();
    selectGear('speedlight');
  };

  return (
    <group name="SpeedlightUnitRig">
      <primitive object={spotTarget} />
      <spotLight
        ref={spotRef}
        color="#ffffff"
        castShadow={aimMode === 'subject-rim'}
        distance={18}
        decay={2}
        shadow-mapSize-width={rimShadowSize}
        shadow-mapSize-height={rimShadowSize}
        shadow-bias={-0.0005}
        shadow-normalBias={0.015}
      />

      <group ref={rootRef} onClick={handleSelect}>
        {/* Compact Light Stand Base (Studio View only) */}
        {mode === 'studio' && (
          <group position={[0, 0.02, 0]}>
            {[0, 1, 2].map((idx) => {
              const ang = (idx / 3) * Math.PI * 2 + 0.8;
              return (
                <group key={idx} rotation={[0, ang, 0]}>
                  <mesh position={[0, 0.25, 0.38]} rotation={[0.98, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.017, 0.02, 0.92, 8]} />
                    <meshStandardMaterial color="#181b22" roughness={0.55} metalness={0.65} />
                  </mesh>
                </group>
              );
            })}
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
                <ringGeometry args={[0.78, 0.88, 40]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} depthWrite={false} />
              </mesh>
            )}
          </group>
        )}

        {/* Compact Stand Riser */}
        {mode === 'studio' && (
          <mesh ref={riserRef} position={[0, 1.8, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.026, 1, 10]} />
            <meshStandardMaterial color="#1c2029" roughness={0.45} metalness={0.75} />
          </mesh>
        )}

        {/* Articulated Speedlight Body & Fresnel Flash Head (+Z points along beam) */}
        <group ref={headGroupRef}>
          {/* Lower Speedlight Battery Handle */}
          <mesh position={[0, -0.22, -0.05]} castShadow={mode === 'studio'}>
            <boxGeometry args={[0.17, 0.34, 0.13]} />
            <meshStandardMaterial
              color={isSelected ? '#273549' : '#181c24'}
              roughness={0.5}
              metalness={0.35}
            />
          </mesh>

          {/* Rear Ready LCD Screen */}
          <mesh position={[0, -0.21, -0.118]}>
            <planeGeometry args={[0.11, 0.08]} />
            <meshBasicMaterial color="#1e40af" />
          </mesh>

          {/* Upper Articulated Flash Head */}
          <mesh position={[0, 0, 0.02]} castShadow={mode === 'studio'}>
            <boxGeometry args={[0.21, 0.15, 0.28]} />
            <meshStandardMaterial
              color={isSelected ? '#334155' : '#1f242e'}
              roughness={0.44}
              metalness={0.45}
            />
          </mesh>

          {/* Glowing Fresnel Flash Lens Window */}
          <mesh position={[0, 0, 0.165]}>
            <planeGeometry args={[0.18, 0.11]} />
            <meshStandardMaterial
              ref={lensMatRef}
              color="#ffffff"
              emissive="#f8fbff"
              emissiveIntensity={2.0}
              roughness={0.2}
              toneMapped={false}
            />
          </mesh>

          {/* Optional Beam Cone (shows 24mm wide to 105mm snoot live!) */}
          {mode === 'studio' && (
            <mesh ref={coneRef} position={[0, 0, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[1, 1, 28, 1, true]} />
              <meshBasicMaterial
                color={aimMode === 'backdrop' ? '#38bdf8' : '#c084fc'}
                transparent
                opacity={0.11}
                side={THREE.DoubleSide}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
};
