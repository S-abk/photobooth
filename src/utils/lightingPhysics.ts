import * as THREE from 'three';
import { BACKDROP_Z, CAMERA_HEIGHT_FEET, SUBJECT_EYE_Y, SUBJECT_EYE_Z } from '../data/presets';
import type {
  CameraState,
  FocalLengthMm,
  KeyLightState,
  ReflectorState,
  ReflectorSurface,
  SpeedlightState,
  UmbrellaModifier,
  Vec3,
} from '../types/studio';

export interface UmbrellaOptics {
  spotAngleRad: number;
  penumbra: number;
  spotIntensityScale: number;
  rectWidth: number;
  rectHeight: number;
  rectIntensityScale: number;
  emissiveIntensity: number;
  color: string;
  specularBoost: number;
  bounceTransmission: number;
  shadowRadius: number;
  label: string;
  shortLabel: string;
  description: string;
}

export const UMBRELLA_OPTICS: Record<UmbrellaModifier, UmbrellaOptics> = {
  'shoot-through': {
    spotAngleRad: THREE.MathUtils.degToRad(56),
    penumbra: 1.0,
    spotIntensityScale: 0.72,
    rectWidth: 2.55,
    rectHeight: 2.55,
    rectIntensityScale: 1.32,
    emissiveIntensity: 3.1,
    color: '#fffbf5',
    specularBoost: 0.72,
    bounceTransmission: 0.85,
    shadowRadius: 5.0,
    label: 'Shoot-Through',
    shortLabel: 'Shoot-Thru',
    description: 'Widest wrap, ultra-soft shadows, lowest specular glare',
  },
  'white-bounce': {
    spotAngleRad: THREE.MathUtils.degToRad(40),
    penumbra: 0.82,
    spotIntensityScale: 1.0,
    rectWidth: 1.95,
    rectHeight: 1.95,
    rectIntensityScale: 1.05,
    emissiveIntensity: 4.4,
    color: '#ffffff',
    specularBoost: 1.0,
    bounceTransmission: 1.0,
    shadowRadius: 3.2,
    label: 'White Bounce',
    shortLabel: 'White UMB',
    description: 'Balanced beauty softness with crisp round catchlights',
  },
  'silver-bounce': {
    spotAngleRad: THREE.MathUtils.degToRad(26),
    penumbra: 0.42,
    spotIntensityScale: 1.42,
    rectWidth: 1.35,
    rectHeight: 1.35,
    rectIntensityScale: 0.78,
    emissiveIntensity: 6.2,
    color: '#f7fbff',
    specularBoost: 1.48,
    bounceTransmission: 1.25,
    shadowRadius: 1.6,
    label: 'Silver Bounce',
    shortLabel: 'Silver UMB',
    description: 'Tight directional punch, deeper contrast, bright speculars',
  },
  'beauty-dish': {
    spotAngleRad: THREE.MathUtils.degToRad(30),
    penumbra: 0.52,
    spotIntensityScale: 1.34,
    rectWidth: 1.62,
    rectHeight: 1.62,
    rectIntensityScale: 0.94,
    emissiveIntensity: 5.4,
    color: '#fffcf7',
    specularBoost: 1.36,
    bounceTransmission: 1.16,
    shadowRadius: 2.1,
    label: 'Beauty Dish',
    shortLabel: 'Beauty Dish',
    description:
      '22" shallow parabolic dish + center deflector · sculpted cheekbones, crisp contrast & deflector-ring catchlight',
  },
  octabox: {
    spotAngleRad: THREE.MathUtils.degToRad(36),
    penumbra: 0.94,
    spotIntensityScale: 0.92,
    rectWidth: 2.85,
    rectHeight: 2.85,
    rectIntensityScale: 1.34,
    emissiveIntensity: 4.2,
    color: '#fffdfb',
    specularBoost: 0.84,
    bounceTransmission: 1.04,
    shadowRadius: 4.6,
    label: 'Octabox',
    shortLabel: '40" Octabox',
    description:
      '40" recessed octagonal softbox · velvety wrap with tighter side spill than shoot-through & octagonal catchlight',
  },
  'window-light': {
    spotAngleRad: THREE.MathUtils.degToRad(48),
    penumbra: 0.96,
    spotIntensityScale: 0.78,
    rectWidth: 3.5,
    rectHeight: 5.5,
    rectIntensityScale: 1.38,
    emissiveIntensity: 3.6,
    color: '#f3f8ff',
    specularBoost: 0.78,
    bounceTransmission: 0.94,
    shadowRadius: 5.5,
    label: 'Window Light',
    shortLabel: 'Window Light',
    description:
      '3.5 × 5.5 ft 5600K studio daylight window · zero-strobe natural directional falloff & paned catchlight',
  },
};

