import * as THREE from 'three';

/**
 * Shared anatomical constants (in feet, local to the head pivot where y=0 is eye level).
 * Structured so both procedural eyelashes, eyelids, eyes, and optional GLB replacements align cleanly.
 */
export const HEAD_ANATOMY = {
  EYE_X: 0.102,
  EYE_Y: 0.004,
  EYE_Z: 0.197,
  EYE_RADIUS: 0.043,
  HEAD_PIVOT_Y: -0.32,
  HEAD_PIVOT_Z: -0.04,
};

function gaussian(dx: number, dy: number, sx: number, sy: number): number {
  const nx = dx / sx;
  const ny = dy / sy;
  return Math.exp(-(nx * nx + ny * ny));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

let cachedHeadGeo: THREE.BufferGeometry | null = null;
let cachedNeckBustGeo: THREE.BufferGeometry | null = null;
let cachedHairGeo: THREE.BufferGeometry | null = null;
let cachedUpperLidGeo: THREE.BufferGeometry | null = null;
let cachedLowerLidGeo: THREE.BufferGeometry | null = null;

/**
 * High-resolution stylized-realistic beauty head BufferGeometry with:
 * - Distinct supraorbital brow ridge & recessed eye sockets (shows overhead shadow falloff)
 * - Sculpted nose bridge, tip & soft alae
 * - Soft editorial cheekbones, refined jawline & fuller sculpted lips
 * - Natural subtle vertex-color shading (lips, cheek blush, crease AO)
 */
export function getProceduralHeadGeometry(): THREE.BufferGeometry {
  if (cachedHeadGeo) return cachedHeadGeo;

  const segU = 128;
  const segV = 96;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const phi = (1 - v) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = (u - 0.5) * Math.PI * 2;
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);

      // Refined feminine oval cranium proportions (in feet)
      let x = sinPhi * sinTheta * 0.248;
      let y = cosPhi * 0.362;
      let z = sinPhi * cosTheta * 0.282;

      const frontMask = smoothstep(-0.15, 0.38, cosTheta);
      const absX = Math.abs(x);

      // 1. Cranial back fullness + soft beauty jawline taper
      if (y > 0.04) {
        const crownT = smoothstep(0.04, 0.35, y);
        z -= crownT * (1 - frontMask) * 0.025;
        x *= 1 + crownT * 0.02;
      }

      if (y < 0) {
        const lowerT = smoothstep(0, -0.35, y);
        // Gentle feminine oval-heart jawline (not too pointy!)
        x *= 1 - lowerT * 0.31 * (0.55 + 0.45 * frontMask);
        z *= 1 - lowerT * 0.11 * (1 - frontMask * 0.5);
        // Smooth soft jaw angle
        const jawSoft =
          gaussian(absX - 0.145, y + 0.195, 0.06, 0.075) * smoothstep(-0.25, 0.4, cosTheta);
        x += Math.sign(x) * jawSoft * 0.012;
      }

      // 2. High Editorial Cheekbones (smooth zygomatic contour catching specular sheen)
      const cheek = gaussian(absX - 0.135, y + 0.074, 0.066, 0.056) * frontMask;
      z += cheek * 0.026;
      x += Math.sign(x) * cheek * 0.008;

      // Subtle mid-cheek softness
      const lowerCheek = gaussian(absX - 0.115, y + 0.165, 0.058, 0.062) * frontMask;
      z += lowerCheek * 0.008;

      // 3. Distinct Supraorbital Brow Ridge & Glabella (overhead brow-shadow shelf!)
      const browArchY =
        0.078 + 0.013 * Math.sin(THREE.MathUtils.clamp((absX - 0.035) / 0.125, 0, 1) * Math.PI);
      const browRidge = gaussian(absX - 0.1, y - browArchY, 0.074, 0.024) * frontMask;
      const glabella = gaussian(absX, y - 0.064, 0.046, 0.026) * frontMask;
      z += browRidge * 0.038 + glabella * 0.022;

      // 4. Recessed Orbital Sockets (eye sits cleanly inside anatomical hollow)
      const eyeSocket =
        gaussian(absX - HEAD_ANATOMY.EYE_X, y - (HEAD_ANATOMY.EYE_Y + 0.005), 0.062, 0.042) *
        frontMask;
      z -= eyeSocket * 0.064;

      const eyeAperture =
        gaussian(absX - HEAD_ANATOMY.EYE_X, y - HEAD_ANATOMY.EYE_Y, 0.039, 0.022) * frontMask;
      z -= eyeAperture * 0.055;

      // Subtle infraorbital under-eye plane (shows clamshell bounce fill!)
      const underEyePlane =
        gaussian(absX - HEAD_ANATOMY.EYE_X, y + 0.046, 0.054, 0.017) * frontMask;
      z += underEyePlane * 0.013;

      // 5. Sculpted Nose Bridge, Straight Dorsum, Defined Tip & Soft Alae
      const noseBridgeMask = smoothstep(-0.115, -0.015, y) * smoothstep(0.058, 0.012, y);
      const bridgeProfile = gaussian(
        absX,
        0,
        0.023 + smoothstep(0.02, -0.11, y) * 0.01,
        1.0
      );
      const noseBridge = bridgeProfile * noseBridgeMask * frontMask;
      const slopeGain = 0.03 + smoothstep(0.035, -0.105, y) * 0.052;
      z += noseBridge * slopeGain;

      // Nose tip
      const noseTip = gaussian(absX, y + 0.104, 0.025, 0.021) * frontMask;
      z += noseTip * 0.064;
      y -= noseTip * 0.007;

      // Soft nasal wings (alae)
      const alae = gaussian(absX - 0.033, y + 0.114, 0.017, 0.014) * frontMask;
      z += alae * 0.024;
      x += Math.sign(x) * alae * 0.008;

      // Under-nose shadow / nostril recess
      const nostrilDip = gaussian(absX - 0.019, y + 0.129, 0.013, 0.008) * frontMask;
      z -= nostrilDip * 0.015;

      // 6. Philtrum & Defined Beauty Lips
      const philtrum = gaussian(absX, y + 0.154, 0.012, 0.022) * frontMask;
      z -= philtrum * 0.009;

      const bowLift = -0.006 * Math.cos(THREE.MathUtils.clamp(absX / 0.03, 0, 1) * Math.PI);
      const upperLip =
        gaussian(absX, y + 0.188 - bowLift, 0.066, 0.015) *
        smoothstep(0.098, 0.032, absX) *
        frontMask;
      z += upperLip * 0.038;

      const lowerLip =
        gaussian(absX, y + 0.222, 0.058, 0.019) *
        smoothstep(0.092, 0.026, absX) *
        frontMask;
      z += lowerLip * 0.041;

      // Clean mouth parting crease
      const mouthLine = gaussian(absX, y + 0.205, 0.068, 0.0052) * frontMask;
      z -= mouthLine * 0.02;

      // Mentolabial dip + soft rounded beauty chin
      const chinDip = gaussian(absX, y + 0.26, 0.048, 0.017) * frontMask;
      z -= chinDip * 0.015;

      const chinPad = gaussian(absX, y + 0.308, 0.056, 0.036) * frontMask;
      z += chinPad * 0.028;

      // 7. Subtle refined ears tucked close to skull
      const earMask =
        gaussian(y + 0.028, z + 0.032, 0.062, 0.03) * smoothstep(0.195, 0.238, absX);
      x += Math.sign(x) * earMask * 0.022;
      z -= earMask * 0.008;

      positions.push(x, y, z);
      uvs.push(u, v);

      // Subtle anatomical vertex color tinting (multiplied cleanly by any PBR skin tone preset)
      let cr = 1.0;
      let cg = 1.0;
      let cb = 1.0;

      // Natural soft rose-nude beauty lip pigment
      const lipFactor = THREE.MathUtils.clamp((upperLip + lowerLip) * 1.45, 0, 1);
      cr = THREE.MathUtils.lerp(cr, 0.9, lipFactor);
      cg = THREE.MathUtils.lerp(cg, 0.56, lipFactor);
      cb = THREE.MathUtils.lerp(cb, 0.59, lipFactor);

      // Soft warm cheek & nose tip editorial blush
      const blushFactor = cheek * 0.28 + noseTip * 0.1;
      cg -= blushFactor * 0.08;
      cb -= blushFactor * 0.09;

      // Natural subtle crevice ambient occlusion (eye crease, mouth line, nostrils)
      const creviceAO = THREE.MathUtils.clamp(
        eyeAperture * 0.22 + mouthLine * 0.36 + nostrilDip * 0.42,
        0,
        0.5
      );
      const aoScale = 1 - creviceAO;
      colors.push(cr * aoScale, cg * aoScale, cb * aoScale);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  cachedHeadGeo = geo;
  return geo;
}

