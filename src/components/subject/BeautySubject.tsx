import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SKIN_TONE_PRESETS, SUBJECT_EYE_Y } from '../../data/presets';
import {
  HEAD_ANATOMY,
  getNeckBustGeometry,
  getProceduralHeadGeometry,
  getPulledBackHairGeometry,
} from '../../geometry/proceduralHead';
import {
  getSkinBumpTexture,
  getSkinClearcoatMap,
  getSkinRoughnessMap,
} from '../../geometry/proceduralTextures';
import { animatedStudioState } from '../../store/animatedStudioState';
import { useStudioStore } from '../../store/useStudioStore';
import { getWebGLCapabilities } from '../../utils/webglSupport';
import { BeautyEye } from './BeautyEye';

interface GlbAdapterProps {
  url: string;
  scale: number;
  heightOffset: number;
  corneaEnvMap: THREE.Texture | null;
  onError: (message: string) => void;
}

/**
 * Custom .glb / .gltf Subject Adapter:
 * - Loads local blob URL via Three.js GLTFLoader with full error capture and GPU disposal
 * - Auto-normalizes bounding box so any imported head or bust scales to studio proportions,
 *   faces +Z, centers on X/Z, and aligns its eye level near y = 4.50 ft
 * - Supports live Scale (0.5x-2.0x) and Height Offset (-0.5 to +0.5 ft) calibration
 * - Enables studio shadow casting & receiving across all imported meshes
 */
const GlbBeautyHeadAdapter: React.FC<GlbAdapterProps> = ({
  url,
  scale,
  heightOffset,
  corneaEnvMap,
  onError,
}) => {
  const [normalizedGroup, setNormalizedGroup] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    let loadedRoot: THREE.Object3D | null = null;

    loader.load(
      url,
      (gltf) => {
        if (cancelled) return;
        const model = gltf.scene;
        loadedRoot = model;

        // Ensure world matrices & shadows are cleanly configured
        model.updateMatrixWorld(true);
        let meshCount = 0;
        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            meshCount += 1;
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const name = mesh.name.toLowerCase();
            if ((name.includes('cornea') || name.includes('eye_gloss')) && corneaEnvMap) {
              const mat = mesh.material;
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.envMap = corneaEnvMap;
                mat.envMapIntensity = Math.max(mat.envMapIntensity, 1.4);
                mat.needsUpdate = true;
              }
            }
          }
        });

        if (meshCount === 0) {
          onError('This .glb/.gltf file contains no renderable 3D meshes.');
          return;
        }

        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        const rawHeight = Math.max(size.y, 0.0001);
        const rawWidth = Math.max(size.x, size.z, 0.0001);
        const aspect = rawHeight / rawWidth;

        // Distinguish standalone head vs head+shoulders bust for clean studio proportions (in feet)
        const targetHeightFt = aspect > 1.32 ? 1.32 : 0.82;
        const normScale = targetHeightFt / rawHeight;

        // Place estimated eye line (approx 30% down from crown on bust, 45% on head) at local y = 0 (world 4.50 ft)
        const eyeRatioFromTop = aspect > 1.32 ? 0.3 : 0.45;
        const eyeYRaw = box.max.y - rawHeight * eyeRatioFromTop;

        const wrapper = new THREE.Group();
        wrapper.name = 'NormalizedCustomGlbSubject';
        model.scale.setScalar(normScale);
        model.position.set(
          -center.x * normScale,
          -eyeYRaw * normScale,
          -center.z * normScale
        );
        wrapper.add(model);

        setNormalizedGroup(wrapper);
      },
      undefined,
      (err) => {
        if (cancelled) return;
        const reason =
          err instanceof Error ? err.message : 'Unable to parse 3D model file.';
        onError(`Failed to load custom subject: ${reason}`);
      }
    );

    return () => {
      cancelled = true;
      setNormalizedGroup(null);
      if (loadedRoot) {
        loadedRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry?.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => m?.dispose());
          }
        });
      }
    };
  }, [url, corneaEnvMap, onError]);

  if (!normalizedGroup) return null;

  return (
    <group position={[0, heightOffset, 0]} scale={[scale, scale, scale]}>
      <primitive object={normalizedGroup} />
    </group>
  );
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
    const pos = tube.attributes.position;
    const uv = tube.attributes.uv;
    const center = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i);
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

