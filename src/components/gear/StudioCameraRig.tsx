import React, { useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useStudioStore } from '../../store/useStudioStore';
import { computeStudioCameraTransform } from '../../utils/lightingPhysics';

export const StudioCameraRig: React.FC = () => {
  const cameraState = useStudioStore((s) => s.camera);
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const selectGear = useStudioStore((s) => s.selectGear);

  const isSelected = selectedGear === 'camera';
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const legsGroupRef = useRef<THREE.Group>(null);

  const currentPos = useRef(new THREE.Vector3(0, 4.5, 5.4));
  const currentLook = useRef(new THREE.Vector3(0, 4.46, 0.28));
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());

  useFrame((_, delta) => {
    const tf = computeStudioCameraTransform(cameraState);
    targetPos.current.set(...tf.position);
    targetLook.current.set(...tf.lookAt);

    const lambda = 9.5;
    const dt = Math.min(delta, 0.05);
    const alpha = 1 - Math.exp(-lambda * dt);
    currentPos.current.lerp(targetPos.current, alpha);
    currentLook.current.lerp(targetLook.current, alpha);

    if (rootRef.current) {
      rootRef.current.position.set(currentPos.current.x, 0, currentPos.current.z);
    }
    if (legsGroupRef.current) {
      const h = Math.max(1.5, currentPos.current.y - 0.22);
      legsGroupRef.current.scale.set(1, h / 4.2, 1);
    }
    if (headRef.current) {
      headRef.current.position.set(0, currentPos.current.y, 0);
      headRef.current.lookAt(currentLook.current);
    }
  });

  const lensLength =
    cameraState.focalLength === 105
      ? 0.56
      : cameraState.focalLength === 85
        ? 0.44
        : cameraState.focalLength === 50
          ? 0.3
          : 0.22;

  const handleSelect = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    selectGear('camera');
  };

  return (
    <group ref={rootRef} name="StudioCameraTripod" onClick={handleSelect}>
      {/* 3-Legged Heavy Studio Tripod */}
      <group ref={legsGroupRef}>
        {[0, 1, 2].map((i) => {
          const ang = (i / 3) * Math.PI * 2 + Math.PI / 6;
          return (
            <group key={i} rotation={[0, ang, 0]}>
              <mesh position={[0, 2.05, 0.56]} rotation={[0.26, 0, 0]} castShadow>
                <cylinderGeometry args={[0.026, 0.032, 4.25, 10]} />
                <meshStandardMaterial color="#181c23" roughness={0.48} metalness={0.72} />
              </mesh>
            </group>
          );
        })}
        {/* Center tripod apex & column */}
        <mesh position={[0, 4.1, 0]}>
          <cylinderGeometry args={[0.085, 0.1, 0.22, 16]} />
          <meshStandardMaterial color="#232834" roughness={0.4} metalness={0.75} />
        </mesh>
      </group>

      {/* Selection ring */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[1.05, 1.15, 48]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}

      {/* Camera Body + Telephoto/Macro Lens (local +Z points at subject via lookAt!) */}
      <group ref={headRef}>
        {/* Ball head mount */}
        <mesh position={[0, -0.14, 0]}>
          <sphereGeometry args={[0.085, 16, 14]} />
          <meshStandardMaterial color="#202530" roughness={0.35} metalness={0.8} />
        </mesh>

        {/* Camera Body */}
        <mesh position={[0, 0.02, -0.06]} castShadow>
          <boxGeometry args={[0.42, 0.28, 0.22]} />
          <meshStandardMaterial
            color={isSelected ? '#273549' : '#161920'}
            roughness={0.55}
            metalness={0.35}
          />
        </mesh>

        {/* Pentaprism EVF hump */}
        <mesh position={[0, 0.19, -0.05]}>
          <boxGeometry args={[0.16, 0.09, 0.18]} />
          <meshStandardMaterial color="#1b1f28" roughness={0.45} metalness={0.45} />
        </mesh>

        {/* Rear LCD screen */}
        <mesh position={[0, 0.01, -0.175]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.26, 0.18]} />
          <meshBasicMaterial color="#1e293b" />
        </mesh>

        {/* Lens Barrel (scales cleanly with 50mm / 85mm / 105mm macro) */}
        <mesh position={[0, 0.01, 0.06 + lensLength * 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.115, 0.12, lensLength, 24]} />
          <meshStandardMaterial color="#171b22" roughness={0.38} metalness={0.62} />
        </mesh>

        {/* Pro lens red/gold accent ring */}
        <mesh
          position={[0, 0.01, 0.06 + lensLength * 0.84]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.118, 0.118, 0.022, 24]} />
          <meshStandardMaterial color="#e4b363" roughness={0.32} metalness={0.75} />
        </mesh>

        {/* Front Glass Element */}
        <mesh position={[0, 0.01, 0.062 + lensLength]} rotation={[0, 0, 0]}>
          <circleGeometry args={[0.095, 24]} />
          <meshPhysicalMaterial
            color="#0b1726"
            roughness={0.05}
            metalness={0.3}
            clearcoat={1}
          />
        </mesh>
      </group>
    </group>
  );
};
