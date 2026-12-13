import React, { useMemo } from 'react';

export interface StudioStandBaseProps {
  /** Height (ft) of the top spider collar where the 3 legs converge */
  collarY?: number;
  /** Radial offset (ft) of leg joints at the top collar */
  rTop?: number;
  /** Radial footprint (ft) of the 3 floor-planted rubber feet (must exceed rTop) */
  rFoot?: number;
  /** Radius (ft) of each tubular leg */
  legRadius?: number;
  /** Height (ft) of each rubber foot pad resting flush on y = 0 */
  footHeight?: number;
  /** Yaw rotation offset (radians) for the 3 evenly spaced legs */
  angleOffset?: number;
  /** Draw horizontal spreader struts connecting the lower center column collar to each leg */
  showSpreaders?: boolean;
  /** Whether the stand is currently selected (renders floor highlight ring) */
  isSelected?: boolean;
}

interface SegmentTransform {
  length: number;
  midY: number;
  midZ: number;
  rotX: number;
}

/**
 * Computes exact cylinder midpoint, length, and X-rotation so a vertical CylinderGeometry
 * along local +Y spans exactly from (0, yA, zA) to (0, yB, zB).
 * Rotating local +Y by rx around +X maps (0, 1, 0) -> (0, cos(rx), sin(rx)), so rx = atan2(dz, dy).
 */
function computeSegment(yA: number, zA: number, yB: number, zB: number): SegmentTransform {
  const dy = yB - yA;
  const dz = zB - zA;
  const length = Math.hypot(dy, dz);
  return {
    length,
    midY: (yA + yB) * 0.5,
    midZ: (zA + zB) * 0.5,
    rotX: Math.atan2(dz, dy),
  };
}

/**
 * Shared, mathematically grounded 3-legged studio light stand base.
 * All 3 legs originate at the top spider collar (`rTop`, `collarY`) and splay outward
 * downward into 3 rubber feet resting flush on `y = 0` (`rFoot > rTop`), optionally braced
 * by horizontal spreader struts from a lower center-column collar.
 */
export const StudioStandBase: React.FC<StudioStandBaseProps> = ({
  collarY = 0.86,
  rTop = 0.055,
  rFoot = 1.05,
  legRadius = 0.023,
  footHeight = 0.05,
  angleOffset = 0.3,
  showSpreaders = true,
  isSelected = false,
}) => {
  const footAnchorY = footHeight * 0.5;

  const { legAngles, legSeg, spreaderSeg, spreaderHubY } = useMemo(() => {
    const angles = [0, 1, 2].map((idx) => (idx / 3) * Math.PI * 2 + angleOffset);

    // Main leg: bottom at floor rubber foot (rFoot, footAnchorY) -> top at spider collar (rTop, collarY)
    // Because rTop < rFoot and collarY > footAnchorY, rotX is strictly negative (splaying outward downward!)
    const mainLeg = computeSegment(footAnchorY, rFoot, collarY, rTop);

    // Spreader strut attaches ~42% up each leg from the floor, running horizontally to the center hub
    const tAttach = 0.42;
    const attachY = footAnchorY + (collarY - footAnchorY) * tAttach;
    const attachZ = rFoot + (rTop - rFoot) * tAttach;
    const hubRadius = Math.max(0.032, rTop * 0.78);
    const spreader = computeSegment(attachY, hubRadius, attachY, attachZ);

    return {
      legAngles: angles,
      legSeg: mainLeg,
      spreaderSeg: spreader,
      spreaderHubY: attachY,
    };
  }, [angleOffset, collarY, footAnchorY, rFoot, rTop]);

  const hubRadius = Math.max(0.048, rTop + 0.01);
  const footTopRadius = Math.max(0.032, legRadius * 1.55);
  const footBottomRadius = footTopRadius * 1.2;

  return (
    <group name="StudioStandBase">
      {legAngles.map((ang, idx) => (
        <group key={idx} rotation={[0, ang, 0]}>
          {/* Outward-splayed leg connecting top collar down into planted floor foot */}
          <mesh
            position={[0, legSeg.midY, legSeg.midZ]}
            rotation={[legSeg.rotX, 0, 0]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[legRadius * 0.92, legRadius, legSeg.length, 10]} />
            <meshStandardMaterial color="#181b22" roughness={0.52} metalness={0.68} />
          </mesh>

          {/* Horizontal spreader brace from lower center hub out to leg */}
          {showSpreaders && (
            <mesh
              position={[0, spreaderSeg.midY, spreaderSeg.midZ]}
              rotation={[spreaderSeg.rotX, 0, 0]}
              castShadow
            >
              <cylinderGeometry args={[legRadius * 0.52, legRadius * 0.52, spreaderSeg.length, 8]} />
              <meshStandardMaterial color="#212632" roughness={0.48} metalness={0.72} />
            </mesh>
          )}

          {/* Rubber floor foot resting strictly flush on y = 0 */}
          <mesh position={[0, footAnchorY, rFoot]} castShadow receiveShadow>
            <cylinderGeometry args={[footTopRadius, footBottomRadius, footHeight, 12]} />
            <meshStandardMaterial color="#0e1116" roughness={0.9} metalness={0.1} />
          </mesh>
        </group>
      ))}

      {/* Top spider collar hub where the 3 legs converge */}
      <mesh position={[0, collarY, 0]} castShadow>
        <cylinderGeometry args={[hubRadius, hubRadius * 1.08, 0.14, 14]} />
        <meshStandardMaterial color="#232833" roughness={0.42} metalness={0.74} />
      </mesh>

      {/* Lower spreader hub collar & bottom center-column endcap */}
      {showSpreaders && (
        <mesh position={[0, spreaderHubY, 0]} castShadow>
          <cylinderGeometry args={[hubRadius * 0.88, hubRadius * 0.92, 0.1, 14]} />
          <meshStandardMaterial color="#1f2430" roughness={0.45} metalness={0.74} />
        </mesh>
      )}

      {/* Selection floor highlight ring encircling the 3 planted feet */}
      {isSelected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[rFoot + 0.05, rFoot + 0.15, 48]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};
