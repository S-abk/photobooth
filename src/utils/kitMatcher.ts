import { BACKDROP_PRESETS, STUDIO_PRESETS, SUBJECT_EYE_Y, SUBJECT_EYE_Z } from '../data/presets';
import type {
  AvailableKitState,
  BackdropPresetId,
  KeyLightModifier,
  KeyLightState,
  KitMatchStatus,
  PresetId,
  PresetKitEvaluation,
  ReflectorState,
  ReflectorSurface,
  SpeedlightState,
  Vec3,
} from '../types/studio';
import { REFLECTOR_PROPS, UMBRELLA_OPTICS } from './lightingPhysics';

export const MY_KIT_STORAGE_KEY = 'lumilash-my-kit-v1';

export const DEFAULT_AVAILABLE_KIT: AvailableKitState = {
  strobeUmbrella: true,
  umbrellaSurfaces: {
    shootThrough: true,
    whiteBounce: true,
    silverBounce: true,
  },
  beautyDish: true,
  octabox: true,
  windowLight: true,
  speedlight: true,
  reflector: true,
  reflectorSurfaces: {
    white: true,
    silver: true,
    gold: true,
  },
  backdrops: {
    darkGray: true,
    warmBeige: true,
    pureWhite: true,
  },
};

export function cloneDefaultKit(): AvailableKitState {
  return {
    strobeUmbrella: DEFAULT_AVAILABLE_KIT.strobeUmbrella,
    umbrellaSurfaces: { ...DEFAULT_AVAILABLE_KIT.umbrellaSurfaces },
    beautyDish: DEFAULT_AVAILABLE_KIT.beautyDish,
    octabox: DEFAULT_AVAILABLE_KIT.octabox,
    windowLight: DEFAULT_AVAILABLE_KIT.windowLight,
    speedlight: DEFAULT_AVAILABLE_KIT.speedlight,
    reflector: DEFAULT_AVAILABLE_KIT.reflector,
    reflectorSurfaces: { ...DEFAULT_AVAILABLE_KIT.reflectorSurfaces },
    backdrops: { ...DEFAULT_AVAILABLE_KIT.backdrops },
  };
}

export function isFullKit(kit: AvailableKitState): boolean {
  return (
    kit.strobeUmbrella &&
    kit.umbrellaSurfaces.shootThrough &&
    kit.umbrellaSurfaces.whiteBounce &&
    kit.umbrellaSurfaces.silverBounce &&
    kit.beautyDish &&
    kit.octabox &&
    kit.windowLight &&
    kit.speedlight &&
    kit.reflector &&
    kit.reflectorSurfaces.white &&
    kit.reflectorSurfaces.silver &&
    kit.reflectorSurfaces.gold &&
    kit.backdrops.darkGray &&
    kit.backdrops.warmBeige &&
    kit.backdrops.pureWhite
  );
}

export function getOwnedUmbrellaSurfaces(
  kit: AvailableKitState
): Array<'shoot-through' | 'white-bounce' | 'silver-bounce'> {
  if (!kit.strobeUmbrella) return [];
  const list: Array<'shoot-through' | 'white-bounce' | 'silver-bounce'> = [];
  if (kit.umbrellaSurfaces.shootThrough) list.push('shoot-through');
  if (kit.umbrellaSurfaces.whiteBounce) list.push('white-bounce');
  if (kit.umbrellaSurfaces.silverBounce) list.push('silver-bounce');
  return list;
}

export function getOwnedStrobeModifiers(kit: AvailableKitState): KeyLightModifier[] {
  const list: KeyLightModifier[] = [...getOwnedUmbrellaSurfaces(kit)];
  if (kit.beautyDish) list.push('beauty-dish');
  if (kit.octabox) list.push('octabox');
  return list;
}

export function getOwnedKeyModifiers(kit: AvailableKitState): KeyLightModifier[] {
  const list = getOwnedStrobeModifiers(kit);
  if (kit.windowLight) list.push('window-light');
  return list;
}

export function isStrobeUmbrellaOwned(kit: AvailableKitState): boolean {
  return kit.strobeUmbrella && getOwnedUmbrellaSurfaces(kit).length > 0;
}