/**
 * Articulated upper eyelid shell centered on eyeball origin (0, 0, 0).
 * Includes smooth skin vertex colors (fixing dark-lid artifact!) + natural almond curve
 * and sculpted supratarsal eyelid crease.
 */
export function getUpperEyelidGeometry(): THREE.BufferGeometry {
  if (cachedUpperLidGeo) return cachedUpperLidGeo;

  const rOuter = HEAD_ANATOMY.EYE_RADIUS + 0.0085;
  const rInner = HEAD_ANATOMY.EYE_RADIUS + 0.002;
  const segU = 36;
  const segV = 18;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = lash margin edge, 1 = upper brow-socket blend
    const elev = THREE.MathUtils.degToRad(v * 82);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const centered = u * 2 - 1; // -1..1
      const theta = centered * THREE.MathUtils.degToRad(68);

      // Graceful almond eye arch: corners dip slightly lower, center arches cleanly over iris
      const arch = Math.cos(centered * Math.PI * 0.5);
      const localElev = elev - (1 - arch) * THREE.MathUtils.degToRad(14) * (1 - v * 0.8);

      // Subtle eyelid margin fullness + sculpted supratarsal crease fold at v ~ 0.52
      const marginFull = Math.exp(-Math.pow(v / 0.16, 2)) * 0.0028;
      const creaseFold = Math.exp(-Math.pow((v - 0.5) / 0.11, 2)) * 0.0038;
      const r = rOuter + marginFull - creaseFold;

      const cosE = Math.cos(localElev);
      const x = r * cosE * Math.sin(theta) * 1.18;
      const y = r * Math.sin(localElev);
      const z = r * cosE * Math.cos(theta) * 1.03;

      positions.push(x, y, z);
      uvs.push(u, v);

      // Clean skin vertex colors with subtle natural warm shading inside the eyelid crease!
      const creaseShade = Math.exp(-Math.pow((v - 0.5) / 0.13, 2)) * 0.12;
      const lashLineShade = Math.exp(-Math.pow(v / 0.07, 2)) * 0.1;
      const shade = 1 - creaseShade - lashLineShade;
      colors.push(shade, shade * 0.97, shade * 0.95);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  // Inner lid thickness bevel along lash margin
  const rimStart = positions.length / 3;
  for (let iu = 0; iu <= segU; iu++) {
    const u = iu / segU;
    const centered = u * 2 - 1;
    const theta = centered * THREE.MathUtils.degToRad(68);
    const arch = Math.cos(centered * Math.PI * 0.5);
    const localElev = -(1 - arch) * THREE.MathUtils.degToRad(14);
    const cosE = Math.cos(localElev);
    positions.push(
      rInner * cosE * Math.sin(theta) * 1.15,
      rInner * Math.sin(localElev),
      rInner * cosE * Math.cos(theta) * 1.0
    );
    uvs.push(u, 0);
    colors.push(0.82, 0.72, 0.72);
  }
  for (let iu = 0; iu < segU; iu++) {
    const outerA = iu;
    const outerB = iu + 1;
    const innerA = rimStart + iu;
    const innerB = rimStart + iu + 1;
    indices.push(innerA, outerB, outerA);
    indices.push(innerA, innerB, outerB);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  cachedUpperLidGeo = geo;
  return geo;
}

/**
 * Contoured lower eyelid shell with matching skin vertex colors and natural almond lower margin.
 */
export function getLowerEyelidGeometry(): THREE.BufferGeometry {
  if (cachedLowerLidGeo) return cachedLowerLidGeo;

  const rOuter = HEAD_ANATOMY.EYE_RADIUS + 0.0075;
  const segU = 32;
  const segV = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const elev = THREE.MathUtils.degToRad(-20 - v * 48);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const centered = u * 2 - 1;
      const theta = centered * THREE.MathUtils.degToRad(66);
      const arch = Math.cos(centered * Math.PI * 0.5);
      // Lower lid curves gently upward toward the inner & outer eye corners (canthi)
      const localElev = elev + (1 - arch) * THREE.MathUtils.degToRad(18) * (1 - v * 0.7);

      const marginRoll = Math.exp(-Math.pow(v / 0.24, 2)) * 0.0026;
      const r = rOuter + marginRoll;
      const cosE = Math.cos(localElev);

      positions.push(
        r * cosE * Math.sin(theta) * 1.18,
        r * Math.sin(localElev),
        r * cosE * Math.cos(theta) * 1.02
      );
      uvs.push(u, v);

      // Clean skin tone with ultra-subtle waterline definition at very top edge
      const rimTint = Math.exp(-Math.pow(v / 0.1, 2)) * 0.06;
      colors.push(1 - rimTint * 0.3, 1 - rimTint, 1 - rimTint);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  cachedLowerLidGeo = geo;
  return geo;
}

/**
 * Continuous sculpted neck, clavicles & upper shoulders bust with natural anatomic proportions.
 */
export function getNeckBustGeometry(): THREE.BufferGeometry {
  if (cachedNeckBustGeo) return cachedNeckBustGeo;

  const segU = 64;
  const segV = 40;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const y = THREE.MathUtils.lerp(-0.22, -0.96, v);

    // Natural graceful neck transitioning smoothly into trapezius & collarbones
    const shoulderFlare = smoothstep(0.32, 0.9, v);
    const chestDepth = smoothstep(0.38, 0.95, v);
    const neckTaper = 1 - Math.sin(smoothstep(0.05, 0.45, v) * Math.PI) * 0.08;
    const rx = 0.145 * neckTaper + shoulderFlare * 0.46 - smoothstep(0.88, 1.0, v) * 0.03;
    const rz = 0.148 * neckTaper + chestDepth * 0.155;

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = (u - 0.5) * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let x = sinT * rx;
      let z = cosT * rz - 0.048;

      const front = smoothstep(0.1, 0.85, cosT);
      const clavicle = gaussian(Math.abs(x) - 0.19, y + 0.62, 0.14, 0.026) * front;
      z += clavicle * 0.024;
      const notch = gaussian(x, y + 0.63, 0.042, 0.03) * front;
      z -= notch * 0.018;

      const trapDrop = Math.pow(Math.abs(sinT), 2) * shoulderFlare * 0.055;

      positions.push(x, y - trapDrop, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, d, b);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  cachedNeckBustGeo = geo;
  return geo;
}

/**
 * Sleek pulled-back studio beauty hair cap with clean smooth hairline & high-fashion low bun
 * (tucked cleanly behind temples & ears so it frames the face smoothly without poking past jaw).
 */
export function getPulledBackHairGeometry(): THREE.BufferGeometry {
  if (cachedHairGeo) return cachedHairGeo;

  const segU = 96;
  const segV = 56;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    // Only cover upper cranium down to nape (stop cleanly before lower jaw!)
    const phi = (1 - v) * Math.PI * 0.72;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);

    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = (u - 0.5) * Math.PI * 2;
      const sinTheta = Math.sin(theta);
      const cosTheta = Math.cos(theta);

      let x = sinPhi * sinTheta * 0.264;
      let y = cosPhi * 0.378 + 0.014;
      let z = sinPhi * cosTheta * 0.296 - 0.022;

      // Smooth curved hairline high across forehead dipping neatly behind temples
      const hairlineY = 0.228 - 0.14 * Math.pow(Math.abs(sinTheta), 1.8);
      const frontWeight = smoothstep(-0.12, 0.35, cosTheta);
      if (frontWeight > 0 && y < hairlineY) {
        const tuck = smoothstep(hairlineY, hairlineY - 0.12, y) * frontWeight;
        // Tuck cleanly inside skull right at the hairline to produce a crisp, smooth arch
        const shrink = 1 - tuck * 0.18;
        x *= shrink;
        z -= tuck * 0.12;
      }

      // Taper nape cleanly inward below ears so no hair peeks behind the jawline
      if (y < -0.06) {
        const napeT = smoothstep(-0.06, -0.26, y);
        x *= 1 - napeT * 0.42;
        z = THREE.MathUtils.lerp(z, -0.14, napeT * 0.45);
      }

      // Sleek studio bun at rear (-Z)
      const backMask = smoothstep(-0.45, -0.92, cosTheta);
      const bun = gaussian(x, y + 0.02, 0.11, 0.11) * backMask;
      z -= bun * 0.13;

      // Subtle center-part line on top crown only (stays clear of forehead hairline)
      const partDip = gaussian(x, y - 0.34, 0.011, 0.08) * smoothstep(0.1, 0.45, y);
      y -= partDip * 0.005;

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  cachedHairGeo = geo;
  return geo;
}
