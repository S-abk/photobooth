import {
  BACKDROP_PRESETS,
  BACKDROP_Z,
  CAMERA_HEIGHT_FEET,
  LASH_PRESETS,
  SKIN_TONE_PRESETS,
} from '../data/presets';
import type { AvailableKitState, PresetId, StudioRigSnapshot } from '../types/studio';
import {
  DEFAULT_AVAILABLE_KIT,
  evaluatePresetForKit,
  formatKitSummaryText,
  isAnyKeyLightOwned,
  isReflectorOwned,
} from './kitMatcher';
import {
  REFLECTOR_PROPS,
  UMBRELLA_OPTICS,
  computeKeyLightAim,
  computeReflectorBounce,
  computeStudioCameraTransform,
  distanceFromSubjectFt,
} from './lightingPhysics';
import { getCameraPreviewCanvas } from '../components/viewport/CameraPreview';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSetupJson(
  snapshot: StudioRigSnapshot,
  activePreset: PresetId,
  availableKit: AvailableKitState = DEFAULT_AVAILABLE_KIT
): void {
  const bounce = computeReflectorBounce(snapshot.keyLight, snapshot.reflector);
  const camTf = computeStudioCameraTransform(snapshot.camera);
  const kitEvaluation = evaluatePresetForKit(activePreset, availableKit);

  const payload = {
    app: 'LumiStudio 3D — Portrait & Beauty Lighting Simulator',
    exportedAt: new Date().toISOString(),
    activePreset: LASH_PRESETS[activePreset].name,
    keyModifier: UMBRELLA_OPTICS[snapshot.keyLight.modifier].label,
    units: { distance: 'feet', angles: 'degrees', focalLength: 'mm' },
    kitCompatibility: {
      status: kitEvaluation.status,
      missingItems: kitEvaluation.missingItems,
      adaptationNotes: kitEvaluation.adaptationNotes,
    },
    availableKit,
    calculatedMetrics: {
      keyModifier: UMBRELLA_OPTICS[snapshot.keyLight.modifier].label,
      keyDistanceToSubjectFt: Number(distanceFromSubjectFt(snapshot.keyLight.position).toFixed(2)),
      reflectorDistanceToSubjectFt: Number(
        distanceFromSubjectFt(snapshot.reflector.position).toFixed(2)
      ),
      reflectorEffectiveBouncePct: bounce.bouncePercent,
      cameraEquivalentIso: camTf.isoEquivalent,
      cameraVerticalFovDeg: Number(camTf.fov.toFixed(1)),
    },
    settings: snapshot,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, `lumistudio-setup-${activePreset}.json`);
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function exportSetupCardPng(
  snapshot: StudioRigSnapshot,
  activePreset: PresetId,
  availableKit: AvailableKitState = DEFAULT_AVAILABLE_KIT
): void {
  const kitEvaluation = evaluatePresetForKit(activePreset, availableKit);
  const hasNotes = kitEvaluation.adaptationNotes.length > 0;
  const W = 1440;
  const H = hasNotes ? 950 : 900;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Dark Studio Card Background
  ctx.fillStyle = '#0b0d11';
  ctx.fillRect(0, 0, W, H);

  // Subtle outer frame
  ctx.strokeStyle = '#262c3a';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Header
  const presetMeta = LASH_PRESETS[activePreset];
  ctx.fillStyle = '#e4b363';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('LUMISTUDIO 3D · PORTRAIT & BEAUTY LIGHTING SETUP CARD', 44, 56);

  // Kit compatibility status pill on top right
  const statusLabel =
    kitEvaluation.status === 'ready'
      ? 'MY KIT: READY'
      : kitEvaluation.status === 'adapted'
        ? 'MY KIT: ADAPTED'
        : 'MY KIT: NEEDS GEAR';
  const statusFill =
    kitEvaluation.status === 'ready'
      ? 'rgba(16,185,129,0.16)'
      : kitEvaluation.status === 'adapted'
        ? 'rgba(245,158,11,0.18)'
        : 'rgba(244,63,94,0.18)';
  const statusStroke =
    kitEvaluation.status === 'ready'
      ? '#10b981'
      : kitEvaluation.status === 'adapted'
        ? '#f59e0b'
        : '#f43f5e';
  const statusTextCol =
    kitEvaluation.status === 'ready'
      ? '#6ee7b7'
      : kitEvaluation.status === 'adapted'
        ? '#fcd34d'
        : '#fda4af';

  ctx.font = '700 12px Inter, system-ui, sans-serif';
  const pillW = ctx.measureText(statusLabel).width + 26;
  const pillX = W - 44 - pillW;
  const pillY = 40;
  ctx.fillStyle = statusFill;
  ctx.fillRect(pillX, pillY, pillW, 28);
  ctx.strokeStyle = statusStroke;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(pillX, pillY, pillW, 28);
  ctx.fillStyle = statusTextCol;
  ctx.fillText(statusLabel, pillX + 13, pillY + 18);

  ctx.fillStyle = '#f4f4f5';
  ctx.font = '700 28px Inter, system-ui, sans-serif';
  ctx.fillText(presetMeta.name, 44, 90);

  const framingLabel =
    snapshot.camera.framing === 'tight-eye-macro'
      ? 'Tight Eye Macro'
      : snapshot.camera.framing === 'beauty-closeup'
        ? 'Beauty Close-Up'
        : 'Headshot';

  ctx.fillStyle = '#8d97ab';
  ctx.font = '400 14px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${new Date().toLocaleDateString()} · ${UMBRELLA_OPTICS[snapshot.keyLight.modifier].label} · ${snapshot.camera.focalLength}mm · ${framingLabel} · ${BACKDROP_PRESETS[snapshot.backdrop].label} Backdrop`,
    44,
    114
  );

  // Left Column: Live Camera Preview Snapshot
  const previewX = 44;
  const previewY = 138;
  const previewW = 760;
  const previewH = 716;

  ctx.fillStyle = '#050608';
  ctx.fillRect(previewX, previewY, previewW, previewH);

  const previewCanvas = getCameraPreviewCanvas();
  if (previewCanvas && previewCanvas.width > 0 && previewCanvas.height > 0) {
    // Aspect-preserving cover crop into preview rect
    const srcAspect = previewCanvas.width / previewCanvas.height;
    const dstAspect = previewW / previewH;
    let sx = 0;
    let sy = 0;
    let sw = previewCanvas.width;
    let sh = previewCanvas.height;
    if (srcAspect > dstAspect) {
      sw = previewCanvas.height * dstAspect;
      sx = (previewCanvas.width - sw) / 2;
    } else {
      sh = previewCanvas.width / dstAspect;
      sy = (previewCanvas.height - sh) / 2;
    }
    ctx.drawImage(previewCanvas, sx, sy, sw, sh, previewX, previewY, previewW, previewH);
  } else {
    ctx.fillStyle = '#12151c';
    ctx.fillRect(previewX, previewY, previewW, previewH);
    ctx.fillStyle = '#8d97ab';
    ctx.font = '600 16px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('3D Camera Preview Unavailable (No WebGL)', previewX + previewW / 2, previewY + previewH / 2);
    ctx.textAlign = 'left';
  }
  ctx.strokeStyle = '#2c3446';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(previewX, previewY, previewW, previewH);

  // Right Top: 2D Top-Down Floorplan Schematic
  const fpX = 834;
  const fpY = 138;
  const fpW = 562;
  const fpH = 310;

  ctx.fillStyle = '#12151c';
  ctx.fillRect(fpX, fpY, fpW, fpH);
  ctx.strokeStyle = '#262c3a';
  ctx.strokeRect(fpX, fpY, fpW, fpH);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText('2D TOP-DOWN FLOORPLAN (FEET)', fpX + 16, fpY + 24);

  const mapMinX = -5.5;
  const mapMaxX = 5.5;
  const mapMinZ = -4.6;
  const mapMaxZ = 6.5;
  const plotX = fpX + 20;
  const plotY = fpY + 34;
  const plotW = fpW - 40;
  const plotH = fpH - 48;
  const toX = (x: number) => plotX + ((x - mapMinX) / (mapMaxX - mapMinX)) * plotW;
  const toY = (z: number) => plotY + ((z - mapMinZ) / (mapMaxZ - mapMinZ)) * plotH;
  const pxPerFt = Math.min(plotW / (mapMaxX - mapMinX), plotH / (mapMaxZ - mapMinZ));

  // Distance rings
  [2, 3, 4].forEach((r) => {
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = r === 4 ? 'rgba(228,179,99,0.4)' : 'rgba(56,189,248,0.28)';
    ctx.arc(toX(0), toY(0), r * pxPerFt, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  // Backdrop line
  ctx.strokeStyle = BACKDROP_PRESETS[snapshot.backdrop].swatch;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(toX(-4.5), toY(BACKDROP_Z));
  ctx.lineTo(toX(4.5), toY(BACKDROP_Z));
  ctx.stroke();
  ctx.lineWidth = 1.5;

  // Subject dot
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(toX(0), toY(0), 7, 0, Math.PI * 2);
  ctx.fill();

  const camTf = computeStudioCameraTransform(snapshot.camera);
  const drawMarker = (x: number, z: number, color: string, label: string) => {
    const mx = toX(x);
    const my = toY(z);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx, my, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 11px monospace';
    ctx.fillText(label, mx + 11, my + 4);
  };

  const keyOwned = isAnyKeyLightOwned(availableKit);
  const speedOwned = availableKit.speedlight;
  const reflectorOwned = isReflectorOwned(availableKit);
  const keyMod = snapshot.keyLight.modifier;

  if (keyOwned) {
    const keyDistStr = distanceFromSubjectFt(snapshot.keyLight.position).toFixed(1);
    const kx = toX(snapshot.keyLight.position[0]);
    const ky = toY(snapshot.keyLight.position[2]);

    if (keyMod === 'window-light') {
      const aim = computeKeyLightAim(snapshot.keyLight);
      const lenXZ = Math.hypot(aim.forward.x, aim.forward.z) || 1;
      const px = -aim.forward.z / lenXZ;
      const pz = aim.forward.x / lenXZ;
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(toX(snapshot.keyLight.position[0] - px * 1.75), toY(snapshot.keyLight.position[2] - pz * 1.75));
      ctx.lineTo(toX(snapshot.keyLight.position[0] + px * 1.75), toY(snapshot.keyLight.position[2] + pz * 1.75));
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.fillStyle = '#bae6fd';
      ctx.font = '600 11px monospace';
      ctx.fillText(`WIN ${keyDistStr}'`, kx + 10, ky - 8);
    } else if (keyMod === 'beauty-dish') {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(kx, ky, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#181c24';
      ctx.beginPath();
      ctx.arc(kx, ky, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px monospace';
      ctx.fillText(`DISH ${keyDistStr}'`, kx + 12, ky + 4);
    } else if (keyMod === 'octabox') {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const ox = kx + Math.cos(a) * 8.5;
        const oy = ky + Math.sin(a) * 8.5;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px monospace';
      ctx.fillText(`OCTA ${keyDistStr}'`, kx + 12, ky + 4);
    } else {
      drawMarker(
        snapshot.keyLight.position[0],
        snapshot.keyLight.position[2],
        '#f59e0b',
        `KEY ${keyDistStr}'`
      );
    }
  }
  if (speedOwned) {
    drawMarker(
      snapshot.speedlight.position[0],
      snapshot.speedlight.position[2],
      '#38bdf8',
      snapshot.speedlight.power > 0 ? `SL ${snapshot.speedlight.zoomMm}mm` : 'SL OFF'
    );
  }
  if (reflectorOwned) {
    drawMarker(
      snapshot.reflector.position[0],
      snapshot.reflector.position[2],
      '#e2e8f0',
      `REF ${REFLECTOR_PROPS[snapshot.reflector.surface].label}`
    );
  }
  drawMarker(camTf.position[0], camTf.position[2], '#94a3b8', `CAM ${snapshot.camera.focalLength}mm`);

  // Right Bottom: Gear & Subject Specification Table
  const specX = 834;
  const specY = 468;
  const specW = 562;
  const specH = 386;

  ctx.fillStyle = '#12151c';
  ctx.fillRect(specX, specY, specW, specH);
  ctx.strokeStyle = '#262c3a';
  ctx.strokeRect(specX, specY, specW, specH);

  const bounce = computeReflectorBounce(snapshot.keyLight, snapshot.reflector);
  const kitSummary = formatKitSummaryText(availableKit);
  const rows: Array<[string, string]> = [
    [
      'KEY LIGHT',
      keyOwned
        ? `${UMBRELLA_OPTICS[snapshot.keyLight.modifier].label} · ${snapshot.keyLight.power}% · Pos (${snapshot.keyLight.position.map((v) => v.toFixed(1)).join(', ')}) ft`
        : 'Disabled (Not in My Kit)',
    ],
    [
      'KEY AIM',
      `Vertical Tilt ${snapshot.keyLight.verticalTilt}° · Horizontal Feather ${snapshot.keyLight.horizontalFeather > 0 ? '+' : ''}${snapshot.keyLight.horizontalFeather}°`,
    ],
    [
      'SPEEDLIGHT',
      speedOwned
        ? `${snapshot.speedlight.power}% · ${snapshot.speedlight.zoomMm}mm · Aim: ${snapshot.speedlight.aimMode === 'backdrop' ? 'Backdrop' : 'Subject Rim'} · Pos (${snapshot.speedlight.position.map((v) => v.toFixed(1)).join(', ')}) ft`
        : '0% · Disabled (Not in My Kit)',
    ],
    [
      'REFLECTOR',
      reflectorOwned
        ? `${REFLECTOR_PROPS[snapshot.reflector.surface].label} · Tilt ${snapshot.reflector.tiltAngle}° · Yaw ${snapshot.reflector.yawAngle}° · Est. Fill ${bounce.bouncePercent}%`
        : 'Off · Disabled (Not in My Kit)',
    ],
    [
      'SUBJECT SKIN',
      `${SKIN_TONE_PRESETS[snapshot.subject.skinTone].label} · Skin Oil/Gloss ${snapshot.subject.skinOil}% · Lashes: ${snapshot.subject.lashStyle.toUpperCase()}`,
    ],
    [
      'SUBJECT POSE',
      `Head Yaw ${snapshot.subject.headYaw}° · Chin Tilt ${snapshot.subject.chinTilt > 0 ? '+' : ''}${snapshot.subject.chinTilt}° · Eyelid Closure ${snapshot.subject.eyelidClosure}%`,
    ],
    [
      'CAMERA & STAGE',
      `${snapshot.camera.focalLength}mm (${CAMERA_HEIGHT_FEET[snapshot.camera.heightPreset].label}) · ${snapshot.camera.exposureEv >= 0 ? '+' : ''}${snapshot.camera.exposureEv.toFixed(1)} EV (ISO ${camTf.isoEquivalent}) · ${BACKDROP_PRESETS[snapshot.backdrop].label}`,
    ],
    [
      'MY KIT INVENTORY',
      kitSummary.length > 74 ? `${kitSummary.slice(0, 71)}...` : kitSummary,
    ],
  ];

  let ry = specY + 28;
  rows.forEach(([label, value], i) => {
    ctx.fillStyle = '#e4b363';
    ctx.font = '700 10.5px Inter, system-ui, sans-serif';
    ctx.fillText(label, specX + 18, ry);

    ctx.fillStyle = '#e4e4e7';
    ctx.font = '400 11.5px monospace';
    ctx.fillText(value, specX + 18, ry + 16);

    if (i < rows.length - 1) {
      ctx.strokeStyle = '#1f2430';
      ctx.beginPath();
      ctx.moveTo(specX + 18, ry + 26);
      ctx.lineTo(specX + specW - 18, ry + 26);
      ctx.stroke();
    }
    ry += 45;
  });

  // Bottom Kit Adaptation Note Callout Strip (when adapted or missing key gear)
  if (hasNotes) {
    const noteX = 44;
    const noteY = 868;
    const noteW = W - 88;
    const noteH = 58;
    ctx.fillStyle =
      kitEvaluation.status === 'missing-key' ? 'rgba(244,63,94,0.12)' : 'rgba(245,158,11,0.12)';
    ctx.fillRect(noteX, noteY, noteW, noteH);
    ctx.strokeStyle =
      kitEvaluation.status === 'missing-key' ? 'rgba(244,63,94,0.45)' : 'rgba(245,158,11,0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(noteX, noteY, noteW, noteH);

    ctx.fillStyle = kitEvaluation.status === 'missing-key' ? '#fda4af' : '#fcd34d';
    ctx.font = '700 11px Inter, system-ui, sans-serif';
    ctx.fillText(
      kitEvaluation.status === 'missing-key' ? 'MISSING REQUIRED GEAR' : 'KIT ADAPTATION NOTE',
      noteX + 16,
      noteY + 20
    );

    ctx.fillStyle = '#f4f4f5';
    ctx.font = '400 12px Inter, system-ui, sans-serif';
    const noteText = kitEvaluation.adaptationNotes.join(' · ');
    const lines = wrapCanvasText(ctx, noteText, noteW - 32).slice(0, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, noteX + 16, noteY + 38 + idx * 15);
    });
  }

  canvas.toBlob((blob) => {
    if (blob) {
      triggerDownload(blob, `lumistudio-setup-card-${activePreset}.png`);
    }
  }, 'image/png');
}
