import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { LightingMood } from '../content';

const BASE = import.meta.env.BASE_URL;

export const MODEL_URLS = {
  trex: `${BASE}models/trex.glb`,
  triceratops: `${BASE}models/triceratops.glb`,
  pterodactyl: `${BASE}models/pterodactyl.glb`,
  brachiosaurus: `${BASE}models/brachiosaurus.glb`,
  palmCurved: `${BASE}models/palm-curved.glb`,
  palmCoconut: `${BASE}models/palm-coconut.glb`,
  campfire: `${BASE}models/campfire.glb`,
  rock: `${BASE}models/rock_07/rock_07_1k.gltf`,
  fern: `${BASE}models/fern_02/fern_02_1k.gltf`,
  sandDiff: `${BASE}textures/sand_diff.jpg`,
  sandNor: `${BASE}textures/sand_nor.jpg`,
  sandRough: `${BASE}textures/sand_rough.jpg`,
} as const;

let didPreload = false;

/** Preload only the lightweight terrain textures up front so the island renders fast. */
export function preloadIslandAssets(): void {
  if (didPreload) return;
  didPreload = true;
  // Let Suspense stream heavier GLBs progressively instead of saturating initial bandwidth.
  useGLTF.preload(MODEL_URLS.trex);
  useGLTF.preload(MODEL_URLS.pterodactyl);
}

export function detectWebGL(): boolean {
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

export interface MoodPalette {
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

export const MOODS: Record<LightingMood, MoodPalette> = {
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
    envIntensity: 0.72,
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
    envIntensity: 1.25,
    obeliskGlow: '#00e5ff',
    cloudTop: '#ffffff',
    cloudBottom: '#fdecc4',
  },
};

export interface MoodColors {
  skyZenith: THREE.Color;
  skyMid: THREE.Color;
  skyLow: THREE.Color;
  skyHorizon: THREE.Color;
  sunColor: THREE.Color;
  fogColor: THREE.Color;
  shallowWater: THREE.Color;
  deepWater: THREE.Color;
  sunLightColor: THREE.Color;
  fillLightColor: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  rimColor: THREE.Color;
  obeliskGlow: THREE.Color;
}

/** Precomputed THREE.Color instances per mood to avoid per-frame allocations inside useFrame. */
export const MOOD_COLORS: Record<LightingMood, MoodColors> = (
  Object.keys(MOODS) as LightingMood[]
).reduce(
  (acc, key) => {
    const p = MOODS[key];
    acc[key] = {
      skyZenith: new THREE.Color(p.skyZenith),
      skyMid: new THREE.Color(p.skyMid),
      skyLow: new THREE.Color(p.skyLow),
      skyHorizon: new THREE.Color(p.skyHorizon),
      sunColor: new THREE.Color(p.sunColor),
      fogColor: new THREE.Color(p.fogColor),
      shallowWater: new THREE.Color(p.shallowWater),
      deepWater: new THREE.Color(p.deepWater),
      sunLightColor: new THREE.Color(p.sunLightColor),
      fillLightColor: new THREE.Color(p.fillLightColor),
      hemiSky: new THREE.Color(p.hemiSky),
      hemiGround: new THREE.Color(p.hemiGround),
      rimColor: new THREE.Color(p.rimColor),
      obeliskGlow: new THREE.Color(p.obeliskGlow),
    };
    return acc;
  },
  {} as Record<LightingMood, MoodColors>,
);

export const SUN_DIRECTION = new THREE.Vector3(-0.34, 0.17, -0.92).normalize();

/** Deterministic heightfield matching the main island so every real 3D model rests squarely on terrain. */
export function mainIslandHeight(x: number, z: number): number {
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

export function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Clones materials once per unique original material inside a cache map so repeated
 * instances share the same GPU material while never mutating the global useGLTF cache.
 */
export function remapClonedMaterials(
  root: THREE.Object3D,
  cache: Map<THREE.Material, THREE.Material>,
  configure?: (mat: THREE.MeshStandardMaterial) => void,
): void {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = true;

    const getOrClone = (orig: THREE.Material): THREE.Material => {
      const existing = cache.get(orig);
      if (existing) return existing;
      const cloned = orig.clone();
      if (cloned instanceof THREE.MeshStandardMaterial && configure) {
        configure(cloned);
        cloned.needsUpdate = true;
      }
      cache.set(orig, cloned);
      return cloned;
    };

    child.material = Array.isArray(child.material)
      ? child.material.map(getOrClone)
      : getOrClone(child.material);
  });
}

/**
 * Loads a real PBR GLTF/GLB asset, clones it cleanly, normalizes its base to y=0,
 * scales it to a target height, and enables shadow casting & HDRI reflections.
 */
export function useNormalizedModel(
  url: string,
  targetHeight: number,
  options?: { doubleSide?: boolean; roughnessBoost?: number; envIntensity?: number },
): THREE.Group {
  const { scene } = useGLTF(url);
  const doubleSide = options?.doubleSide;
  const roughnessBoost = options?.roughnessBoost;
  const envIntensity = options?.envIntensity;

  const { pivot, clonedMaterials } = useMemo(() => {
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

    const cache = new Map<THREE.Material, THREE.Material>();
    remapClonedMaterials(clone, cache, (mat) => {
      if (doubleSide) {
        mat.side = THREE.DoubleSide;
        if (mat.alphaTest === 0 && mat.map) {
          mat.alphaTest = 0.08;
        }
      }
      mat.envMapIntensity = envIntensity ?? 1.05;
      if (roughnessBoost !== undefined) {
        mat.roughness = THREE.MathUtils.clamp(mat.roughness * roughnessBoost, 0.15, 1);
      }
    });

    const group = new THREE.Group();
    group.add(clone);
    return { pivot: group, clonedMaterials: Array.from(cache.values()) };
  }, [scene, targetHeight, doubleSide, roughnessBoost, envIntensity]);

  useEffect(() => {
    return () => {
      clonedMaterials.forEach((mat) => mat.dispose());
    };
  }, [clonedMaterials]);

  return pivot;
}
