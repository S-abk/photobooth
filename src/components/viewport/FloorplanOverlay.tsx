import React, { useMemo } from 'react';
import { BACKDROP_PRESETS, BACKDROP_Z } from '../../data/presets';
import { useStudioStore } from '../../store/useStudioStore';
import { isReflectorOwned, isStrobeOwned } from '../../utils/kitMatcher';
import {
  UMBRELLA_OPTICS,
  computeKeyLightAim,
  computeReflectorNormal,
  computeSpeedlightAim,
  computeStudioCameraTransform,
  horizontalDistanceFromSubjectFt,
  zoomMmToSpotAngleRad,
} from '../../utils/lightingPhysics';
import * as THREE from 'three';

interface FloorplanOverlayProps {
  expanded?: boolean;
}

/**
 * Interactive 2D Top-Down Studio Floorplan SVG inset with 1-ft grid, concentric distance rings,
 * live beam spread wedges, head facing direction, and click-to-select gear markers.
 */
export const FloorplanOverlay: React.FC<FloorplanOverlayProps> = ({ expanded = false }) => {
  const backdrop = useStudioStore((s) => s.backdrop);
  const keyLight = useStudioStore((s) => s.keyLight);
  const speedlight = useStudioStore((s) => s.speedlight);
  const reflector = useStudioStore((s) => s.reflector);
  const subject = useStudioStore((s) => s.subject);
  const camera = useStudioStore((s) => s.camera);
  const availableKit = useStudioStore((s) => s.availableKit);
  const selectedGear = useStudioStore((s) => s.selectedGear);
  const selectGear = useStudioStore((s) => s.selectGear);

  const strobeOwned = isStrobeOwned(availableKit);
  const speedOwned = availableKit.speedlight;
  const reflectorOwned = isReflectorOwned(availableKit);

  // SVG viewport: 256 x 244, mapping X: [-5.2, 5.2] ft, Z: [-4.8, 6.8] ft
  const W = 256;
  const H = 244;
  const minX = -5.2;
  const maxX = 5.2;
  const minZ = -4.8;
  const maxZ = 6.8;

  const toSvgX = (xFt: number) => ((xFt - minX) / (maxX - minX)) * W;
  const toSvgY = (zFt: number) => ((zFt - minZ) / (maxZ - minZ)) * H;
  const scalePxPerFt = W / (maxX - minX);

  const cx = toSvgX(0);
  const cy = toSvgY(0);

  const camTf = useMemo(() => computeStudioCameraTransform(camera), [camera]);
  const keyAim = useMemo(() => computeKeyLightAim(keyLight), [keyLight]);
  const speedAim = useMemo(() => computeSpeedlightAim(speedlight), [speedlight]);
  const refNormal = useMemo(() => computeReflectorNormal(reflector), [reflector]);

  const buildWedgePath = (
    originXFt: number,
    originZFt: number,
    dirX: number,
    dirZ: number,
    halfAngleRad: number,
    lengthFt: number
  ) => {
    const baseAng = Math.atan2(dirZ, dirX);
    const a1 = baseAng - halfAngleRad;
    const a2 = baseAng + halfAngleRad;
    const ox = toSvgX(originXFt);
    const oy = toSvgY(originZFt);
    const x1 = toSvgX(originXFt + Math.cos(a1) * lengthFt);
    const y1 = toSvgY(originZFt + Math.sin(a1) * lengthFt);
    const x2 = toSvgX(originXFt + Math.cos(a2) * lengthFt);
    const y2 = toSvgY(originZFt + Math.sin(a2) * lengthFt);
    return `M ${ox.toFixed(1)} ${oy.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
  };

  const keyOptics = UMBRELLA_OPTICS[keyLight.modifier];
  const isWindowLight = keyLight.modifier === 'window-light';
  const isOctabox = keyLight.modifier === 'octabox';
  const isBeautyDish = keyLight.modifier === 'beauty-dish';

  const keyWedge = buildWedgePath(
    keyLight.position[0],
    keyLight.position[2],
    keyAim.forward.x,
    keyAim.forward.z,
    keyOptics.spotAngleRad * 0.72,
    isWindowLight ? 4.2 : 3.6
  );

  // Window edge endpoints (3.5 ft wide flat architectural window perpendicular to key aim in XZ)
  const keyDirLenXZ = Math.hypot(keyAim.forward.x, keyAim.forward.z) || 1;
  const kxPerp = -keyAim.forward.z / keyDirLenXZ;
  const kzPerp = keyAim.forward.x / keyDirLenXZ;
  const winHalfW = 1.75;
  const winX1 = toSvgX(keyLight.position[0] - kxPerp * winHalfW);
  const winY1 = toSvgY(keyLight.position[2] - kzPerp * winHalfW);
  const winX2 = toSvgX(keyLight.position[0] + kxPerp * winHalfW);
  const winY2 = toSvgY(keyLight.position[2] + kzPerp * winHalfW);

  // 8-sided Octabox marker polygon points centered at key SVG position
  const keySvgX = toSvgX(keyLight.position[0]);
  const keySvgY = toSvgY(keyLight.position[2]);
  const octaPoints = Array.from({ length: 8 }, (_, idx) => {
    const a = (idx / 8) * Math.PI * 2 + Math.PI / 8;
    return `${(keySvgX + Math.cos(a) * 9).toFixed(1)},${(keySvgY + Math.sin(a) * 9).toFixed(1)}`;
  }).join(' ');

  const speedAngle = zoomMmToSpotAngleRad(speedlight.zoomMm);
  const speedWedge = buildWedgePath(
    speedlight.position[0],
    speedlight.position[2],
    speedAim.forward.x,
    speedAim.forward.z,
    speedAngle,
    speedlight.aimMode === 'backdrop' ? 2.6 : 3.2
  );

  // Subject head nose facing arrow
  const headYawRad = THREE.MathUtils.degToRad(subject.headYaw);
  const noseX = toSvgX(Math.sin(headYawRad) * 0.75);
  const noseY = toSvgY(Math.cos(headYawRad) * 0.75);

  // Reflector bar endpoints perpendicular to normal in XZ plane
  const refLenHalf = 0.95;
  const refDirLen = Math.hypot(refNormal.x, refNormal.z) || 1;
  const rxPerp = -refNormal.z / refDirLen;
  const rzPerp = refNormal.x / refDirLen;
  const refX1 = toSvgX(reflector.position[0] - rxPerp * refLenHalf);
  const refY1 = toSvgY(reflector.position[2] - rzPerp * refLenHalf);
  const refX2 = toSvgX(reflector.position[0] + rxPerp * refLenHalf);
  const refY2 = toSvgY(reflector.position[2] + rzPerp * refLenHalf);

  const keyDist = horizontalDistanceFromSubjectFt(keyLight.position);
  const refDist = horizontalDistanceFromSubjectFt(reflector.position);
  const camDist = horizontalDistanceFromSubjectFt(camTf.position);

  const bdPreset = BACKDROP_PRESETS[backdrop];

  return (
    <div
      className="pointer-events-auto select-none rounded-xl border border-studio-border/90 bg-[#0d1016]/90 shadow-2xl backdrop-blur-md overflow-hidden"
      style={{ width: expanded ? 340 : 266 }}
      data-testid="floorplan-overlay"
    >
      <div className="flex items-center justify-between border-b border-studio-border/80 px-2.5 py-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
          2D Top-Down Floorplan
        </span>
        <span className="font-mono text-[10px] text-studio-muted">Grid = 1 ft</span>
      </div>

      <svg
        width={expanded ? 330 : W}
        height={expanded ? 314 : H}
        viewBox={`0 0 ${W} ${H}`}
        className="block mx-auto"
      >
        {/* Subtle 1-ft architectural grid */}
        {Array.from({ length: 11 }, (_, i) => i - 5).map((gx) => (
          <line
            key={`gx-${gx}`}
            x1={toSvgX(gx)}
            y1={0}
            x2={toSvgX(gx)}
            y2={H}
            stroke={gx === 0 ? '#2f3747' : '#1b202b'}
            strokeWidth={gx === 0 ? 1 : 0.7}
          />
        ))}
        {Array.from({ length: 12 }, (_, i) => i - 4).map((gz) => (
          <line
            key={`gz-${gz}`}
            x1={0}
            y1={toSvgY(gz)}
            x2={W}
            y2={toSvgY(gz)}
            stroke={gz === 0 ? '#2f3747' : '#1b202b'}
            strokeWidth={gz === 0 ? 1 : 0.7}
          />
        ))}

        {/* Concentric distance rings from Subject (2 ft, 3 ft, 4 ft) */}
        {[2, 3, 4].map((r) => (
          <g key={`ring-${r}`}>
            <circle
              cx={cx}
              cy={cy}
              r={r * scalePxPerFt}
              fill="none"
              stroke={r === 4 ? '#e4b363' : '#38bdf8'}
              strokeOpacity={r === 4 ? 0.32 : 0.22}
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text
              x={cx + r * scalePxPerFt - 2}
              y={cy - 3}
              fill={r === 4 ? '#e4b363' : '#64748b'}
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor="end"
            >
              {r}&apos;
            </text>
          </g>
        ))}

        {/* Backdrop Sweep Wall at z = -4.0 ft */}
        <line
          x1={toSvgX(-4.6)}
          y1={toSvgY(BACKDROP_Z)}
          x2={toSvgX(4.6)}
          y2={toSvgY(BACKDROP_Z)}
          stroke={bdPreset.swatch}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <text
          x={cx}
          y={toSvgY(BACKDROP_Z) - 6}
          fill="#94a3b8"
          fontSize="8.5"
          fontFamily="monospace"
          textAnchor="middle"
        >
          BACKDROP ({bdPreset.label.toUpperCase()} · 4.0&apos;)
        </text>

        {/* Light Beam Wedges */}
        {strobeOwned && keyLight.power > 0 && (
          <path
            d={keyWedge}
            fill={isWindowLight ? '#7dd3fc' : '#fbbf24'}
            fillOpacity={isWindowLight ? 0.16 : 0.14}
          />
        )}
        {speedOwned && speedlight.power > 0 && (
          <path
            d={speedWedge}
            fill={speedlight.aimMode === 'backdrop' ? '#38bdf8' : '#c084fc'}
            fillOpacity={0.16}
          />
        )}

        {/* Subject Center & Live Facing Arrow */}
        <g>
          <line
            x1={cx}
            y1={cy}
            x2={noseX}
            y2={noseY}
            stroke="#f8fafc"
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          <circle
            cx={cx}
            cy={cy}
            r={7}
            fill="#1e2430"
            stroke="#f8fafc"
            strokeWidth={1.6}
          />
          <circle cx={noseX} cy={noseY} r={2.2} fill="#e4b363" />
        </g>

        {/* Reflector Marker */}
        {reflectorOwned && (
          <g
            className="cursor-pointer"
            opacity={reflector.surface === 'off' ? 0.35 : 1}
            data-testid="floorplan-reflector"
            onClick={() => selectGear('reflector')}
          >
            <line
              x1={refX1}
              y1={refY1}
              x2={refX2}
              y2={refY2}
              stroke={
                reflector.surface === 'off'
                  ? '#475569'
                  : reflector.surface === 'gold'
                    ? '#f59e0b'
                    : reflector.surface === 'silver'
                      ? '#bae6fd'
                      : '#f8fafc'
              }
              strokeWidth={selectedGear === 'reflector' ? 4.5 : 3.2}
              strokeLinecap="round"
            />
            {selectedGear === 'reflector' && (
              <circle
                cx={toSvgX(reflector.position[0])}
                cy={toSvgY(reflector.position[2])}
                r={10}
                fill="none"
                stroke="#38bdf8"
                strokeWidth={1.2}
              />
            )}
            <text
              x={toSvgX(reflector.position[0]) + (reflector.position[0] < -0.5 ? -8 : 12)}
              y={toSvgY(reflector.position[2]) + 3}
              fill="#cbd5e1"
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor={reflector.position[0] < -0.5 ? 'end' : 'start'}
            >
              REF {refDist.toFixed(1)}&apos;
            </text>
          </g>
        )}

        {/* Speedlight Marker */}
        {speedOwned && (
          <g
            className="cursor-pointer"
            opacity={speedlight.power <= 0 ? 0.35 : 1}
            data-testid="floorplan-speedlight"
            onClick={() => selectGear('speedlight')}
          >
            <rect
              x={toSvgX(speedlight.position[0]) - 5}
              y={toSvgY(speedlight.position[2]) - 5}
              width={10}
              height={10}
              rx={2}
              fill={speedlight.aimMode === 'backdrop' ? '#38bdf8' : '#c084fc'}
              stroke={selectedGear === 'speedlight' ? '#ffffff' : '#0b0d11'}
              strokeWidth={1.6}
            />
            <text
              x={toSvgX(speedlight.position[0]) + (speedlight.position[0] < -0.3 ? -9 : 9)}
              y={toSvgY(speedlight.position[2]) + 3}
              fill={speedlight.aimMode === 'backdrop' ? '#7dd3fc' : '#d8b4fe'}
              fontSize="8.5"
              fontFamily="monospace"
              textAnchor={speedlight.position[0] < -0.3 ? 'end' : 'start'}
            >
              SL {speedlight.power > 0 ? `${speedlight.zoomMm}mm` : 'OFF'}
            </text>
          </g>
        )}

        {/* Key Light Marker (shape adapts to Umbrella, Beauty Dish, Octabox, or Window Light) */}
        {strobeOwned && (
          <g
            className="cursor-pointer"
            opacity={keyLight.power <= 0 ? 0.35 : 1}
            data-testid="floorplan-key"
            data-key-modifier={keyLight.modifier}
            onClick={() => selectGear('key')}
          >
            {isWindowLight ? (
              <>
                {/* Wide 3.5 ft flat studio window edge marker */}
                <line
                  x1={winX1}
                  y1={winY1}
                  x2={winX2}
                  y2={winY2}
                  stroke={selectedGear === 'key' ? '#38bdf8' : '#1e293b'}
                  strokeWidth={7.5}
                  strokeLinecap="butt"
                />
                <line
                  x1={winX1}
                  y1={winY1}
                  x2={winX2}
                  y2={winY2}
                  stroke="#e0f2fe"
                  strokeWidth={3.6}
                  strokeLinecap="butt"
                />
                <circle cx={keySvgX} cy={keySvgY} r={2.2} fill="#0284c7" />
              </>
            ) : isOctabox ? (
              <polygon
                points={octaPoints}
                fill="#fbbf24"
                fillOpacity={0.9}
                stroke={selectedGear === 'key' ? '#ffffff' : '#0b0d11'}
                strokeWidth={selectedGear === 'key' ? 2 : 1.4}
              />
            ) : isBeautyDish ? (
              <>
                <circle
                  cx={keySvgX}
                  cy={keySvgY}
                  r={8.2}
                  fill="#fef3c7"
                  fillOpacity={0.92}
                  stroke={selectedGear === 'key' ? '#38bdf8' : '#f59e0b'}
                  strokeWidth={selectedGear === 'key' ? 2.2 : 1.8}
                />
                {/* Center deflector cap dot */}
                <circle cx={keySvgX} cy={keySvgY} r={2.6} fill="#181c24" />
              </>
            ) : (
              <circle
                cx={keySvgX}
                cy={keySvgY}
                r={7.5}
                fill="#f59e0b"
                fillOpacity={0.9}
                stroke={selectedGear === 'key' ? '#ffffff' : '#0b0d11'}
                strokeWidth={selectedGear === 'key' ? 2 : 1.4}
              />
            )}
            <text
              x={keySvgX + (keyLight.position[0] > 2.4 ? -12 : 11)}
              y={keySvgY + (isWindowLight ? -12 : 3)}
              fill={isWindowLight ? '#bae6fd' : '#fde68a'}
              fontSize="8.5"
              fontFamily="monospace"
              fontWeight="600"
              textAnchor={keyLight.position[0] > 2.4 ? 'end' : 'start'}
            >
              {isWindowLight
                ? `WIN ${keyDist.toFixed(1)}'`
                : isBeautyDish
                  ? `DISH ${keyDist.toFixed(1)}'`
                  : isOctabox
                    ? `OCTA ${keyDist.toFixed(1)}'`
                    : `KEY ${keyDist.toFixed(1)}'`}
            </text>
          </g>
        )}

        {/* Studio Camera Marker */}
        <g className="cursor-pointer" onClick={() => selectGear('camera')}>
          <polygon
            points={`${toSvgX(camTf.position[0])},${toSvgY(camTf.position[2]) - 7} ${toSvgX(camTf.position[0]) - 7},${toSvgY(camTf.position[2]) + 6} ${toSvgX(camTf.position[0]) + 7},${toSvgY(camTf.position[2]) + 6}`}
            fill="#94a3b8"
            stroke={selectedGear === 'camera' ? '#38bdf8' : '#0b0d11'}
            strokeWidth={1.4}
          />
          <text
            x={toSvgX(camTf.position[0]) + 11}
            y={toSvgY(camTf.position[2]) + 4}
            fill="#94a3b8"
            fontSize="8.5"
            fontFamily="monospace"
          >
            CAM {camera.focalLength}mm ({camDist.toFixed(1)}&apos;)
          </text>
        </g>

        {/* Camera-Left / Camera-Right Axis Labels */}
        <text x={6} y={H - 6} fill="#64748b" fontSize="8" fontFamily="monospace">
          CAM-L (-X)
        </text>
        <text
          x={W - 6}
          y={H - 6}
          fill="#64748b"
          fontSize="8"
          fontFamily="monospace"
          textAnchor="end"
        >
          CAM-R (+X)
        </text>
      </svg>
    </div>
  );
};
