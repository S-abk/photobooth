import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { animatedStudioState } from '../../store/animatedStudioState';
import { useStudioStore } from '../../store/useStudioStore';
import { isReflectorOwned } from '../../utils/kitMatcher';
import {
  REFLECTOR_PROPS,
  computeReflectorBounce,
  computeReflectorNormal,
} from '../../utils/lightingPhysics';

interface ReflectorRigProps {
  mode: 'studio' | 'preview';
}

const Y_UP = new THREE.Vector3(0, 1, 0);

/**
 * Generates a curved clamshell / eyelighter-style beauty reflector panel
 * (width ~2.05 ft, height ~0.78 ft, subtle concave arc facing +Z in local panel space).
 * Compact vertical height guarantees the low clamshell reflector stays cleanly below
 * the bottom edge of 85mm and 105mm Camera Preview frames in Presets 1 and 3!
 */
function createCurvedReflectorGeometry(): THREE.BufferGeometry {
  const width = 2.05;
  const height = 0.78;
  const segX = 28;
  const segY = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    const ny = v * 2 - 1; // -1..1
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const nx = u * 2 - 1; // -1..1

      // Soft rounded-oval contour taper near corners
      const ovalScale = Math.sqrt(Math.max(0.2, 1 - nx * nx * 0.22));
      const x = nx * (width * 0.5);
      const y = ny * (height * 0.5) * ovalScale;
      // Gentle concave eyelighter curve wrapping light toward the eyes
      const z = (nx * nx * 0.16 + ny * ny * 0.04) * 1.0;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const ReflectorRig: React.FC<ReflectorRigProps> = ({ mode }) => {
  const surface = useStudioStore((s) => s.reflector.surface);
  const owned = useStudioStore((s) => isReflectorOwned(s.availableKit));
  const keyModifier = useStudioStore((s) => s.keyLight.modifier);
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const selectGear = useStudioStore((s) => s.selectGear);
  const showLightCones = useStudioStore((s) => s.showLightCones);

  const isSelected = owned && mode === 'studio' && selectedGear === 'reflector';
  const effectiveSurface = owned ? surface : 'off';
  const refProps = REFLECTOR_PROPS[effectiveSurface];

  const rootRef = useRef<THREE.Group>(null);
  const riserRef = useRef<THREE.Mesh>(null);
  const panelGroupRef = useRef<THREE.Group>(null);
  const rectLightRef = useRef<THREE.RectAreaLight>(null);
  const fillSpotRef = useRef<THREE.SpotLight>(null);
  const fillTarget = useMemo(() => new THREE.Object3D(), []);
  const frontMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const bounceArrowRef = useRef<THREE.Group>(null);

  const panelGeo = useMemo(() => createCurvedReflectorGeometry(), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpMat = useMemo(() => new THREE.Matrix4(), []);

  useEffect(() => {
    return () => {
      panelGeo.dispose();
    };
  }, [panelGeo]);

  useFrame(() => {
    const pos = animatedStudioState.refPos;
    const tilt = animatedStudioState.refTilt;
    const yaw = animatedStudioState.refYaw;

    if (rootRef.current) {
      rootRef.current.visible = owned;
      rootRef.current.position.set(pos[0], 0, pos[2]);
    }
    if (riserRef.current) {
      const h = Math.max(0.8, pos[1] - 0.12);
      riserRef.current.scale.set(1, h, 1);
      riserRef.current.position.y = h * 0.5;
    }

    const normal = computeReflectorNormal({
      surface,
      position: pos,
      tiltAngle: tilt,
      yawAngle: yaw,
    });

    if (panelGroupRef.current) {
      panelGroupRef.current.position.set(0, pos[1], 0);
      // Orient local +Z of panel along surface normal
      tmpMat.lookAt(new THREE.Vector3(0, 0, 0), normal.clone().negate(), Y_UP);
      tmpQuat.setFromRotationMatrix(tmpMat);
      panelGroupRef.current.quaternion.copy(tmpQuat);
    }

    // Dynamically calculate physically linked bounce fill from Key Strobe
    const bounce = computeReflectorBounce(
      {
        power: animatedStudioState.keyPower,
        position: animatedStudioState.keyPos,
        verticalTilt: animatedStudioState.keyVerticalTilt,
        horizontalFeather: animatedStudioState.keyHorizontalFeather,
        modifier: keyModifier,
      },
      {
        surface: effectiveSurface,
        position: pos,
        tiltAngle: tilt,
        yawAngle: yaw,
      }
    );

    if (rectLightRef.current) {
      rectLightRef.current.intensity = bounce.intensity;
      rectLightRef.current.color.set(bounce.color);
    }

    if (fillSpotRef.current) {
      fillSpotRef.current.position.set(pos[0], pos[1], pos[2]);
      fillTarget.position.set(
        pos[0] + normal.x * 2.5,
        pos[1] + normal.y * 2.5,
        pos[2] + normal.z * 2.5
      );
      fillTarget.updateMatrixWorld();
      fillSpotRef.current.target = fillTarget;
      fillSpotRef.current.intensity = bounce.spotFillIntensity;
      fillSpotRef.current.color.set(bounce.color);
    }

    if (frontMatRef.current) {
      frontMatRef.current.color.set(refProps.panelColor);
      frontMatRef.current.metalness = refProps.metalness;
      frontMatRef.current.roughness = refProps.roughness;
      frontMatRef.current.emissive.set(refProps.emissiveTint);
      frontMatRef.current.emissiveIntensity =
        effectiveSurface === 'off' ? 0 : bounce.emissiveIntensity;
    }

    if (bounceArrowRef.current) {
      bounceArrowRef.current.visible =
        owned && mode === 'studio' && showLightCones && effectiveSurface !== 'off' && bounce.bouncePercent > 1;
    }
  });

  const handleSelect = (e: ThreeEvent<MouseEvent>) => {
    if (mode !== 'studio' || !owned) return;
    e.stopPropagation();
    selectGear('reflector');
  };

  return (
    <group name="ReflectorFillRig">
      {/* Linked soft bounce fill SpotLight (no shadow to avoid sharp bounce artifacts) */}
      <primitive object={fillTarget} />
      <spotLight
        ref={fillSpotRef}
        angle={Math.PI * 0.42}
        penumbra={1.0}
        distance={10}
        decay={2}
        castShadow={false}
      />

      <group ref={rootRef} onClick={handleSelect}>
        {/* Low Studio Stand Base (Studio View only) */}
        {mode === 'studio' && (
          <group position={[0, 0.02, 0]}>
            {[0, 1, 2].map((idx) => {
              const ang = (idx / 3) * Math.PI * 2 + 0.5;
              return (
                <group key={idx} rotation={[0, ang, 0]}>
                  <mesh position={[0, 0.22, 0.34]} rotation={[1.0, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.016, 0.02, 0.8, 8]} />
                    <meshStandardMaterial color="#181b22" roughness={0.55} metalness={0.65} />
                  </mesh>
                </group>
              );
            })}
            {isSelected && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
                <ringGeometry args={[0.72, 0.82, 40]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} depthWrite={false} />
              </mesh>
            )}
          </group>
        )}

        {/* Stand Riser */}
        {mode === 'studio' && (
          <mesh ref={riserRef} position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.026, 1, 10]} />
            <meshStandardMaterial color="#1a1e26" roughness={0.48} metalness={0.72} />
          </mesh>
        )}

        {/* Articulated Curved Reflector Panel (local +Z faces bounce direction) */}
        <group ref={panelGroupRef}>
          {/* Linked RectAreaLight parented directly to the reflector (shines along local +Z via PI Y-rot) */}
          <rectAreaLight
            ref={rectLightRef}
            position={[0, 0, 0.08]}
            rotation={[0, Math.PI, 0]}
            width={2.0}
            height={0.78}
            intensity={0}
            color="#ffffff"
          />

          {/* Reflective Front Surface (also creates lower crescent catchlight in cornea CubeCamera!) */}
          <mesh geometry={panelGeo}>
            <meshStandardMaterial
              ref={frontMatRef}
              color={refProps.panelColor}
              metalness={refProps.metalness}
              roughness={refProps.roughness}
              emissive={refProps.emissiveTint}
              emissiveIntensity={0}
              side={THREE.FrontSide}
              toneMapped={false}
            />
          </mesh>

          {/* Matte Black Backing Shell & Frame Rib */}
          <mesh geometry={panelGeo} position={[0, 0, -0.012]}>
            <meshStandardMaterial
              color={isSelected ? '#28364a' : '#14171d'}
              roughness={0.82}
              metalness={0.2}
              side={THREE.BackSide}
            />
          </mesh>

          {/* Horizontal Aluminum Spine Bar behind panel */}
          <mesh position={[0, 0, -0.035]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 1.9, 10]} />
            <meshStandardMaterial color="#272c38" roughness={0.4} metalness={0.75} />
          </mesh>

          {/* Optional Bounce Direction Indicator Cone (Studio View only) */}
          {mode === 'studio' && (
            <group ref={bounceArrowRef} position={[0, 0, 0.08]}>
              <mesh position={[0, 0, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.72, 1.4, 24, 1, true]} />
                <meshBasicMaterial
                  color={
                    surface === 'gold'
                      ? '#f59e0b'
                      : surface === 'silver'
                        ? '#93c5fd'
                        : '#e2e8f0'
                  }
                  transparent
                  opacity={0.07}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
              <mesh position={[0, 0, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 1.3, 6]} />
                <meshBasicMaterial
                  color={surface === 'gold' ? '#fbbf24' : '#38bdf8'}
                  transparent
                  opacity={0.55}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}
        </group>
      </group>
    </group>
  );
};
