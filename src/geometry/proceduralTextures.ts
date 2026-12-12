import * as THREE from 'three';

let cachedIrisTexture: THREE.CanvasTexture | null = null;
let cachedSkinBumpTexture: THREE.CanvasTexture | null = null;
let cachedSkinRoughnessMap: THREE.CanvasTexture | null = null;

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

  // Base dark limbal background
  ctx.fillStyle = '#0d0907';
  ctx.fillRect(0, 0, size, size);

  // Outer iris radial gradient (deep espresso -> warm dark chestnut -> dark inner ring)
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

  // Radial iris stroma fibers (deterministic pseudo-random)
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
    const warm = rand() > 0.45 ? `rgba(130, 82, 46, ${alpha})` : `rgba(38, 22, 14, ${alpha * 1.4})`;

    ctx.strokeStyle = warm;
    ctx.lineWidth = 1 + rand() * 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Subtle amber collarette ring around pupil
  ctx.strokeStyle = 'rgba(148, 92, 52, 0.25)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 0.42, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp deep jet-black pupil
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
 * Generates a subtle tileable skin micro-pore bump texture so specular highlights
 * on eyelids, nose bridge, and cheekbones feel organic rather than plastic.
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
    // Soft high-frequency skin grain centered around mid-gray
    const v = Math.floor(118 + rand() * 26);
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // Subtle blur pass for natural pore softness
  ctx.globalAlpha = 0.45;
  ctx.drawImage(canvas, 1, 0);
  ctx.drawImage(canvas, 0, 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.needsUpdate = true;
  cachedSkinBumpTexture = tex;
  return tex;
}

/**
 * Generates a UV-mapped facial roughness multiplier map where the T-zone, eyelids,
 * nose bridge, and cheekbones are naturally slightly glossier (darker = lower roughness)
 * than the temples and jawline.
 */
export function getSkinRoughnessMap(): THREE.CanvasTexture {
  if (cachedSkinRoughnessMap) return cachedSkinRoughnessMap;

  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base uniform skin matte-satin roughness multiplier (light gray = higher roughness)
  ctx.fillStyle = '#e8e8e8';
  ctx.fillRect(0, 0, w, h);

  // On our procedural head UV: u=0.5 is front center (+Z), v=0.5 is eye level (y=0)
  // Note: Canvas y=0 is top (v=1), y=h is bottom (v=0)
  const paintGlossZone = (u: number, v: number, rx: number, ry: number, darkness: number) => {
    const px = u * w;
    const py = (1 - v) * h;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    grad.addColorStop(0, `rgba(95, 95, 95, ${darkness})`);
    grad.addColorStop(1, 'rgba(95, 95, 95, 0)');
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry));
    ctx.translate(-px, -py);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(rx, ry), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Forehead / brow bone sheen
  paintGlossZone(0.5, 0.62, 55, 28, 0.55);
  // Nose bridge & tip sheen
  paintGlossZone(0.5, 0.46, 16, 46, 0.78);
  // Upper eyelids (left & right) — key area for eyelid specular glare!
  paintGlossZone(0.435, 0.52, 24, 15, 0.85);
  paintGlossZone(0.565, 0.52, 24, 15, 0.85);
  // High cheekbones (left & right)
  paintGlossZone(0.39, 0.43, 34, 24, 0.72);
  paintGlossZone(0.61, 0.43, 34, 24, 0.72);
  // Chin & lower lip sheen
  paintGlossZone(0.5, 0.30, 24, 18, 0.5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedSkinRoughnessMap = tex;
  return tex;
}
