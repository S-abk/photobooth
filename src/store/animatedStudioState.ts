import * as THREE from 'three';
import { BACKDROP_PRESETS } from '../data/presets';
import { useStudioStore } from './useStudioStore';
import type { Vec3 } from '../types/studio';

/**
 * Shared frame-interpolated studio state so both the Main 3D Studio Viewport
 * and Live Camera Preview glide smoothly and identically when switching presets,
 * while responding instantaneously when dragging sliders or 3D gizmos.
 */
export interface AnimatedStudioValues {
  keyPos: Vec3;
  keyPower: number;
  keyVerticalTilt: number;
  keyHorizontalFeather: number;

  speedPos: Vec3;
  speedPower: number;
  speedZoomMm: number;
  speedOffsetYaw: number;
  speedOffsetPitch: number;

  refPos: Vec3;
  refTilt: number;
  refYaw: number;

  headYaw: number;
  chinTilt: number;
  eyelidClosure: number;

  backdropColor: THREE.Color;
  floorColor: THREE.Color;

  /** Incremented whenever any value actually moved, so cornea CubeCamera knows to re-bake */
  envDirtyVersion: number;
  lastStepTimestamp: number;
}

const init = useStudioStore.getState();

export const animatedStudioState: AnimatedStudioValues = {
  keyPos: [...init.keyLight.position],
  keyPower: init.keyLight.power,
  keyVerticalTilt: init.keyLight.verticalTilt,
  keyHorizontalFeather: init.keyLight.horizontalFeather,

  speedPos: [...init.speedlight.position],
  speedPower: init.speedlight.power,
  speedZoomMm: init.speedlight.zoomMm,
  speedOffsetYaw: init.speedlight.aimOffsetYaw,
  speedOffsetPitch: init.speedlight.aimOffsetPitch,

  refPos: [...init.reflector.position],
  refTilt: init.reflector.tiltAngle,
  refYaw: init.reflector.yawAngle,

  headYaw: init.subject.headYaw,
  chinTilt: init.subject.chinTilt,
  eyelidClosure: init.subject.eyelidClosure,

  backdropColor: new THREE.Color(BACKDROP_PRESETS[init.backdrop].color),
  floorColor: new THREE.Color(BACKDROP_PRESETS[init.backdrop].floorTint),

  envDirtyVersion: 1,
  lastStepTimestamp: 0,
};

let lastDiscreteSignature = '';
const tmpBackdrop = new THREE.Color();
const tmpFloor = new THREE.Color();

function dampScalar(current: number, target: number, lambda: number, dt: number): [number, boolean] {
  const diff = Math.abs(target - current);
  if (diff < 0.0008) {
    return [target, diff > 0.00001];
  }
  const next = THREE.MathUtils.damp(current, target, lambda, dt);
  return [next, true];
}

function dampVec3(current: Vec3, target: Vec3, lambda: number, dt: number): boolean {
  let changed = false;
  for (let i = 0; i < 3; i++) {
    const [val, c] = dampScalar(current[i], target[i], lambda, dt);
    current[i] = val;
    if (c) changed = true;
  }
  return changed;
}

/**
 * Called from useFrame. Deduplicates calls within the same animation frame (~4ms)
 * so two canvases never double-step the interpolation.
 */
