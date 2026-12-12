import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { SKIN_TONE_PRESETS, SUBJECT_EYE_Y } from '../../data/presets';
import {
  HEAD_ANATOMY,
  getNeckBustGeometry,
  getProceduralHeadGeometry,
  getPulledBackHairGeometry,
} from '../../geometry/proceduralHead';
import { getSkinBumpTexture, getSkinRoughnessMap } from '../../geometry/proceduralTextures';
import { animatedStudioState } from '../../store/animatedStudioState';
import { useStudioStore } from '../../store/useStudioStore';
import type { LashStyle, SkinToneId } from '../../types/studio';
import { BeautyEye } from './BeautyEye';

export interface SubjectModelProps {
  skinTone: SkinToneId;
  skinOil: number;
  lashStyle: LashStyle;
  /** Optional URL to drop in a custom .glb beauty head model later */
  customGlbUrl?: string;
}

/**
 * Drop-in GLB Beauty Head Adapter:
 * Load any custom sculpted .glb bust/head (with optional named nodes 'HeadRoot', 'CorneaL', 'CorneaR')
 * and automatically apply the simulator's PBR skin-tone / roughness / cornea catchlight envMap.
 */
const GlbBeautyHeadAdapter: React.FC<{
  url: string;
  skinMaterial: THREE.MeshPhysicalMaterial;
  corneaEnvMap: THREE.Texture | null;
}> = ({ url, skinMaterial, corneaEnvMap }) => {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const name = mesh.name.toLowerCase();
        if (name.includes('cornea') || name.includes('eye_gloss')) {
          mesh.material = new THREE.MeshPhysicalMaterial({
            transparent: true,
            opacity: 0.16,
            depthWrite: false,
            roughness: 0.012,
            clearcoat: 1.0,
            clearcoatRoughness: 0.01,
            envMap: corneaEnvMap,
            envMapIntensity: 3.0,
          });
        } else if (name.includes('skin') || name.includes('head') || name.includes('face')) {
          mesh.material = skinMaterial;
        }
      }
    });
    return clone;
  }, [scene, skinMaterial, corneaEnvMap]);

  return <primitive object={cloned} />;
};

/**
 * Procedural sculpted beauty eyebrows resting cleanly on the supraorbital brow ridge.
 */
const EyebrowArc: React.FC<{ side: -1 | 1; color: string }> = ({ side, color }) => {
  const geo = useMemo(() => {
    const pts = [
      new THREE.Vector3(side * 0.044, 0.073, 0.296),
      new THREE.Vector3(side * 0.088, 0.089, 0.294),
      new THREE.Vector3(side * 0.136, 0.092, 0.268),
      new THREE.Vector3(side * 0.174, 0.076, 0.226),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 24, 0.0072, 10, false);
    // Taper eyebrow tail smoothly from medial head to lateral arch tail & flatten gently in Z
    const pos = tube.attributes.position;
    const uv = tube.attributes.uv;
    const center = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i); // 0 = inner brow, 1 = outer tail
      curve.getPointAt(THREE.MathUtils.clamp(u, 0, 1), center);
      v.fromBufferAttribute(pos, i).sub(center);
      const taper = THREE.MathUtils.lerp(1.15, 0.22, Math.pow(u, 1.25));
      v.x *= taper;
      v.y *= taper * 0.85;
      v.z *= taper * 0.45;
      pos.setXYZ(i, center.x + v.x, center.y + v.y, center.z + v.z);
    }
    tube.computeVertexNormals();
    return tube;
  }, [side]);

  return (
    <mesh geometry={geo} castShadow={false} receiveShadow>
      <meshStandardMaterial color={color} roughness={0.9} metalness={0.0} />
    </mesh>
  );
};

