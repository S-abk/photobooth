import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BACKDROP_Z } from '../../data/presets';
import { animatedStudioState } from '../../store/animatedStudioState';

interface BackdropSweepProps {
  mode: 'studio' | 'preview';
}

/**
 * Generates a seamless curved cyclorama backdrop sweep:
 * - Vertical seamless paper wall at z = -4.0 ft (exactly 4 ft behind subject)
 * - Smooth 2.0 ft radius cove curve onto the studio floor
 * - Flat floor apron extending forward to z = +10 ft
 */
function createCycloramaGeometry(): THREE.BufferGeometry {
  const width = 16; // 16 ft wide seamless paper roll
  const wallTopY = 12.0;
  const coveRadius = 2.0;
  const wallZ = BACKDROP_Z; // -4.0 ft
  const floorEndZ = 10.5;

  const profile: Array<{ y: number; z: number }> = [];

  // Top of vertical wall down to start of cove curve
  const wallSteps = 12;
  for (let i = 0; i <= wallSteps; i++) {
    const t = i / wallSteps;
    profile.push({
      y: THREE.MathUtils.lerp(wallTopY, coveRadius, t),
      z: wallZ,
    });
  }

  // Smooth quarter-circle cove curve
  const coveSteps = 20;
  for (let i = 1; i <= coveSteps; i++) {
    const angle = (i / coveSteps) * (Math.PI * 0.5); // 0 -> PI/2
    profile.push({
      y: coveRadius - Math.sin(angle) * coveRadius,
      z: wallZ + coveRadius - Math.cos(angle) * coveRadius,
    });
  }

  // Flat studio floor sweep forward
  const floorSteps = 10;
  for (let i = 1; i <= floorSteps; i++) {
    const t = i / floorSteps;
    profile.push({
      y: 0,
      z: THREE.MathUtils.lerp(wallZ + coveRadius, floorEndZ, t),
    });
  }

  const segX = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy < profile.length; iy++) {
    const pt = profile[iy];
    const v = iy / (profile.length - 1);
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      const x = (u - 0.5) * width;
      positions.push(x, pt.y, pt.z);
      uvs.push(u, v);
    }
  }

  const rowStride = segX + 1;
  for (let iy = 0; iy < profile.length - 1; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = a + rowStride;
      const d = c + 1;
      indices.push(a, c, d);
      indices.push(a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export const BackdropSweep: React.FC<BackdropSweepProps> = ({ mode }) => {
  const cycGeo = useMemo(() => createCycloramaGeometry(), []);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    if (matRef.current) {
      matRef.current.color.copy(animatedStudioState.backdropColor);
    }
  });

  return (
    <group name="StudioBackdropStage">
      {/* Seamless Cyclorama Paper Sweep */}
      <mesh geometry={cycGeo} receiveShadow>
        <meshStandardMaterial
          ref={matRef}
          color="#2b2f36"
          roughness={0.9}
          metalness={0.0}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Top seamless paper roll & crossbar mount (visible in Studio View) */}
      {mode === 'studio' && (
        <group position={[0, 11.95, BACKDROP_Z - 0.05]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 16.4, 24]} />
            <meshStandardMaterial color="#1f242e" roughness={0.7} metalness={0.35} />
          </mesh>
          {/* Left & Right backdrop support uprights */}
          <mesh position={[-8.1, -5.98, 0]}>
            <cylinderGeometry args={[0.055, 0.065, 12, 12]} />
            <meshStandardMaterial color="#161920" roughness={0.6} metalness={0.5} />
          </mesh>
          <mesh position={[8.1, -5.98, 0]}>
            <cylinderGeometry args={[0.055, 0.065, 12, 12]} />
            <meshStandardMaterial color="#161920" roughness={0.6} metalness={0.5} />
          </mesh>
        </group>
      )}

      {/* Subtle studio floor distance rings & 1-ft reference grid (Studio View only) */}
      {mode === 'studio' && (
        <group position={[0, 0.008, 0]}>
          <gridHelper args={[16, 16, '#394152', '#232833']} position={[0, 0, 2]} />

          {/* Concentric 2ft, 3ft, 4ft distance rings around subject origin */}
          {[2, 3, 4].map((radius) => (
            <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
              <ringGeometry args={[radius - 0.018, radius + 0.018, 72]} />
              <meshBasicMaterial
                color={radius === 4 ? '#e4b363' : '#38bdf8'}
                transparent
                opacity={radius === 4 ? 0.34 : 0.22}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
