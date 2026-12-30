import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, OrbitControls, useGLTF, useTexture } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { LightingMood } from '../content';
import { SceneErrorBoundary } from './SceneErrorBoundary';

interface IslandSceneProps {
  mood: LightingMood;
  fallbackSrc: string;
  interactiveTouch?: boolean;
  isTouchDevice?: boolean;
}

const BASE = import.meta.env.BASE_URL;
const MODEL_URLS = {
  trex: `${BASE}models/trex.glb`,
  triceratops: `${BASE}models/triceratops.glb`,
  pterodactyl: `${BASE}models/pterodactyl.glb`,
  brachiosaurus: `${BASE}models/brachiosaurus.glb`,
  palmCurved: `${BASE}models/palm-curved.glb`,
  palmCoconut: `${BASE}models/palm-coconut.glb`,
  campfire: `${BASE}models/campfire.glb`,
  rock: `${BASE}models/rock_07/rock_07_1k.gltf`,
  fern: `${BASE}models/fern_02/fern_02_1k.gltf`,
  hdr: `${BASE}hdr/sunset.hdr`,
  sandDiff: `${BASE}textures/sand_diff.jpg`,
  sandNor: `${BASE}textures/sand_nor.jpg`,
  sandRough: `${BASE}textures/sand_rough.jpg`,
} as const;

// Preload critical hero assets in parallel
Object.entries(MODEL_URLS).forEach(([key, url]) => {
  if (key.endsWith('Diff') || key.endsWith('Nor') || key.endsWith('Rough') || key === 'hdr') return;
  useGLTF.preload(url);
});

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') ||
        canvas.getContext('webgl') ||
        canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

interface MoodPalette {
  skyZenith: string;
  skyMid: string;
  skyLow: string;
  skyHorizon: string;
  sunColor: string;
  starOpacity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  shallowWater: string;
  deepWater: string;
  sunLightColor: string;
  sunLightIntensity: number;
  fillLightColor: string;
  fillLightIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  envIntensity: number;
  obeliskGlow: string;
  cloudTop: string;
  cloudBottom: string;
}

const MOODS: Record<LightingMood, MoodPalette> = {
  sunset: {
    skyZenith: '#14113d',
    skyMid: '#7d2f7a',
    skyLow: '#ff5d73',
    skyHorizon: '#ffc06b',
    sunColor: '#fff2be',
    starOpacity: 0.42,
    fogColor: '#5c3163',
    fogNear: 28,
    fogFar: 98,
    shallowWater: '#0ed9cc',
    deepWater: '#0f2854',
    sunLightColor: '#ffbe82',
    sunLightIntensity: 2.8,
    fillLightColor: '#ffd9b0',
    fillLightIntensity: 1.05,
    hemiSky: '#f0b8ff',
    hemiGround: '#24453d',
    hemiIntensity: 0.9,
    rimColor: '#48e5ff',
    rimIntensity: 0.95,
    envIntensity: 1.05,
    obeliskGlow: '#00f0ff',
    cloudTop: '#f5a1b6',
    cloudBottom: '#ffc378',
  },
  dusk: {
    skyZenith: '#050618',
    skyMid: '#2e1466',
    skyLow: '#b02479',
    skyHorizon: '#ff4f8b',
    sunColor: '#ffa5ce',
    starOpacity: 0.95,
    fogColor: '#1f1342',
    fogNear: 25,
    fogFar: 92,
    shallowWater: '#00b4d8',
    deepWater: '#080e2b',
    sunLightColor: '#ff7db6',
    sunLightIntensity: 1.55,
    fillLightColor: '#c4b5fd',
    fillLightIntensity: 0.72,
    hemiSky: '#818cf8',
    hemiGround: '#0e1d36',
    hemiIntensity: 0.65,
    rimColor: '#00f5ff',
    rimIntensity: 1.55,
    envIntensity: 0.58,
    obeliskGlow: '#22f7ff',
    cloudTop: '#5b398f',
    cloudBottom: '#ff6ba6',
  },
  lagoon: {
    skyZenith: '#0369a1',
    skyMid: '#0ea5e9',
    skyLow: '#7dd3fc',
    skyHorizon: '#fef6df',
    sunColor: '#fffdf2',
    starOpacity: 0.0,
    fogColor: '#98dbf7',
    fogNear: 34,
    fogFar: 112,
    shallowWater: '#14ebd5',
    deepWater: '#056396',
    sunLightColor: '#fff6da',
    sunLightIntensity: 3.1,
    fillLightColor: '#e0f2fe',
    fillLightIntensity: 0.95,
    hemiSky: '#bae6fd',
    hemiGround: '#246b50',
    hemiIntensity: 1.05,
    rimColor: '#38bdf8',
    rimIntensity: 0.7,
    envIntensity: 1.3,
    obeliskGlow: '#00e5ff',
    cloudTop: '#ffffff',
    cloudBottom: '#fdecc4',
  },
};

const SUN_DIRECTION = new THREE.Vector3(-0.34, 0.17, -0.92).normalize();

