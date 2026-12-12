import type {
  BackdropPresetId,
  CameraHeightPreset,
  PresetId,
  SkinToneId,
  StudioPresetDefinition,
} from '../types/studio';

/** Real-world vertical eye level of the seated beauty/portrait bust (in feet) */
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
    sheenStrength: number;
    sheenRoughness: number;
    specularTint: string;
    lipColor: string;
    browColor: string;
    blushTint: string;
    swatch: string;
  }
> = {
  light: {
    label: 'Light',
    albedo: '#e8bea2',
    sheen: '#ffd5be',
    sheenStrength: 0.42,
    sheenRoughness: 0.64,
    specularTint: '#fff7f0',
    lipColor: '#b96d6b',
    browColor: '#36271e',
    blushTint: '#d89082',
    swatch: '#e8bea2',
  },
  medium: {
    label: 'Medium',
    albedo: '#c78f68',
    sheen: '#e8a274',
    sheenStrength: 0.54,
    sheenRoughness: 0.58,
    specularTint: '#ffeedf',
    lipColor: '#9c5652',
    browColor: '#251a14',
    blushTint: '#b46f5c',
    swatch: '#c78f68',
  },
  tan: {
    label: 'Tan',
    albedo: '#9a633e',
    sheen: '#cc7f4e',
    sheenStrength: 0.62,
    sheenRoughness: 0.54,
    specularTint: '#ffe6d2',
    lipColor: '#7b433d',
    browColor: '#1b130f',
    blushTint: '#8a4f3b',
    swatch: '#9a633e',
  },
  deep: {
    label: 'Deep',
    albedo: '#52301f',
    sheen: '#9c5636',
    sheenStrength: 0.72,
    sheenRoughness: 0.48,
    specularTint: '#ffdcc4',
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

export const STUDIO_PRESETS: Record<PresetId, StudioPresetDefinition> = {
  // === BEAUTY / LASH PRESETS ===
  'classic-clamshell': {
    id: 'classic-clamshell',
    category: 'beauty',
    name: 'Classic Clamshell Beauty',
    shortName: 'Clamshell',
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
        framing: 'headshot',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'sculpted-45-rim': {
    id: 'sculpted-45-rim',
    category: 'beauty',
    name: 'Sculpted 45° + Rim',
    shortName: 'Sculpted 45°',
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
        framing: 'headshot',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'beauty-dish-editorial': {
    id: 'beauty-dish-editorial',
    category: 'beauty',
    name: 'Beauty Dish Editorial',
    shortName: 'Beauty Dish',
    tagline: '22" parabolic dish + silver chin bounce + 90mm rim',
    description:
      '22" Beauty Dish centered high at 3.2 ft (30° down, 85%), Silver Reflector low under chin angled 48° up, rear camera-left 90mm rim speedlight at 20% on Dark Gray backdrop.',
    snapshot: {
      backdrop: 'dark-gray',
      keyLight: {
        power: 85,
        position: [0, 6.1, 2.77], // Exact 3.20 ft from (0, 4.5, 0), 30 deg down
        verticalTilt: -30,
        horizontalFeather: 0,
        modifier: 'beauty-dish',
      },
      speedlight: {
        power: 20,
        position: [-2.05, 5.15, -2.1],
        aimMode: 'subject-rim',
        zoomMm: 90,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'silver',
        position: [0, 3.22, 1.45],
        tiltAngle: 48,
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
        framing: 'headshot',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'bright-high-key': {
    id: 'bright-high-key',
    category: 'beauty',
    name: 'Bright High-Key',
    shortName: 'High-Key',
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
        framing: 'headshot',
        exposureEv: 0.2,
        showGuides: false,
      },
    },
  },

  'one-light-feathered-beauty': {
    id: 'one-light-feathered-beauty',
    category: 'beauty',
    name: '1-Light Feathered Beauty',
    shortName: '1-Light Beauty',
    tagline: 'Single feathered key umbrella · minimal-gear lash glow',
    description:
      'Key Strobe + White Bounce umbrella feathered +18° at 3.2 ft for silky eyelid glare control, Speedlight Off (0%), Reflector Off, Warm Beige backdrop.',
    snapshot: {
      backdrop: 'warm-beige',
      keyLight: {
        power: 82,
        position: [0.85, 5.72, 2.83], // 3.20 ft from (0, 4.5, 0)
        verticalTilt: -24,
        horizontalFeather: 18,
        modifier: 'white-bounce',
      },
      speedlight: {
        power: 0,
        position: [0, 3.65, -1.6],
        aimMode: 'backdrop',
        zoomMm: 50,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'off',
        position: [0, 3.22, 1.48],
        tiltAngle: 45,
        yawAngle: 0,
      },
      subjectPose: {
        headYaw: 12,
        chinTilt: 4,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'headshot',
        exposureEv: 0.1,
        showGuides: false,
      },
    },
  },

  // === CLASSIC PORTRAIT PRESETS ===
  'rembrandt-portrait': {
    id: 'rembrandt-portrait',
    category: 'portrait',
    name: 'Rembrandt Portrait',
    shortName: 'Rembrandt',
    tagline: '45° high key cheek triangle + subtle shadow lift + hair rim',
    description:
      'Dark Gray backdrop; White Bounce umbrella 45° camera-right elevated (~38° down) sculpting the shadow-cheek triangle, white reflector back at 4.5 ft camera-left, 70mm hair/rim speedlight at 20%, head turned -15° away from key.',
    snapshot: {
      backdrop: 'dark-gray',
      keyLight: {
        power: 86,
        position: [2.05, 6.72, 2.05], // 45 deg cam-right, elevated 3.65 ft -> ~38 deg down
        verticalTilt: -38,
        horizontalFeather: 0,
        modifier: 'white-bounce',
      },
      speedlight: {
        power: 20,
        position: [-2.15, 5.5, -2.05],
        aimMode: 'subject-rim',
        zoomMm: 70,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'white',
        position: [-3.95, 4.3, 2.15], // ~4.50 ft camera-left for subtle shadow lift
        tiltAngle: 6,
        yawAngle: 62,
      },
      subjectPose: {
        headYaw: -15,
        chinTilt: 0,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'headshot',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'loop-headshot': {
    id: 'loop-headshot',
    category: 'portrait',
    name: 'Loop Headshot',
    shortName: 'Loop',
    tagline: 'Clean 30° commercial loop shadow + warm beige glow',
    description:
      'Warm Beige backdrop lit by 50mm speedlight at 35%, White Bounce umbrella ~30° camera-right slightly above eye level for a clean downward nose shadow, white reflector camera-left at 3 ft, head facing camera.',
    snapshot: {
      backdrop: 'warm-beige',
      keyLight: {
        power: 80,
        position: [1.65, 5.95, 2.86], // ~30 deg cam-right, 3.6 ft away, slightly above eye level
        verticalTilt: -24,
        horizontalFeather: 0,
        modifier: 'white-bounce',
      },
      speedlight: {
        power: 35,
        position: [0, 3.85, -1.6],
        aimMode: 'backdrop',
        zoomMm: 50,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'white',
        position: [-2.6, 4.35, 1.5], // 3.00 ft camera-left
        tiltAngle: 6,
        yawAngle: 60,
      },
      subjectPose: {
        headYaw: 0,
        chinTilt: 2,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'headshot',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'dramatic-split-rim': {
    id: 'dramatic-split-rim',
    category: 'portrait',
    name: 'Dramatic Split + Rim',
    shortName: 'Split + Rim',
    tagline: '90° silver key split contrast + 105mm snoot edge rim',
    description:
      'Dark Gray backdrop; Silver Bounce umbrella 90° camera-right feathered slightly back for crisp split contrast, reflector Off, rear camera-left 105mm speedlight at 30% carving the shadow-side jaw, hair, and lashes.',
    snapshot: {
      backdrop: 'dark-gray',
      keyLight: {
        power: 88,
        position: [3.4, 4.85, 0.25], // 90 deg camera-right
        verticalTilt: -8,
        horizontalFeather: -14, // Feathered slightly back (-Z) for deep split separation
        modifier: 'silver-bounce',
      },
      speedlight: {
        power: 30,
        position: [-2.1, 5.15, -2.1],
        aimMode: 'subject-rim',
        zoomMm: 105,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'off',
        position: [-3.2, 4.2, 1.4],
        tiltAngle: 0,
        yawAngle: 60,
      },
      subjectPose: {
        headYaw: 0,
        chinTilt: 0,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'headshot',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'one-light-reflector-clamshell': {
    id: 'one-light-reflector-clamshell',
    category: 'portrait',
    name: '1-Light + Reflector Clamshell',
    shortName: '1-Light Clamshell',
    tagline: 'Centered key umbrella + under-chin white bounce · no speedlight',
    description:
      'Key Strobe + White Bounce umbrella centered at 3.5 ft (26° down), White Reflector tucked low under chin at 45° up, Speedlight Off (0%), Dark Gray backdrop.',
    snapshot: {
      backdrop: 'dark-gray',
      keyLight: {
        power: 82,
        position: [0, 6.04, 3.14], // 3.50 ft from (0, 4.5, 0), ~26 deg down
        verticalTilt: -26,
        horizontalFeather: 0,
        modifier: 'white-bounce',
      },
      speedlight: {
        power: 0,
        position: [0, 3.65, -1.6],
        aimMode: 'backdrop',
        zoomMm: 50,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'white',
        position: [0, 3.22, 1.48],
        tiltAngle: 45,
        yawAngle: 0,
      },
      subjectPose: {
        headYaw: 0,
        chinTilt: 4,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'headshot',
        exposureEv: 0,
        showGuides: false,
      },
    },
  },

  'window-natural-light': {
    id: 'window-natural-light',
    category: 'portrait',
    name: 'Window Natural Light',
    shortName: 'Window Light',
    tagline: 'Zero-strobe 60° daylight window + camera-left white fill',
    description:
      'Large 5600K vertical studio window 60° camera-right (4.0 ft, 80%), White Reflector camera-left at 2.5 ft, Speedlight Off (0%), Warm Beige backdrop — requires zero strobes.',
    snapshot: {
      backdrop: 'warm-beige',
      keyLight: {
        power: 80,
        position: [3.46, 4.75, 2.0], // Exact 4.00 ft at 60 deg camera-right
        verticalTilt: -10,
        horizontalFeather: 0,
        modifier: 'window-light',
      },
      speedlight: {
        power: 0,
        position: [0, 3.65, -1.6],
        aimMode: 'backdrop',
        zoomMm: 50,
        aimOffsetYaw: 0,
        aimOffsetPitch: 0,
      },
      reflector: {
        surface: 'white',
        position: [-2.22, 4.35, 1.15], // 2.50 ft camera-left
        tiltAngle: 8,
        yawAngle: 62,
      },
      subjectPose: {
        headYaw: 18,
        chinTilt: 2,
        eyelidClosure: 0,
      },
      camera: {
        focalLength: 85,
        heightPreset: 'eye-level',
        framing: 'headshot',
        exposureEv: 0.1,
        showGuides: false,
      },
    },
  },
};

export const BEAUTY_PRESET_ORDER: PresetId[] = [
  'classic-clamshell',
  'sculpted-45-rim',
  'beauty-dish-editorial',
  'bright-high-key',
  'one-light-feathered-beauty',
];

export const PORTRAIT_PRESET_ORDER: PresetId[] = [
  'rembrandt-portrait',
  'loop-headshot',
  'dramatic-split-rim',
  'one-light-reflector-clamshell',
  'window-natural-light',
];

export const ALL_PRESET_ORDER: PresetId[] = [...BEAUTY_PRESET_ORDER, ...PORTRAIT_PRESET_ORDER];

/** Backwards-compatible alias */
export const LASH_PRESETS = STUDIO_PRESETS;
export const PRESET_ORDER = ALL_PRESET_ORDER;
