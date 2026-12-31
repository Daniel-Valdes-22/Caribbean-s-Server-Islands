import * as THREE from 'three';
import { SUN_DIRECTION, mainIslandHeight } from './config';

export interface PteranodonFlapUniforms {
  uFlapAngle: { value: number };
  uWristAngle: { value: number };
  uWingFlatten: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
}

/**
 * Real articulated GPU wing-flap shader for pterodactyl.glb (static rigid mesh).
 * Local mesh bounds measured from geometry:
 *   X: [-0.95, 0.95] (wingspan) | shoulder hinge at |x| = 0.11, y = -0.02
 *   Y: [-0.45, 0.45] (resting V-dihedral rises from y=-0.06 at shoulder to y=+0.40 at tip)
 *   Z: [-0.52, 0.53] (+Z = beak/head forward, -Z = tail/feet)
 */
export function applyPteranodonFlapShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: PteranodonFlapUniforms,
): void {
  mat.customProgramCacheKey = () => 'ptero-wing-flap-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFlapAngle = uniforms.uFlapAngle;
    shader.uniforms.uWristAngle = uniforms.uWristAngle;
    shader.uniforms.uWingFlatten = uniforms.uWingFlatten;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uFlapAngle;
        uniform float uWristAngle;
        uniform float uWingFlatten;
        varying float vWingMask;
        varying vec3 vPteroWorldPos;
        varying vec3 vPteroWorldNorm;

        vec2 pteroRot2D(vec2 p, float a) {
          float c = cos(a);
          float s = sin(a);
          return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
        }
        `,
      )
      .replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        #include <beginnormal_vertex>
        float wingSideN = position.x < 0.0 ? -1.0 : 1.0;
        float absXN = abs(position.x);
        float shoulderMaskN = smoothstep(0.085, 0.18, absXN);
        float wristMaskN = smoothstep(0.38, 0.72, absXN);
        float bodySafeN = 1.0 - smoothstep(0.28, 0.42, abs(position.z - 0.12));
        float totalAngleN = wingSideN * (
          (uFlapAngle - uWingFlatten) * shoulderMaskN +
          uWristAngle * wristMaskN
        ) * bodySafeN;
        vec2 rotNormXY = pteroRot2D(objectNormal.xy, totalAngleN);
        objectNormal.xy = rotNormXY;
        `,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float wingSide = position.x < 0.0 ? -1.0 : 1.0;
        float absX = abs(position.x);
        float shoulderMask = smoothstep(0.085, 0.19, absX);
        float wristMask = smoothstep(0.36, 0.72, absX);
        // Protect head/beak (+Z) and legs/tail (-Z) near the torso
        float zMask = 1.0 - smoothstep(0.26, 0.44, abs(position.z - 0.11));
        float wingMask = shoulderMask * zMask;
        vWingMask = wingMask;

        if (wingMask > 0.001) {
          // 1) Primary shoulder rotation around Z axis (constant wing length, no stretching!)
          vec2 shoulderPivot = vec2(wingSide * 0.11, -0.02);
          float baseAngle = wingSide * (uFlapAngle - uWingFlatten) * wingMask;
          vec2 relS = transformed.xy - shoulderPivot;
          transformed.xy = shoulderPivot + pteroRot2D(relS, baseAngle);

          // 2) Secondary elbow/wrist articulation with slight trailing camber lag
          vec2 wristPivot = shoulderPivot + pteroRot2D(vec2(wingSide * 0.34, 0.15), baseAngle);
          float wristFactor = wristMask * zMask;
          float wristAngle = wingSide * uWristAngle * wristFactor;
          vec2 relW = transformed.xy - wristPivot;
          transformed.xy = wristPivot + pteroRot2D(relW, wristAngle);

          // 3) Subtle trailing-edge feather/membrane flex (aerodynamic cup during power stroke)
          float trailing = smoothstep(0.14, -0.02, position.z);
          transformed.y -= sin(uFlapAngle) * trailing * wristFactor * 0.055;
          transformed.z -= cos(uFlapAngle) * wingMask * 0.018;
        }
        `,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        #include <project_vertex>
        vPteroWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vPteroWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
        `,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying float vWingMask;
        varying vec3 vPteroWorldPos;
        varying vec3 vPteroWorldNorm;
        `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        // Warm subsurface translucency glowing through thin leathery wing membranes when backlit by sunset
        vec3 pViewDir = normalize(cameraPosition - vPteroWorldPos);
        vec3 pSunDir = normalize(uSunDir);
        float pBacklit = pow(max(dot(-pViewDir, pSunDir), 0.0001), 3.0);
        float pEdge = 0.55 + 0.45 * (1.0 - abs(dot(normalize(vPteroWorldNorm), pViewDir)));
        totalEmissiveRadiance += uSunColor * diffuseColor.rgb * vWingMask * pBacklit * pEdge * 0.85;
        `,
      );
  };
  mat.needsUpdate = true;
}