/** Deterministic heightfield matching the main island so every real 3D model rests squarely on terrain. */
function mainIslandHeight(x: number, z: number): number {
  const dx = x - 0.1;
  const dz = z - 0.15;
  const r = Math.sqrt(dx * dx * 0.68 + dz * dz * 1.02);

  // Broad lush coastal island
  const base = Math.max(0, 1 - r / 8.5);
  let h = Math.pow(base, 1.32) * 3.15 - 0.95;

  // Crescent sandy bay carved on front-left (+z)
  const bayDist = Math.sqrt((x + 0.5) ** 2 + (z - 4.7) ** 2);
  h -= Math.exp(-(bayDist * bayDist) / 5.4) * 2.0;

  // Central-back Obelisk peak (-0.25, -2.0)
  const peakDist = Math.sqrt((x + 0.25) ** 2 + (z + 2.0) ** 2);
  h += Math.exp(-(peakDist * peakDist) / 8.2) * 2.65;

  // Broad rocky cliff ridge on right for the heroic T-Rex silhouette
  const cliffDist = Math.sqrt((x - 4.35) ** 2 * 0.85 + (z - 1.1) ** 2 * 1.0);
  h += Math.exp(-(cliffDist * cliffDist) / 4.8) * 2.25;

  // Secondary gentle coastal terrace on left for the Triceratops
  const leftDist = Math.sqrt((x + 4.45) ** 2 * 0.95 + (z - 0.7) ** 2);
  h += Math.exp(-(leftDist * leftDist) / 5.2) * 1.35;

  // Subtle organic coastal undulations
  h +=
    Math.sin(x * 0.7 + 0.35) * Math.cos(z * 0.65 - 0.25) * 0.16 +
    Math.sin(x * 1.45 - z * 1.15) * 0.05;

  // Level the exact obelisk platform
  if (peakDist < 1.45) {
    const t = Math.max(0, Math.min(1, (1.45 - peakDist) / 0.9));
    const smooth = t * t * (3 - 2 * t);
    h = h * (1 - smooth) + 3.95 * smooth;
  }

  // Gently level the T-Rex overlook ledge so feet sit flat and heroic
  if (cliffDist < 1.05) {
    const t = Math.max(0, Math.min(1, (1.05 - cliffDist) / 0.65));
    const smooth = t * t * (3 - 2 * t);
    h = h * (1 - smooth) + 2.48 * smooth;
  }

  return h;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Loads a real PBR GLTF/GLB asset, clones it cleanly, normalizes its base to y=0,
 * scales it to a target height, and enables high-quality shadow casting & HDRI reflections.
 */
function useNormalizedModel(
  url: string,
  targetHeight: number,
  options?: { doubleSide?: boolean; roughnessBoost?: number; envIntensity?: number },
): THREE.Group {
  const { scene } = useGLTF(url);

  return useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxH = Math.max(0.001, size.y);
    const s = targetHeight / maxH;

    clone.scale.setScalar(s);
    clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);

    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (options?.doubleSide) {
              mat.side = THREE.DoubleSide;
              if (mat.alphaTest === 0 && mat.map) {
                mat.alphaTest = 0.08;
              }
            }
            if (options?.envIntensity !== undefined) {
              mat.envMapIntensity = options.envIntensity;
            } else {
              mat.envMapIntensity = 1.05;
            }
            if (options?.roughnessBoost !== undefined) {
              mat.roughness = THREE.MathUtils.clamp(mat.roughness * options.roughnessBoost, 0.15, 1);
            }
            mat.needsUpdate = true;
          }
        });
      }
    });

    const pivot = new THREE.Group();
    pivot.add(clone);
    return pivot;
  }, [scene, targetHeight, options?.doubleSide, options?.roughnessBoost, options?.envIntensity]);
}