/** Returns true if ANY key light source (Strobe + Umbrella, Beauty Dish, Octabox, or Window Light) is owned. */
export function isAnyKeyLightOwned(kit: AvailableKitState): boolean {
  return getOwnedKeyModifiers(kit).length > 0;
}

/** Backwards-compatible alias used by scene/floorplan/store to determine whether a key light source exists. */
export function isStrobeOwned(kit: AvailableKitState): boolean {
  return isAnyKeyLightOwned(kit);
}

export function hasKeyModifier(kit: AvailableKitState, modifier: KeyLightModifier): boolean {
  if (modifier === 'beauty-dish') return kit.beautyDish;
  if (modifier === 'octabox') return kit.octabox;
  if (modifier === 'window-light') return kit.windowLight;
  if (!kit.strobeUmbrella) return false;
  if (modifier === 'shoot-through') return kit.umbrellaSurfaces.shootThrough;
  if (modifier === 'white-bounce') return kit.umbrellaSurfaces.whiteBounce;
  return kit.umbrellaSurfaces.silverBounce;
}

/** Backwards-compatible alias */
export const hasUmbrellaModifier = hasKeyModifier;

export function getOwnedReflectorSurfaces(
  kit: AvailableKitState
): Array<Exclude<ReflectorSurface, 'off'>> {
  if (!kit.reflector) return [];
  const list: Array<Exclude<ReflectorSurface, 'off'>> = [];
  if (kit.reflectorSurfaces.white) list.push('white');
  if (kit.reflectorSurfaces.silver) list.push('silver');
  if (kit.reflectorSurfaces.gold) list.push('gold');
  return list;
}

export function isReflectorOwned(kit: AvailableKitState): boolean {
  return kit.reflector && getOwnedReflectorSurfaces(kit).length > 0;
}

export function hasReflectorSurface(kit: AvailableKitState, surface: ReflectorSurface): boolean {
  if (surface === 'off') return true;
  if (!kit.reflector) return false;
  if (surface === 'white') return kit.reflectorSurfaces.white;
  if (surface === 'silver') return kit.reflectorSurfaces.silver;
  return kit.reflectorSurfaces.gold;
}

export function getOwnedBackdrops(kit: AvailableKitState): BackdropPresetId[] {
  const list: BackdropPresetId[] = [];
  if (kit.backdrops.darkGray) list.push('dark-gray');
  if (kit.backdrops.warmBeige) list.push('warm-beige');
  if (kit.backdrops.pureWhite) list.push('pure-white');
  return list;
}

export function hasBackdrop(kit: AvailableKitState, backdrop: BackdropPresetId): boolean {
  if (backdrop === 'dark-gray') return kit.backdrops.darkGray;
  if (backdrop === 'warm-beige') return kit.backdrops.warmBeige;
  return kit.backdrops.pureWhite;
}

export function countOwnedGearPieces(kit: AvailableKitState): {
  lights: number;
  totalPieces: number;
  maxPieces: number;
} {
  const umbrella = isStrobeUmbrellaOwned(kit) ? 1 : 0;
  const dish = kit.beautyDish ? 1 : 0;
  const octa = kit.octabox ? 1 : 0;
  const windowSrc = kit.windowLight ? 1 : 0;
  const speed = kit.speedlight ? 1 : 0;
  const ref = isReflectorOwned(kit) ? 1 : 0;
  return {
    lights: umbrella + dish + octa + windowSrc + speed,
    totalPieces: umbrella + dish + octa + windowSrc + speed + ref,
    maxPieces: 6,
  };
}

