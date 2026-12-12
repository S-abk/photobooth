import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { animatedStudioState } from '../../store/animatedStudioState';
import { useStudioStore } from '../../store/useStudioStore';
import { isStrobeOwned } from '../../utils/kitMatcher';
import { UMBRELLA_OPTICS, computeKeyLightAim } from '../../utils/lightingPhysics';
import { getWebGLCapabilities } from '../../utils/webglSupport';

interface StrobeUmbrellaProps {
  mode: 'studio' | 'preview';
}

const Y_UP = new THREE.Vector3(0, 1, 0);
const Z_FORWARD = new THREE.Vector3(0, 0, 1);

export const StrobeUmbrella: React.FC<StrobeUmbrellaProps> = ({ mode }) => {
  const modifier = useStudioStore((s) => s.keyLight.modifier);
  const owned = useStudioStore((s) => isStrobeOwned(s.availableKit));
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const selectGear = useStudioStore((s) => s.selectGear);
  const showLightCones = useStudioStore((s) => s.showLightCones);

  const isSelected = owned && mode === 'studio' && selectedGear === 'key';
  const optics = UMBRELLA_OPTICS[modifier];
  const shadowSize = useMemo(() => getWebGLCapabilities().shadowMapSize, []);

  const rootRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const riserRef = useRef<THREE.Mesh>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const rectRef = useRef<THREE.RectAreaLight>(null);
  const emissiveMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coneRef = useRef<THREE.Mesh>(null);

  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpMat = useMemo(() => new THREE.Matrix4(), []);

  // Parabolic 30-inch beauty umbrella dome geometry (compact enough to clear lens axis at 3 ft!)
  const umbrellaDomeGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(
      1.22,
      24,
      14,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.4
    );
    // Orient apex along -Z and open rim facing +Z (toward subject)
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // Umbrella radial ribs for authentic studio look
  const ribAngles = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);

  useEffect(() => {
    return () => {
      umbrellaDomeGeo.dispose();
    };
  }, [umbrellaDomeGeo]);

  useFrame(() => {
    const keyPos = animatedStudioState.keyPos;
    const power01 = owned ? animatedStudioState.keyPower / 100 : 0;

    if (rootRef.current) {
      rootRef.current.visible = owned;
      rootRef.current.position.set(keyPos[0], 0, keyPos[2]);
    }
    if (riserRef.current) {
      const h = Math.max(1.2, keyPos[1]);
      riserRef.current.scale.set(1, h, 1);
      riserRef.current.position.y = h * 0.5;
    }

    const { forward, target } = computeKeyLightAim({
      power: animatedStudioState.keyPower,
      position: keyPos,
      verticalTilt: animatedStudioState.keyVerticalTilt,
      horizontalFeather: animatedStudioState.keyHorizontalFeather,
      modifier,
    });

    if (headGroupRef.current) {
      headGroupRef.current.position.set(0, keyPos[1], 0);
      // Orient local +Z along `forward`
      tmpMat.lookAt(new THREE.Vector3(0, 0, 0), forward.clone().negate(), Y_UP);
      tmpQuat.setFromRotationMatrix(tmpMat);
      headGroupRef.current.quaternion.copy(tmpQuat);
    }

    // Update shadow-casting SpotLight
    if (spotRef.current) {
      spotRef.current.position.set(keyPos[0], keyPos[1], keyPos[2]);
      spotTarget.position.copy(target);
      spotTarget.updateMatrixWorld();
      spotRef.current.target = spotTarget;
      spotRef.current.angle = optics.spotAngleRad;
      spotRef.current.penumbra = optics.penumbra;
      // Calibrated physical candela-like intensity for 3-4 ft distance (decay=2)
      spotRef.current.intensity = power01 * 27 * optics.spotIntensityScale;
      spotRef.current.color.set(optics.color);
    }

    // Update co-located RectAreaLight (soft beauty wrap + realistic eyelid specular sheen)
    if (rectRef.current) {
      rectRef.current.width = optics.rectWidth;
      rectRef.current.height = optics.rectHeight;
      rectRef.current.intensity = power01 * 5.2 * optics.rectIntensityScale;
      rectRef.current.color.set(optics.color);
    }

    // Update glowing catchlight surface intensity
    if (emissiveMatRef.current) {
      emissiveMatRef.current.emissiveIntensity = power01 * optics.emissiveIntensity;
      emissiveMatRef.current.emissive.set(optics.color);
    }

    // Update optional beam cone dimensions
    if (coneRef.current) {
      const coneLen = 4.6;
      const coneRadius = Math.tan(optics.spotAngleRad) * coneLen;
      coneRef.current.scale.set(coneRadius, coneLen, coneRadius);
      coneRef.current.visible = mode === 'studio' && showLightCones && power01 > 0.01;
    }
  });

  const handleSelect = (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'studio' || !owned) return;
    e.stopPropagation();
    selectGear('key');
  };

  const isShootThrough = modifier === 'shoot-through';
  const isSilver = modifier === 'silver-bounce';

  return (
    <group name="KeyStrobeUmbrellaRig">
      {/* World-space Shadow-Casting SpotLight & Target */}
      <primitive object={spotTarget} />
      <spotLight
        ref={spotRef}
        castShadow
        distance={22}
        decay={2}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-bias={-0.00035}
        shadow-normalBias={0.015}
        shadow-radius={modifier === 'shoot-through' ? 5 : modifier === 'white-bounce' ? 3.2 : 1.6}
      />

      {/* Floor-anchored Light Stand + Articulated Strobe & Umbrella Head */}
      <group ref={rootRef} onClick={handleSelect}>
        {/* Tripod Stand Base (3 splayed legs) */}
        {mode === 'studio' && (
          <group position={[0, 0.02, 0]}>
            {[0, 1, 2].map((idx) => {
              const ang = (idx / 3) * Math.PI * 2 + 0.3;
              return (
                <group key={idx} rotation={[0, ang, 0]}>
                  <mesh position={[0, 0.34, 0.52]} rotation={[0.98, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.022, 0.025, 1.25, 8]} />
                    <meshStandardMaterial color="#181b22" roughness={0.55} metalness={0.65} />
                  </mesh>
                  {/* Rubber foot */}
                  <mesh position={[0, 0.02, 1.03]}>
                    <cylinderGeometry args={[0.035, 0.04, 0.05, 8]} />
                    <meshStandardMaterial color="#0f1116" roughness={0.9} />
                  </mesh>
                </group>
              );
            })}
            {/* Center spider hub */}
            <mesh position={[0, 0.68, 0]}>
              <cylinderGeometry args={[0.06, 0.065, 0.14, 14]} />
              <meshStandardMaterial color="#232833" roughness={0.45} metalness={0.7} />
            </mesh>
            {/* Selection floor ring */}
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
                <ringGeometry args={[1.05, 1.16, 48]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} depthWrite={false} />
              </mesh>
            )}
          </group>
        )}

        {/* Telescoping Stand Riser */}
        {mode === 'studio' && (
          <mesh ref={riserRef} position={[0, 2.5, 0]} castShadow>
            <cylinderGeometry args={[0.028, 0.036, 1, 12]} />
            <meshStandardMaterial color="#1a1e26" roughness={0.48} metalness={0.75} />
          </mesh>
        )}

        {/* Articulated Strobe + Umbrella Head (local +Z points along beam direction!) */}
        <group ref={headGroupRef}>
          {/* RectAreaLight (Note: Three.js RectAreaLight shines along local -Z, so rotate Y by PI!) */}
          <rectAreaLight
            ref={rectRef}
            position={[0, 0, isShootThrough ? 0.55 : -0.1]}
            rotation={[0, Math.PI, 0]}
            width={optics.rectWidth}
            height={optics.rectHeight}
            intensity={8}
            color="#ffffff"
          />

          {/* Strobe Monolight Body & Tilt Yoke */}
          <group position={[0, -0.14, isShootThrough ? -0.22 : 0.18]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow={mode === 'studio'}>
              <cylinderGeometry args={[0.16, 0.17, 0.54, 20]} />
              <meshStandardMaterial
                color={isSelected ? '#273549' : '#1b1f27'}
                roughness={0.42}
                metalness={0.62}
              />
            </mesh>
            {/* Gold/amber accent ring on strobe */}
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.14]}>
              <cylinderGeometry args={[0.168, 0.168, 0.035, 20]} />
              <meshStandardMaterial color="#e4b363" roughness={0.35} metalness={0.7} />
            </mesh>
            {/* Modeling bulb glow */}
            <mesh position={[0, 0, isShootThrough ? 0.28 : -0.28]}>
              <sphereGeometry args={[0.085, 14, 12]} />
              <meshStandardMaterial
                color="#fff9eb"
                emissive="#ffe8be"
                emissiveIntensity={2.5}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Umbrella Central Shaft */}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]}>
            <cylinderGeometry args={[0.012, 0.012, 1.45, 8]} />
            <meshStandardMaterial color="#b4bcc9" roughness={0.25} metalness={0.9} />
          </mesh>

          {/* Umbrella Dome — oriented visually by Shoot-Through vs Bounce! */}
          <group
            position={[0, 0, isShootThrough ? 0.65 : -0.35]}
            rotation={[0, isShootThrough ? Math.PI : 0, 0]}
          >
            {/* Outer Shell (black for Bounce, translucent white diffuser for Shoot-Through) */}
            <mesh geometry={umbrellaDomeGeo}>
              {isShootThrough ? (
                <meshStandardMaterial
                  ref={emissiveMatRef}
                  color="#ffffff"
                  emissive="#fffbf5"
                  emissiveIntensity={2.5}
                  roughness={0.7}
                  transparent
                  opacity={0.94}
                  side={THREE.DoubleSide}
                  toneMapped={false}
                />
              ) : (
                <meshStandardMaterial
                  color="#14171d"
                  roughness={0.75}
                  metalness={0.15}
                  side={THREE.FrontSide}
                />
              )}
            </mesh>

            {/* Luminous Reflective Interior for White Bounce / Silver Bounce (creates crisp round catchlight!) */}
            {!isShootThrough && (
              <mesh geometry={umbrellaDomeGeo} scale={[0.988, 0.988, 0.988]}>
                <meshStandardMaterial
                  ref={emissiveMatRef}
                  color={isSilver ? '#e2eaf6' : '#ffffff'}
                  emissive={isSilver ? '#f4f9ff' : '#ffffff'}
                  emissiveIntensity={3.6}
                  roughness={isSilver ? 0.22 : 0.72}
                  metalness={isSilver ? 0.85 : 0.0}
                  side={THREE.BackSide}
                  toneMapped={false}
                />
              </mesh>
            )}

            {/* Internal Umbrella Wire Ribs */}
            {mode === 'studio' &&
              ribAngles.map((ang, i) => (
                <mesh
                  key={i}
                  rotation={[0, 0, ang]}
                  position={[0, 0, 0.15]}
                >
                  <boxGeometry args={[0.01, 1.42, 0.01]} />
                  <meshStandardMaterial color="#2a303c" roughness={0.4} metalness={0.8} />
                </mesh>
              ))}
          </group>

          {/* Optional Translucent Light-Beam Cone (Studio View Only) */}
          {mode === 'studio' && (
            <group position={[0, 0, 0.3]}>
              <mesh ref={coneRef} position={[0, 0, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[1, 1, 32, 1, true]} />
                <meshBasicMaterial
                  color={isSilver ? '#93c5fd' : '#fde68a'}
                  transparent
                  opacity={0.085}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
              {/* Crisp aim-axis indicator line (makes horizontal feathering immediately visible!) */}
              {showLightCones && (
                <mesh position={[0, 0, 2.2]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.006, 0.006, 4.4, 6]} />
                  <meshBasicMaterial
                    color="#f59e0b"
                    transparent
                    opacity={0.45}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          )}
        </group>
      </group>
    </group>
  );
};

// Keep unused constant cleanly referenced if needed
void Z_FORWARD;
