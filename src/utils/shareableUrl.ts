import { ALL_PRESET_ORDER } from '../data/presets';
import type {
  BackdropPresetId,
  CameraFramingMode,
  CameraHeightPreset,
  FocalLengthMm,
  KeyLightModifier,
  LashStyle,
  PresetId,
  ReflectorSurface,
  SkinToneId,
  SpeedlightAimMode,
  StudioRigSnapshot,
  Vec3,
} from '../types/studio';

const HASH_PREFIX = 'setup=';

const VALID_PRESETS = new Set<PresetId>(ALL_PRESET_ORDER);
const VALID_BACKDROPS = new Set<BackdropPresetId>(['dark-gray', 'warm-beige', 'pure-white']);
const VALID_MODIFIERS = new Set<KeyLightModifier>([
  'shoot-through',
  'white-bounce',
  'silver-bounce',
  'beauty-dish',
  'octabox',
  'window-light',
]);
const VALID_SPEED_AIMS = new Set<SpeedlightAimMode>(['backdrop', 'subject-rim']);
const VALID_REF_SURFACES = new Set<ReflectorSurface>(['off', 'white', 'silver', 'gold']);
const VALID_SKIN_TONES = new Set<SkinToneId>(['light', 'medium', 'tan', 'deep']);
const VALID_LASH_STYLES = new Set<LashStyle>(['classic', 'wispy', 'volume']);
const VALID_FOCAL_LENGTHS = new Set<FocalLengthMm>([35, 50, 85, 105]);
const VALID_CAM_HEIGHTS = new Set<CameraHeightPreset>(['low', 'eye-level', 'high']);
const VALID_FRAMINGS = new Set<CameraFramingMode>([
  'headshot',
  'beauty-closeup',
  'tight-eye-macro',
]);

interface CompactSharePayload {
  v: 1;
  p: PresetId;
  b: BackdropPresetId;
  k: {
    m: KeyLightModifier;
    pw: number;
    pos: Vec3;
    vt: number;
    hf: number;
  };
  s: {
    pw: number;
    pos: Vec3;
    am: SpeedlightAimMode;
    z: number;
    oy: number;
    op: number;
  };
  r: {
    sf: ReflectorSurface;
    pos: Vec3;
    t: number;
    y: number;
  };
  sub: {
    st: SkinToneId;
    so: number;
    ls: LashStyle;
    hy: number;
    ct: number;
    ec: number;
  };
  c: {
    fl: FocalLengthMm;
    hp: CameraHeightPreset;
    fr: CameraFramingMode;
    ev: number;
  };
}

export interface DecodedSharedSetup {
  activePreset: PresetId;
  snapshot: StudioRigSnapshot;
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

function clampFinite(val: unknown, min: number, max: number): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.max(min, Math.min(max, val));
}