export const BeautySubject: React.FC<{ mode: 'studio' | 'preview'; customGlbUrl?: string }> = ({
  mode,
  customGlbUrl,
}) => {
  const skinTone = useStudioStore((s) => s.subject.skinTone);
  const skinOil = useStudioStore((s) => s.subject.skinOil);
  const lashStyle = useStudioStore((s) => s.subject.lashStyle);

  const headPivotRef = useRef<THREE.Group>(null);
  const subjectRootRef = useRef<THREE.Group>(null);
  const { gl, scene } = useThree();

  // Live CubeCamera for photorealistic shaped single & dual catchlights in the glossy corneas
  const cubeRenderTarget = useMemo(
    () =>
      new THREE.WebGLCubeRenderTarget(256, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        type: THREE.HalfFloatType,
      }),
    []
  );

  const cubeCamera = useMemo(() => {
    const cam = new THREE.CubeCamera(0.25, 25, cubeRenderTarget);
    // Only capture physical studio scene (Layer 0) — never gizmos, cones, or tripod helpers!
    cam.layers.set(0);
    return cam;
  }, [cubeRenderTarget]);

  useEffect(() => {
    return () => {
      cubeRenderTarget.dispose();
    };
  }, [cubeRenderTarget]);

  const lastBakedEnvVersion = useRef(-1);
  const lastBakeTime = useRef(0);

  // Shared procedural geometries & textures
  const headGeo = useMemo(() => getProceduralHeadGeometry(), []);
  const neckBustGeo = useMemo(() => getNeckBustGeometry(), []);
  const hairGeo = useMemo(() => getPulledBackHairGeometry(), []);
  const skinBumpMap = useMemo(() => getSkinBumpTexture(), []);
  const skinRoughnessMap = useMemo(() => getSkinRoughnessMap(), []);

  const skinPreset = SKIN_TONE_PRESETS[skinTone];

  // Shared PBR skin material (responds dynamically to Skin Tone preset & Skin Oil/Roughness slider)
  const skinMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinPreset.albedo),
      vertexColors: true,
      roughness: 0.56,
      roughnessMap: skinRoughnessMap,
      metalness: 0.0,
      bumpMap: skinBumpMap,
      bumpScale: 0.0018,
      sheen: 0.45,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color(skinPreset.sheen),
      clearcoat: 0.12,
      clearcoatRoughness: 0.35,
      ior: 1.4,
    });
  }, [skinBumpMap, skinRoughnessMap]);

  // Separate material for neck/bust (no face vertex colors)
  const neckSkinMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinPreset.albedo),
      roughness: 0.62,
      metalness: 0.0,
      bumpMap: skinBumpMap,
      bumpScale: 0.0014,
      sheen: 0.38,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(skinPreset.sheen),
      clearcoat: 0.06,
      clearcoatRoughness: 0.42,
    });
  }, [skinBumpMap]);

  // Update skin PBR properties whenever skin tone or Skin Oil/Roughness changes
  useEffect(() => {
    const oil01 = THREE.MathUtils.clamp(skinOil / 100, 0, 1);
    // Matte (0%) -> roughness 0.80, clearcoat 0.02
    // Dewy/Oily (100%) -> roughness 0.22, clearcoat 0.65 (vivid specular glare on eyelids & cheekbones!)
    const baseRoughness = THREE.MathUtils.lerp(0.82, 0.22, oil01);
    const clearcoat = THREE.MathUtils.lerp(0.02, 0.68, Math.pow(oil01, 1.15));
    const clearcoatRoughness = THREE.MathUtils.lerp(0.5, 0.11, oil01);

    skinMaterial.color.set(skinPreset.albedo);
    skinMaterial.sheenColor.set(skinPreset.sheen);
    skinMaterial.roughness = baseRoughness;
    skinMaterial.clearcoat = clearcoat;
    skinMaterial.clearcoatRoughness = clearcoatRoughness;
    skinMaterial.needsUpdate = true;

    neckSkinMaterial.color.set(skinPreset.albedo);
    neckSkinMaterial.sheenColor.set(skinPreset.sheen);
    neckSkinMaterial.roughness = THREE.MathUtils.lerp(0.84, 0.34, oil01);
    neckSkinMaterial.clearcoat = clearcoat * 0.55;
    neckSkinMaterial.clearcoatRoughness = clearcoatRoughness + 0.08;
    neckSkinMaterial.needsUpdate = true;
  }, [skinPreset, skinOil, skinMaterial, neckSkinMaterial]);

  useEffect(() => {
    return () => {
      skinMaterial.dispose();
      neckSkinMaterial.dispose();
    };
  }, [skinMaterial, neckSkinMaterial]);

  // Smoothly update head rotation & chin tilt + on-demand cornea CubeCamera catchlight bake
  useFrame(() => {
    if (headPivotRef.current) {
      // +headYaw turns face toward +X (Camera-Right); +chinTilt tilts chin UP (-X rotation)
      headPivotRef.current.rotation.y = THREE.MathUtils.degToRad(animatedStudioState.headYaw);
      headPivotRef.current.rotation.x = THREE.MathUtils.degToRad(-animatedStudioState.chinTilt);
    }

    // Only bake high-res cornea CubeCamera in Camera Preview mode (saves 50% GPU load!)
    if (mode !== 'preview') return;

    const now = performance.now();
    const envVersion = animatedStudioState.envDirtyVersion;
    if (envVersion !== lastBakedEnvVersion.current && now - lastBakeTime.current > 60) {
      lastBakedEnvVersion.current = envVersion;
      lastBakeTime.current = now;

      // Temporarily hide the subject while baking the room reflection from the exact eye position
      if (subjectRootRef.current) {
        subjectRootRef.current.visible = false;
      }
      cubeCamera.position.set(0, SUBJECT_EYE_Y, 0.26);
      const prevExposure = gl.toneMappingExposure;
      gl.toneMappingExposure = 1.0;
      cubeCamera.update(gl, scene);
      gl.toneMappingExposure = prevExposure;
      if (subjectRootRef.current) {
        subjectRootRef.current.visible = true;
      }
    }
  });

  return (
    <group ref={subjectRootRef} position={[0, 0, 0]} name="BeautySubjectRoot">
      {/* Matte Studio Bust Plinth (floor y=0 up to bust base y=3.58 ft) */}
      <group position={[0, 0, -0.045]}>
        {/* Weighted circular studio pedestal base */}
        <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.72, 0.78, 0.1, 40]} />
          <meshStandardMaterial color="#181b21" roughness={0.78} metalness={0.22} />
        </mesh>
        {/* Sleek column riser */}
        <mesh position={[0, 1.82, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.17, 0.21, 3.5, 32]} />
          <meshStandardMaterial color="#1c2028" roughness={0.74} metalness={0.18} />
        </mesh>
        {/* Collar transition ring under shoulders */}
        <mesh position={[0, 3.55, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.38, 0.22, 0.16, 36]} />
          <meshStandardMaterial color="#171a21" roughness={0.82} metalness={0.12} />
        </mesh>
      </group>

      {/* Bust & Head positioned so eyes are at exact SUBJECT_EYE_Y (4.50 ft) */}
      <group position={[0, SUBJECT_EYE_Y, 0]}>
        {/* Static Lower Neck & Upper Shoulders Bust */}
        <mesh geometry={neckBustGeo} material={neckSkinMaterial} castShadow receiveShadow />

        {/* Articulated Head Pivot (rotates smoothly for Head Yaw & Chin Tilt!) */}
        <group
          ref={headPivotRef}
          position={[0, HEAD_ANATOMY.HEAD_PIVOT_Y, HEAD_ANATOMY.HEAD_PIVOT_Z]}
        >
          <group position={[0, -HEAD_ANATOMY.HEAD_PIVOT_Y, -HEAD_ANATOMY.HEAD_PIVOT_Z]}>
            {customGlbUrl ? (
              <GlbBeautyHeadAdapter
                url={customGlbUrl}
                skinMaterial={skinMaterial}
                corneaEnvMap={cubeRenderTarget.texture}
              />
            ) : (
              <>
                {/* Sculpted Beauty Head */}
                <mesh
                  geometry={headGeo}
                  material={skinMaterial}
                  castShadow
                  receiveShadow
                  name="ProceduralHeadMesh"
                />

                {/* Sleek Pulled-Back Beauty Hair */}
                <mesh geometry={hairGeo} castShadow receiveShadow>
                  <meshPhysicalMaterial
                    color="#171312"
                    roughness={0.44}
                    metalness={0.08}
                    sheen={0.55}
                    sheenRoughness={0.45}
                    sheenColor="#3f332d"
                    clearcoat={0.2}
                    clearcoatRoughness={0.45}
                  />
                </mesh>

                {/* Sculpted Eyebrows */}
                <EyebrowArc side={-1} color={skinPreset.browColor} />
                <EyebrowArc side={1} color={skinPreset.browColor} />

                {/* Left & Right Multi-Layer Eyes with Articulated Eyelids, Glossy Corneas & 3D Lashes */}
                <BeautyEye
                  side="left"
                  lashStyle={lashStyle}
                  skinMaterial={skinMaterial}
                  corneaEnvMap={cubeRenderTarget.texture}
                />
                <BeautyEye
                  side="right"
                  lashStyle={lashStyle}
                  skinMaterial={skinMaterial}
                  corneaEnvMap={cubeRenderTarget.texture}
                />
              </>
            )}
          </group>
        </group>
      </group>
    </group>
  );
};