export interface DinoLifeUniforms {
  uTime: { value: number };
  uMinY: { value: number };
  uHeight: { value: number };
  uPhase: { value: number };
  uStrength: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
}

/**
 * Keeps dinosaur feet 100% locked to the terrain while animating chest breathing,
 * gentle head/neck sway, tail counterbalance, and subtle grazing rim warmth.
 */
export function applyDinoLifeShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: DinoLifeUniforms,
): void {
  mat.customProgramCacheKey = () => 'dino-life-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uMinY = uniforms.uMinY;
    shader.uniforms.uHeight = uniforms.uHeight;
    shader.uniforms.uPhase = uniforms.uPhase;
    shader.uniforms.uStrength = uniforms.uStrength;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTime;
        uniform float uMinY;
        uniform float uHeight;
        uniform float uPhase;
        uniform float uStrength;
        varying vec3 vDinoWorldPos;
        varying vec3 vDinoWorldNorm;
        `,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float hNorm = clamp((position.y - uMinY) / max(0.001, uHeight), 0.0, 1.0);
        // Feet stay 100% nailed flat to rock/sand below hNorm = 0.22
        float freeMask = smoothstep(0.22, 0.56, hNorm);
        float t = uTime + uPhase;

        // Organic ribcage breathing (centered around mid-torso)
        float chestBand = smoothstep(0.32, 0.58, hNorm) * (1.0 - smoothstep(0.72, 0.96, hNorm));
        float torsoZ = 1.0 - smoothstep(0.18, 0.65, abs(position.z - 0.1));
        float breath = sin(t * 1.45) * 0.022 * chestBand * torsoZ * uStrength;
        transformed.x *= 1.0 + breath * 1.8;
        transformed.y += breath * uHeight * 0.65;

        // Gentle head/neck inquisitive sway (+Z) and tail counterbalance (-Z)
        float swayWave = sin(t * 0.62) * 0.032 * uStrength;
        float headMask = smoothstep(0.2, 0.85, position.z) * freeMask;
        float tailMask = smoothstep(-0.2, -0.85, position.z) * freeMask;
        transformed.x += (headMask - tailMask * 0.7) * swayWave;
        transformed.y += headMask * sin(t * 0.92 + 0.7) * 0.016 * uStrength;
        `,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        #include <project_vertex>
        vDinoWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vDinoWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
        `,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vDinoWorldPos;
        varying vec3 vDinoWorldNorm;
        `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        // Subtle grazing skin rim light so dinosaur silhouettes pop crisply against sunset haze
        vec3 dView = normalize(cameraPosition - vDinoWorldPos);
        vec3 dNorm = normalize(vDinoWorldNorm);
        float dRim = pow(max(1.0 - max(dot(dNorm, dView), 0.0), 0.0001), 3.4);
        float dSunSide = smoothstep(-0.2, 0.8, dot(dNorm, normalize(uSunDir)));
        totalEmissiveRadiance += uSunColor * diffuseColor.rgb * dRim * dSunSide * 0.36;
        `,
      );
  };
  mat.needsUpdate = true;
}

export interface FoliageWindUniforms {
  uTime: { value: number };
  uMinY: { value: number };
  uHeight: { value: number };
  uSwayAmp: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
}

/**
 * Anchors palm trunks / fern stems solidly to terrain while bending smoothly with height
 * and rippling outer frond tips in the trade winds + warm backlit foliage translucency.
 */
export function applyFoliageWindShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: FoliageWindUniforms,
  cacheKey: string,
): void {
  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uMinY = uniforms.uMinY;
    shader.uniforms.uHeight = uniforms.uHeight;
    shader.uniforms.uSwayAmp = uniforms.uSwayAmp;
    shader.uniforms.uSunDir = uniforms.uSunDir;
    shader.uniforms.uSunColor = uniforms.uSunColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTime;
        uniform float uMinY;
        uniform float uHeight;
        uniform float uSwayAmp;
        varying float vLeafTip;
        varying vec3 vLeafWorldPos;
        `,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float h = clamp((position.y - uMinY) / max(0.001, uHeight), 0.0, 1.0);
        float bend = h * h;
        vec3 instOrigin = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float phase = instOrigin.x * 0.73 + instOrigin.z * 1.19;
        float radial = length(position.xz);
        vLeafTip = smoothstep(0.15, 0.75, h) * smoothstep(0.08, 0.45, radial);

        // Smooth trade-wind trunk sway + high-frequency frond tip flutter
        float gust = sin(uTime * 1.05 + phase) + 0.38 * sin(uTime * 2.15 + phase * 1.7);
        transformed.x += bend * gust * uSwayAmp;
        transformed.z += bend * cos(uTime * 0.85 + phase * 1.3) * uSwayAmp * 0.65;

        float flutter = sin(uTime * 3.1 + position.x * 6.5 + position.z * 5.8 + phase) * 0.022;
        transformed.y += flutter * vLeafTip * (uSwayAmp * 20.0);
        `,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        #include <project_vertex>
        vLeafWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        `,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying float vLeafTip;
        varying vec3 vLeafWorldPos;
        `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        // Golden backlit leaf translucency on palm fronds & tropical ferns
        vec3 fView = normalize(cameraPosition - vLeafWorldPos);
        float fBack = pow(max(dot(-fView, normalize(uSunDir)), 0.0001), 3.2);
        totalEmissiveRadiance += uSunColor * diffuseColor.rgb * vLeafTip * fBack * 0.72;
        `,
      );
  };
  mat.needsUpdate = true;
}