function SunsetSky({ mood }: { mood: LightingMood }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(MOODS.sunset.skyZenith) },
      uMid: { value: new THREE.Color(MOODS.sunset.skyMid) },
      uLow: { value: new THREE.Color(MOODS.sunset.skyLow) },
      uHorizon: { value: new THREE.Color(MOODS.sunset.skyHorizon) },
      uSunColor: { value: new THREE.Color(MOODS.sunset.sunColor) },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uStarOpacity: { value: MOODS.sunset.starOpacity },
      uTime: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const m = matRef.current;
    if (!m) return;
    const target = MOODS[mood];
    const k = Math.min(1, delta * 2.2);
    m.uniforms.uZenith.value.lerp(new THREE.Color(target.skyZenith), k);
    m.uniforms.uMid.value.lerp(new THREE.Color(target.skyMid), k);
    m.uniforms.uLow.value.lerp(new THREE.Color(target.skyLow), k);
    m.uniforms.uHorizon.value.lerp(new THREE.Color(target.skyHorizon), k);
    m.uniforms.uSunColor.value.lerp(new THREE.Color(target.sunColor), k);
    m.uniforms.uStarOpacity.value = THREE.MathUtils.lerp(
      m.uniforms.uStarOpacity.value,
      target.starOpacity,
      k,
    );
    m.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <mesh scale={[-1, 1, 1]}>
      <sphereGeometry args={[98, 48, 32]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uZenith;
          uniform vec3 uMid;
          uniform vec3 uLow;
          uniform vec3 uHorizon;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          uniform float uStarOpacity;
          uniform float uTime;
          varying vec3 vWorldDir;

          float hash(vec3 p) {
            p = fract(p * 0.3183099 + 0.1);
            p *= 17.0;
            return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
          }

          float hash2(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise2(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            float a = hash2(i);
            float b = hash2(i + vec2(1.0, 0.0));
            float c = hash2(i + vec2(0.0, 1.0));
            float d = hash2(i + vec2(1.0, 1.0));
            return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * noise2(p);
              p = p * 2.04 + vec2(1.7, -1.2);
              a *= 0.5;
            }
            return v;
          }

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);

            vec3 col = mix(uHorizon, uLow, smoothstep(0.0, 0.16, h));
            col = mix(col, uMid, smoothstep(0.12, 0.44, h));
            col = mix(col, uZenith, smoothstep(0.36, 0.92, h));

            if (dir.y < 0.0) {
              col = mix(uHorizon * 0.65, uZenith * 0.35, smoothstep(0.0, -0.35, dir.y));
            }

            // Atmospheric volumetric sunset clouds painted directly onto the sky dome
            if (dir.y > 0.02) {
              vec2 uv = dir.xz / (dir.y + 0.18) * 1.45;
              uv.x += uTime * 0.008;
              float c = fbm(uv + vec2(2.3, -1.1));
              float cMask = smoothstep(0.46, 0.78, c) * smoothstep(0.02, 0.15, dir.y) * (1.0 - smoothstep(0.55, 0.92, h));
              float sunSide = pow(max(dot(dir, normalize(uSunDir)), 0.0), 3.0);
              vec3 cloudLit = mix(uMid * 0.85, uSunColor * 1.05, 0.45 + sunSide * 0.5);
              vec3 cloudShade = mix(uZenith * 1.15, uLow * 0.62, 0.45);
              float edge = fbm(uv + vec2(0.15, 0.1));
              vec3 cloudCol = mix(cloudShade, cloudLit, smoothstep(0.35, 0.78, edge + sunSide * 0.4));
              col = mix(col, cloudCol, cMask * 0.68);
            }

            // Sun disk + warm atmospheric scattering halo
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            float halo = pow(sunDot, 9.0) * 0.42 + pow(sunDot, 52.0) * 0.55;
            float disk = smoothstep(0.9946, 0.9968, sunDot);
            col += uSunColor * halo * smoothstep(-0.06, 0.08, dir.y);
            col = mix(col, mix(uSunColor, vec3(1.0), 0.42), disk * smoothstep(-0.02, 0.03, dir.y));

            // Twinkling stars near zenith
            if (h > 0.2 && uStarOpacity > 0.01) {
              vec3 cell = floor(dir * 165.0);
              float rnd = hash(cell);
              if (rnd > 0.9972) {
                float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + rnd * 120.0);
                col += vec3(0.95, 0.97, 1.0) * twinkle * smoothstep(0.2, 0.58, h) * uStarOpacity * 0.9;
              }
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/** Realistic multi-octave rippled turquoise lagoon with Schlick Fresnel & organic coastal surf */
function LagoonOcean({ mood }: { mood: LightingMood }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uShallow: { value: new THREE.Color(MOODS.sunset.shallowWater) },
      uDeep: { value: new THREE.Color(MOODS.sunset.deepWater) },
      uSunColor: { value: new THREE.Color(MOODS.sunset.sunColor) },
      uHorizon: { value: new THREE.Color(MOODS.sunset.skyHorizon) },
      uSunDir: { value: SUN_DIRECTION.clone() },
    }),
    [],
  );

  useFrame((state, delta) => {
    const m = matRef.current;
    if (!m) return;
    const target = MOODS[mood];
    const k = Math.min(1, delta * 2.2);
    m.uniforms.uTime.value = state.clock.elapsedTime;
    m.uniforms.uShallow.value.lerp(new THREE.Color(target.shallowWater), k);
    m.uniforms.uDeep.value.lerp(new THREE.Color(target.deepWater), k);
    m.uniforms.uSunColor.value.lerp(new THREE.Color(target.sunColor), k);
    m.uniforms.uHorizon.value.lerp(new THREE.Color(target.skyHorizon), k);
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <circleGeometry args={[98, 128]} />
      <shaderMaterial
        ref={matRef}
        transparent
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          varying vec3 vWorldPos;
          void main() {
            vec3 pos = position;
            float w = sin(pos.x * 0.45 + uTime * 0.85) * cos(pos.y * 0.38 + uTime * 0.65) * 0.075
                    + sin(pos.x * 1.15 - pos.y * 0.85 + uTime * 1.4) * 0.032
                    + cos(pos.x * 2.1 + pos.y * 1.7 - uTime * 1.8) * 0.014;
            pos.z += w;
            vec4 world = modelMatrix * vec4(pos, 1.0);
            vWorldPos = world.xyz;
            gl_Position = projectionMatrix * viewMatrix * world;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uShallow;
          uniform vec3 uDeep;
          uniform vec3 uSunColor;
          uniform vec3 uHorizon;
          uniform vec3 uSunDir;
          varying vec3 vWorldPos;

          float hash2(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise2(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
              mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
              f.y
            );
          }

          void main() {
            vec2 p = vWorldPos.xz;
            float r = length(p * vec2(0.83, 1.0));

            // Multi-layered procedural wave normal for crisp ocean sparkle
            vec2 uv1 = p * 0.85 + vec2(uTime * 0.14, -uTime * 0.08);
            vec2 uv2 = p * 2.15 + vec2(-uTime * 0.22, uTime * 0.19);
            float n1 = noise2(uv1) - 0.5;
            float n2 = noise2(uv2) - 0.5;
            float nx = (noise2(uv1 + vec2(0.06, 0.0)) - n1) * 2.1 + (noise2(uv2 + vec2(0.06, 0.0)) - n2) * 1.1;
            float nz = (noise2(uv1 + vec2(0.0, 0.06)) - n1) * 2.1 + (noise2(uv2 + vec2(0.0, 0.06)) - n2) * 1.1;
            vec3 n = normalize(vec3(nx, 1.0, nz));

            // Shallow reef turquoise blending smoothly into deep ocean
            float lagoon = 1.0 - smoothstep(5.4, 19.5, r);
            vec3 base = mix(uDeep, uShallow, lagoon * 0.88);

            // Schlick Fresnel sky & sunset mirror
            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float NoV = max(dot(viewDir, n), 0.0);
            float fresnel = 0.04 + 0.96 * pow(1.0 - NoV, 4.0);
            vec3 refl = mix(uHorizon * 0.9, uSunColor, 0.32);
            base = mix(base, refl, fresnel * 0.55);

            // Sharp glittering sun path across wave crests
            vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
            float specTight = pow(max(dot(n, halfVec), 0.0), 180.0);
            float specBroad = pow(max(dot(n, halfVec), 0.0), 22.0) * 0.26;
            base += uSunColor * (specTight * 1.9 + specBroad);

            // Organic lacy shore foam broken up with fbm noise
            float foamNoise = noise2(p * 1.9 + vec2(uTime * 0.22, -uTime * 0.15));
            float foamDetail = noise2(p * 4.8 - vec2(uTime * 0.12, uTime * 0.26));
            float rWarped = r + (foamNoise - 0.5) * 1.2;
            float band = smoothstep(7.9, 6.2, rWarped) * smoothstep(5.1, 6.3, rWarped);
            float lace = smoothstep(0.42, 0.78, sin(rWarped * 3.1 - uTime * 1.55) * 0.5 + 0.5 + (foamDetail - 0.5) * 0.65);
            float foam = band * lace * 0.68;
            base = mix(base, vec3(0.92, 0.98, 1.0), foam);

            // Soft horizon atmospheric fade
            float distFade = smoothstep(28.0, 92.0, length(p));
            base = mix(base, mix(uDeep, uHorizon, 0.36), distFade * 0.75);

            gl_FragColor = vec4(base, 0.95);
          }
        `}
      />
    </mesh>
  );
}

/** Main island terrain wrapped in real Poly Haven PBR sand diffuse/normal/roughness maps + biome tinting */
function MainIsland() {
  const [sandDiff, sandNor, sandRough] = useTexture([
    MODEL_URLS.sandDiff,
    MODEL_URLS.sandNor,
    MODEL_URLS.sandRough,
  ]);

  useMemo(() => {
    [sandDiff, sandNor, sandRough].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(9, 9);
      tex.anisotropy = 4;
    });
    sandDiff.colorSpace = THREE.SRGBColorSpace;
  }, [sandDiff, sandNor, sandRough]);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(20, 20, 112, 112);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const wetSand = new THREE.Color('#ad8d68');
    const beachSand = new THREE.Color('#f5e4c3');
    const coastalGrass = new THREE.Color('#4f8f4b');
    const deepJungle = new THREE.Color('#275b37');
    const basalt = new THREE.Color('#4a4954');
    const warmCliff = new THREE.Color('#755c54');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, mainIslandHeight(x, z));
    }

    geo.computeVertexNormals();
    const norm = geo.attributes.normal as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);
      const ny = norm.getY(i);

      if (y < 0.14) {
        tmp.copy(wetSand);
      } else if (y < 0.72) {
        tmp.copy(wetSand).lerp(beachSand, (y - 0.14) / 0.58);
      } else if (y < 1.38) {
        const t = (y - 0.72) / 0.66;
        tmp.copy(beachSand).lerp(coastalGrass, t * t);
      } else if (y < 2.95) {
        tmp.copy(coastalGrass).lerp(deepJungle, ((y - 1.38) / 1.57) * 0.85);
      } else {
        tmp.copy(deepJungle).lerp(basalt, Math.min(1, (y - 2.95) / 1.15) * 0.85);
      }

      const slope = 1 - ny;
      if (slope > 0.19 && y > 0.45) {
        const rockMix = Math.min(1, (slope - 0.19) / 0.3);
        tmp.lerp(x > 1.8 ? warmCliff : basalt, rockMix * 0.9);
      }

      // Natural rocky outcrop toning beneath the T-Rex
      const cliffDist = Math.sqrt((x - 4.35) ** 2 + (z - 1.1) ** 2);
      if (cliffDist < 1.9 && y > 1.7) {
        tmp.lerp(warmCliff, Math.min(0.65, (1.9 - cliffDist) * 0.4));
      }

      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        vertexColors
        map={sandDiff}
        normalMap={sandNor}
        normalScale={new THREE.Vector2(1.15, 1.15)}
        roughnessMap={sandRough}
        roughness={0.92}
        metalness={0.04}
        envMapIntensity={0.85}
      />
    </mesh>
  );
}

/** Distant smoothly sculpted atmospheric archipelago ridges for realistic horizon scale */
function DistantIslets() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(24, 16, 40, 28);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nx = x / 11.5;
      const nz = z / 7.2;
      const r = Math.sqrt(nx * nx + nz * nz);
      const dome = Math.max(0, 1 - r);
      const ridge =
        Math.sin(x * 0.48 + 0.5) * 0.35 +
        Math.cos(z * 0.62 - 0.3) * 0.25 +
        Math.sin(x * 1.1 - z * 0.9) * 0.14;
      const h = Math.pow(dome, 1.55) * (3.9 + ridge) - 0.35;
      pos.setY(i, h);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const islets = useMemo(
    () => [
      { pos: [-26, -0.05, -26] as [number, number, number], scale: [1.15, 1.05, 1.0] as [number, number, number], rot: 0.42 },
      { pos: [27, -0.05, -31] as [number, number, number], scale: [1.35, 1.22, 1.08] as [number, number, number], rot: -0.32 },
      { pos: [-35, -0.05, -8] as [number, number, number], scale: [0.82, 0.72, 0.8] as [number, number, number], rot: 1.05 },
    ],
    [],
  );

  return (
    <group>
      {islets.map((isl, idx) => (
        <mesh key={idx} geometry={geo} position={isl.pos} rotation={[0, isl.rot, 0]} scale={isl.scale}>
          <meshStandardMaterial color="#34304d" roughness={0.96} metalness={0.02} envMapIntensity={0.35} />
        </mesh>
      ))}
    </group>
  );
}

/** Brushed obsidian & plasma-core ARK Obelisk reflecting the real sunset HDRI */
function Obelisk({ mood }: { mood: LightingMood }) {
  const crystalRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const beamMatRef = useRef<THREE.ShaderMaterial>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const obPos = useMemo<[number, number, number]>(() => [-0.25, 3.85, -2.0], []);

  const beamUniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(MOODS.sunset.obeliskGlow) },
      uTime: { value: 0 },
    }),
    [],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const glowColor = new THREE.Color(MOODS[mood].obeliskGlow);
    if (crystalRef.current) {
      crystalRef.current.rotation.y = t * 0.55;
      crystalRef.current.position.y = 4.65 + Math.sin(t * 1.4) * 0.14;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.42;
      ring1Ref.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.5) * 0.08;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 0.58;
      ring2Ref.current.rotation.z = Math.PI / 3.2;
    }
    if (beamMatRef.current) {
      beamMatRef.current.uniforms.uTime.value = t;
      beamMatRef.current.uniforms.uColor.value.lerp(glowColor, Math.min(1, delta * 3));
    }
    if (coreMatRef.current) {
      coreMatRef.current.emissive.lerp(glowColor, Math.min(1, delta * 3));
      coreMatRef.current.emissiveIntensity = 2.6 + Math.sin(t * 2.8) * 0.5;
    }
    if (lightRef.current) {
      lightRef.current.color.lerp(glowColor, Math.min(1, delta * 3));
      lightRef.current.intensity = 6.5 + Math.sin(t * 2.6) * 1.4;
    }
  });

  return (
    <group position={obPos} scale={0.78}>
      <mesh position={[0, 0.16, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.45, 1.9, 0.44, 8]} />
        <meshStandardMaterial color="#1f2a3e" roughness={0.28} metalness={0.86} envMapIntensity={1.6} />
      </mesh>
      <mesh position={[0, 0.44, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.05, 1.32, 0.24, 8]} />
        <meshStandardMaterial color="#2a3954" roughness={0.22} metalness={0.92} envMapIntensity={1.8} />
      </mesh>
      <mesh position={[0, 0.57, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.06, 36]} />
        <meshBasicMaterial color="#00f0ff" transparent opacity={0.88} side={THREE.DoubleSide} />
      </mesh>

      {[0, 1, 2, 3].map((i) => {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        return (
          <group key={i} rotation={[0, angle, 0]}>
            <mesh position={[0.72, 2.35, 0]} rotation={[0, 0, 0.14]} castShadow>
              <boxGeometry args={[0.26, 3.85, 0.46]} />
              <meshStandardMaterial color="#263652" roughness={0.2} metalness={0.92} envMapIntensity={1.9} />
            </mesh>
            <mesh position={[0.56, 2.4, 0]} rotation={[0, 0, 0.14]}>
              <boxGeometry args={[0.045, 3.3, 0.1]} />
              <meshStandardMaterial color="#67e8f9" emissive="#00e5ff" emissiveIntensity={2.0} />
            </mesh>
            <mesh position={[0.4, 5.4, 0]} rotation={[0, 0, 0.085]} castShadow>
              <boxGeometry args={[0.18, 3.6, 0.3]} />
              <meshStandardMaterial color="#2c3e5e" roughness={0.18} metalness={0.94} envMapIntensity={2.0} />
            </mesh>
          </group>
        );
      })}

      <group ref={crystalRef} position={[0, 4.65, 0]}>
        <mesh scale={[0.58, 1.48, 0.58]}>
          <octahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color="#e0ffff"
            emissive="#00f0ff"
            emissiveIntensity={2.8}
            roughness={0.05}
            metalness={0.2}
          />
        </mesh>
        <mesh scale={[0.8, 1.74, 0.8]}>
          <octahedronGeometry args={[0.68, 0]} />
          <meshBasicMaterial color="#67e8f9" wireframe transparent opacity={0.42} />
        </mesh>
      </group>

      <mesh position={[0, 7.6, 0]}>
        <coneGeometry args={[0.38, 2.2, 4]} />
        <meshStandardMaterial color="#24334f" roughness={0.18} metalness={0.94} envMapIntensity={2.0} />
      </mesh>
      <mesh position={[0, 8.95, 0]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#e0faff" emissive="#00f0ff" emissiveIntensity={3.2} />
      </mesh>

      <mesh ref={ring1Ref} position={[0, 4.65, 0]}>
        <torusGeometry args={[1.38, 0.025, 8, 64]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0.7} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 4.65, 0]}>
        <torusGeometry args={[1.68, 0.018, 8, 64]} />
        <meshBasicMaterial color="#ff9e6b" transparent opacity={0.48} />
      </mesh>

      <mesh position={[0, 12.2, 0]}>
        <cylinderGeometry args={[0.16, 0.42, 22, 16, 1, true]} />
        <shaderMaterial
          ref={beamMatRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          uniforms={beamUniforms}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            uniform vec3 uColor;
            uniform float uTime;
            varying vec2 vUv;
            void main() {
              float pulse = 0.78 + 0.22 * sin(vUv.y * 18.0 - uTime * 3.2);
              float fade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));
              gl_FragColor = vec4(uColor, fade * pulse * 0.44);
            }
          `}
        />
      </mesh>

      <pointLight ref={lightRef} position={[0, 4.6, 0.4]} color="#00f0ff" intensity={7} distance={16} decay={2} />
    </group>
  );
}

