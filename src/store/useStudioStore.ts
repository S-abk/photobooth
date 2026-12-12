import { create } from 'zustand';
import { STUDIO_PRESETS } from '../data/presets';
import type {
  BackdropPresetId,
  CameraState,
  CustomSubjectState,
  GizmoMode,
  KeyLightState,
  PresetId,
  ReflectorState,
  SelectableGearId,
  SidebarTab,
  SpeedlightState,
  StudioRigSnapshot,
  SubjectState,
} from '../types/studio';

function buildSnapshotFromPreset(
  presetId: PresetId,
  preserveSubjectAppearance?: Pick<SubjectState, 'skinTone' | 'skinOil' | 'lashStyle'>
): StudioRigSnapshot {
  const preset = STUDIO_PRESETS[presetId].snapshot;
  return {
    backdrop: preset.backdrop,
    keyLight: {
      ...preset.keyLight,
      position: [...preset.keyLight.position],
    },
    speedlight: {
      ...preset.speedlight,
      position: [...preset.speedlight.position],
    },
    reflector: {
      ...preset.reflector,
      position: [...preset.reflector.position],
    },
    subject: {
      skinTone: preserveSubjectAppearance?.skinTone ?? 'light',
      skinOil: preserveSubjectAppearance?.skinOil ?? 32,
      lashStyle: preserveSubjectAppearance?.lashStyle ?? 'wispy',
      headYaw: preset.subjectPose.headYaw,
      chinTilt: preset.subjectPose.chinTilt,
      eyelidClosure: preset.subjectPose.eyelidClosure,
    },
    camera: { ...preset.camera },
  };
}

interface StudioStoreState {
  activePreset: PresetId;
  backdrop: BackdropPresetId;
  keyLight: KeyLightState;
  speedlight: SpeedlightState;
  reflector: ReflectorState;
  subject: SubjectState;
  customSubject: CustomSubjectState;
  camera: CameraState;

  // UI & Viewport Controls
  selectedGear: SelectableGearId;
  gizmoMode: GizmoMode;
  sidebarOpen: boolean;
  sidebarTab: SidebarTab;
  showLightCones: boolean;
  showFloorplan: boolean;
  previewLayout: 'split' | 'pip';
  isDraggingGizmo: boolean;
  transitionNonce: number;

  // Actions
  applyPreset: (presetId: PresetId) => void;
  resetPreset: () => void;
  setBackdrop: (backdrop: BackdropPresetId) => void;
  updateKeyLight: (patch: Partial<KeyLightState>) => void;
  updateSpeedlight: (patch: Partial<SpeedlightState>) => void;
  updateReflector: (patch: Partial<ReflectorState>) => void;
  updateSubject: (patch: Partial<SubjectState>) => void;
  updateCamera: (patch: Partial<CameraState>) => void;

  // Custom .glb / .gltf Subject Actions
  loadCustomGlbFile: (file: File) => void;
  clearCustomGlb: () => void;
  setCustomGlbError: (error: string | null) => void;
  updateCustomGlbCalibration: (patch: Partial<Pick<CustomSubjectState, 'scale' | 'heightOffset'>>) => void;

  selectGear: (gear: SelectableGearId) => void;
  setGizmoMode: (mode: GizmoMode) => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarTab: (tab: SidebarTab) => void;
  setShowLightCones: (show: boolean) => void;
  setShowFloorplan: (show: boolean) => void;
  setPreviewLayout: (layout: 'split' | 'pip') => void;
  setIsDraggingGizmo: (dragging: boolean) => void;
  getSnapshot: () => StudioRigSnapshot;
}

const initial = buildSnapshotFromPreset('classic-clamshell');

