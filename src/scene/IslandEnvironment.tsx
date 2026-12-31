import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { LightingMood } from '../content';
import {
  MODEL_URLS,
  MOODS,
  MOOD_COLORS,
  SUN_DIRECTION,
  mainIslandHeight,
  seededRandom,
} from './config';
import {
  applyTerrainRealismShader,
  createGlowSpriteTexture,
  createIslandHeightTexture,
} from './materials';
import {
  OCEAN_FRAGMENT_SHADER,
  OCEAN_VERTEX_SHADER,
  SKY_FRAGMENT_SHADER,
  SKY_VERTEX_SHADER,
} from './shaders';

export function SunsetSky({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uZenith: { value: MOOD_COLORS[mood].skyZenith.clone() },
      uMid: { value: MOOD_COLORS[mood].skyMid.clone() },
      uLow: { value: MOOD_COLORS[mood].skyLow.clone() },
      uHorizon: { value: MOOD_COLORS[mood].skyHorizon.clone() },
      uSunColor: { value: MOOD_COLORS[mood].sunColor.clone() },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uStarOpacity: { value: MOODS[mood].starOpacity },
      uTime: { value: 0 },
    }),
    // Initialize once from the starting mood; subsequent transitions lerp in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((state, delta) => {
    const m = matRef.current;
    if (!m) return;
    const target = MOODS[mood];
    const targetColors = MOOD_COLORS[mood];
    const k = Math.min(1, delta * 2.2);
    m.uniforms.uZenith.value.lerp(targetColors.skyZenith, k);
    m.uniforms.uMid.value.lerp(targetColors.skyMid, k);
    m.uniforms.uLow.value.lerp(targetColors.skyLow, k);
    m.uniforms.uHorizon.value.lerp(targetColors.skyHorizon, k);
    m.uniforms.uSunColor.value.lerp(targetColors.sunColor, k);
    m.uniforms.uStarOpacity.value = THREE.MathUtils.lerp(
      m.uniforms.uStarOpacity.value,
      target.starOpacity,
      k,
    );
    if (!reducedMotion) {
      m.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[98, 32, 20]} />
      <shaderMaterial
        ref={matRef}
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={SKY_VERTEX_SHADER}
        fragmentShader={SKY_FRAGMENT_SHADER}
      />
    </mesh>
  );
}

/** Realistic multi-directional Gerstner lagoon using the exact baked island heightmap */
export function LagoonOcean({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);
  const heightMap = useMemo(() => createIslandHeightTexture(128), []);

  useEffect(() => () => heightMap.dispose(), [heightMap]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uShallow: { value: MOOD_COLORS[mood].shallowWater.clone() },
      uDeep: { value: MOOD_COLORS[mood].deepWater.clone() },
      uSunColor: { value: MOOD_COLORS[mood].sunColor.clone() },
      uHorizon: { value: MOOD_COLORS[mood].skyHorizon.clone() },
      uSkyMid: { value: MOOD_COLORS[mood].skyMid.clone() },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uHeightMap: { value: heightMap },
    }),
    // Initialize once from the starting mood; subsequent transitions lerp in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [heightMap],
  );

  useFrame((state, delta) => {
    const m = matRef.current;
    if (!m) return;
    const targetColors = MOOD_COLORS[mood];
    const k = Math.min(1, delta * 2.2);
    if (!reducedMotion) {
      m.uniforms.uTime.value = state.clock.elapsedTime;
    }
    m.uniforms.uShallow.value.lerp(targetColors.shallowWater, k);
    m.uniforms.uDeep.value.lerp(targetColors.deepWater, k);
    m.uniforms.uSunColor.value.lerp(targetColors.sunColor, k);
    m.uniforms.uHorizon.value.lerp(targetColors.skyHorizon, k);
    m.uniforms.uSkyMid.value.lerp(targetColors.skyMid, k);
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <circleGeometry args={[98, 128]} />
      <shaderMaterial
        ref={matRef}
        transparent
        uniforms={uniforms}
        vertexShader={OCEAN_VERTEX_SHADER}
        fragmentShader={OCEAN_FRAGMENT_SHADER}
      />
    </mesh>
  );
}