export function formatKitSummaryText(kit: AvailableKitState): string {
  const parts: string[] = [];
  const umbrellas = getOwnedUmbrellaSurfaces(kit).map((m) => UMBRELLA_OPTICS[m].label);
  if (umbrellas.length > 0) {
    parts.push(`Umbrella (${umbrellas.join('/')})`);
  }
  if (kit.beautyDish) parts.push('Beauty Dish');
  if (kit.octabox) parts.push('Octabox');
  if (kit.windowLight) parts.push('Window Light');
  if (kit.speedlight) parts.push('Speedlight');
  const refs = getOwnedReflectorSurfaces(kit).map((s) => REFLECTOR_PROPS[s].label);
  if (refs.length > 0) {
    parts.push(`Reflector (${refs.join('/')})`);
  }
  const bds = getOwnedBackdrops(kit).map((b) => BACKDROP_PRESETS[b].label);
  if (bds.length > 0) {
    parts.push(`Backdrops: ${bds.join('/')}`);
  }
  return parts.length > 0 ? parts.join(' · ') : 'No studio lighting gear selected';
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round2(val: number): number {
  return Number(val.toFixed(2));
}

/**
 * Nudges a reflector closer (deltaFt < 0) or farther (deltaFt > 0) along the vector
 * between the subject's eyes and the reflector while preserving framing clearance.
 */
function nudgeReflectorDistance(position: Vec3, deltaFt: number): Vec3 {
  const dx = position[0];
  const dy = position[1] - (SUBJECT_EYE_Y - 0.1);
  const dz = position[2] - SUBJECT_EYE_Z;
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (dist < 0.01) return [...position];

  const targetDist = clamp(dist + deltaFt, 1.05, 5.2);
  const ratio = targetDist / dist;

  return [
    round2(clamp(dx * ratio, -4.5, 4.5)),
    round2(clamp(SUBJECT_EYE_Y - 0.1 + dy * ratio, 2.5, 6.2)),
    round2(clamp(SUBJECT_EYE_Z + dz * ratio, -0.5, 4.0)),
  ];
}

function pickKeyModifierSubstitute(
  desired: KeyLightModifier,
  owned: KeyLightModifier[]
): KeyLightModifier | null {
  const preference: Record<KeyLightModifier, KeyLightModifier[]> = {
    'beauty-dish': ['silver-bounce', 'white-bounce', 'octabox', 'shoot-through', 'window-light'],
    octabox: ['shoot-through', 'white-bounce', 'window-light', 'beauty-dish', 'silver-bounce'],
    'window-light': ['octabox', 'shoot-through', 'white-bounce', 'beauty-dish', 'silver-bounce'],
    'silver-bounce': ['beauty-dish', 'white-bounce', 'octabox', 'shoot-through', 'window-light'],
    'white-bounce': ['octabox', 'shoot-through', 'beauty-dish', 'silver-bounce', 'window-light'],
    'shoot-through': ['octabox', 'white-bounce', 'window-light', 'beauty-dish', 'silver-bounce'],
  };
  for (const candidate of preference[desired]) {
    if (owned.includes(candidate)) return candidate;
  }
  return owned[0] ?? null;
}

function pickReflectorSubstitute(
  desired: Exclude<ReflectorSurface, 'off'>,
  owned: Array<Exclude<ReflectorSurface, 'off'>>
): Exclude<ReflectorSurface, 'off'> | null {
  const preference: Record<
    Exclude<ReflectorSurface, 'off'>,
    Array<Exclude<ReflectorSurface, 'off'>>
  > = {
    silver: ['white', 'gold'],
    white: ['silver', 'gold'],
    gold: ['white', 'silver'],
  };
  for (const candidate of preference[desired]) {
    if (owned.includes(candidate)) return candidate;
  }
  return owned[0] ?? null;
}

function pickBackdropSubstitute(
  desired: BackdropPresetId,
  owned: BackdropPresetId[]
): BackdropPresetId | null {
  const preference: Record<BackdropPresetId, BackdropPresetId[]> = {
    'dark-gray': ['warm-beige', 'pure-white'],
    'warm-beige': ['dark-gray', 'pure-white'],
    'pure-white': ['warm-beige', 'dark-gray'],
  };
  for (const candidate of preference[desired]) {
    if (owned.includes(candidate)) return candidate;
  }
  return owned[0] ?? null;
}

function formatKeyModifierDisplayName(mod: KeyLightModifier): string {
  if (mod === 'beauty-dish') return 'Beauty Dish';
  if (mod === 'octabox') return 'Octabox';
  if (mod === 'window-light') return 'Window Light';
  return `${UMBRELLA_OPTICS[mod].label} Umbrella`;
}

/**
 * Evaluates a studio preset against the photographer's owned equipment (`availableKit`).
 * Supports full strobe kits, partial modifiers (Beauty Dish, Octabox, Umbrellas),
 * and zero-strobe Window Natural Light workflows.
 */
export function evaluatePresetForKit(
  presetId: PresetId,
  kit: AvailableKitState
): PresetKitEvaluation {
  const preset = STUDIO_PRESETS[presetId].snapshot;

  let backdrop: BackdropPresetId = preset.backdrop;
  const keyLight: KeyLightState = {
    ...preset.keyLight,
    position: [...preset.keyLight.position],
  };
  const speedlight: SpeedlightState = {
    ...preset.speedlight,
    position: [...preset.speedlight.position],
  };
  const reflector: ReflectorState = {
    ...preset.reflector,
    position: [...preset.reflector.position],
  };

  const missingItems: string[] = [];
  const adaptationNotes: string[] = [];
  let isMissingKey = false;
  let isAdapted = false;

  const isHighKey = presetId === 'bright-high-key';
  const isHardSplit = presetId === 'dramatic-split-rim';

  // 1. Key Light & Modifier evaluation
  const desiredMod = preset.keyLight.modifier;
  const ownedKeyMods = getOwnedKeyModifiers(kit);
  const ownedStrobeMods = getOwnedStrobeModifiers(kit);

  if (ownedKeyMods.length === 0) {
    isMissingKey = true;
    missingItems.push(formatKeyModifierDisplayName(desiredMod));
    keyLight.power = 0;
    adaptationNotes.push(
      'No key light source enabled in My Kit — enable a Strobe modifier or Window Natural Light.'
    );
  } else if (isHardSplit && ownedStrobeMods.length === 0) {
    // Hard 90° silver split contrast requires a directional strobe shaper, not a large soft window
    isMissingKey = true;
    missingItems.push('Directional Strobe (Silver Umbrella / Beauty Dish)');
    keyLight.modifier = 'window-light';
    keyLight.power = 0;
    adaptationNotes.push(
      'Dramatic Split + Rim needs a directional strobe modifier for crisp 90° split contrast — enable a strobe in My Kit.'
    );
  } else if (!hasKeyModifier(kit, desiredMod)) {
    const desiredName = formatKeyModifierDisplayName(desiredMod);
    missingItems.push(desiredName);
    const sub = pickKeyModifierSubstitute(desiredMod, ownedKeyMods);

    if (sub) {
      isAdapted = true;
      keyLight.modifier = sub;
      const subName = formatKeyModifierDisplayName(sub);

      if (desiredMod === 'beauty-dish') {
        if (sub === 'silver-bounce') {
          adaptationNotes.push(
            'Beauty Dish unavailable — switched to Silver Bounce umbrella for comparable punch with slightly wider spill.'
          );
        } else if (sub === 'white-bounce') {
          keyLight.power = clamp(keyLight.power + 5, 0, 100);
          adaptationNotes.push(
            'Beauty Dish unavailable — switched to White Bounce umbrella (+5% power); expect softer cheekbone falloff and broader spill.'
          );
        } else if (sub === 'octabox') {
          keyLight.power = clamp(keyLight.power + 6, 0, 100);
          adaptationNotes.push(
            'Beauty Dish unavailable — switched to 40" Octabox (+6% power) for velvety soft wrap and controlled side spill.'
          );
        } else if (sub === 'shoot-through') {
          keyLight.power = clamp(keyLight.power + 8, 0, 100);
          adaptationNotes.push(
            'Beauty Dish unavailable — switched to Shoot-Through umbrella (+8% power); expect noticeably softer shadows and wider room spill.'
          );
        } else {
          // window-light fallback in zero-strobe kit
          keyLight.power = clamp(keyLight.power + 5, 0, 100);
          keyLight.position = [2.6, 4.75, 2.6];
          keyLight.verticalTilt = -12;
          adaptationNotes.push(
            'No strobe in My Kit — adapted Beauty Dish setup to Window Natural Light for softer, natural directional falloff.'
          );
        }
      } else if (desiredMod === 'octabox') {
        if (sub === 'shoot-through') {
          adaptationNotes.push(
            'Octabox unavailable — switched to Shoot-Through umbrella for similar softness (watch for wider side spill).'
          );
        } else if (sub === 'white-bounce') {
          adaptationNotes.push(
            'Octabox unavailable — switched to White Bounce umbrella for slightly crisper wrap and round catchlights.'
          );
        } else if (sub === 'window-light') {
          adaptationNotes.push(
            'No strobe in My Kit — adapted Octabox to Window Natural Light for broad, soft 5600K wrap.'
          );
        } else {
          keyLight.power = clamp(keyLight.power - 5, 10, 100);
          adaptationNotes.push(
            `Octabox unavailable — switched to ${subName} (-5% power) for tighter directional contrast.`
          );
        }
      } else if (desiredMod === 'window-light') {
        if (sub === 'octabox' || sub === 'shoot-through') {
          adaptationNotes.push(
            `Window Light unavailable — switched to ${subName} to mimic broad, soft natural window wrap.`
          );
        } else {
          adaptationNotes.push(
            `Window Light unavailable — switched to ${subName}; step modifier back slightly to soften shadow transitions.`
          );
        }
      } else if (sub === 'window-light') {
        // Zero-strobe photographer adapting a strobe umbrella preset to Window Natural Light
        const isCentered = Math.abs(keyLight.position[0]) < 0.6;
        keyLight.position = isCentered
          ? [2.1, 4.75, 2.8]
          : [round2(clamp(keyLight.position[0] * 1.15, -4.2, 4.2)), 4.75, round2(Math.max(1.6, keyLight.position[2]))];
        keyLight.verticalTilt = -10;
        adaptationNotes.push(
          `No strobe in My Kit — adapted ${desiredName} to Window Natural Light for soft, zero-strobe directional wrap.`
        );
      } else if (desiredMod === 'silver-bounce') {
        const delta = sub === 'beauty-dish' ? 2 : sub === 'white-bounce' ? 8 : 10;
        keyLight.power = clamp(keyLight.power + delta, 0, 100);
        adaptationNotes.push(
          `Switched Silver Bounce umbrella to ${subName} (+${delta}% power) to preserve directional punch.`
        );
      } else if (desiredMod === 'white-bounce') {
        if (sub === 'octabox') {
          adaptationNotes.push(
            'Switched White Bounce umbrella to 40" Octabox for silkier wrap with tighter side spill.'
          );
        } else if (sub === 'shoot-through') {
          keyLight.power = clamp(keyLight.power + 5, 0, 100);
          adaptationNotes.push(
            'Switched White Bounce umbrella to Shoot-Through (+5% power) for ultra-soft wrap with wider spill.'
          );
        } else {
          keyLight.power = clamp(keyLight.power - 5, 10, 100);
          adaptationNotes.push(
            `Switched White Bounce umbrella to ${subName} (-5% power) to tame specular highlights.`
          );
        }
      } else {
        keyLight.power = clamp(keyLight.power - 5, 10, 100);
        adaptationNotes.push(
          `Switched ${desiredName} to ${subName} (-5% power) to keep shadows soft and spill controlled.`
        );
      }
    }
  }

  // 2. Speedlight evaluation
  if (preset.speedlight.power > 0 && !kit.speedlight) {
    missingItems.push('Speedlight');
    speedlight.power = 0;
    if (isHighKey) {
      isMissingKey = true;
      adaptationNotes.push(
        'Bright High-Key requires a Speedlight to blow out the white sweep — speedlight disabled.'
      );
    } else {
      isAdapted = true;
      if (preset.speedlight.aimMode === 'backdrop') {
        adaptationNotes.push(
          'Speedlight disabled — backdrop vignette removed; pull subject closer to a lighter wall if you want extra lash separation.'
        );
      } else {
        adaptationNotes.push(
          'Speedlight disabled — rear hair/lash rim removed; rotate subject slightly toward key to preserve cheek separation.'
        );
      }
    }
  }

  // 3. Reflector evaluation
  if (preset.reflector.surface !== 'off') {
    const desiredSurface = preset.reflector.surface;
    const ownedRefs = getOwnedReflectorSurfaces(kit);

    if (!kit.reflector || ownedRefs.length === 0) {
      missingItems.push(
        kit.reflector ? `${REFLECTOR_PROPS[desiredSurface].label} Reflector` : 'Reflector'
      );
      reflector.surface = 'off';
      isAdapted = true;
      if (keyLight.power > 0) {
        keyLight.power = clamp(keyLight.power + 4, 0, 100);
      }
      adaptationNotes.push(
        'Reflector disabled — nudged key power +4%; lift chin slightly or lower key stand a few inches to open under-eye shadows.'
      );
    } else if (!hasReflectorSurface(kit, desiredSurface)) {
      const desiredLabel = REFLECTOR_PROPS[desiredSurface].label;
      missingItems.push(`${desiredLabel} Reflector`);
      const sub = pickReflectorSubstitute(desiredSurface, ownedRefs);
      if (sub) {
        isAdapted = true;
        reflector.surface = sub;
        const subLabel = REFLECTOR_PROPS[sub].label;

        if (desiredSurface === 'silver' && sub === 'white') {
          reflector.position = nudgeReflectorDistance(reflector.position, -0.3);
          adaptationNotes.push(
            'Switched Silver Reflector to White Reflector and nudged it 0.3 ft closer to recover fill.'
          );
        } else if (desiredSurface === 'silver' && sub === 'gold') {
          reflector.position = nudgeReflectorDistance(reflector.position, -0.15);
          adaptationNotes.push(
            'Switched Silver Reflector to Gold Reflector and nudged it 0.15 ft closer for warm fill.'
          );
        } else if (desiredSurface === 'white' && sub === 'silver') {
          reflector.position = nudgeReflectorDistance(reflector.position, 0.35);
          adaptationNotes.push(
            'Switched White Reflector to Silver Reflector and pulled it 0.35 ft back to keep fill balanced.'
          );
        } else if (desiredSurface === 'white' && sub === 'gold') {
          reflector.position = nudgeReflectorDistance(reflector.position, 0.2);
          adaptationNotes.push(
            'Switched White Reflector to Gold Reflector and pulled it 0.2 ft back for soft warm fill.'
          );
        } else if (desiredSurface === 'gold' && sub === 'white') {
          reflector.position = nudgeReflectorDistance(reflector.position, -0.2);
          adaptationNotes.push(
            `Switched ${desiredLabel} Reflector to ${subLabel} Reflector and nudged it 0.2 ft closer for neutral fill.`
          );
        } else {
          reflector.position = nudgeReflectorDistance(reflector.position, 0.15);
          adaptationNotes.push(
            `Switched ${desiredLabel} Reflector to ${subLabel} Reflector and pulled it 0.15 ft back to balance output.`
          );
        }
      }
    }
  } else if (!isReflectorOwned(kit)) {
    reflector.surface = 'off';
  }

  // 4. Backdrop evaluation
  const ownedBackdrops = getOwnedBackdrops(kit);
  if (!hasBackdrop(kit, preset.backdrop)) {
    const desiredBdLabel = BACKDROP_PRESETS[preset.backdrop].label;
    missingItems.push(`${desiredBdLabel} Backdrop`);
    if (isHighKey) {
      isMissingKey = true;
    }

    const subBd = pickBackdropSubstitute(preset.backdrop, ownedBackdrops);
    if (subBd) {
      backdrop = subBd;
      const subBdLabel = BACKDROP_PRESETS[subBd].label;
      if (isHighKey) {
        adaptationNotes.push(
          `Pure White backdrop missing — switched to ${subBdLabel}, though true High-Key blowout requires Pure White.`
        );
      } else {
        isAdapted = true;
        adaptationNotes.push(
          `Switched ${desiredBdLabel} backdrop to ${subBdLabel} — adjust subject-to-sweep distance to shape background tone.`
        );
      }
    } else {
      if (!isHighKey) {
        isAdapted = true;
      }
      adaptationNotes.push(
        'No studio backdrop checked in My Kit — shoot against a clean neutral wall ~4 ft behind your subject.'
      );
    }
  }

  const status: KitMatchStatus = isMissingKey ? 'missing-key' : isAdapted ? 'adapted' : 'ready';

  return {
    presetId,
    status,
    missingItems,
    adaptationNotes,
    adaptedPresetState: {
      backdrop,
      keyLight,
      speedlight,
      reflector,
    },
  };
}
