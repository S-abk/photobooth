import * as THREE from 'three';
import type { LashStyle } from '../types/studio';
import { HEAD_ANATOMY } from './proceduralHead';

interface LashGeometryPair {
  upper: THREE.BufferGeometry;
  lower: THREE.BufferGeometry;
}

const lashCache: Partial<Record<string, LashGeometryPair>> = {};

interface StrandSpec {
  root: THREE.Vector3;
  dirOut: THREE.Vector3;
  curlUp: THREE.Vector3;
  length: number;
  baseWidth: number;
  curlAmount: number;
}

/**
 * Appends a smooth 8-segment curved 3D eyelash ribbon strand with a slightly fuller
 * lash-band root transitioning smoothly to a delicate tapered tip.
 */
function appendLashStrand(
  spec: StrandSpec,
  positions: number[],
  normals: number[],
  indices: number[],
  segments = 8
): void {
  const { root, dirOut, curlUp, length, baseWidth, curlAmount } = spec;

  const side = new THREE.Vector3().crossVectors(dirOut, curlUp).normalize();
  if (side.lengthSq() < 0.0001) {
    side.set(1, 0, 0);
  }

  const startVertex = positions.length / 3;
  const pt = new THREE.Vector3();
  const prevPt = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    // Graceful C/D-curl Bezier sweep: projects forward from lid margin, then curls cleanly upward
    const outDist = length * (t * 0.96 - Math.pow(t, 2.85) * 0.25 * curlAmount);
    const upDist = length * (Math.pow(t, 2.0) * 0.74 * curlAmount);

    pt.copy(root).addScaledVector(dirOut, outDist).addScaledVector(curlUp, upDist);

    if (i === 0) {
      tangent.copy(dirOut);
    } else {
      tangent.copy(pt).sub(prevPt).normalize();
    }
    prevPt.copy(pt);

    normal.crossVectors(side, tangent).normalize();

    // Subtle root fullness tapering smoothly into a fine natural lash tip
    const rootBoost = 1 + 0.26 * Math.exp(-Math.pow(t / 0.18, 2));
    const taper = Math.pow(1 - t, 1.72);
    const width = baseWidth * rootBoost * taper + 0.00012;
    const halfW = width * 0.5;

    positions.push(
      pt.x - side.x * halfW,
      pt.y - side.y * halfW,
      pt.z - side.z * halfW,
      pt.x + side.x * halfW,
      pt.y + side.y * halfW,
      pt.z + side.z * halfW
    );

    normals.push(normal.x, normal.y, normal.z, normal.x, normal.y, normal.z);
  }

  for (let i = 0; i < segments; i++) {
    const a = startVertex + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, d);
    indices.push(a, d, c);
  }
}

/**
 * Generates curved upper and lower 3D eyelash meshes rooted directly along the
 * arched almond upper & lower eyelid margins.
 */