/** Real CC0 PBR Palm Tree Grove (curved + coconut varieties) with gentle tropical breeze sway */
function RealPalmGrove() {
  const { scene: curvedScene } = useGLTF(MODEL_URLS.palmCurved);
  const { scene: coconutScene } = useGLTF(MODEL_URLS.palmCoconut);

  const placements = useMemo(() => {
    const spots: Array<{
      x: number;
      z: number;
      h: number;
      rot: number;
      kind: 'curved' | 'coconut';
      phase: number;
    }> = [
      // Left coastal cluster — framed to reveal Triceratops horns clearly
      { x: -3.25, z: 1.95, h: 4.15, rot: 0.45, kind: 'curved', phase: 0.0 },
      { x: -4.45, z: -1.25, h: 4.85, rot: 1.9, kind: 'coconut', phase: 1.2 },
      { x: -2.4, z: -2.75, h: 4.0, rot: 2.8, kind: 'curved', phase: 2.3 },
      { x: -5.65, z: 1.35, h: 3.7, rot: 0.15, kind: 'curved', phase: 3.1 },
      // Right ridge framing behind (leaving T-Rex crystal clear!)
      { x: 2.2, z: -2.4, h: 4.6, rot: -1.4, kind: 'coconut', phase: 1.9 },
      { x: 5.95, z: 0.45, h: 4.2, rot: -2.5, kind: 'curved', phase: 4.0 },
      { x: 2.45, z: 3.45, h: 3.35, rot: -0.7, kind: 'curved', phase: 0.7 },
      // Subtle low cove palm
      { x: -1.15, z: 2.95, h: 2.7, rot: 1.1, kind: 'coconut', phase: 4.9 },
    ];
    return spots.map((s) => ({
      ...s,
      pos: [s.x, mainIslandHeight(s.x, s.z) - 0.14, s.z] as [number, number, number],
    }));
  }, []);

  const trees = useMemo(() => {
    return placements.map((p) => {
      const src = p.kind === 'curved' ? curvedScene : coconutScene;
      const clone = src.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const scale = p.h / Math.max(0.001, size.y);
      clone.scale.setScalar(scale);
      clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material instanceof THREE.MeshStandardMaterial) {
            child.material.side = THREE.DoubleSide;
            child.material.envMapIntensity = 0.95;
          }
        }
      });
      return { ...p, obj: clone };
    });
  }, [curvedScene, coconutScene, placements]);

  return (
    <group>
      {trees.map((tree, idx) => (
        <SwayingInstance key={idx} obj={tree.obj} position={tree.pos} rotationY={tree.rot} phase={tree.phase} />
      ))}
    </group>
  );
}

