import * as THREE from 'three';

let cachedIrisTexture: THREE.CanvasTexture | null = null;
let cachedSkinBumpTexture: THREE.CanvasTexture | null = null;
let cachedSkinRoughnessMap: THREE.CanvasTexture | null = null;
let cachedSkinClearcoatMap: THREE.CanvasTexture | null = null;

/**
 * Generates a detailed high-contrast dark espresso/hazel iris texture with radial fibers,
 * dark limbal ring, and crisp pupil so single & dual catchlights pop realistically.
 */
export function getIrisTexture(): THREE.CanvasTexture {
  if (cachedIrisTexture) return cachedIrisTexture;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2;

  ctx.fillStyle = '#0d0907';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, maxR * 0.22, cx, cy, maxR);
  grad.addColorStop(0.0, '#140c08');
  grad.addColorStop(0.32, '#3d2518');
  grad.addColorStop(0.58, '#2b180e');
  grad.addColorStop(0.84, '#160d09');
  grad.addColorStop(0.95, '#090605');
  grad.addColorStop(1.0, '#050404');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fill();

  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 240; i++) {
    const angle = (i / 240) * Math.PI * 2 + (rand() - 0.5) * 0.03;
    const r0 = maxR * (0.28 + rand() * 0.08);
    const r1 = maxR * (0.76 + rand() * 0.14);
    const alpha = 0.06 + rand() * 0.14;
    const warm =
      rand() > 0.45 ? `rgba(130, 82, 46, ${alpha})` : `rgba(38, 22, 14, ${alpha * 1.4})`;

    ctx.strokeStyle = warm;
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(148, 92, 52, 0.25)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  const pupilGrad = ctx.createRadialGradient(cx, cy, maxR * 0.24, cx, cy, maxR * 0.34);
  pupilGrad.addColorStop(0, '#020203');
  pupilGrad.addColorStop(0.82, '#040406');
  pupilGrad.addColorStop(1, 'rgba(10, 6, 4, 0)');
  ctx.fillStyle = pupilGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.34, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cachedIrisTexture = tex;
  return tex;
}

/**
 * Tileable organic skin micro-pore bump texture so specular highlights
 * on eyelids, nose bridge, forehead, and cheekbones read like skin rather than plastic.
 */
export function getSkinBumpTexture(): THREE.CanvasTexture {
  if (cachedSkinBumpTexture) return cachedSkinBumpTexture;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  let seed = 9187;
  const rand = () => {
    seed = (seed * 48271) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < size * size; i++) {
    const v = Math.floor(114 + rand() * 32);
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  ctx.globalAlpha = 0.42;
  ctx.drawImage(canvas, 1, 0);
  ctx.drawImage(canvas, 0, 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.needsUpdate = true;
  cachedSkinBumpTexture = tex;
  return tex;
}

function paintRadialZone(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  u: number,
  v: number,
  rx: number,
  ry: number,
  rgbVal: number,
  alpha: number
) {
  const px = u * w;
  const py = (1 - v) * h;
  const rMax = Math.max(rx, ry);
  const grad = ctx.createRadialGradient(px, py, 2, px, py, rMax);
  grad.addColorStop(0, `rgba(${rgbVal}, ${rgbVal}, ${rgbVal}, ${alpha})`);
  grad.addColorStop(1, `rgba(${rgbVal}, ${rgbVal}, ${rgbVal}, 0)`);
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(rx / rMax, ry / rMax);
  ctx.translate(-px, -py);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(px, py, rMax, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * UV-mapped facial roughness multiplier map:
 * Darker values = lower roughness (glossier) across the upper eyelids, brow bone,
 * forehead center, nose bridge, and high cheekbones; lighter = softer matte temples & jaw.
 */
export function getSkinRoughnessMap(): THREE.CanvasTexture {
  if (cachedSkinRoughnessMap) return cachedSkinRoughnessMap;

  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Matte-satin facial base
  ctx.fillStyle = '#ececec';
  ctx.fillRect(0, 0, w, h);

  // Forehead center & brow bone
  paintRadialZone(ctx, w, h, 0.5, 0.64, 58, 30, 80, 0.72);
  // Nose bridge & nasal tip (key T-zone specular ridge)
  paintRadialZone(ctx, w, h, 0.5, 0.46, 17, 48, 65, 0.88);
  // Upper eyelids & brow arch (left & right)
  paintRadialZone(ctx, w, h, 0.435, 0.52, 26, 16, 58, 0.92);
  paintRadialZone(ctx, w, h, 0.565, 0.52, 26, 16, 58, 0.92);
  // High cheekbones (left & right)
  paintRadialZone(ctx, w, h, 0.39, 0.43, 36, 25, 72, 0.82);
  paintRadialZone(ctx, w, h, 0.61, 0.43, 36, 25, 72, 0.82);
  // Chin & lower lip sheen
  paintRadialZone(ctx, w, h, 0.5, 0.29, 25, 19, 88, 0.58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedSkinRoughnessMap = tex;
  return tex;
}

/**
 * UV-mapped facial clearcoat weight map:
 * Brighter values = stronger clearcoat specular glare on eyelids, nose bridge, forehead,
 * and cheekbones so the Skin Oil slider and umbrella horizontal feathering visibly shift & break glare.
 */
export function getSkinClearcoatMap(): THREE.CanvasTexture {
  if (cachedSkinClearcoatMap) return cachedSkinClearcoatMap;

  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Subtle base clearcoat on temples/jaw/sides
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, w, h);

  // Forehead center & supraorbital brow ridge
  paintRadialZone(ctx, w, h, 0.5, 0.64, 62, 32, 225, 0.82);
  // Nose bridge & tip
  paintRadialZone(ctx, w, h, 0.5, 0.46, 18, 50, 248, 0.95);
  // Upper eyelids (highest clearcoat weight for beauty glare preview)
  paintRadialZone(ctx, w, h, 0.435, 0.52, 28, 18, 255, 0.96);
  paintRadialZone(ctx, w, h, 0.565, 0.52, 28, 18, 255, 0.96);
  // High cheekbones
  paintRadialZone(ctx, w, h, 0.39, 0.43, 38, 27, 232, 0.88);
  paintRadialZone(ctx, w, h, 0.61, 0.43, 38, 27, 232, 0.88);
  // Chin & lip highlight
  paintRadialZone(ctx, w, h, 0.5, 0.29, 26, 19, 190, 0.68);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedSkinClearcoatMap = tex;
  return tex;
}
