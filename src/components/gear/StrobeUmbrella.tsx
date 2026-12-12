import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { animatedStudioState } from '../../store/animatedStudioState';
import { useStudioStore } from '../../store/useStudioStore';
import { isAnyKeyLightOwned } from '../../utils/kitMatcher';
import { UMBRELLA_OPTICS, computeKeyLightAim } from '../../utils/lightingPhysics';
import { getWebGLCapabilities } from '../../utils/webglSupport';

interface StrobeUmbrellaProps {
  mode: 'studio' | 'preview';
}

const Y_UP = new THREE.Vector3(0, 1, 0);
const Z_FORWARD = new THREE.Vector3(0, 0, 1);

export const StrobeUmbrella: React.FC<StrobeUmbrellaProps> = ({ mode }) => {
  const modifier = useStudioStore((s) => s.keyLight.modifier);
  const owned = useStudioStore((s) => isAnyKeyLightOwned(s.availableKit));
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const selectGear = useStudioStore((s) => s.selectGear);
  const showLightCones = useStudioStore((s) => s.showLightCones);

  const isSelected = owned && mode === 'studio' && selectedGear === 'key';
  const optics = UMBRELLA_OPTICS[modifier];
  const shadowSize = useMemo(() => getWebGLCapabilities().shadowMapSize, []);

  const isUmbrella =
    modifier === 'shoot-through' || modifier === 'white-bounce' || modifier === 'silver-bounce';
  const isShootThrough = modifier === 'shoot-through';
  const isSilver = modifier === 'silver-bounce';
  const isBeautyDish = modifier === 'beauty-dish';
  const isOctabox = modifier === 'octabox';
  const isWindow = modifier === 'window-light';

  const rootRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const windowFrameRef = useRef<THREE.Group>(null);
  const riserRef = useRef<THREE.Mesh>(null);
  const spotRef = useRef<THREE.SpotLight>(null);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  const rectRef = useRef<THREE.RectAreaLight>(null);
  const emissiveMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coneRef = useRef<THREE.Mesh>(null);

  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);
  const tmpMat = useMemo(() => new THREE.Matrix4(), []);
  const tmpHorizFwd = useMemo(() => new THREE.Vector3(), []);

  // Parabolic 30-inch beauty umbrella dome geometry
  const umbrellaDomeGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(1.22, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.4);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // 22-inch shallow parabolic beauty dish geometry (~1.84 ft mouth diameter, ~0.46 ft depth)
  const beautyDishGeo = useMemo(() => {
    const geo = new THREE.SphereGeometry(1.18, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.29);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  // 40-inch tapered 8-sided octabox rear shell (narrow speedring at -Z, wide octagonal front at +Z)
  const octaboxShellGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1.36, 0.24, 0.78, 8, 1, true);
    geo.rotateX(Math.PI / 2);
    geo.rotateZ(Math.PI / 8);
    return geo;
  }, []);

  // Recessed black spill-control lip around the front edge of the 40-inch octabox
  const octaboxLipGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1.38, 1.36, 0.14, 8, 1, true);
    geo.rotateX(Math.PI / 2);
    geo.rotateZ(Math.PI / 8);
    return geo;
  }, []);

  // Glowing 8-sided front diffuser panel for authentic octagonal cornea catchlights
  const octaboxDiffuserGeo = useMemo(() => {
    const geo = new THREE.CircleGeometry(1.34, 8);
    geo.rotateZ(Math.PI / 8);
    return geo;
  }, []);

  // Umbrella radial ribs for authentic studio look
  const ribAngles = useMemo(() => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2), []);
  // Beauty dish deflector standoff angles (3 posts)
  const dishPostAngles = useMemo(() => [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3], []);

  useEffect(() => {
    return () => {
      umbrellaDomeGeo.dispose();
      beautyDishGeo.dispose();
      octaboxShellGeo.dispose();
      octaboxLipGeo.dispose();
      octaboxDiffuserGeo.dispose();
    };
  }, [umbrellaDomeGeo, beautyDishGeo, octaboxShellGeo, octaboxLipGeo, octaboxDiffuserGeo]);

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

    // Keep architectural Window Light strictly vertical/plumb in studio space while rotating yaw cleanly
    if (windowFrameRef.current) {
      const windowCenterY = Math.max(2.95, keyPos[1]);
      windowFrameRef.current.position.set(0, windowCenterY, 0);
      tmpHorizFwd.set(forward.x, 0, forward.z);
      if (tmpHorizFwd.lengthSq() < 0.0001) {
        tmpHorizFwd.set(0, 0, 1);
      } else {
        tmpHorizFwd.normalize();
      }
      tmpMat.lookAt(new THREE.Vector3(0, 0, 0), tmpHorizFwd.clone().negate(), Y_UP);
      tmpQuat.setFromRotationMatrix(tmpMat);
      windowFrameRef.current.quaternion.copy(tmpQuat);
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
      const coneLen = isWindow ? 4.8 : 4.6;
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

  const rectAreaZ = isShootThrough
    ? 0.55
    : isOctabox
      ? 0.52
      : isBeautyDish
        ? 0.24
        : isWindow
          ? 0.12
          : -0.1;

  const coneColor = isWindow
    ? '#bae6fd'
    : isSilver || isBeautyDish
      ? '#93c5fd'
      : isOctabox
        ? '#fef08a'
        : '#fde68a';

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
        shadow-radius={optics.shadowRadius}
      />

      {/* Floor-anchored Rig (Light Stand for Strobe Modifiers; Wall/Floor Architectural Frame for Window Light) */}
      <group ref={rootRef} onClick={handleSelect}>
        {/* Tripod Stand Base & Riser (Studio View only, hidden for Window Natural Light) */}
        {mode === 'studio' && !isWindow && (
          <>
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

            {/* Telescoping Stand Riser */}
            <mesh ref={riserRef} position={[0, 2.5, 0]} castShadow>
              <cylinderGeometry args={[0.028, 0.036, 1, 12]} />
              <meshStandardMaterial color="#1a1e26" roughness={0.48} metalness={0.75} />
            </mesh>
          </>
        )}

        {/* Architectural Vertical Window Natural Light (3.5 ft x 5.5 ft daylight panel, no stand!) */}
        {isWindow && (
          <group ref={windowFrameRef} name="WindowNaturalLightPanel">
            {/* Glowing 5600K Daylight Glass Pane (creates tall vertical paned catchlight in corneas!) */}
            <mesh position={[0, 0, 0]}>
              <planeGeometry args={[3.46, 5.46]} />
              <meshStandardMaterial
                ref={emissiveMatRef}
                color="#f3f8ff"
                emissive="#eef6ff"
                emissiveIntensity={3.6}
                roughness={0.25}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>

            {/* Outer Studio Window Frame (Top, Bottom, Left, Right architectural rails) */}
            <mesh position={[0, 2.79, 0.02]} castShadow={mode === 'studio'}>
              <boxGeometry args={[3.72, 0.14, 0.18]} />
              <meshStandardMaterial
                color={isSelected ? '#2c3d55' : '#1b2029'}
                roughness={0.55}
                metalness={0.3}
              />
            </mesh>
            <mesh position={[0, -2.79, 0.04]} castShadow={mode === 'studio'}>
              <boxGeometry args={[3.8, 0.16, 0.24]} />
              <meshStandardMaterial
                color={isSelected ? '#2c3d55' : '#1f2530'}
                roughness={0.55}
                metalness={0.3}
              />
            </mesh>
            <mesh position={[-1.79, 0, 0.02]} castShadow={mode === 'studio'}>
              <boxGeometry args={[0.14, 5.56, 0.18]} />
              <meshStandardMaterial
                color={isSelected ? '#2c3d55' : '#1b2029'}
                roughness={0.55}
                metalness={0.3}
              />
            </mesh>
            <mesh position={[1.79, 0, 0.02]} castShadow={mode === 'studio'}>
              <boxGeometry args={[0.14, 5.56, 0.18]} />
              <meshStandardMaterial
                color={isSelected ? '#2c3d55' : '#1b2029'}
                roughness={0.55}
                metalness={0.3}
              />
            </mesh>

            {/* Subtle Architectural Window Mullions (1 vertical + 2 horizontal bars projecting cleanly on both sides to avoid z-fighting) */}
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[0.075, 5.48, 0.14]} />
              <meshStandardMaterial color="#161a22" roughness={0.6} metalness={0.35} />
            </mesh>
            <mesh position={[0, 0.92, 0]}>
              <boxGeometry args={[3.48, 0.07, 0.14]} />
              <meshStandardMaterial color="#161a22" roughness={0.6} metalness={0.35} />
            </mesh>
            <mesh position={[0, -0.92, 0]}>
              <boxGeometry args={[3.48, 0.07, 0.14]} />
              <meshStandardMaterial color="#161a22" roughness={0.6} metalness={0.35} />
            </mesh>

            {/* Lower Studio Wall Knee-Base anchoring window cleanly to the floor in Studio View */}
            {mode === 'studio' && (
              <mesh position={[0, -3.85, -0.02]} castShadow receiveShadow>
                <boxGeometry args={[3.72, 2.0, 0.14]} />
                <meshStandardMaterial color="#12151c" roughness={0.85} metalness={0.1} />
              </mesh>
            )}

            {/* Window Floor Selection Accent Bar (Studio View) */}
            {mode === 'studio' && isSelected && (
              <mesh position={[0, -4.72, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[3.9, 0.24]} />
                <meshBasicMaterial color="#38bdf8" transparent opacity={0.8} depthWrite={false} />
              </mesh>
            )}
          </group>
        )}

        {/* Articulated Key Light Head (local +Z points along beam direction!) */}
        <group ref={headGroupRef}>
          {/* RectAreaLight (Three.js RectAreaLight shines along local -Z, so rotate Y by PI!) */}
          <rectAreaLight
            ref={rectRef}
            position={[0, 0, rectAreaZ]}
            rotation={[0, Math.PI, 0]}
            width={optics.rectWidth}
            height={optics.rectHeight}
            intensity={8}
            color="#ffffff"
          />

          {/* === 1. UMBRELLA MODIFIERS (Shoot-Through, White Bounce, Silver Bounce) === */}
          {isUmbrella && (
            <>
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

              {/* Umbrella Dome — oriented visually by Shoot-Through vs Bounce */}
              <group
                position={[0, 0, isShootThrough ? 0.65 : -0.35]}
                rotation={[0, isShootThrough ? Math.PI : 0, 0]}
              >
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

                {/* Luminous Reflective Interior for White Bounce / Silver Bounce */}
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
                    <mesh key={i} rotation={[0, 0, ang]} position={[0, 0, 0.15]}>
                      <boxGeometry args={[0.01, 1.42, 0.01]} />
                      <meshStandardMaterial color="#2a303c" roughness={0.4} metalness={0.8} />
                    </mesh>
                  ))}
              </group>
            </>
          )}

          {/* === 2. BEAUTY DISH (22" Shallow Metallic Parabolic Dish + Center Deflector Cap) === */}
          {isBeautyDish && (
            <group name="BeautyDishHead">
              {/* Rear Strobe Monolight Body mounted to speedring (Studio View only so lens axis never clips) */}
              {mode === 'studio' && (
                <group position={[0, 0, -0.52]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.17, 0.18, 0.56, 20]} />
                    <meshStandardMaterial
                      color={isSelected ? '#273549' : '#1b1f27'}
                      roughness={0.4}
                      metalness={0.65}
                    />
                  </mesh>
                  <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.16]}>
                    <cylinderGeometry args={[0.178, 0.178, 0.038, 20]} />
                    <meshStandardMaterial color="#e4b363" roughness={0.35} metalness={0.75} />
                  </mesh>
                  {/* Bowens speedring collar */}
                  <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.31]}>
                    <cylinderGeometry args={[0.23, 0.2, 0.09, 20]} />
                    <meshStandardMaterial color="#262c38" roughness={0.38} metalness={0.8} />
                  </mesh>
                </group>
              )}

              {/* 22" Shallow Parabolic Dish (apex at local z=-1.18 -> world z=-0.22 on speedring; mouth at world z=+0.24) */}
              <group position={[0, 0, 0.96]}>
                {/* Outer Anodized Matte Metallic Dish Shell (Studio View only so camera behind dish never clips) */}
                {mode === 'studio' && (
                  <mesh geometry={beautyDishGeo} castShadow>
                    <meshStandardMaterial
                      color={isSelected ? '#2d3a4e' : '#202530'}
                      roughness={0.36}
                      metalness={0.72}
                      side={THREE.FrontSide}
                    />
                  </mesh>
                )}

                {/* Glowing Silver-White Reflective Parabolic Interior (ring catchlight source facing subject!) */}
                <mesh geometry={beautyDishGeo} scale={[0.985, 0.985, 0.985]}>
                  <meshStandardMaterial
                    ref={emissiveMatRef}
                    color="#f2f6fb"
                    emissive="#fffcf7"
                    emissiveIntensity={5.4}
                    roughness={0.28}
                    metalness={0.45}
                    side={THREE.BackSide}
                    toneMapped={false}
                  />
                </mesh>

                {/* Brushed Rim Trim Ring around open mouth */}
                {mode === 'studio' && (
                  <mesh position={[0, 0, -0.723]}>
                    <torusGeometry args={[0.935, 0.02, 10, 48]} />
                    <meshStandardMaterial color="#94a3b8" roughness={0.32} metalness={0.82} />
                  </mesh>
                )}

                {/* Central Deflector Cap (creates authentic Beauty Dish center-shadow catchlight facing subject!) */}
                <group position={[0, 0, -0.9]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.25, 0.21, 0.045, 24]} />
                    <meshStandardMaterial
                      color="#1e232d"
                      roughness={0.35}
                      metalness={0.82}
                    />
                  </mesh>
                  {/* Subtle metallic trim bevel on deflector cap */}
                  <mesh position={[0, 0, 0.02]}>
                    <torusGeometry args={[0.23, 0.012, 8, 24]} />
                    <meshStandardMaterial color="#cbd5e1" roughness={0.28} metalness={0.88} />
                  </mesh>
                </group>

                {/* 3 Radial Deflector Standoff Posts connecting dish apex to deflector */}
                {mode === 'studio' &&
                  dishPostAngles.map((ang, i) => (
                    <mesh
                      key={i}
                      position={[Math.cos(ang) * 0.16, Math.sin(ang) * 0.16, -1.04]}
                      rotation={[Math.PI / 2, 0, 0]}
                    >
                      <cylinderGeometry args={[0.011, 0.011, 0.28, 8]} />
                      <meshStandardMaterial color="#94a3b8" roughness={0.3} metalness={0.85} />
                    </mesh>
                  ))}
              </group>
            </group>
          )}

          {/* === 3. OCTABOX (40" 8-Sided Tapered Softbox + Recessed Lip + Glowing Octagonal Diffuser) === */}
          {isOctabox && (
            <group name="OctaboxHead">
              {/* Rear Strobe Monolight Body & Tapered Shell (Studio View only so close lens-axis setups never occlude Camera Preview!) */}
              {mode === 'studio' && (
                <>
                  <group position={[0, 0, -0.68]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                      <cylinderGeometry args={[0.17, 0.18, 0.54, 20]} />
                      <meshStandardMaterial
                        color={isSelected ? '#273549' : '#1b1f27'}
                        roughness={0.42}
                        metalness={0.62}
                      />
                    </mesh>
                    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.15]}>
                      <cylinderGeometry args={[0.178, 0.178, 0.036, 20]} />
                      <meshStandardMaterial color="#e4b363" roughness={0.35} metalness={0.75} />
                    </mesh>
                    {/* Octabox 8-rod speedring */}
                    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.29]}>
                      <cylinderGeometry args={[0.24, 0.21, 0.1, 8]} />
                      <meshStandardMaterial color="#252a36" roughness={0.4} metalness={0.75} />
                    </mesh>
                  </group>

                  {/* 8-Sided Tapered Black Fabric Shell */}
                  <mesh geometry={octaboxShellGeo} position={[0, 0, 0.0]} castShadow>
                    <meshStandardMaterial
                      color={isSelected ? '#232d3d' : '#13161d'}
                      roughness={0.82}
                      metalness={0.12}
                      side={THREE.DoubleSide}
                    />
                  </mesh>

                  {/* Recessed Black Front Lip Collar (tight spill control) */}
                  <mesh geometry={octaboxLipGeo} position={[0, 0, 0.45]}>
                    <meshStandardMaterial
                      color="#101319"
                      roughness={0.88}
                      metalness={0.08}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </>
              )}

              {/* Glowing White Octagonal Front Diffuser Panel (FrontSide faces +Z subject for clean octagonal cornea catchlights without blocking Camera Preview from behind!) */}
              <mesh geometry={octaboxDiffuserGeo} position={[0, 0, 0.37]}>
                <meshStandardMaterial
                  ref={emissiveMatRef}
                  color="#ffffff"
                  emissive="#fffdfb"
                  emissiveIntensity={4.2}
                  roughness={0.72}
                  side={mode === 'studio' ? THREE.DoubleSide : THREE.FrontSide}
                  toneMapped={false}
                />
              </mesh>
            </group>
          )}

          {/* Optional Translucent Light-Beam Cone (Studio View Only) */}
          {mode === 'studio' && (
            <group position={[0, 0, isOctabox ? 0.46 : isBeautyDish ? 0.12 : 0.3]}>
              <mesh ref={coneRef} position={[0, 0, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[1, 1, 32, 1, true]} />
                <meshBasicMaterial
                  color={coneColor}
                  transparent
                  opacity={isWindow ? 0.065 : 0.085}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
              {/* Crisp aim-axis indicator line */}
              {showLightCones && (
                <mesh position={[0, 0, 2.2]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.006, 0.006, 4.4, 6]} />
                  <meshBasicMaterial
                    color={isWindow ? '#7dd3fc' : '#f59e0b'}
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