export const KEY_MODIFIER_OPTICS = UMBRELLA_OPTICS;

export const REFLECTOR_PROPS: Record<
  ReflectorSurface,
  {
    label: string;
    reflectance: number;
    color: string;
    panelColor: string;
    metalness: number;
    roughness: number;
    emissiveTint: string;
  }
> = {
  off: {
    label: 'Off',
    reflectance: 0,
    color: '#000000',
    panelColor: '#1b1d22',
    metalness: 0.05,
    roughness: 0.92,
    emissiveTint: '#000000',
  },
  white: {
    label: 'White',
    reflectance: 1.0,
    color: '#fffdf9',
    panelColor: '#f4f4f2',
    metalness: 0.02,
    roughness: 0.82,
    emissiveTint: '#ffffff',
  },
  silver: {
    label: 'Silver',
    reflectance: 1.65,
    color: '#f2f7ff',
    panelColor: '#d9dfe8',
    metalness: 0.86,
    roughness: 0.24,
    emissiveTint: '#eaf3ff',
  },
  gold: {
    label: 'Gold',
    reflectance: 1.38,
    color: '#ffcf86',
    panelColor: '#d4a24c',
    metalness: 0.84,
    roughness: 0.28,
    emissiveTint: '#ffc773',
  },
};

/** Converts 24mm-105mm speedlight zoom into physical Spotlight half-angle (radians). */
export function zoomMmToSpotAngleRad(zoomMm: number): number {
  const clamped = THREE.MathUtils.clamp(zoomMm, 24, 105);
  // 24mm -> ~54 deg half-angle (wide flood for clean high-key blowout), 50mm -> ~27 deg, 105mm -> ~11 deg tight snoot
  const halfAngleDeg = THREE.MathUtils.radToDeg(Math.atan(31 / clamped));
  return THREE.MathUtils.degToRad(THREE.MathUtils.clamp(halfAngleDeg, 10.5, 56));
}

/** 35mm full-frame vertical FOV in degrees for standard focal lengths (24mm sensor height). */
export function focalLengthToVerticalFov(focalLength: FocalLengthMm): number {
  return THREE.MathUtils.radToDeg(2 * Math.atan(24 / (2 * focalLength)));
}

/** Computes world-space aim direction for the Key Strobe + Umbrella given position, verticalTilt, and horizontalFeather. */
export function computeKeyLightAim(keyLight: KeyLightState): {
  forward: THREE.Vector3;
  target: THREE.Vector3;
  baseYawRad: number;
} {
  const pos = new THREE.Vector3(...keyLight.position);
  const subjectCenter = new THREE.Vector3(0, SUBJECT_EYE_Y, SUBJECT_EYE_Z);

  // Horizontal base yaw pointing from key light position toward subject X/Z
  const dx = subjectCenter.x - pos.x;
  const dz = subjectCenter.z - pos.z;
  const baseYawRad = Math.atan2(dx, dz);

  // Apply horizontal feathering (-30 to +30 deg) to break specular glare
  const yawRad = baseYawRad + THREE.MathUtils.degToRad(keyLight.horizontalFeather);
  const pitchRad = THREE.MathUtils.degToRad(keyLight.verticalTilt);

  const cosPitch = Math.cos(pitchRad);
  const forward = new THREE.Vector3(
    Math.sin(yawRad) * cosPitch,
    Math.sin(pitchRad),
    Math.cos(yawRad) * cosPitch
  ).normalize();

  const dist = Math.max(2.0, pos.distanceTo(subjectCenter));
  const target = pos.clone().addScaledVector(forward, dist);

  return { forward, target, baseYawRad };
}