/** Subtle drifting coastal sea-mist wisps hovering softly along the breaking surf */
export function CoastalMist({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const mistTex = useMemo(() => createGlowSpriteTexture(), []);

  useEffect(() => () => mistTex.dispose(), [mistTex]);

  const positions = useMemo(() => {
    const rand = seededRandom(9137);
    const count = 16;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rand() * 0.25;
      const r = 6.2 + rand() * 2.8;
      arr[i * 3] = Math.cos(a) * r * 1.12;
      arr[i * 3 + 1] = 0.22 + rand() * 0.45;
      arr[i * 3 + 2] = Math.sin(a) * r * 0.92;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!ref.current || reducedMotion) return;
    ref.current.rotation.y += delta * 0.018;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={3.8}
        map={mistTex}
        color={mood === 'dusk' ? '#b894ff' : mood === 'lagoon' ? '#e8fbff' : '#ffdcc2'}
        transparent
        opacity={0.14}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

/** Main island terrain with wet-sand specular shoreline, rock strata, and Poly Haven PBR maps */
export function MainIsland({ reducedMotion }: { reducedMotion: boolean }) {
  const [sandDiff, sandNor, sandRough] = useTexture([
    MODEL_URLS.sandDiff,
    MODEL_URLS.sandNor,
    MODEL_URLS.sandRough,
  ]);
  const matRef = useRef<THREE.MeshStandardMaterial>(null);
  const terrainUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useEffect(() => {
    [sandDiff, sandNor, sandRough].forEach((tex) => {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(9, 9);
      tex.anisotropy = 4;
      tex.needsUpdate = true;
    });
    sandDiff.colorSpace = THREE.SRGBColorSpace;
    sandNor.colorSpace = THREE.NoColorSpace;
    sandRough.colorSpace = THREE.NoColorSpace;
  }, [sandDiff, sandNor, sandRough]);

  useEffect(() => {
    if (matRef.current) {
      applyTerrainRealismShader(matRef.current, terrainUniforms);
    }
  }, [terrainUniforms]);

  useFrame((state) => {
    if (!reducedMotion) {
      terrainUniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  const normalScale = useMemo(() => new THREE.Vector2(1.25, 1.25), []);

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(20, 20, 72, 72);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const wetSand = new THREE.Color('#ad8d68');
    const beachSand = new THREE.Color('#f5e4c3');
    const coastalGrass = new THREE.Color('#478742');
    const deepJungle = new THREE.Color('#21522f');
    const basalt = new THREE.Color('#43424e');
    const warmCliff = new THREE.Color('#6f554c');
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
      if (slope > 0.18 && y > 0.42) {
        const rockMix = Math.min(1, (slope - 0.18) / 0.28);
        tmp.lerp(x > 1.8 ? warmCliff : basalt, rockMix * 0.92);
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

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        ref={matRef}
        vertexColors
        map={sandDiff}
        normalMap={sandNor}
        normalScale={normalScale}
        roughnessMap={sandRough}
        roughness={0.92}
        metalness={0.04}
        envMapIntensity={0.9}
      />
    </mesh>
  );
}

/** Distant smoothly sculpted atmospheric archipelago ridges for realistic horizon scale */
export function DistantIslets() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(24, 16, 24, 16);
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

  useEffect(() => () => geo.dispose(), [geo]);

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

/** Soft radial bokeh sunset particles drifting across the island & lagoon */
export function AmbientParticles({
  mood,
  reducedMotion,
}: {
  mood: LightingMood;
  reducedMotion: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null);
  const glowTexture = useMemo(() => createGlowSpriteTexture(), []);

  const positions = useMemo(() => {
    const rand = seededRandom(42077);
    const count = 48;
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
    if (!pointsRef.current || reducedMotion) return;
    pointsRef.current.rotation.y += delta * 0.035;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.25;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.36}
        map={glowTexture}
        color={mood === 'dusk' ? '#67e8f9' : '#ffe2a8'}
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