function SwayingInstance({
  obj,
  position,
  rotationY,
  phase,
}: {
  obj: THREE.Object3D;
  position: [number, number, number];
  rotationY: number;
  phase: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.rotation.z = Math.sin(t * 0.95) * 0.025;
    ref.current.rotation.x = Math.cos(t * 0.72) * 0.018;
  });
  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      <primitive object={obj} />
    </group>
  );
}

/** Real Poly Haven photogrammetry coastal boulders (CC0) */
function RealBoulders() {
  const { scene } = useGLTF(MODEL_URLS.rock);
  const rocks = useMemo(() => {
    const spots: Array<[number, number, number, number]> = [
      [3.15, 2.35, 0.85, 0.5],
      [4.75, 1.35, 1.1, 1.4],
      [3.65, -0.5, 0.82, 2.1],
      [-2.95, 2.85, 0.78, 0.8],
      [-5.1, -0.95, 1.05, 1.7],
      [1.35, 2.65, 0.62, 0.2],
      [-0.75, 0.85, 0.68, 2.6],
      [1.6, -2.15, 0.95, 1.1],
    ];
    return spots.map(([x, z, h, rot]) => {
      const clone = scene.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const s = h / Math.max(0.001, size.y);
      clone.scale.setScalar(s);
      clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      return {
        obj: clone,
        pos: [x, mainIslandHeight(x, z) - 0.3 * h, z] as [number, number, number],
        rot,
      };
    });
  }, [scene]);

  return (
    <group>
      {rocks.map((r, i) => (
        <group key={i} position={r.pos} rotation={[0, r.rot, 0]}>
          <primitive object={r.obj} />
        </group>
      ))}
    </group>
  );
}

