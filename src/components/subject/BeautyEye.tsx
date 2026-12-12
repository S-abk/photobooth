import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  HEAD_ANATOMY,
  getLowerEyelidGeometry,
  getUpperEyelidGeometry,
} from '../../geometry/proceduralHead';
import { getLashGeometries } from '../../geometry/proceduralLashes';
import { getIrisTexture } from '../../geometry/proceduralTextures';
import { animatedStudioState } from '../../store/animatedStudioState';
import type { LashStyle } from '../../types/studio';

interface BeautyEyeProps {
  side: 'left' | 'right';
  lashStyle: LashStyle;
  skinMaterial: THREE.MeshPhysicalMaterial;
  corneaEnvMap: THREE.Texture | null;
}

let cachedIrisCapGeo: THREE.BufferGeometry | null = null;

/**
 * Builds a convex spherical iris cap oriented toward +Z (hugging the front of the sclera
 * at r = EYE_RADIUS * 1.012 so the sclera NEVER pokes through the iris!).
 * Planar UVs map the radial iris texture cleanly from center pupil to outer limbal ring.
 */
function getIrisCapGeometry(): THREE.BufferGeometry {
  if (cachedIrisCapGeo) return cachedIrisCapGeo;

  const r = HEAD_ANATOMY.EYE_RADIUS * 1.012;
  const maxTheta = 0.56; // Covers ~53% of eyeball radius cleanly
  const radialSegs = 16;
  const angularSegs = 48;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ir = 0; ir <= radialSegs; ir++) {
    const rt = ir / radialSegs; // 0 = center pupil, 1 = limbal ring edge
    const theta = rt * maxTheta;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    for (let ia = 0; ia <= angularSegs; ia++) {
      const ang = (ia / angularSegs) * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      const x = r * sinT * cosA;
      const y = r * sinT * sinA;
      const z = r * cosT;

      positions.push(x, y, z);
      uvs.push(0.5 + rt * 0.5 * cosA, 0.5 + rt * 0.5 * sinA);
    }
  }

  const stride = angularSegs + 1;
  for (let ir = 0; ir < radialSegs; ir++) {
    for (let ia = 0; ia < angularSegs; ia++) {
      const a = ir * stride + ia;
      const b = a + 1;
      const c = a + stride;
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

  cachedIrisCapGeo = geo;
  return geo;
}

export const BeautyEye: React.FC<BeautyEyeProps> = ({
  side,
  lashStyle,
  skinMaterial,
  corneaEnvMap,
}) => {
  const sideSign: -1 | 1 = side === 'left' ? -1 : 1;
  const xPos = sideSign * HEAD_ANATOMY.EYE_X;

  const eyeballRef = useRef<THREE.Group>(null);
  const upperLidPivotRef = useRef<THREE.Group>(null);

  const irisTexture = useMemo(() => getIrisTexture(), []);
  const irisCapGeo = useMemo(() => getIrisCapGeometry(), []);
  const upperLidGeo = useMemo(() => getUpperEyelidGeometry(), []);
  const lowerLidGeo = useMemo(() => getLowerEyelidGeometry(), []);
  const lashes = useMemo(() => getLashGeometries(lashStyle, sideSign), [lashStyle, sideSign]);

  // Animate articulated upper eyelid closure & subtle downward eyeball gaze in real time
  useFrame(() => {
    const closure01 = THREE.MathUtils.clamp(animatedStudioState.eyelidClosure / 100, 0, 0.85);
    if (upperLidPivotRef.current) {
      // 0% Open: upper lid rests naturally at -10 deg (kissing top edge of dark iris)
      // 70% Relaxed Lash-Mapping: upper lid drapes smoothly down to +32 deg over cornea
      const lidPitchRad = THREE.MathUtils.degToRad(-10 + closure01 * 60);
      upperLidPivotRef.current.rotation.x = lidPitchRad;
    }
    if (eyeballRef.current) {
      eyeballRef.current.rotation.x = THREE.MathUtils.degToRad(closure01 * 16);
    }
  });

  const eyeR = HEAD_ANATOMY.EYE_RADIUS;

  return (
    <group position={[xPos, HEAD_ANATOMY.EYE_Y, HEAD_ANATOMY.EYE_Z]}>
      {/* Articulated Eyeball: Natural Sclera + Curved Deep Espresso Iris + Optical Catchlight Cornea */}
      <group ref={eyeballRef}>
        {/* Sclera */}
        <mesh castShadow={false} receiveShadow>
          <sphereGeometry args={[eyeR, 36, 32]} />
          <meshPhysicalMaterial
            color="#e9e4dc"
            roughness={0.28}
            metalness={0}
            clearcoat={0.35}
            clearcoatRoughness={0.14}
            envMap={corneaEnvMap}
            envMapIntensity={0.1}
          />
        </mesh>

        {/* Convex Curved Dark Espresso Iris Cap (sits cleanly outside sclera with zero poke-through!) */}
        <mesh geometry={irisCapGeo}>
          <meshPhysicalMaterial
            map={irisTexture}
            roughness={0.24}
            metalness={0.0}
            clearcoat={0.5}
            clearcoatRoughness={0.04}
            envMap={corneaEnvMap}
            envMapIntensity={0.18}
          />
        </mesh>

        {/*
          Optical Wet Cornea Catchlight Shell:
          Pure-black base with AdditiveBlending + sharp clearcoat dielectric reflection
          so dark room areas add zero fog over the deep dark iris while bright studio
          emitters (Umbrella + lower Clamshell Reflector) pop as crisp single & dual catchlights!
        */}
        <mesh position={[0, 0, eyeR * 0.04]} scale={[1.0, 1.0, 1.05]}>
          <sphereGeometry args={[eyeR * 1.028, 40, 32]} />
          <meshPhysicalMaterial
            color="#000000"
            transparent
            opacity={1.0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            roughness={0.015}
            metalness={0.0}
            ior={1.45}
            reflectivity={1.0}
            clearcoat={1.0}
            clearcoatRoughness={0.012}
            envMap={corneaEnvMap}
            envMapIntensity={1.65}
          />
        </mesh>
      </group>

      {/* Articulated Upper Eyelid + Curved 3D Upper Eyelashes */}
      <group ref={upperLidPivotRef} rotation={[-0.18, 0, 0]}>
        <mesh geometry={upperLidGeo} material={skinMaterial} castShadow receiveShadow />

        {/* Subtle dark lash-root waterline right along upper lid rim */}
        <mesh geometry={lashes.upper} castShadow receiveShadow={false}>
          <meshStandardMaterial
            color="#09090c"
            roughness={0.32}
            metalness={0.12}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Contoured Lower Eyelid + Curved 3D Lower Lashes */}
      <mesh geometry={lowerLidGeo} material={skinMaterial} castShadow={false} receiveShadow />
      <mesh geometry={lashes.lower} castShadow={false} receiveShadow={false}>
        <meshStandardMaterial
          color="#121116"
          roughness={0.42}
          metalness={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};