export function stepAnimatedStudioState(delta: number): void {
  const now = performance.now();
  if (now - animatedStudioState.lastStepTimestamp < 4) {
    return;
  }
  animatedStudioState.lastStepTimestamp = now;

  const dt = Math.min(delta, 0.05);
  const s = useStudioStore.getState();

  // Snappier when dragging gizmo, silky smooth (~0.5s settle) for presets/sliders
  const lambda = s.isDraggingGizmo ? 38 : 9.5;
  let moved = false;

  if (dampVec3(animatedStudioState.keyPos, s.keyLight.position, lambda, dt)) moved = true;
  let c = false;
  [animatedStudioState.keyPower, c] = dampScalar(animatedStudioState.keyPower, s.keyLight.power, lambda, dt);
  if (c) moved = true;
  [animatedStudioState.keyVerticalTilt, c] = dampScalar(
    animatedStudioState.keyVerticalTilt,
    s.keyLight.verticalTilt,
    lambda,
    dt
  );
  if (c) moved = true;
  [animatedStudioState.keyHorizontalFeather, c] = dampScalar(
    animatedStudioState.keyHorizontalFeather,
    s.keyLight.horizontalFeather,
    lambda,
    dt
  );
  if (c) moved = true;

  if (dampVec3(animatedStudioState.speedPos, s.speedlight.position, lambda, dt)) moved = true;
  [animatedStudioState.speedPower, c] = dampScalar(
    animatedStudioState.speedPower,
    s.speedlight.power,
    lambda,
    dt
  );
  if (c) moved = true;
  [animatedStudioState.speedZoomMm, c] = dampScalar(
    animatedStudioState.speedZoomMm,
    s.speedlight.zoomMm,
    lambda,
    dt
  );
  if (c) moved = true;
  [animatedStudioState.speedOffsetYaw, c] = dampScalar(
    animatedStudioState.speedOffsetYaw,
    s.speedlight.aimOffsetYaw,
    lambda,
    dt
  );
  if (c) moved = true;
  [animatedStudioState.speedOffsetPitch, c] = dampScalar(
    animatedStudioState.speedOffsetPitch,
    s.speedlight.aimOffsetPitch,
    lambda,
    dt
  );
  if (c) moved = true;

  if (dampVec3(animatedStudioState.refPos, s.reflector.position, lambda, dt)) moved = true;
  [animatedStudioState.refTilt, c] = dampScalar(animatedStudioState.refTilt, s.reflector.tiltAngle, lambda, dt);
  if (c) moved = true;
  [animatedStudioState.refYaw, c] = dampScalar(animatedStudioState.refYaw, s.reflector.yawAngle, lambda, dt);
  if (c) moved = true;

  [animatedStudioState.headYaw, c] = dampScalar(animatedStudioState.headYaw, s.subject.headYaw, lambda, dt);
  if (c) moved = true;
  [animatedStudioState.chinTilt, c] = dampScalar(animatedStudioState.chinTilt, s.subject.chinTilt, lambda, dt);
  if (c) moved = true;
  [animatedStudioState.eyelidClosure, c] = dampScalar(
    animatedStudioState.eyelidClosure,
    s.subject.eyelidClosure,
    lambda,
    dt
  );
  if (c) moved = true;

  const bd = BACKDROP_PRESETS[s.backdrop];
  tmpBackdrop.set(bd.color);
  tmpFloor.set(bd.floorTint);
  const colorDist =
    Math.abs(animatedStudioState.backdropColor.r - tmpBackdrop.r) +
    Math.abs(animatedStudioState.backdropColor.g - tmpBackdrop.g) +
    Math.abs(animatedStudioState.backdropColor.b - tmpBackdrop.b);
  if (colorDist > 0.002) {
    const t = 1 - Math.exp(-lambda * dt);
    animatedStudioState.backdropColor.lerp(tmpBackdrop, t);
    animatedStudioState.floorColor.lerp(tmpFloor, t);
    moved = true;
  } else {
    animatedStudioState.backdropColor.copy(tmpBackdrop);
    animatedStudioState.floorColor.copy(tmpFloor);
  }

  const discreteSig = `${s.keyLight.modifier}|${s.speedlight.aimMode}|${s.reflector.surface}|${s.backdrop}|${s.subject.skinTone}|${s.subject.skinOil}|${s.subject.lashStyle}|${s.availableKit.strobeUmbrella}|${s.availableKit.beautyDish}|${s.availableKit.octabox}|${s.availableKit.windowLight}|${s.availableKit.speedlight}|${s.availableKit.reflector}`;
  if (discreteSig !== lastDiscreteSignature) {
    lastDiscreteSignature = discreteSig;
    moved = true;
  }

  if (moved) {
    animatedStudioState.envDirtyVersion += 1;
  }
}