/** Real Poly Haven photogrammetry tropical ferns (CC0) */
function RealFerns() {
  const { scene } = useGLTF(MODEL_URLS.fern);
  const ferns = useMemo(() => {
    const spots: Array<[number, number, number, number]> = [
      [-2.75, 1.1, 0.78, 0.3],
      [-3.7, 0.9, 0.85, 1.7],
      [-3.9, -0.5, 0.72, 2.8],
      [-1.95, 1.85, 0.62, 0.9],
      [2.6, 1.8, 0.8, 2.2],
      [3.35, 0.5, 0.7, 1.1],
      [1.95, -1.75, 0.76, 3.0],
      [-2.05, -2.0, 0.7, 0.5],
      [4.75, 2.05, 0.68, 2.4],
      [-4.65, 1.5, 0.65, 1.4],
    ];
    return spots.map(([x, z, h, rot]) => {
      const clone = scene.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const s = h / Math.max(0.001, size.y);
      clone.scale.setScalar(s);
      clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material instanceof THREE.MeshStandardMaterial) {
            child.material.side = THREE.DoubleSide;
          }
        }
      });
      return {
        obj: clone,
        pos: [x, mainIslandHeight(x, z) - 0.08, z] as [number, number, number],
        rot,
      };
    });
  }, [scene]);

  return (
    <group>
      {ferns.map((f, i) => (
        <group key={i} position={f.pos} rotation={[0, f.rot, 0]}>
          <primitive object={f.obj} />
        </group>
      ))}
    </group>
  );
}