function parseVec3(
  val: unknown,
  bounds: [[number, number], [number, number], [number, number]]
): Vec3 | null {
  if (!Array.isArray(val) || val.length !== 3) return null;
  const x = clampFinite(val[0], bounds[0][0], bounds[0][1]);
  const y = clampFinite(val[1], bounds[1][0], bounds[1][1]);
  const z = clampFinite(val[2], bounds[2][0], bounds[2][1]);
  if (x === null || y === null || z === null) return null;
  return [round2(x), round2(y), round2(z)];
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes the current studio lighting, subject pose/skin/lash, and camera state
 * (explicitly excluding any local blob: custom .glb URLs) into a compact base64url string.
 */
export function encodeSetupToToken(activePreset: PresetId, snapshot: StudioRigSnapshot): string {
  const payload: CompactSharePayload = {
    v: 1,
    p: activePreset,
    b: snapshot.backdrop,
    k: {
      m: snapshot.keyLight.modifier,
      pw: round2(snapshot.keyLight.power),
      pos: [
        round2(snapshot.keyLight.position[0]),
        round2(snapshot.keyLight.position[1]),
        round2(snapshot.keyLight.position[2]),
      ],
      vt: round2(snapshot.keyLight.verticalTilt),
      hf: round2(snapshot.keyLight.horizontalFeather),
    },
    s: {
      pw: round2(snapshot.speedlight.power),
      pos: [
        round2(snapshot.speedlight.position[0]),
        round2(snapshot.speedlight.position[1]),
        round2(snapshot.speedlight.position[2]),
      ],
      am: snapshot.speedlight.aimMode,
      z: round2(snapshot.speedlight.zoomMm),
      oy: round2(snapshot.speedlight.aimOffsetYaw),
      op: round2(snapshot.speedlight.aimOffsetPitch),
    },
    r: {
      sf: snapshot.reflector.surface,
      pos: [
        round2(snapshot.reflector.position[0]),
        round2(snapshot.reflector.position[1]),
        round2(snapshot.reflector.position[2]),
      ],
      t: round2(snapshot.reflector.tiltAngle),
      y: round2(snapshot.reflector.yawAngle),
    },
    sub: {
      st: snapshot.subject.skinTone,
      so: round2(snapshot.subject.skinOil),
      ls: snapshot.subject.lashStyle,
      hy: round2(snapshot.subject.headYaw),
      ct: round2(snapshot.subject.chinTilt),
      ec: round2(snapshot.subject.eyelidClosure),
    },
    c: {
      fl: snapshot.camera.focalLength,
      hp: snapshot.camera.heightPreset,
      fr: snapshot.camera.framing,
      ev: round2(snapshot.camera.exposureEv),
    },
  };

  return toBase64Url(JSON.stringify(payload));
}

/**
 * Safely decodes and validates a `#setup=...` URL hash.
 * Returns `null` silently on missing, malformed, or out-of-schema hashes.
 */
export function decodeSetupFromHash(hash: string): DecodedSharedSetup | null {
  try {
    if (!hash || typeof hash !== 'string') return null;
    const stripped = hash.startsWith('#') ? hash.slice(1) : hash;
    const idx = stripped.indexOf(HASH_PREFIX);
    if (idx === -1) return null;

    const rest = stripped.slice(idx + HASH_PREFIX.length);
    const token = rest.split('&')[0]?.trim();
    if (!token || token.length > 4096) return null;

    const raw = JSON.parse(fromBase64Url(token)) as Partial<CompactSharePayload> | null;
    if (!raw || typeof raw !== 'object' || raw.v !== 1) return null;

    if (!raw.p || !VALID_PRESETS.has(raw.p)) return null;
    if (!raw.b || !VALID_BACKDROPS.has(raw.b)) return null;

    const k = raw.k;
    const s = raw.s;
    const r = raw.r;
    const sub = raw.sub;
    const c = raw.c;
    if (!k || !s || !r || !sub || !c) return null;

    // Validate key light
    if (!VALID_MODIFIERS.has(k.m)) return null;
    const keyPower = clampFinite(k.pw, 0, 100);
    const keyPos = parseVec3(k.pos, [
      [-6.5, 6.5],
      [1.5, 9.5],
      [-3.6, 6.5],
    ]);
    const keyVt = clampFinite(k.vt, -60, 30);
    const keyHf = clampFinite(k.hf, -30, 30);
    if (keyPower === null || !keyPos || keyVt === null || keyHf === null) return null;

    // Validate speedlight
    if (!VALID_SPEED_AIMS.has(s.am)) return null;
    const speedPower = clampFinite(s.pw, 0, 100);
    const speedPos = parseVec3(s.pos, [
      [-6.5, 6.5],
      [1.0, 9.5],
      [-3.8, 6.5],
    ]);
    const speedZoom = clampFinite(s.z, 24, 105);
    const speedOy = clampFinite(s.oy, -35, 35);
    const speedOp = clampFinite(s.op, -35, 35);
    if (
      speedPower === null ||
      !speedPos ||
      speedZoom === null ||
      speedOy === null ||
      speedOp === null
    ) {
      return null;
    }

    // Validate reflector
    if (!VALID_REF_SURFACES.has(r.sf)) return null;
    const refPos = parseVec3(r.pos, [
      [-6.5, 6.5],
      [1.0, 8.0],
      [-3.0, 6.5],
    ]);
    const refTilt = clampFinite(r.t, -45, 80);
    const refYaw = clampFinite(r.y, -90, 90);
    if (!refPos || refTilt === null || refYaw === null) return null;

    // Validate subject
    if (!VALID_SKIN_TONES.has(sub.st)) return null;
    if (!VALID_LASH_STYLES.has(sub.ls)) return null;
    const skinOil = clampFinite(sub.so, 0, 100);
    const headYaw = clampFinite(sub.hy, -45, 45);
    const chinTilt = clampFinite(sub.ct, -15, 15);
    const eyelidClosure = clampFinite(sub.ec, 0, 75);
    if (skinOil === null || headYaw === null || chinTilt === null || eyelidClosure === null) {
      return null;
    }

    // Validate camera
    if (!VALID_FOCAL_LENGTHS.has(c.fl)) return null;
    if (!VALID_CAM_HEIGHTS.has(c.hp)) return null;
    if (!VALID_FRAMINGS.has(c.fr)) return null;
    const exposureEv = clampFinite(c.ev, -2, 2);
    if (exposureEv === null) return null;

    return {
      activePreset: raw.p,
      snapshot: {
        backdrop: raw.b,
        keyLight: {
          modifier: k.m,
          power: keyPower,
          position: keyPos,
          verticalTilt: keyVt,
          horizontalFeather: keyHf,
        },
        speedlight: {
          power: speedPower,
          position: speedPos,
          aimMode: s.am,
          zoomMm: speedZoom,
          aimOffsetYaw: speedOy,
          aimOffsetPitch: speedOp,
        },
        reflector: {
          surface: r.sf,
          position: refPos,
          tiltAngle: refTilt,
          yawAngle: refYaw,
        },
        subject: {
          skinTone: sub.st,
          skinOil,
          lashStyle: sub.ls,
          headYaw,
          chinTilt,
          eyelidClosure,
        },
        camera: {
          focalLength: c.fl,
          heightPreset: c.hp,
          framing: c.fr,
          exposureEv,
          showGuides: false,
        },
      },
    };
  } catch {
    return null;
  }
}

/**
 * Updates the current URL hash (`#setup=...`) via `history.replaceState` and copies
 * the full shareable URL to the clipboard with a safe textarea fallback.
 */
export async function copyShareableSetupLink(
  activePreset: PresetId,
  snapshot: StudioRigSnapshot
): Promise<{ url: string; copied: boolean }> {
  const token = encodeSetupToToken(activePreset, snapshot);
  const hash = `#${HASH_PREFIX}${token}`;

  let fullUrl = hash;
  if (typeof window !== 'undefined') {
    try {
      window.history.replaceState(null, '', hash);
    } catch {
      // Ignore restricted history API contexts
    }
    fullUrl = `${window.location.origin}${window.location.pathname}${window.location.search}${hash}`;
  }

  // Primary: async Clipboard API
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(fullUrl);
      return { url: fullUrl, copied: true };
    } catch {
      // Fall through to legacy textarea copy fallback
    }
  }

  // Fallback: hidden textarea selection + execCommand('copy')
  if (typeof document !== 'undefined') {
    try {
      const ta = document.createElement('textarea');
      ta.value = fullUrl;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return { url: fullUrl, copied: ok };
    } catch {
      return { url: fullUrl, copied: false };
    }
  }

  return { url: fullUrl, copied: false };
}