/** Computes world-space target & forward vector for the Speedlight based on Backdrop vs Subject Rim mode + fine offset. */
export function computeSpeedlightAim(speedlight: SpeedlightState): {
  forward: THREE.Vector3;
  target: THREE.Vector3;
} {
  const pos = new THREE.Vector3(...speedlight.position);

  let baseTarget: THREE.Vector3;
  if (speedlight.aimMode === 'backdrop') {
    // Aim at the backdrop behind the subject's head
    baseTarget = new THREE.Vector3(pos.x * 0.25, SUBJECT_EYE_Y + 0.1, BACKDROP_Z);
  } else {
    // Subject Rim: aim at the cheek / lash tips on the side nearest the speedlight
    const rimSideX = pos.x < -0.25 ? -0.18 : pos.x > 0.25 ? 0.18 : 0;
    baseTarget = new THREE.Vector3(rimSideX, SUBJECT_EYE_Y + 0.02, SUBJECT_EYE_Z + 0.04);
  }

  const baseDir = baseTarget.clone().sub(pos).normalize();
  const baseYaw = Math.atan2(baseDir.x, baseDir.z);
  const basePitch = Math.asin(THREE.MathUtils.clamp(baseDir.y, -0.99, 0.99));

  const yaw = baseYaw + THREE.MathUtils.degToRad(speedlight.aimOffsetYaw);
  const pitch = THREE.MathUtils.clamp(
    basePitch + THREE.MathUtils.degToRad(speedlight.aimOffsetPitch),
    -Math.PI * 0.48,
    Math.PI * 0.48
  );

  const cosPitch = Math.cos(pitch);
  const forward = new THREE.Vector3(
    Math.sin(yaw) * cosPitch,
    Math.sin(pitch),
    Math.cos(yaw) * cosPitch
  ).normalize();

  const dist = Math.max(2.0, pos.distanceTo(baseTarget));
  const target = pos.clone().addScaledVector(forward, dist);
  return { forward, target };
}

/** Computes the Reflector panel's world-space surface normal (direction it reflects toward). */
export function computeReflectorNormal(reflector: ReflectorState): THREE.Vector3 {
  // Base forward is -Z (facing from front of subject back toward subject)
  // yawAngle rotates around +Y (0 = faces -Z; +62 deg turns to face +X/-Z from camera-left)
  // tiltAngle pitches the normal upward (+45 deg = tilted up 45 deg toward chin/eyes)
  const yawRad = THREE.MathUtils.degToRad(reflector.yawAngle);
  const tiltRad = THREE.MathUtils.degToRad(reflector.tiltAngle);

  const cosTilt = Math.cos(tiltRad);
  // Start with -Z, rotate by yaw around Y: x = sin(yaw), z = -cos(yaw)
  const normal = new THREE.Vector3(
    Math.sin(yawRad) * cosTilt,
    Math.sin(tiltRad),
    -Math.cos(yawRad) * cosTilt
  ).normalize();

  return normal;
}

export interface ReflectorBounceResult {
  intensity: number; // Combined RectAreaLight intensity
  spotFillIntensity: number; // Secondary soft fill light intensity
  emissiveIntensity: number; // Catchlight surface brightness
  color: string;
  bouncePercent: number; // 0 - 100 UI readout
  distanceToKeyFt: number;
  distanceToSubjectFt: number;
}

/**
 * Physically-grounded bounce fill calculation linking the Reflector to the Key Strobe:
 * scales by Key power, modifier output, inverse-square distances, incidence & reflection alignment, and surface type.
 */
