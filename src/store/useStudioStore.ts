import { create } from 'zustand';
import { LASH_PRESETS } from '../data/presets';
import type {
  BackdropPresetId,
  CameraState,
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
  const preset = LASH_PRESETS[presetId].snapshot;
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
      // Keep user's current framing guides preference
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
