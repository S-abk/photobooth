import { create } from 'zustand';
import { STUDIO_PRESETS } from '../data/presets';
import type {
  AvailableKitState,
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
import {
  DEFAULT_AVAILABLE_KIT,
  MY_KIT_STORAGE_KEY,
  cloneDefaultKit,
  evaluatePresetForKit,
  isReflectorOwned,
  isStrobeOwned,
} from '../utils/kitMatcher';
import { decodeSetupFromHash } from '../utils/shareableUrl';

function loadAvailableKitFromStorage(): AvailableKitState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return cloneDefaultKit();
  }
  try {
    const raw = window.localStorage.getItem(MY_KIT_STORAGE_KEY);
    if (!raw) return cloneDefaultKit();
    const parsed = JSON.parse(raw) as Partial<AvailableKitState> | null;
    if (!parsed || typeof parsed !== 'object') return cloneDefaultKit();
    return {
      strobeUmbrella:
        typeof parsed.strobeUmbrella === 'boolean'
          ? parsed.strobeUmbrella
          : DEFAULT_AVAILABLE_KIT.strobeUmbrella,
      umbrellaSurfaces: {
        shootThrough:
          typeof parsed.umbrellaSurfaces?.shootThrough === 'boolean'
            ? parsed.umbrellaSurfaces.shootThrough
            : DEFAULT_AVAILABLE_KIT.umbrellaSurfaces.shootThrough,
        whiteBounce:
          typeof parsed.umbrellaSurfaces?.whiteBounce === 'boolean'
            ? parsed.umbrellaSurfaces.whiteBounce
            : DEFAULT_AVAILABLE_KIT.umbrellaSurfaces.whiteBounce,
        silverBounce:
          typeof parsed.umbrellaSurfaces?.silverBounce === 'boolean'
            ? parsed.umbrellaSurfaces.silverBounce
            : DEFAULT_AVAILABLE_KIT.umbrellaSurfaces.silverBounce,
      },
      beautyDish:
        typeof parsed.beautyDish === 'boolean'
          ? parsed.beautyDish
          : DEFAULT_AVAILABLE_KIT.beautyDish,
      octabox:
        typeof parsed.octabox === 'boolean' ? parsed.octabox : DEFAULT_AVAILABLE_KIT.octabox,
      windowLight:
        typeof parsed.windowLight === 'boolean'
          ? parsed.windowLight
          : DEFAULT_AVAILABLE_KIT.windowLight,
      speedlight:
        typeof parsed.speedlight === 'boolean'
          ? parsed.speedlight
          : DEFAULT_AVAILABLE_KIT.speedlight,
      reflector:
        typeof parsed.reflector === 'boolean' ? parsed.reflector : DEFAULT_AVAILABLE_KIT.reflector,
      reflectorSurfaces: {
        white:
          typeof parsed.reflectorSurfaces?.white === 'boolean'
            ? parsed.reflectorSurfaces.white
            : DEFAULT_AVAILABLE_KIT.reflectorSurfaces.white,
        silver:
          typeof parsed.reflectorSurfaces?.silver === 'boolean'
            ? parsed.reflectorSurfaces.silver
            : DEFAULT_AVAILABLE_KIT.reflectorSurfaces.silver,
        gold:
          typeof parsed.reflectorSurfaces?.gold === 'boolean'
            ? parsed.reflectorSurfaces.gold
            : DEFAULT_AVAILABLE_KIT.reflectorSurfaces.gold,
      },
      backdrops: {
        darkGray:
          typeof parsed.backdrops?.darkGray === 'boolean'
            ? parsed.backdrops.darkGray
            : DEFAULT_AVAILABLE_KIT.backdrops.darkGray,
        warmBeige:
          typeof parsed.backdrops?.warmBeige === 'boolean'
            ? parsed.backdrops.warmBeige
            : DEFAULT_AVAILABLE_KIT.backdrops.warmBeige,
        pureWhite:
          typeof parsed.backdrops?.pureWhite === 'boolean'
            ? parsed.backdrops.pureWhite
            : DEFAULT_AVAILABLE_KIT.backdrops.pureWhite,
      },
    };
  } catch {
    return cloneDefaultKit();
  }
}

function saveAvailableKitToStorage(kit: AvailableKitState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(MY_KIT_STORAGE_KEY, JSON.stringify(kit));
  } catch {
    // Ignore quota or privacy-mode storage errors
  }
}

