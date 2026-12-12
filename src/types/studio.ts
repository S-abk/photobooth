export type BackdropPresetId = 'dark-gray' | 'warm-beige' | 'pure-white';
export type SkinToneId = 'light' | 'medium' | 'tan' | 'deep';
export type LashStyle = 'classic' | 'wispy' | 'volume';
export type KeyLightModifier =
  | 'shoot-through'
  | 'white-bounce'
  | 'silver-bounce'
  | 'beauty-dish'
  | 'octabox'
  | 'window-light';
/** Backwards-compatible alias */
export type UmbrellaModifier = KeyLightModifier;
export type SpeedlightAimMode = 'backdrop' | 'subject-rim';
export type ReflectorSurface = 'off' | 'white' | 'silver' | 'gold';
export type FocalLengthMm = 35 | 50 | 85 | 105;
export type CameraHeightPreset = 'low' | 'eye-level' | 'high';
export type CameraFramingMode = 'headshot' | 'beauty-closeup' | 'tight-eye-macro';
export type PresetCategory = 'beauty' | 'portrait';
export type PresetId =
  | 'classic-clamshell'
  | 'sculpted-45-rim'
  | 'beauty-dish-editorial'
  | 'bright-high-key'
  | 'one-light-feathered-beauty'
  | 'rembrandt-portrait'
  | 'loop-headshot'
  | 'dramatic-split-rim'
  | 'one-light-reflector-clamshell'
  | 'window-natural-light';
export type SelectableGearId = 'key' | 'speedlight' | 'reflector' | 'camera' | null;
export type GizmoMode = 'translate' | 'rotate';
export type SidebarTab = 'key' | 'speedlight' | 'reflector' | 'subject' | 'backdrop';

export type Vec3 = [number, number, number];

export interface KeyLightState {
  power: number; // 0 - 100
  position: Vec3; // [x, y, z] in feet (y = height)
  verticalTilt: number; // -60 to +30 deg (negative = tilted down)
  horizontalFeather: number; // -30 to +30 deg (0 = straight at subject, +/- = feathered away)
  modifier: UmbrellaModifier;
}

export interface SpeedlightState {
  power: number; // 0 - 100
  position: Vec3; // [x, y, z] in feet
  aimMode: SpeedlightAimMode;
  zoomMm: number; // 24 - 105 mm
  aimOffsetYaw: number; // -35 to +35 deg fine offset
  aimOffsetPitch: number; // -35 to +35 deg fine offset
}

export interface ReflectorState {
  surface: ReflectorSurface;
  position: Vec3; // [x, y, z] in feet
  tiltAngle: number; // -45 to +80 deg (+ = angled upward toward chin/eyes)
  yawAngle: number; // -90 to +90 deg horizontal facing adjustment
}

export interface SubjectState {
  skinTone: SkinToneId;
  skinOil: number; // 0 (matte) to 100 (oily/dewy specular)
  lashStyle: LashStyle;
  headYaw: number; // -45 to +45 deg (+ = turned toward camera-right)
  chinTilt: number; // -15 to +15 deg (- = chin down, + = chin lift)
  eyelidClosure: number; // 0 (open) to 75 (% relaxed lowered lid for lash mapping)
}

export interface CustomSubjectState {
  url: string | null;
  fileName: string | null;
  error: string | null;
  scale: number; // 0.5 - 2.0
  heightOffset: number; // -0.5 to +0.5 ft
}

export interface CameraState {
  focalLength: FocalLengthMm;
  heightPreset: CameraHeightPreset;
  framing: CameraFramingMode;
  exposureEv: number; // -2.0 to +2.0 EV
  showGuides: boolean;
}

export interface StudioRigSnapshot {
  backdrop: BackdropPresetId;
  keyLight: KeyLightState;
  speedlight: SpeedlightState;
  reflector: ReflectorState;
  subject: SubjectState;
  camera: CameraState;
}

export interface StudioPresetDefinition {
  id: PresetId;
  category: PresetCategory;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  snapshot: Omit<StudioRigSnapshot, 'subject'> & {
    subjectPose: Pick<SubjectState, 'headYaw' | 'chinTilt' | 'eyelidClosure'>;
  };
}

export interface AvailableKitState {
  strobeUmbrella: boolean;
  umbrellaSurfaces: {
    shootThrough: boolean;
    whiteBounce: boolean;
    silverBounce: boolean;
  };
  beautyDish: boolean;
  octabox: boolean;
  windowLight: boolean;
  speedlight: boolean;
  reflector: boolean;
  reflectorSurfaces: {
    white: boolean;
    silver: boolean;
    gold: boolean;
  };
  backdrops: {
    darkGray: boolean;
    warmBeige: boolean;
    pureWhite: boolean;
  };
}

export type KitMatchStatus = 'ready' | 'adapted' | 'missing-key';

export interface AdaptedRigState {
  backdrop: BackdropPresetId;
  keyLight: KeyLightState;
  speedlight: SpeedlightState;
  reflector: ReflectorState;
}

export interface PresetKitEvaluation {
  presetId: PresetId;
  status: KitMatchStatus;
  missingItems: string[];
  adaptationNotes: string[];
  adaptedPresetState: AdaptedRigState;
}