export const useStudioStore = create<StudioStoreState>((set, get) => ({
  activePreset: 'classic-clamshell',
  ...initial,

  customSubject: {
    url: null,
    fileName: null,
    error: null,
    scale: 1.0,
    heightOffset: 0.0,
  },

  selectedGear: null,
  gizmoMode: 'translate',
  sidebarOpen: true,
  sidebarTab: 'key',
  showLightCones: true,
  showFloorplan: true,
  previewLayout: 'split',
  isDraggingGizmo: false,
  transitionNonce: 0,

  applyPreset: (presetId) => {
    const current = get().subject;
    const next = buildSnapshotFromPreset(presetId, {
      skinTone: current.skinTone,
      skinOil: current.skinOil,
      lashStyle: current.lashStyle,
    });
    set((state) => ({
      activePreset: presetId,
      ...next,
      camera: {
        ...next.camera,
        showGuides: state.camera.showGuides,
      },
      transitionNonce: state.transitionNonce + 1,
    }));
  },

  resetPreset: () => {
    const state = get();
    const next = buildSnapshotFromPreset(state.activePreset, {
      skinTone: state.subject.skinTone,
      skinOil: state.subject.skinOil,
      lashStyle: state.subject.lashStyle,
    });
    set({
      ...next,
      camera: {
        ...next.camera,
        showGuides: state.camera.showGuides,
      },
      transitionNonce: state.transitionNonce + 1,
    });
  },

  setBackdrop: (backdrop) => set({ backdrop }),

  updateKeyLight: (patch) =>
    set((state) => ({
      keyLight: { ...state.keyLight, ...patch },
    })),

  updateSpeedlight: (patch) =>
    set((state) => ({
      speedlight: { ...state.speedlight, ...patch },
    })),

  updateReflector: (patch) =>
    set((state) => ({
      reflector: { ...state.reflector, ...patch },
    })),

  updateSubject: (patch) =>
    set((state) => ({
      subject: { ...state.subject, ...patch },
    })),

  updateCamera: (patch) =>
    set((state) => ({
      camera: { ...state.camera, ...patch },
    })),

  loadCustomGlbFile: (file) => {
    const lowerName = file.name.toLowerCase();
    if (!lowerName.endsWith('.glb') && !lowerName.endsWith('.gltf')) {
      set((state) => ({
        customSubject: {
          ...state.customSubject,
          error: 'Unsupported file type. Please choose a .glb or .gltf 3D model.',
        },
      }));
      return;
    }

    const prevUrl = get().customSubject.url;
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }

    const blobUrl = URL.createObjectURL(file);
    set({
      customSubject: {
        url: blobUrl,
        fileName: file.name,
        error: null,
        scale: 1.0,
        heightOffset: 0.0,
      },
    });
  },

  clearCustomGlb: () => {
    const prevUrl = get().customSubject.url;
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }
    set({
      customSubject: {
        url: null,
        fileName: null,
        error: null,
        scale: 1.0,
        heightOffset: 0.0,
      },
    });
  },

  setCustomGlbError: (error) => {
    const prevUrl = get().customSubject.url;
    if (prevUrl && error) {
      URL.revokeObjectURL(prevUrl);
    }
    set((state) => ({
      customSubject: error
        ? {
            url: null,
            fileName: null,
            error,
            scale: 1.0,
            heightOffset: 0.0,
          }
        : {
            ...state.customSubject,
            error: null,
          },
    }));
  },

  updateCustomGlbCalibration: (patch) =>
    set((state) => ({
      customSubject: {
        ...state.customSubject,
        ...patch,
      },
    })),

  selectGear: (gear) =>
    set((state) => {
      let nextTab = state.sidebarTab;
      if (gear === 'key') nextTab = 'key';
      else if (gear === 'speedlight') nextTab = 'speedlight';
      else if (gear === 'reflector') nextTab = 'reflector';
      return {
        selectedGear: gear,
        sidebarTab: nextTab,
      };
    }),

  setGizmoMode: (gizmoMode) => set({ gizmoMode }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setSidebarTab: (sidebarTab) => set({ sidebarTab }),
  setShowLightCones: (showLightCones) => set({ showLightCones }),
  setShowFloorplan: (showFloorplan) => set({ showFloorplan }),
  setPreviewLayout: (previewLayout) => set({ previewLayout }),
  setIsDraggingGizmo: (isDraggingGizmo) => set({ isDraggingGizmo }),

  getSnapshot: () => {
    const s = get();
    return {
      backdrop: s.backdrop,
      keyLight: { ...s.keyLight, position: [...s.keyLight.position] },
      speedlight: { ...s.speedlight, position: [...s.speedlight.position] },
      reflector: { ...s.reflector, position: [...s.reflector.position] },
      subject: { ...s.subject },
      camera: { ...s.camera },
    };
  },
}));
