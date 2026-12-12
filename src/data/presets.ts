import type {
  BackdropPresetId,
  CameraHeightPreset,
  LashPresetDefinition,
  PresetId,
  SkinToneId,
} from '../types/studio';

/** Real-world vertical eye level of the seated beauty bust (in feet) */
export const SUBJECT_EYE_Y = 4.5;
export const SUBJECT_EYE_Z = 0.28;
export const BACKDROP_Z = -4.0;

export const BACKDROP_PRESETS: Record<
  BackdropPresetId,
  { label: string; color: string; swatch: string; floorTint: string }
> = {
  'dark-gray': {
    label: 'Dark Gray',
    color: '#2b2f36',
    swatch: '#373c46',
    floorTint: '#22252b',
  },
  'warm-beige': {
    label: 'Warm Beige',
    color: '#c8b49c',
    swatch: '#d2bfa7',
    floorTint: '#b9a38b',
  },
  'pure-white': {
    label: 'Pure White',
    color: '#f2f4f7',
    swatch: '#f8fafc',
    floorTint: '#e4e7ec',
  },
};

export const SKIN_TONE_PRESETS: Record<
  SkinToneId,
  {
    label: string;
    albedo: string;
    sheen: string;
    lipColor: string;
    browColor: string;
    blushTint: string;
    swatch: string;
  }
> = {
  light: {
    label: 'Light',
    albedo: '#e8bea2',
    sheen: '#ffdac7',
    lipColor: '#b96d6b',
    browColor: '#36271e',
    blushTint: '#d89082',
    swatch: '#e8bea2',
  },
  medium: {
    label: 'Medium',
    albedo: '#c78f68',
    sheen: '#e5a983',
    lipColor: '#9c5652',
    browColor: '#251a14',
    blushTint: '#b46f5c',
    swatch: '#c78f68',
  },
  tan: {
    label: 'Tan',
    albedo: '#9a633e',
    sheen: '#c48358',
    lipColor: '#7b433d',
    browColor: '#1b130f',
    blushTint: '#8a4f3b',
    swatch: '#9a633e',
  },
  deep: {
    label: 'Deep',
    albedo: '#52301f',
    sheen: '#865036',
    lipColor: '#4e2827',
    browColor: '#120d0b',
    blushTint: '#592e24',
    swatch: '#52301f',
  },
};

export const CAMERA_HEIGHT_FEET: Record<CameraHeightPreset, { label: string; y: number }> = {
  low: { label: 'Slightly Low', y: 4.12 },
  'eye-level': { label: 'Eye-Level', y: 4.5 },
  high: { label: 'High', y: 4.98 },
};

export const LASH_PRESETS: Record<PresetId, LashPresetDefinition> = {
  'classic-clamshell': {
    id: 'classic-clamshell',
    name: 'Classic Clamshell Beauty',
    shortName: '1. Classic Clamshell',
    tagline: 'Symmetrical beauty key + chin bounce + soft vignette',
    description:
      'Key white-bounce umbrella 3.5 ft centered above eye level (28° down), white reflector tucked under chin at 45° up, 50mm speedlight at 25% feathering Dark Gray backdrop.',
    snapshot: {
      backdrop: 'dark-gray',
      keyLight: {
        power: 80,
        position: [0, 6.15, 3.1], // 3.51 ft from (0, 4.5, 0)
        verticalTilt: -28,
        horizontalFeather: 0,
        modifier: 'white-bounce',
      },
      speedlight: {
        power: 25,
        position: [0, 3.65, -1.6],
        aimMode: 'backdrop',
        zoomMm: 50,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'white',
        position: [0, 3.22, 1.48], // Cleanly below 85mm & 105mm preview frame
        tiltAngle: 45,
        yawAngle: 0,
      },
      subjectPose: {
        headYaw: 0,
        chinTilt: 5,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'portrait',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'sculpted-45-rim': {
    id: 'sculpted-45-rim',
    name: 'Sculpted 45° + Rim',
    shortName: '2. Sculpted 45° + Rim',
    tagline: 'Dimensional 45° key + shadow fill + tight lash rim',
    description:
      'Key umbrella 45° camera-right (3.5 ft), white reflector camera-left (2.5 ft), rear camera-left 105mm speedlight at 20% kissing cheek & lash tips, head turned 35° toward key.',
    snapshot: {
      backdrop: 'dark-gray',
      keyLight: {
        power: 84,
        position: [2.35, 5.65, 2.35], // 45 deg cam-right, 3.52 ft distance
        verticalTilt: -20,
        horizontalFeather: 0,
        modifier: 'white-bounce',
      },
      speedlight: {
        power: 20,
        position: [-2.05, 5.1, -2.15],
        aimMode: 'subject-rim',
        zoomMm: 105,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'white',
        position: [-2.2, 4.35, 1.15], // 2.49 ft camera-left
        tiltAngle: 8,
        yawAngle: 62,
      },
      subjectPose: {
        headYaw: 35,
        chinTilt: 0,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'portrait',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'bright-high-key': {
    id: 'bright-high-key',
    name: 'Bright High-Key',
    shortName: '3. Bright High-Key',
    tagline: 'Clean blown-out white sweep + crisp silver chin fill',
    description:
      'Pure White backdrop blown out with 24mm wide speedlight at 90%, close centered key umbrella (3 ft near lens axis), silver reflector low under chin angled up 50°.',
    snapshot: {
      backdrop: 'pure-white',
      keyLight: {
        power: 84,
        position: [0, 5.88, 2.66], // Exact 3.00 ft from eyes, cleanly clearing above 85mm/105mm lens axis
        verticalTilt: -22,
        horizontalFeather: 0,
        modifier: 'white-bounce',
      },
      speedlight: {
        power: 90,
        position: [0, 4.35, -1.25],
        aimMode: 'backdrop',
        zoomMm: 24,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'silver',
        position: [0, 3.22, 1.45], // Cleanly below 85mm & 105mm preview frame
        tiltAngle: 50,
        yawAngle: 0,
      },
      subjectPose: {
        headYaw: 0,
        chinTilt: 3,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'portrait',
        exposureEv: 0.2,
        showGuides: false,
      },
    },
  },
};

export const PRESET_ORDER: PresetId[] = [
  'classic-clamshell',
  'sculpted-45-rim',
  'bright-high-key',
];
