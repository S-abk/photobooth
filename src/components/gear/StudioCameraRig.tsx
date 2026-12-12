import React, { useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useStudioStore } from '../../store/useStudioStore';
import { computeStudioCameraTransform } from '../../utils/lightingPhysics';

const TOP_COLLAR_RADIUS = 0.08;
const FOOT_RADIUS = 1.12;
const FOOT_PAD_HEIGHT = 0.05;
const FOOT_ANCHOR_Y = FOOT_PAD_HEIGHT * 0.5;
const LEG_ANGLES = [0, 1, 2].map((i) => (i / 3) * Math.PI * 2 + Math.PI / 6);

export const StudioCameraRig: React.FC = () => {
  const cameraState = useStudioStore((s) => s.camera);
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const selectGear = useStudioStore((s) => s.selectGear);

  const isSelected = selectedGear === 'camera';
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const collarRef = useRef<THREE.Group>(null);
  const columnRef = useRef<THREE.Mesh>(null);
  const legMeshRefs = useRef<Array<THREE.Mesh | null>>([null, null, null]);
  const legLockRefs = useRef<Array<THREE.Mesh | null>>([null, null, null]);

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

    const camY = Math.max(2.0, currentPos.current.y);
    // Keep top tripod collar cleanly below the ball head, scaling naturally across Low (4.12), Eye-Level (4.50), High (4.98)
    const collarY = Math.max(1.5, camY * 0.835);
    const ballBottomY = camY - 0.14;

    if (rootRef.current) {
      rootRef.current.position.set(currentPos.current.x, 0, currentPos.current.z);
    }

    if (collarRef.current) {
      collarRef.current.position.set(0, collarY, 0);
    }

    // Vertical telescoping center column from below collar up into ball head
    if (columnRef.current) {
      const colBottom = Math.max(0.4, collarY - 0.18);
      const colTop = Math.max(colBottom + 0.15, ballBottomY);
      const colHeight = colTop - colBottom;
      columnRef.current.position.set(0, colBottom + colHeight * 0.5, 0);
      columnRef.current.scale.set(1, colHeight, 1);
    }

    // Compute exact leg vector from planted floor foot (r = FOOT_RADIUS, y = FOOT_ANCHOR_Y)
    // up inward to top collar (r = TOP_COLLAR_RADIUS, y = collarY)
    const dy = collarY - FOOT_ANCHOR_Y;
    const dz = TOP_COLLAR_RADIUS - FOOT_RADIUS; // negative: legs converge inward going upward!
    const legLength = Math.hypot(dy, dz);
    const midY = (collarY + FOOT_ANCHOR_Y) * 0.5;
    const midZ = (TOP_COLLAR_RADIUS + FOOT_RADIUS) * 0.5;
    // Cylinder local +Y rotated by rx around +X aligns with (0, cos(rx), sin(rx)) -> rx = atan2(dz, dy) < 0
    const legTiltX = Math.atan2(dz, dy);

    for (let i = 0; i < 3; i++) {
      const legMesh = legMeshRefs.current[i];
      if (legMesh) {
        legMesh.position.set(0, midY, midZ);
        legMesh.rotation.set(legTiltX, 0, 0);
        legMesh.scale.set(1, legLength, 1);
      }
      const lockMesh = legLockRefs.current[i];
      if (lockMesh) {
        // Telescoping leg twist-lock collar positioned ~45% down from top collar
        const t = 0.55;
        lockMesh.position.set(
          0,
          FOOT_ANCHOR_Y + dy * t,
          FOOT_RADIUS + dz * t
        );
        lockMesh.rotation.set(legTiltX, 0, 0);
      }
    }

    if (headRef.current) {
      headRef.current.position.set(0, camY, 0);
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
      {/* 3-Legged Heavy Studio Tripod: converges at top collar & splays outward downward to y = 0 */}
      {LEG_ANGLES.map((ang, i) => (
        <group key={i} rotation={[0, ang, 0]}>
          {/* Unit-height leg tube scaled to exact collar-to-foot length in useFrame */}
          <mesh
            ref={(el) => {
              legMeshRefs.current[i] = el;
            }}
            position={[0, 1.9, 0.6]}
            rotation={[-0.26, 0, 0]}
            castShadow
          >
            <cylinderGeometry args={[0.025, 0.029, 1, 10]} />
            <meshStandardMaterial color="#181c23" roughness={0.48} metalness={0.72} />
          </mesh>

          {/* Mid-leg telescoping twist-lock sleeve */}
          <mesh
            ref={(el) => {
              legLockRefs.current[i] = el;
            }}
            position={[0, 2.0, 0.56]}
            rotation={[-0.26, 0, 0]}
          >
            <cylinderGeometry args={[0.036, 0.036, 0.14, 12]} />
            <meshStandardMaterial color="#252b37" roughness={0.4} metalness={0.78} />
          </mesh>

          {/* Rubber Tripod Foot resting flush on studio floor (y = 0) */}
          <mesh position={[0, FOOT_ANCHOR_Y, FOOT_RADIUS]} castShadow receiveShadow>
            <cylinderGeometry args={[0.042, 0.052, FOOT_PAD_HEIGHT, 12]} />
            <meshStandardMaterial color="#0e1116" roughness={0.88} metalness={0.12} />
          </mesh>
        </group>
      ))}

      {/* Top Tripod Collar / Spider Apex directly beneath camera head */}
      <group ref={collarRef} position={[0, 3.76, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.105, 0.115, 0.18, 18]} />
          <meshStandardMaterial color="#232834" roughness={0.4} metalness={0.78} />
        </mesh>
        {/* Subtle amber machined lock ring */}
        <mesh position={[0, 0.095, 0]}>
          <cylinderGeometry args={[0.072, 0.08, 0.035, 16]} />
          <meshStandardMaterial color="#e4b363" roughness={0.35} metalness={0.72} />
        </mesh>
      </group>

      {/* Vertical Telescoping Center Column connecting top collar up to camera ball head */}
      <mesh ref={columnRef} position={[0, 4.05, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.044, 1, 14]} />
        <meshStandardMaterial color="#1c202a" roughness={0.42} metalness={0.78} />
      </mesh>

      {/* Selection ring framing the 3 planted floor feet */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[FOOT_RADIUS + 0.06, FOOT_RADIUS + 0.16, 48]} />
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

        {/* Lens Barrel (scales cleanly with 35mm / 50mm / 85mm / 105mm) */}
        <mesh position={[0, 0.01, 0.06 + lensLength * 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.115, 0.12, lensLength, 24]} />
          <meshStandardMaterial color="#171b22" roughness={0.38} metalness={0.62} />
        </mesh>

        {/* Pro lens gold accent ring */}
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