/** Real CC0 PBR T-Rex perched majestically on the sunlit right cliff ridge */
function RealTRex() {
  const model = useNormalizedModel(MODEL_URLS.trex, 2.55, { envIntensity: 0.62, roughnessBoost: 1.08 });
  const ref = useRef<THREE.Group>(null);
  const pos = useMemo<[number, number, number]>(() => {
    const x = 4.35;
    const z = 1.1;
    return [x, mainIslandHeight(x, z) - 0.08, z];
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    // Subtle organic breathing + watchful sway
    ref.current.rotation.y = -1.78 + Math.sin(t * 0.45) * 0.09;
    ref.current.scale.set(1 + Math.sin(t * 1.8) * 0.008, 1 + Math.sin(t * 1.8) * 0.012, 1);
  });

  return (
    <group ref={ref} position={pos} rotation={[0, -1.78, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Real CC0 museum-grade PBR Triceratops grazing by the left coastal palms & ferns */
function RealTriceratops() {
  const model = useNormalizedModel(MODEL_URLS.triceratops, 1.56, { envIntensity: 0.68, roughnessBoost: 1.05 });
  const ref = useRef<THREE.Group>(null);
  const pos = useMemo<[number, number, number]>(() => {
    const x = -4.1;
    const z = 1.25;
    return [x, mainIslandHeight(x, z) - 0.08, z];
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = 1.02 + Math.sin(t * 0.35 + 1.2) * 0.08;
    ref.current.scale.setScalar(1 + Math.sin(t * 1.5) * 0.008);
  });

  return (
    <group ref={ref} position={pos} rotation={[0, 1.02, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Real CC0 PBR Brachiosaurus silhouetted gracefully behind the tropical treeline */
function RealBrachiosaurus() {
  const model = useNormalizedModel(MODEL_URLS.brachiosaurus, 3.25, { envIntensity: 0.62, roughnessBoost: 1.08 });
  const ref = useRef<THREE.Group>(null);
  const pos = useMemo<[number, number, number]>(() => {
    const x = -1.9;
    const z = -1.75;
    return [x, mainIslandHeight(x, z) - 0.14, z];
  }, []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = 0.65 + Math.sin(t * 0.28) * 0.07;
  });

  return (
    <group ref={ref} position={pos} rotation={[0, 0.65, 0]}>
      <primitive object={model} />
    </group>
  );
}

/** Real CC0 PBR Pterodactyls gliding gracefully around the Obelisk & sunset sun */
function RealPterodactylFlock() {
  const { scene } = useGLTF(MODEL_URLS.pterodactyl);
  const configs = useMemo(
    () => [
      { radius: 8.2, height: 8.8, speed: 0.3, phase: 0.3, heightScale: 1.05 },
      { radius: 10.6, height: 10.2, speed: -0.22, phase: 2.1, heightScale: 0.85 },
      { radius: 6.8, height: 7.4, speed: 0.36, phase: 4.1, heightScale: 0.78 },
      { radius: 12.2, height: 9.5, speed: 0.19, phase: 5.2, heightScale: 0.92 },
    ],
    [],
  );

  const models = useMemo(() => {
    return configs.map((c) => {
      const clone = scene.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const s = c.heightScale / Math.max(0.001, size.y);
      clone.scale.setScalar(s);
      clone.position.set(-center.x * s, -center.y * s, -center.z * s);
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = false;
        }
      });
      return { ...c, obj: clone };
    });
  }, [scene, configs]);

  return (
    <group>
      {models.map((m, i) => (
        <GlidingPtero key={i} {...m} />
      ))}
    </group>
  );
}

function GlidingPtero({
  obj,
  radius,
  height,
  speed,
  phase,
}: {
  obj: THREE.Object3D;
  radius: number;
  height: number;
  speed: number;
  phase: number;
}) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime * speed + phase;
    const x = Math.cos(t) * radius;
    const z = Math.sin(t) * radius * 0.75 - 1.4;
    const y = height + Math.sin(t * 2.0) * 0.52;
    ref.current.position.set(x, y, z);

    const nx = Math.cos(t + Math.sign(speed) * 0.08) * radius;
    const nz = Math.sin(t + Math.sign(speed) * 0.08) * radius * 0.75 - 1.4;
    ref.current.lookAt(nx, y, nz);
    // Natural soaring bank + subtle gentle wing-flap roll/bounce
    ref.current.rotation.z += Math.sin(t) * 0.16;
    const flapScale = 1 + Math.sin(state.clock.elapsedTime * 3.4 + phase * 2.0) * 0.12;
    ref.current.scale.set(1, flapScale, 1);
  });

  return (
    <group ref={ref}>
      <primitive object={obj} />
    </group>
  );
}

/** Real CC0 PBR stone-ringed campfire on the sandy cove with flickering real light */
function RealCampfire() {
  const model = useNormalizedModel(MODEL_URLS.campfire, 0.72, { envIntensity: 0.9 });
  const lightRef = useRef<THREE.PointLight>(null);

  const pos = useMemo<[number, number, number]>(() => {
    const x = -1.65;
    const z = 2.85;
    return [x, Math.max(0.22, mainIslandHeight(x, z)) - 0.14, z];
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (lightRef.current) {
      lightRef.current.intensity = 4.2 + Math.sin(t * 11) * 0.7 + Math.cos(t * 17) * 0.45;
    }
  });

  return (
    <group position={pos}>
      <primitive object={model} />
      <pointLight ref={lightRef} position={[0, 0.65, 0]} color="#ff8e42" intensity={4.2} distance={8} decay={2} />
    </group>
  );
}

/** Soft radial bokeh sunset particles drifting across the island & lagoon */
function AmbientParticles({ mood }: { mood: LightingMood }) {
  const pointsRef = useRef<THREE.Points>(null);

  const glowTexture = useMemo(() => {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.28, 'rgba(255,244,214,0.8)');
      grad.addColorStop(0.65, 'rgba(255,214,153,0.16)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const positions = useMemo(() => {
    const rand = seededRandom(42077);
    const count = 82;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 1.6 + rand() * 11;
      const theta = rand() * Math.PI * 2;
      arr[i * 3] = Math.cos(theta) * r;
      arr[i * 3 + 1] = 1.2 + rand() * 10.2;
      arr[i * 3 + 2] = Math.sin(theta) * r - 0.8;
    }
    return arr;
  }, []);

  useEffect(() => () => glowTexture.dispose(), [glowTexture]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    pointsRef.current.rotation.y += delta * 0.035;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.25;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.38}
        map={glowTexture}
        alphaMap={glowTexture}
        color={mood === 'dusk' ? '#67e8f9' : '#ffe2a8'}
        transparent
        opacity={0.62}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/** Triggers ready fade-in as soon as Suspense-loaded PBR models actually mount */
function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => onReady());
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