export interface TerrainRealismUniforms {
  uTime: { value: number };
}

/**
 * Adds a glossy wet-sand shoreline band with animated wave run-up sheen,
 * darkens wet beach sand realistically, and adds fine rock-strata micro-grain on steep cliffs.
 */
export function applyTerrainRealismShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: TerrainRealismUniforms,
): void {
  mat.customProgramCacheKey = () => 'terrain-realism-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vTerrWorldPos;
        varying vec3 vTerrWorldNorm;
        `,
      )
      .replace(
        '#include <project_vertex>',
        /* glsl */ `
        #include <project_vertex>
        vTerrWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
        `,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTime;
        varying vec3 vTerrWorldPos;
        varying vec3 vTerrWorldNorm;

        float tHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float tNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x),
            mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        `,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        float tH = vTerrWorldPos.y;
        float tSlope = 1.0 - clamp(vTerrWorldNorm.y, 0.0, 1.0);
        float runup = 0.24 + sin(uTime * 1.15 + vTerrWorldPos.x * 0.7 + vTerrWorldPos.z * 0.5) * 0.08;
        float wetness = 1.0 - smoothstep(0.02, runup + 0.22, tH);

        // Darken wet shoreline sand like real water-saturated grains
        diffuseColor.rgb *= mix(1.0, 0.58, wetness);

        // Subtle volcanic strata bands & micro-detail grain on steep cliff walls
        float cliff = smoothstep(0.22, 0.45, tSlope) * smoothstep(0.45, 0.9, tH);
        float strata = 0.86 + 0.14 * sin(tH * 11.5 + tNoise(vTerrWorldPos.xz * 1.3) * 3.8);
        float micro = 0.92 + 0.16 * tNoise(vTerrWorldPos.xz * 5.2 + tH * 2.5);
        diffuseColor.rgb *= mix(micro, strata * micro, cliff);
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        float rWet = 1.0 - smoothstep(0.0, 0.36 + 0.08 * sin(uTime * 1.15 + vTerrWorldPos.x * 0.7), vTerrWorldPos.y);
        // Glossy sky-reflecting wet sand right along the tide line
        roughnessFactor = mix(roughnessFactor, 0.16, rWet * 0.88);
        `,
      );
  };
  mat.needsUpdate = true;
}

/**
 * Bakes mainIslandHeight(x, z) across [-10, 10] x [-10, 10] into a universal UnsignedByte
 * DataTexture so the ocean shader hugs the exact island coastline, bay, and rocks.
 * Encoded range: [-2.0, 5.0] -> [0, 255].
 */
export function createIslandHeightTexture(size = 128): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const minH = -2.0;
  const maxH = 5.0;
  for (let iy = 0; iy < size; iy++) {
    const v = iy / (size - 1);
    const z = (v - 0.5) * 20;
    for (let ix = 0; ix < size; ix++) {
      const u = ix / (size - 1);
      const x = (u - 0.5) * 20;
      const h = mainIslandHeight(x, z);
      const norm = Math.max(0, Math.min(1, (h - minH) / (maxH - minH)));
      const byte = Math.round(norm * 255);
      const idx = (iy * size + ix) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial contact ambient-occlusion texture for grounding dinos, boulders, and campfire. */
export function createContactAOTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(6, 8, 16, 0.72)');
    grad.addColorStop(0.45, 'rgba(6, 8, 16, 0.36)');
    grad.addColorStop(0.8, 'rgba(6, 8, 16, 0.08)');
    grad.addColorStop(1, 'rgba(6, 8, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial glow texture reused for embers, obelisk plasma halos, and sea mist. */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(255,244,214,0.75)');
    grad.addColorStop(0.68, 'rgba(255,214,153,0.14)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Shared default sun vector reference so shaders stay synced with scene lighting. */
export const DEFAULT_SUN_DIR = SUN_DIRECTION;