export function getLashGeometries(style: LashStyle, sideSign: -1 | 1): LashGeometryPair {
  const key = `${style}_${sideSign}`;
  if (lashCache[key]) return lashCache[key]!;

  let seed = (style === 'classic' ? 101 : style === 'wispy' ? 202 : 303) + (sideSign > 0 ? 17 : 0);
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rLid = HEAD_ANATOMY.EYE_RADIUS + 0.0085;

  const upperMarginPoint = (t: number, rowOffsetDeg = 0): { pos: THREE.Vector3; theta: number } => {
    const u = sideSign > 0 ? t : 1 - t;
    const centered = u * 2 - 1;
    const theta = centered * THREE.MathUtils.degToRad(52);
    const arch = Math.cos(centered * Math.PI * 0.5);
    const localElev =
      -(1 - arch) * THREE.MathUtils.degToRad(14) + THREE.MathUtils.degToRad(rowOffsetDeg);
    const cosE = Math.cos(localElev);
    const pos = new THREE.Vector3(
      rLid * cosE * Math.sin(theta) * 1.175,
      rLid * Math.sin(localElev),
      rLid * cosE * Math.cos(theta) * 1.025
    );
    return { pos, theta };
  };

  const lashLengthMap = (t: number): number => {
    const bell = Math.sin(Math.pow(t, 0.85) * Math.PI);
    return 0.019 + bell * 0.022 + smoothstep01(t, 0.45, 0.85) * 0.009;
  };

  const upPos: number[] = [];
  const upNorm: number[] = [];
  const upIdx: number[] = [];

  if (style === 'classic') {
    const count = 38;
    for (let i = 0; i < count; i++) {
      const t = 0.04 + (i / (count - 1)) * 0.92;
      const { pos, theta } = upperMarginPoint(t, 1.5);
      const flareX = Math.sin(theta) * 0.65 + sideSign * (t - 0.3) * 0.36;
      const dirOut = new THREE.Vector3(flareX, -0.14 + (rand() - 0.5) * 0.04, 0.96).normalize();
      const curlUp = new THREE.Vector3(flareX * 0.25, 1.0, -0.12).normalize();

      appendLashStrand(
        {
          root: pos,
          dirOut,
          curlUp,
          length: lashLengthMap(t) * (0.94 + rand() * 0.12),
          baseWidth: 0.0021,
          curlAmount: 0.95,
        },
        upPos,
        upNorm,
        upIdx
      );
    }
  } else if (style === 'wispy') {
    // 1. Feathery base layer
    const baseCount = 38;
    for (let i = 0; i < baseCount; i++) {
      const t = 0.04 + (i / (baseCount - 1)) * 0.92;
      const { pos, theta } = upperMarginPoint(t, 1.0);
      const flareX = Math.sin(theta) * 0.65 + sideSign * (t - 0.3) * 0.34;
      const dirOut = new THREE.Vector3(flareX + (rand() - 0.5) * 0.14, -0.16, 0.95).normalize();
      const curlUp = new THREE.Vector3(flareX * 0.24, 1.0, -0.14).normalize();

      appendLashStrand(
        {
          root: pos,
          dirOut,
          curlUp,
          length: lashLengthMap(t) * (0.76 + rand() * 0.14),
          baseWidth: 0.0019,
          curlAmount: 0.9,
        },
        upPos,
        upNorm,
        upIdx
      );
    }

    // 2. Signature Wispy closed-fan accent peaks (9 defined editorial spikes)
    const spikeTs = [0.13, 0.23, 0.34, 0.45, 0.56, 0.67, 0.77, 0.86, 0.94];
    for (const st of spikeTs) {
      for (let k = -1; k <= 1; k++) {
        const t = THREE.MathUtils.clamp(st + k * 0.011, 0.03, 0.97);
        const { pos, theta } = upperMarginPoint(t, 2.5);
        const flareX =
          Math.sin(theta) * 0.65 + sideSign * (st - 0.3) * 0.4 - k * sideSign * 0.08;
        const dirOut = new THREE.Vector3(flareX, -0.1, 0.96).normalize();
        const curlUp = new THREE.Vector3(flareX * 0.26, 1.0, -0.1).normalize();

        appendLashStrand(
          {
            root: pos,
            dirOut,
            curlUp,
            length: lashLengthMap(st) * 1.26,
            baseWidth: k === 0 ? 0.0025 : 0.0017,
            curlAmount: 1.08,
          },
          upPos,
          upNorm,
          upIdx
        );
      }
    }
  } else {
    // VOLUME: Dense multi-layer Russian Volume fans (2 rows x 40 fans)
    const fanCount = 40;
    for (let i = 0; i < fanCount; i++) {
      const t = 0.03 + (i / (fanCount - 1)) * 0.94;
      const baseLen = lashLengthMap(t) * 1.12;

      for (let row = 0; row < 2; row++) {
        const { pos, theta } = upperMarginPoint(t, row * 2.8 + 0.8);
        for (let fanIdx = -1; fanIdx <= 1; fanIdx += 2) {
          const spread = fanIdx * 0.14;
          const flareX = Math.sin(theta) * 0.68 + sideSign * (t - 0.3) * 0.38 + spread;
          const dirOut = new THREE.Vector3(
            flareX,
            -0.14 + row * 0.06 + (rand() - 0.5) * 0.04,
            0.94
          ).normalize();
          const curlUp = new THREE.Vector3(flareX * 0.28, 1.0, -0.12 - row * 0.05).normalize();

          appendLashStrand(
            {
              root: pos,
              dirOut,
              curlUp,
              length: baseLen * (0.94 + row * 0.1 + rand() * 0.08),
              baseWidth: 0.0024,
              curlAmount: 1.12 + row * 0.1,
            },
            upPos,
            upNorm,
            upIdx
          );
        }
      }
    }
  }

  const upperGeo = new THREE.BufferGeometry();
  upperGeo.setAttribute('position', new THREE.Float32BufferAttribute(upPos, 3));
  upperGeo.setAttribute('normal', new THREE.Float32BufferAttribute(upNorm, 3));
  upperGeo.setIndex(upIdx);

  // --- LOWER LASHES ---
  const loPos: number[] = [];
  const loNorm: number[] = [];
  const loIdx: number[] = [];

  const lowerCount = style === 'volume' ? 24 : 18;
  const rLower = HEAD_ANATOMY.EYE_RADIUS + 0.0075;
  for (let i = 0; i < lowerCount; i++) {
    const t = 0.08 + (i / (lowerCount - 1)) * 0.84;
    const u = sideSign > 0 ? t : 1 - t;
    const centered = u * 2 - 1;
    const theta = centered * THREE.MathUtils.degToRad(48);
    const arch = Math.cos(centered * Math.PI * 0.5);
    const localElev = THREE.MathUtils.degToRad(-20) + (1 - arch) * THREE.MathUtils.degToRad(17);
    const cosE = Math.cos(localElev);

    const root = new THREE.Vector3(
      rLower * cosE * Math.sin(theta) * 1.16,
      rLower * Math.sin(localElev),
      rLower * cosE * Math.cos(theta) * 1.01
    );

    const flareX = Math.sin(theta) * 0.6;
    const dirOut = new THREE.Vector3(flareX, -0.26, 0.92).normalize();
    const curlDown = new THREE.Vector3(flareX * 0.2, -1.0, -0.08).normalize();
    const lenScale = style === 'volume' ? 1.12 : style === 'wispy' ? 1.0 : 0.9;
    const len = (0.01 + Math.sin(t * Math.PI) * 0.008) * lenScale;

    appendLashStrand(
      {
        root,
        dirOut,
        curlUp: curlDown,
        length: len,
        baseWidth: style === 'volume' ? 0.0014 : 0.0011,
        curlAmount: 0.68,
      },
      loPos,
      loNorm,
      loIdx,
      6
    );
  }

  const lowerGeo = new THREE.BufferGeometry();
  lowerGeo.setAttribute('position', new THREE.Float32BufferAttribute(loPos, 3));
  lowerGeo.setAttribute('normal', new THREE.Float32BufferAttribute(loNorm, 3));
  lowerGeo.setIndex(loIdx);

  const pair = { upper: upperGeo, lower: lowerGeo };
  lashCache[key] = pair;
  return pair;
}

function smoothstep01(x: number, edge0: number, edge1: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