function IslandWorld({
  mood,
  reducedMotion,
  controlsEnabled,
  onReady,
}: {
  mood: LightingMood;
  reducedMotion: boolean;
  controlsEnabled: boolean;
  onReady: () => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const { scene, camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (camera instanceof THREE.PerspectiveCamera) {
      if (aspect < 0.65) {
        camera.fov = 54;
        camera.position.set(0.0, 7.6, 27.6);
      } else if (aspect < 1.05) {
        camera.fov = 48;
        camera.position.set(-0.6, 6.8, 24.8);
      } else {
        camera.fov = 42;
        camera.position.set(-3.4, 6.2, 23.0);
      }
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      if (aspect < 0.65) {
        controlsRef.current.target.set(0.0, 3.3, -0.8);
      } else if (aspect < 1.05) {
        controlsRef.current.target.set(-0.3, 3.6, -0.8);
      } else {
        controlsRef.current.target.set(-2.3, 3.65, -0.6);
      }
      controlsRef.current.update();
    }
  }, [size.width, size.height, camera]);

  useEffect(() => {
    scene.fog = new THREE.Fog(MOODS.sunset.fogColor, MOODS.sunset.fogNear, MOODS.sunset.fogFar);
    fogRef.current = scene.fog as THREE.Fog;
  }, [scene]);

  useFrame((_, delta) => {
    const target = MOODS[mood];
    const k = Math.min(1, delta * 2.2);

    if (fogRef.current) {
      fogRef.current.color.lerp(new THREE.Color(target.fogColor), k);
      fogRef.current.near = THREE.MathUtils.lerp(fogRef.current.near, target.fogNear, k);
      fogRef.current.far = THREE.MathUtils.lerp(fogRef.current.far, target.fogFar, k);
    }
    if (sunLightRef.current) {
      sunLightRef.current.color.lerp(new THREE.Color(target.sunLightColor), k);
      sunLightRef.current.intensity = THREE.MathUtils.lerp(
        sunLightRef.current.intensity,
        target.sunLightIntensity,
        k,
      );
    }
    if (fillLightRef.current) {
      fillLightRef.current.color.lerp(new THREE.Color(target.fillLightColor), k);
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        target.fillLightIntensity,
        k,
      );
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerp(new THREE.Color(target.hemiSky), k);
      hemiRef.current.groundColor.lerp(new THREE.Color(target.hemiGround), k);
      hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, target.hemiIntensity, k);
    }
    if (rimRef.current) {
      rimRef.current.color.lerp(new THREE.Color(target.rimColor), k);
      rimRef.current.intensity = THREE.MathUtils.lerp(rimRef.current.intensity, target.rimIntensity, k);
    }
  });

  return (
    <>
      <SunsetSky mood={mood} />

      <hemisphereLight
        ref={hemiRef}
        color={MOODS.sunset.hemiSky}
        groundColor={MOODS.sunset.hemiGround}
        intensity={MOODS.sunset.hemiIntensity}
      />
      <directionalLight
        ref={sunLightRef}
        position={[-16, 13, -24]}
        color={MOODS.sunset.sunLightColor}
        intensity={MOODS.sunset.sunLightIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
      />
      <directionalLight
        ref={fillLightRef}
        position={[-10, 9, 18]}
        color={MOODS.sunset.fillLightColor}
        intensity={MOODS.sunset.fillLightIntensity}
      />
      <directionalLight
        ref={rimRef}
        position={[14, 12, 16]}
        color={MOODS.sunset.rimColor}
        intensity={MOODS.sunset.rimIntensity}
      />

      <LagoonOcean mood={mood} />
      <DistantIslets />
      <Obelisk mood={mood} />
      <AmbientParticles mood={mood} />

      {/* Real CC0 HDRI + PBR Textured Island, Dinosaurs, Palms, Rocks, Ferns & Campfire */}
      <Suspense fallback={null}>
        <Environment files={MODEL_URLS.hdr} environmentIntensity={MOODS[mood].envIntensity} />
        <MainIsland />
        <RealPalmGrove />
        <RealBoulders />
        <RealFerns />
        <RealTRex />
        <RealTriceratops />
        <RealBrachiosaurus />
        <RealPterodactylFlock />
        <RealCampfire />
        <ReadySignal onReady={onReady} />
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        enabled={controlsEnabled}
        target={[-2.3, 3.65, -0.6]}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.05}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.28}
        minPolarAngle={Math.PI * 0.24}
        maxPolarAngle={Math.PI * 0.465}
        rotateSpeed={0.55}
      />
    </>
  );
}

export function IslandScene({
  mood,
  fallbackSrc,
  interactiveTouch = false,
  isTouchDevice = false,
}: IslandSceneProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglReady, setWebglReady] = useState<boolean>(() => detectWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    setWebglReady(detectWebGL());
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    return undefined;
  }, []);

  if (!webglReady || contextLost) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#050712]">
        <img
          src={fallbackSrc}
          alt="Caribbean's Server Islands"
          className="h-full w-full object-cover object-center opacity-85"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050712] via-[#050712]/25 to-[#050712]/50" />
      </div>
    );
  }

  const controlsEnabled = !isTouchDevice || interactiveTouch;

  return (
    <SceneErrorBoundary fallbackSrc={fallbackSrc} alt="Caribbean's Server Islands">
      <div className="relative h-full w-full overflow-hidden bg-[#050712]">
        {/* Key-art backdrop stays visible until ALL real 3D GLB models & HDRI finish loading */}
        <img
          src={fallbackSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000 ${
            sceneReady ? 'opacity-0' : 'opacity-78'
          }`}
        />
        <div
          className={`relative h-full w-full transition-opacity duration-1000 ${
            sceneReady ? 'opacity-100' : 'opacity-0'
          } ${
            controlsEnabled
              ? 'cursor-grab touch-none active:cursor-grabbing'
              : 'pointer-events-none touch-pan-y'
          }`}
        >
          <Canvas
            shadows={{ type: THREE.PCFShadowMap }}
            dpr={isTouchDevice ? [1, 1.5] : [1, 1.75]}
            camera={{ position: [-3.4, 6.2, 23.0], fov: 42, near: 0.1, far: 170 }}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
              powerPreference: 'default',
            }}
            style={{ touchAction: controlsEnabled ? 'none' : 'pan-y' }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
            }}
          >
            <IslandWorld
              mood={mood}
              reducedMotion={reducedMotion}
              controlsEnabled={controlsEnabled}
              onReady={() => setSceneReady(true)}
            />
          </Canvas>
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
