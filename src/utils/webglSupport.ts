import * as THREE from 'three';

export interface WebGLCapabilities {
  supported: boolean;
  version: 2 | 1 | 0;
  isSoftwareRenderer: boolean;
  renderer: string;
  vendor: string;
  dpr: number | [number, number];
  antialias: boolean;
  shadowMapSize: number;
  rimShadowMapSize: number;
  cubeCameraSize: number;
  cubeRenderTargetType: THREE.TextureDataType;
}

const SOFTWARE_RENDERER_PATTERN =
  /swiftshader|llvmpipe|softpipe|mesa\s+offscreen|basic render driver|microsoft basic|angle\s*\([^)]*swiftshader|software|cpu|lavapipe/i;

let cachedCapabilities: WebGLCapabilities | null = null;

function probeContext(
  canvas: HTMLCanvasElement,
  contextId: 'webgl2' | 'webgl' | 'experimental-webgl'
): WebGLRenderingContext | WebGL2RenderingContext | null {
  try {
    const ctx = canvas.getContext(contextId, {
      failIfMajorPerformanceCaveat: false,
      antialias: false,
      powerPreference: 'default',
    });
    return ctx as WebGLRenderingContext | WebGL2RenderingContext | null;
  } catch {
    return null;
  }
}

/**
 * Lightweight, cached WebGL capability & software-renderer detector.
 * Probing uses failIfMajorPerformanceCaveat: false and releases its probe context immediately
 * so it never consumes a permanent WebGL context slot.
 */
export function getWebGLCapabilities(): WebGLCapabilities {
  if (cachedCapabilities) {
    return cachedCapabilities;
  }

  const unsupported: WebGLCapabilities = {
    supported: false,
    version: 0,
    isSoftwareRenderer: true,
    renderer: 'Unavailable',
    vendor: 'Unknown',
    dpr: 1,
    antialias: false,
    shadowMapSize: 512,
    rimShadowMapSize: 256,
    cubeCameraSize: 64,
    cubeRenderTargetType: THREE.UnsignedByteType,
  };

  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return unsupported;
  }

  try {
    const canvas = document.createElement('canvas');
    let version: 2 | 1 | 0 = 0;
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = probeContext(canvas, 'webgl2');
    if (gl) {
      version = 2;
    } else {
      gl = probeContext(canvas, 'webgl') ?? probeContext(canvas, 'experimental-webgl');
      if (gl) {
        version = 1;
      }
    }

    if (!gl || version === 0) {
      cachedCapabilities = unsupported;
      return unsupported;
    }

    let renderer = '';
    let vendor = '';
    try {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '');
        vendor = String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) ?? '');
      }
      if (!renderer) {
        renderer = String(gl.getParameter(gl.RENDERER) ?? '');
      }
      if (!vendor) {
        vendor = String(gl.getParameter(gl.VENDOR) ?? '');
      }
    } catch {
      renderer = 'WebGL Renderer';
      vendor = 'Unknown';
    }

    const combined = `${vendor} ${renderer}`;
    const isSoftwareRenderer = version === 1 || SOFTWARE_RENDERER_PATTERN.test(combined);

    // Release temporary probe context promptly
    try {
      const loseExt = gl.getExtension('WEBGL_lose_context');
      loseExt?.loseContext();
    } catch {
      // Ignore cleanup errors on older browsers
    }

    cachedCapabilities = {
      supported: true,
      version,
      isSoftwareRenderer,
      renderer: renderer || 'WebGL',
      vendor: vendor || 'Unknown',
      dpr: isSoftwareRenderer ? 1 : [1, 2],
      antialias: !isSoftwareRenderer,
      shadowMapSize: isSoftwareRenderer ? 512 : 1024,
      rimShadowMapSize: isSoftwareRenderer ? 256 : 512,
      cubeCameraSize: isSoftwareRenderer ? 64 : 256,
      cubeRenderTargetType:
        isSoftwareRenderer || version < 2 ? THREE.UnsignedByteType : THREE.HalfFloatType,
    };

    return cachedCapabilities;
  } catch {
    cachedCapabilities = unsupported;
    return unsupported;
  }
}

/**
 * Returns safe Three.js WebGLRenderer options tuned for either hardware GPUs
 * or software/low-end renderers (SwiftShader, llvmpipe, Basic Render Driver).
 */
export function getCanvasGlOptions(
  caps: WebGLCapabilities,
  options: { preserveDrawingBuffer?: boolean; toneMappingExposure: number }
): {
  antialias: boolean;
  powerPreference: WebGLPowerPreference;
  failIfMajorPerformanceCaveat: boolean;
  preserveDrawingBuffer: boolean;
  toneMapping: THREE.ToneMapping;
  toneMappingExposure: number;
} {
  return {
    antialias: caps.isSoftwareRenderer ? false : true,
    powerPreference: caps.isSoftwareRenderer ? 'default' : 'high-performance',
    failIfMajorPerformanceCaveat: false,
    preserveDrawingBuffer: caps.isSoftwareRenderer ? true : Boolean(options.preserveDrawingBuffer),
    toneMapping: THREE.ACESFilmicToneMapping,
    toneMappingExposure: options.toneMappingExposure,
  };
}