function buildSnapshotFromPreset(
  presetId: PresetId,
  availableKit: AvailableKitState,
  preserveSubjectAppearance?: Pick<SubjectState, 'skinTone' | 'skinOil' | 'lashStyle'>
): StudioRigSnapshot {
  const preset = STUDIO_PRESETS[presetId].snapshot;
  const evaluation = evaluatePresetForKit(presetId, availableKit);
  const adapted = evaluation.adaptedPresetState;

  return {
    backdrop: adapted.backdrop,
    keyLight: {
      ...adapted.keyLight,
      position: [...adapted.keyLight.position],
    },
    speedlight: {
      ...adapted.speedlight,
      position: [...adapted.speedlight.position],
    },
    reflector: {
      ...adapted.reflector,
      position: [...adapted.reflector.position],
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
  availableKit: AvailableKitState;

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
  myKitOnlyFilter: boolean;
  myKitDrawerOpen: boolean;

  // Actions
  applyPreset: (presetId: PresetId) => void;
  resetPreset: () => void;
  setBackdrop: (backdrop: BackdropPresetId) => void;
  updateKeyLight: (patch: Partial<KeyLightState>) => void;
  updateSpeedlight: (patch: Partial<SpeedlightState>) => void;
  updateReflector: (patch: Partial<ReflectorState>) => void;
  updateSubject: (patch: Partial<SubjectState>) => void;
  updateCamera: (patch: Partial<CameraState>) => void;

  // My Kit Equipment Inventory Actions
  updateAvailableKit: (updater: (kit: AvailableKitState) => AvailableKitState) => void;
  resetAvailableKit: () => void;
  setMyKitOnlyFilter: (enabled: boolean) => void;
  setMyKitDrawerOpen: (open: boolean) => void;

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

const initialKit = loadAvailableKitFromStorage();
const sharedSetup =
  typeof window !== 'undefined' ? decodeSetupFromHash(window.location.hash) : null;
const initialPreset: PresetId = sharedSetup?.activePreset ?? 'classic-clamshell';
const initial = sharedSetup
  ? sharedSetup.snapshot
  : buildSnapshotFromPreset(initialPreset, initialKit);

export const useStudioStore = create<StudioStoreState>((set, get) => ({
  activePreset: initialPreset,
  ...initial,
  availableKit: initialKit,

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
  myKitOnlyFilter: false,
  myKitDrawerOpen: false,

  applyPreset: (presetId) => {
    const state = get();
    const next = buildSnapshotFromPreset(presetId, state.availableKit, {
      skinTone: state.subject.skinTone,
      skinOil: state.subject.skinOil,
      lashStyle: state.subject.lashStyle,
    });
    set((prev) => ({
      activePreset: presetId,
      ...next,
      camera: {
        ...next.camera,
        showGuides: prev.camera.showGuides,
      },
      transitionNonce: prev.transitionNonce + 1,
    }));
  },

  resetPreset: () => {
    const state = get();
    const next = buildSnapshotFromPreset(state.activePreset, state.availableKit, {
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

  updateAvailableKit: (updater) => {
    const state = get();
    const nextKit = updater(state.availableKit);
    saveAvailableKitToStorage(nextKit);

    const evaluation = evaluatePresetForKit(state.activePreset, nextKit);
    const adapted = evaluation.adaptedPresetState;

    let nextSelectedGear = state.selectedGear;
    if (nextSelectedGear === 'key' && !isStrobeOwned(nextKit)) nextSelectedGear = null;
    else if (nextSelectedGear === 'speedlight' && !nextKit.speedlight) nextSelectedGear = null;
    else if (nextSelectedGear === 'reflector' && !isReflectorOwned(nextKit)) {
      nextSelectedGear = null;
    }

    set({
      availableKit: nextKit,
      backdrop: adapted.backdrop,
      keyLight: { ...adapted.keyLight, position: [...adapted.keyLight.position] },
      speedlight: { ...adapted.speedlight, position: [...adapted.speedlight.position] },
      reflector: { ...adapted.reflector, position: [...adapted.reflector.position] },
      selectedGear: nextSelectedGear,
      transitionNonce: state.transitionNonce + 1,
    });
  },

  resetAvailableKit: () => {
    const state = get();
    const nextKit = cloneDefaultKit();
    saveAvailableKitToStorage(nextKit);

    const evaluation = evaluatePresetForKit(state.activePreset, nextKit);
    const adapted = evaluation.adaptedPresetState;

    set({
      availableKit: nextKit,
      backdrop: adapted.backdrop,
      keyLight: { ...adapted.keyLight, position: [...adapted.keyLight.position] },
      speedlight: { ...adapted.speedlight, position: [...adapted.speedlight.position] },
      reflector: { ...adapted.reflector, position: [...adapted.reflector.position] },
      transitionNonce: state.transitionNonce + 1,
    });
  },

  setMyKitOnlyFilter: (myKitOnlyFilter) => set({ myKitOnlyFilter }),
  setMyKitDrawerOpen: (myKitDrawerOpen) => set({ myKitDrawerOpen }),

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

      let nextGear = gear;
      if (gear === 'key' && !isStrobeOwned(state.availableKit)) nextGear = null;
      else if (gear === 'speedlight' && !state.availableKit.speedlight) nextGear = null;
      else if (gear === 'reflector' && !isReflectorOwned(state.availableKit)) nextGear = null;

      return {
        selectedGear: nextGear,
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