export const BeautySubject: React.FC<{ mode: 'studio' | 'preview' }> = ({ mode }) => {
  const skinTone = useStudioStore((s) => s.subject.skinTone);
  const skinOil = useStudioStore((s) => s.subject.skinOil);
  const lashStyle = useStudioStore((s) => s.subject.lashStyle);
  const customSubject = useStudioStore((s) => s.customSubject);
  const setCustomGlbError = useStudioStore((s) => s.setCustomGlbError);

  const headPivotRef = useRef<THREE.Group>(null);
  const subjectRootRef = useRef<THREE.Group>(null);
  const { gl, scene } = useThree();

  // Live CubeCamera for photorealistic shaped single & dual catchlights in the glossy corneas
  // Automatically lowers resolution (64) & target format on software/low-end WebGL renderers
  const webglCaps = useMemo(() => getWebGLCapabilities(), []);
  const cubeRenderTarget = useMemo(
    () =>
      new THREE.WebGLCubeRenderTarget(webglCaps.cubeCameraSize, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
        type: webglCaps.cubeRenderTargetType,
      }),
    [webglCaps.cubeCameraSize, webglCaps.cubeRenderTargetType]
  );

  const cubeCamera = useMemo(() => {
    const cam = new THREE.CubeCamera(0.25, 25, cubeRenderTarget);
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

  // Shared procedural geometries & maps
  const headGeo = useMemo(() => getProceduralHeadGeometry(), []);
  const neckBustGeo = useMemo(() => getNeckBustGeometry(), []);
  const hairGeo = useMemo(() => getPulledBackHairGeometry(), []);
  const skinBumpMap = useMemo(() => getSkinBumpTexture(), []);
  const skinRoughnessMap = useMemo(() => getSkinRoughnessMap(), []);
  const skinClearcoatMap = useMemo(() => getSkinClearcoatMap(), []);

  const skinPreset = SKIN_TONE_PRESETS[skinTone];

  // Primary Facial PBR Skin Material (weighted T-zone/eyelid/cheekbone clearcoat & warm undertone sheen)
  const skinMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinPreset.albedo),
      vertexColors: true,
      roughness: 0.56,
      roughnessMap: skinRoughnessMap,
      metalness: 0.0,
      bumpMap: skinBumpMap,
      bumpScale: 0.002,
      sheen: skinPreset.sheenStrength,
      sheenRoughness: skinPreset.sheenRoughness,
      sheenColor: new THREE.Color(skinPreset.sheen),
      clearcoat: 0.25,
      clearcoatMap: skinClearcoatMap,
      clearcoatRoughness: 0.28,
      specularIntensity: 0.72,
      specularColor: new THREE.Color(skinPreset.specularTint),
      ior: 1.42,
    });
  }, [skinBumpMap, skinRoughnessMap, skinClearcoatMap]);

  // Dedicated Eyelid PBR Material (weighted slightly higher for realistic eyelid glare & feathering preview)
  const eyelidSkinMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinPreset.albedo),
      vertexColors: true,
      roughness: 0.46,
      metalness: 0.0,
      bumpMap: skinBumpMap,
      bumpScale: 0.0014,
      sheen: skinPreset.sheenStrength,
      sheenRoughness: skinPreset.sheenRoughness,
      sheenColor: new THREE.Color(skinPreset.sheen),
      clearcoat: 0.34,
      clearcoatRoughness: 0.22,
      specularIntensity: 0.85,
      specularColor: new THREE.Color(skinPreset.specularTint),
      ior: 1.43,
    });
  }, [skinBumpMap]);

  // Neck & Upper Shoulders PBR Skin Material
  const neckSkinMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(skinPreset.albedo),
      roughness: 0.64,
      metalness: 0.0,
      bumpMap: skinBumpMap,
      bumpScale: 0.0014,
      sheen: skinPreset.sheenStrength * 0.85,
      sheenRoughness: skinPreset.sheenRoughness + 0.06,
      sheenColor: new THREE.Color(skinPreset.sheen),
      clearcoat: 0.08,
      clearcoatRoughness: 0.44,
      specularIntensity: 0.52,
      specularColor: new THREE.Color(skinPreset.specularTint),
      ior: 1.4,
    });
  }, [skinBumpMap]);

  // Calibrate skin PBR roughness, warm undertone sheen, and eyelid/T-zone clearcoat dynamically
  useEffect(() => {
    const oil01 = THREE.MathUtils.clamp(skinOil / 100, 0, 1);

    // Facial skin (clearcoatMap concentrates glare on eyelids, nose bridge, forehead & cheekbones)
    const faceRoughness = THREE.MathUtils.lerp(0.8, 0.24, oil01);
    const faceClearcoat = THREE.MathUtils.lerp(0.06, 0.88, Math.pow(oil01, 1.05));
    const faceClearcoatRough = THREE.MathUtils.lerp(0.46, 0.09, oil01);

    skinMaterial.color.set(skinPreset.albedo);
    skinMaterial.sheen = skinPreset.sheenStrength;
    skinMaterial.sheenRoughness = skinPreset.sheenRoughness;
    skinMaterial.sheenColor.set(skinPreset.sheen);
    skinMaterial.specularColor.set(skinPreset.specularTint);
    skinMaterial.roughness = faceRoughness;
    skinMaterial.clearcoat = faceClearcoat;
    skinMaterial.clearcoatRoughness = faceClearcoatRough;
    skinMaterial.needsUpdate = true;

    // Eyelids carry slightly higher specular responsiveness so umbrella feathering visibly breaks eyelid glare
    eyelidSkinMaterial.color.set(skinPreset.albedo);
    eyelidSkinMaterial.sheen = skinPreset.sheenStrength;
    eyelidSkinMaterial.sheenRoughness = skinPreset.sheenRoughness;
    eyelidSkinMaterial.sheenColor.set(skinPreset.sheen);
    eyelidSkinMaterial.specularColor.set(skinPreset.specularTint);
    eyelidSkinMaterial.roughness = THREE.MathUtils.lerp(0.72, 0.18, oil01);
    eyelidSkinMaterial.clearcoat = THREE.MathUtils.lerp(0.1, 0.96, Math.pow(oil01, 0.95));
    eyelidSkinMaterial.clearcoatRoughness = THREE.MathUtils.lerp(0.4, 0.08, oil01);
    eyelidSkinMaterial.needsUpdate = true;

    // Neck/bust remains slightly softer matte-satin
    neckSkinMaterial.color.set(skinPreset.albedo);
    neckSkinMaterial.sheen = skinPreset.sheenStrength * 0.85;
    neckSkinMaterial.sheenRoughness = skinPreset.sheenRoughness + 0.06;
    neckSkinMaterial.sheenColor.set(skinPreset.sheen);
    neckSkinMaterial.specularColor.set(skinPreset.specularTint);
    neckSkinMaterial.roughness = THREE.MathUtils.lerp(0.84, 0.38, oil01);
    neckSkinMaterial.clearcoat = faceClearcoat * 0.42;
    neckSkinMaterial.clearcoatRoughness = faceClearcoatRough + 0.1;
    neckSkinMaterial.needsUpdate = true;
  }, [skinPreset, skinOil, skinMaterial, eyelidSkinMaterial, neckSkinMaterial]);

  useEffect(() => {
    return () => {
      skinMaterial.dispose();
      eyelidSkinMaterial.dispose();
      neckSkinMaterial.dispose();
    };
  }, [skinMaterial, eyelidSkinMaterial, neckSkinMaterial]);

  // Smoothly update head rotation & chin tilt + on-demand cornea CubeCamera catchlight bake
  useFrame(() => {
    if (headPivotRef.current) {
      headPivotRef.current.rotation.y = THREE.MathUtils.degToRad(animatedStudioState.headYaw);
      headPivotRef.current.rotation.x = THREE.MathUtils.degToRad(-animatedStudioState.chinTilt);
    }

    if (mode !== 'preview') return;

    const now = performance.now();
    const envVersion = animatedStudioState.envDirtyVersion;
    if (envVersion !== lastBakedEnvVersion.current && now - lastBakeTime.current > 60) {
      lastBakedEnvVersion.current = envVersion;
      lastBakeTime.current = now;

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

  const hasCustomGlb = Boolean(customSubject.url);

  return (
    <group ref={subjectRootRef} position={[0, 0, 0]} name="BeautySubjectRoot">
      {/* Matte Studio Bust Plinth (floor y=0 up to bust base y=3.58 ft) */}
      <group position={[0, 0, -0.045]}>
        <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.72, 0.78, 0.1, 40]} />
          <meshStandardMaterial color="#181b21" roughness={0.78} metalness={0.22} />
        </mesh>
        <mesh position={[0, 1.82, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.17, 0.21, 3.5, 32]} />
          <meshStandardMaterial color="#1c2028" roughness={0.74} metalness={0.18} />
        </mesh>
        <mesh position={[0, 3.55, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[0.38, 0.22, 0.16, 36]} />
          <meshStandardMaterial color="#171a21" roughness={0.82} metalness={0.12} />
        </mesh>
      </group>

      {/* Bust & Head positioned so eye level aligns at exact SUBJECT_EYE_Y (4.50 ft) */}
      <group position={[0, SUBJECT_EYE_Y, 0]}>
        {/* Static Lower Neck & Shoulders Bust (hidden when a custom .glb subject is active) */}
        {!hasCustomGlb && (
          <mesh geometry={neckBustGeo} material={neckSkinMaterial} castShadow receiveShadow />
        )}

        {/* Articulated Head Pivot — drives Head Rotation (Yaw) & Chin Tilt for BOTH procedural and custom .glb */}
        <group
          ref={headPivotRef}
          position={[0, HEAD_ANATOMY.HEAD_PIVOT_Y, HEAD_ANATOMY.HEAD_PIVOT_Z]}
        >
          <group position={[0, -HEAD_ANATOMY.HEAD_PIVOT_Y, -HEAD_ANATOMY.HEAD_PIVOT_Z]}>
            {hasCustomGlb && customSubject.url ? (
              <GlbBeautyHeadAdapter
                url={customSubject.url}
                scale={customSubject.scale}
                heightOffset={customSubject.heightOffset}
                corneaEnvMap={cubeRenderTarget.texture}
                onError={setCustomGlbError}
              />
            ) : (
              <>
                <mesh
                  geometry={headGeo}
                  material={skinMaterial}
                  castShadow
                  receiveShadow
                  name="ProceduralHeadMesh"
                />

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

                <EyebrowArc side={-1} color={skinPreset.browColor} />
                <EyebrowArc side={1} color={skinPreset.browColor} />

                <BeautyEye
                  side="left"
                  lashStyle={lashStyle}
                  eyelidMaterial={eyelidSkinMaterial}
                  corneaEnvMap={cubeRenderTarget.texture}
                />
                <BeautyEye
                  side="right"
                  lashStyle={lashStyle}
                  eyelidMaterial={eyelidSkinMaterial}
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