export function computeReflectorBounce(
  keyLight: KeyLightState,
  reflector: ReflectorState
): ReflectorBounceResult {
  const props = REFLECTOR_PROPS[reflector.surface];
  const keyPos = new THREE.Vector3(...keyLight.position);
  const refPos = new THREE.Vector3(...reflector.position);
  const eyePos = new THREE.Vector3(0, SUBJECT_EYE_Y - 0.08, SUBJECT_EYE_Z);

  const distKeyToRef = Math.max(1.2, keyPos.distanceTo(refPos));
  const distRefToSubj = Math.max(0.85, refPos.distanceTo(eyePos));

  if (reflector.surface === 'off' || keyLight.power <= 0.5) {
    return {
      intensity: 0,
      spotFillIntensity: 0,
      emissiveIntensity: 0,
      color: props.color,
      bouncePercent: 0,
      distanceToKeyFt: distKeyToRef,
      distanceToSubjectFt: distRefToSubj,
    };
  }

  const optics = UMBRELLA_OPTICS[keyLight.modifier];
  const { forward: keyForward } = computeKeyLightAim(keyLight);
  const normal = computeReflectorNormal(reflector);

  // 1. Does key light hit the front of the reflector?
  const dirRefToKey = keyPos.clone().sub(refPos).normalize();
  const incidence = Math.max(0.12, normal.dot(dirRefToKey));

  // 2. How well does key beam envelope include the reflector?
  const dirKeyToRef = refPos.clone().sub(keyPos).normalize();
  const keyBeamAlignment = THREE.MathUtils.clamp((keyForward.dot(dirKeyToRef) + 0.15) / 1.15, 0.18, 1.0);

  // 3. How well does reflector normal face the subject's eyes/under-chin?
  const dirRefToSubj = eyePos.clone().sub(refPos).normalize();
  const subjectAlignment = Math.max(0.08, normal.dot(dirRefToSubj));

  // Inverse-square attenuation normalized around typical clamshell geometry (~3.3 ft key->ref, ~1.8 ft ref->subj)
  const keyFalloff = Math.min(1.6, 11.0 / (distKeyToRef * distKeyToRef));
  const subjFalloff = Math.min(1.85, 3.6 / (distRefToSubj * distRefToSubj));

  const keyFraction = keyLight.power / 100;
  const rawBounce =
    keyFraction *
    optics.bounceTransmission *
    props.reflectance *
    incidence *
    keyBeamAlignment *
    subjectAlignment *
    keyFalloff *
    subjFalloff;

  const bouncePercent = Math.round(THREE.MathUtils.clamp(rawBounce * 74, 0, 100));

  return {
    intensity: rawBounce * 3.8,
    spotFillIntensity: rawBounce * 5.2,
    emissiveIntensity: THREE.MathUtils.clamp(rawBounce * 4.5, 0.25, 6.0),
    color: props.color,
    bouncePercent,
    distanceToKeyFt: distKeyToRef,
    distanceToSubjectFt: distRefToSubj,
  };
}

/** Computes physical Studio Camera position and lookAt target for Headshot, Beauty Close-Up, and Tight Eye Macro framing. */
export function computeStudioCameraTransform(camera: CameraState): {
  position: Vec3;
  lookAt: Vec3;
  fov: number;
  isoEquivalent: number;
} {
  const heightFt = CAMERA_HEIGHT_FEET[camera.heightPreset].y;
  const fov = focalLengthToVerticalFov(camera.focalLength);

  // Headshot framing: classic head-and-shoulders distance (keeps low clamshell reflector cleanly below 85mm & 105mm frames)
  let camZ = 5.4;
  let camY = heightFt;
  let targetY = 4.46;

  if (camera.framing === 'beauty-closeup') {
    // Tight crown-to-chin editorial beauty close-up scaled naturally per focal length
    const closeupDistByLens: Record<FocalLengthMm, number> = {
      35: 1.68,
      50: 2.38,
      85: 3.65,
      105: 4.35,
    };
    camZ = SUBJECT_EYE_Z + closeupDistByLens[camera.focalLength];
    camY = THREE.MathUtils.lerp(SUBJECT_EYE_Y, heightFt, 0.68);
    targetY = 4.47;
  } else if (camera.framing === 'tight-eye-macro') {
    // Close macro framing for inspecting lash separation, eyelid glare & dual catchlights
    const macroDistByLens: Record<FocalLengthMm, number> = {
      35: 0.72,
      50: 0.96,
      85: 1.52,
      105: 1.88,
    };
    camZ = SUBJECT_EYE_Z + macroDistByLens[camera.focalLength];
    camY = THREE.MathUtils.lerp(SUBJECT_EYE_Y, heightFt, 0.35);
    targetY = SUBJECT_EYE_Y + 0.015;
  }

  const isoEquivalent = Math.round(100 * Math.pow(2, camera.exposureEv));

  return {
    position: [0, camY, camZ],
    lookAt: [0, targetY, SUBJECT_EYE_Z],
    fov,
    isoEquivalent,
  };
}

export function distanceFromSubjectFt(pos: Vec3): number {
  const dx = pos[0];
  const dy = pos[1] - SUBJECT_EYE_Y;
  const dz = pos[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function horizontalDistanceFromSubjectFt(pos: Vec3): number {
  return Math.sqrt(pos[0] * pos[0] + pos[2] * pos[2]);
}
