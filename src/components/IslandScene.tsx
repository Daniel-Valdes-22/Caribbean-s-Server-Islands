import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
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
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  obeliskGlow: string;
  cloudTop: string;
  cloudBottom: string;
}

const MOODS: Record<LightingMood, MoodPalette> = {
  sunset: {
    skyZenith: '#120d36',
    skyMid: '#7d2a7c',
    skyLow: '#ff5277',
    skyHorizon: '#ffb861',
    sunColor: '#fff1b5',
    starOpacity: 0.55,
    fogColor: '#4c265e',
    fogNear: 24,
    fogFar: 92,
    shallowWater: '#0fd4c8',
    deepWater: '#10244d',
    sunLightColor: '#ffae73',
    sunLightIntensity: 2.35,
    hemiSky: '#c77dff',
    hemiGround: '#1a383a',
    hemiIntensity: 1.0,
    rimColor: '#00e5ff',
    rimIntensity: 1.25,
    obeliskGlow: '#00f0ff',
    cloudTop: '#ff96b1',
    cloudBottom: '#ffb86c',
  },
  dusk: {
    skyZenith: '#050618',
    skyMid: '#31146b',
    skyLow: '#b5237a',
    skyHorizon: '#ff4f8b',
    sunColor: '#ff99c8',
    starOpacity: 1.0,
    fogColor: '#1d1242',
    fogNear: 22,
    fogFar: 86,
    shallowWater: '#00b4d8',
    deepWater: '#070c29',
    sunLightColor: '#ff6ba9',
    sunLightIntensity: 1.45,
    hemiSky: '#6366f1',
    hemiGround: '#0d1b36',
    hemiIntensity: 0.85,
    rimColor: '#00f5ff',
    rimIntensity: 1.85,
    obeliskGlow: '#22f7ff',
    cloudTop: '#4f3585',
    cloudBottom: '#ff5f9e',
  },
  lagoon: {
    skyZenith: '#0369a1',
    skyMid: '#0ea5e9',
    skyLow: '#67e8f9',
    skyHorizon: '#fef3c7',
    sunColor: '#fffbeb',
    starOpacity: 0.0,
    fogColor: '#7dd3fc',
    fogNear: 30,
    fogFar: 105,
    shallowWater: '#14e8d2',
    deepWater: '#035a8c',
    sunLightColor: '#fff4d4',
    sunLightIntensity: 2.65,
    hemiSky: '#bae6fd',
    hemiGround: '#1f5e48',
    hemiIntensity: 1.2,
    rimColor: '#38bdf8',
    rimIntensity: 0.9,
    obeliskGlow: '#00e5ff',
    cloudTop: '#ffffff',
    cloudBottom: '#fde68a',
  },
};

const SUN_DIRECTION = new THREE.Vector3(-0.36, 0.16, -0.92).normalize();

/** Deterministic heightfield for the main island so terrain and props align exactly. */
function mainIslandHeight(x: number, z: number): number {
  const dx = x - 0.1;
  const dz = z - 0.2;
  const r = Math.sqrt(dx * dx * 0.72 + dz * dz * 1.05);

  // Broad island dome
  const base = Math.max(0, 1 - r / 7.8);
  let h = Math.pow(base, 1.35) * 3.1 - 0.9;

  // Crescent lagoon bay carved out on the front-left (+z, -x)
  const bayDist = Math.sqrt((x + 0.5) ** 2 + (z - 4.3) ** 2);
  h -= Math.exp(-(bayDist * bayDist) / 5.2) * 2.15;

  // Obelisk peak on the back-center (-0.2, -1.7)
  const peakDist = Math.sqrt((x + 0.2) ** 2 + (z + 1.75) ** 2);
  h += Math.exp(-(peakDist * peakDist) / 7.4) * 2.75;

  // Dramatic rocky cliff ridge on the right where the T-Rex stands
  const cliffDist = Math.sqrt((x - 4.15) ** 2 * 0.9 + (z - 1.15) ** 2 * 1.15);
  h += Math.exp(-(cliffDist * cliffDist) / 4.2) * 2.35;

  // Secondary grassy terrace on the left for Triceratops & palms
  const leftDist = Math.sqrt((x + 4.3) ** 2 + (z - 0.4) ** 2);
  h += Math.exp(-(leftDist * leftDist) / 4.8) * 1.25;

  // Gentle organic ripples
  h +=
    Math.sin(x * 0.75 + 0.4) * Math.cos(z * 0.68 - 0.3) * 0.18 +
    Math.sin(x * 1.6 - z * 1.2) * 0.06;

  // Flatten the exact obelisk pedestal platform
  if (peakDist < 1.35) {
    const t = Math.max(0, Math.min(1, (1.35 - peakDist) / 0.85));
    const smooth = t * t * (3 - 2 * t);
    h = h * (1 - smooth) + 4.15 * smooth;
  }

  return h;
}

/** Simple deterministic pseudo-random helper */
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Custom GLSL sunset sky dome with solar halo & twinkling twilight stars */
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
      <sphereGeometry args={[95, 48, 32]} />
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

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);

            vec3 col = mix(uHorizon, uLow, smoothstep(0.0, 0.16, h));
            col = mix(col, uMid, smoothstep(0.12, 0.42, h));
            col = mix(col, uZenith, smoothstep(0.36, 0.92, h));

            // Below horizon mirrors deep twilight water tone
            if (dir.y < 0.0) {
              col = mix(uHorizon * 0.65, uZenith * 0.4, smoothstep(0.0, -0.35, dir.y));
            }

            // Sun disk + atmospheric halo
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            float halo = pow(sunDot, 10.0) * 0.45 + pow(sunDot, 48.0) * 0.55;
            float disk = smoothstep(0.9942, 0.9968, sunDot);
            col += uSunColor * halo * smoothstep(-0.08, 0.08, dir.y);
            col = mix(col, mix(uSunColor, vec3(1.0), 0.35), disk * smoothstep(-0.02, 0.03, dir.y));

            // Subtle twinkling stars in upper sky
            if (h > 0.18 && uStarOpacity > 0.01) {
              vec3 cell = floor(dir * 135.0);
              float rnd = hash(cell);
              if (rnd > 0.9965) {
                float twinkle = 0.6 + 0.4 * sin(uTime * 2.4 + rnd * 120.0);
                float mask = smoothstep(0.18, 0.58, h) * uStarOpacity;
                col += vec3(0.92, 0.95, 1.0) * twinkle * mask * 0.95;
              }
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

/** Animated lagoon ocean with shoreline foam and sunset reflection sparkles */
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
      <circleGeometry args={[92, 128]} />
      <shaderMaterial
        ref={matRef}
        transparent
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          varying vec3 vWorldPos;
          varying float vWave;
          void main() {
            vec3 pos = position;
            float w = sin(pos.x * 0.42 + uTime * 0.9) * cos(pos.y * 0.36 + uTime * 0.7) * 0.08
                    + sin(pos.x * 0.95 - pos.y * 0.75 + uTime * 1.35) * 0.035;
            pos.z += w;
            vec4 world = modelMatrix * vec4(pos, 1.0);
            vWorldPos = world.xyz;
            vWave = w;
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
          varying float vWave;

          void main() {
            vec2 p = vWorldPos.xz;
            float r = length(p * vec2(0.86, 1.02));

            // Shallow turquoise halo around main island
            float lagoonMask = 1.0 - smoothstep(4.8, 17.5, r);
            vec3 base = mix(uDeep, uShallow, lagoonMask * 0.85);

            // Animated wave shimmer normals
            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            vec3 n = normalize(vec3(
              cos(p.x * 0.9 + uTime * 1.1) * 0.09 + sin(p.y * 1.7 - uTime * 1.5) * 0.05,
              1.0,
              sin(p.y * 0.85 + uTime * 0.95) * 0.09 + cos(p.x * 1.5 + uTime * 1.3) * 0.05
            ));

            // Fresnel sky reflection
            float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
            base = mix(base, mix(uHorizon, uSunColor, 0.35), fresnel * 0.42);

            // Sun specular path
            vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
            float spec = pow(max(dot(n, halfVec), 0.0), 96.0);
            float broadSpec = pow(max(dot(n, halfVec), 0.0), 16.0) * 0.22;
            base += uSunColor * (spec * 1.35 + broadSpec);

            // Delicate organic shoreline foam (warped with layered wave noise so it hugs the shore naturally)
            float angle = atan(p.y, p.x);
            float warp = sin(angle * 3.0 + uTime * 0.4) * 0.55
                       + sin(angle * 7.0 - 1.2) * 0.28
                       + cos(angle * 5.0 + 0.8) * 0.22;
            float rWarped = r + warp;
            float foamWave = sin(rWarped * 2.5 - uTime * 1.65 + sin(p.x * 1.2 + p.y * 0.8) * 0.85);
            float mainFoam = smoothstep(8.2, 6.4, rWarped) * smoothstep(4.8, 6.2, rWarped) * smoothstep(0.62, 0.94, foamWave);
            float shorelineEdge = smoothstep(7.35, 6.15, rWarped) * smoothstep(4.95, 6.05, rWarped) * (0.28 + 0.14 * sin(angle * 9.0 + uTime * 1.3));

            float foam = clamp(mainFoam * 0.58 + shorelineEdge * 0.65, 0.0, 0.78);
            base = mix(base, vec3(0.86, 0.98, 1.0), foam);

            // Slight horizon blend so ocean fades seamlessly into sky fog
            float distFade = smoothstep(26.0, 88.0, length(p));
            base = mix(base, mix(uDeep, uHorizon, 0.32), distFade * 0.72);

            gl_FragColor = vec4(base, 0.94);
          }
        `}
      />
    </mesh>
  );
}

/** Main sculpted tropical island terrain with smooth vertex-color biomes */
function MainIsland() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(18.5, 18.5, 96, 96);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    const wetSand = new THREE.Color('#b69265');
    const beachSand = new THREE.Color('#f7dfb4');
    const coastalGrass = new THREE.Color('#4db369');
    const deepJungle = new THREE.Color('#23734f');
    const rockDark = new THREE.Color('#393f59');
    const rockWarm = new THREE.Color('#7a585c');
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = mainIslandHeight(x, z);
      pos.setY(i, h);
    }

    geo.computeVertexNormals();
    const norm = geo.attributes.normal as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = pos.getY(i);
      const ny = norm.getY(i);

      if (y < 0.12) {
        tmp.copy(wetSand);
      } else if (y < 0.68) {
        const t = (y - 0.12) / 0.56;
        tmp.copy(wetSand).lerp(beachSand, t);
      } else if (y < 1.35) {
        const t = (y - 0.68) / 0.67;
        tmp.copy(beachSand).lerp(coastalGrass, t * t);
      } else if (y < 3.0) {
        const t = (y - 1.35) / 1.65;
        tmp.copy(coastalGrass).lerp(deepJungle, t * 0.85);
      } else {
        const t = Math.min(1, (y - 3.0) / 1.3);
        tmp.copy(deepJungle).lerp(rockDark, t * 0.82);
      }

      // Steep cliff faces show dramatic volcanic rock strata
      const slope = 1 - ny;
      if (slope > 0.2 && y > 0.5) {
        const rockMix = Math.min(1, (slope - 0.2) / 0.32);
        const ridgeTone = x > 1.8 ? rockWarm : rockDark;
        tmp.lerp(ridgeTone, rockMix * 0.92);
      }

      // Extra warm rocky tint on the T-Rex ridge crest
      const cliffDist = Math.sqrt((x - 4.15) ** 2 + (z - 1.15) ** 2);
      if (cliffDist < 1.65 && y > 1.8) {
        tmp.lerp(rockWarm, Math.min(0.6, (1.65 - cliffDist) * 0.45));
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
      <meshStandardMaterial vertexColors roughness={0.86} metalness={0.04} />
    </mesh>
  );
}

/** Distant archipelago silhouettes for real "Many Islands" scale */
function DistantIslets() {
  const islets = useMemo(
    () => [
      { pos: [-22, -0.5, -18] as [number, number, number], scale: [9.5, 4.2, 6.2] as [number, number, number], rot: 0.45 },
      { pos: [21, -0.6, -24] as [number, number, number], scale: [12, 5.4, 7.5] as [number, number, number], rot: -0.35 },
      { pos: [-30, -0.4, -4] as [number, number, number], scale: [6.2, 2.5, 4.8] as [number, number, number], rot: 1.1 },
      { pos: [28, -0.5, -6] as [number, number, number], scale: [7.0, 2.9, 5.5] as [number, number, number], rot: -0.8 },
    ],
    [],
  );

  return (
    <group>
      {islets.map((isl, idx) => (
        <group key={idx} position={isl.pos} rotation={[0, isl.rot, 0]}>
          <mesh scale={isl.scale}>
            <coneGeometry args={[1, 1.4, 9, 2]} />
            <meshStandardMaterial color="#1f2847" roughness={0.95} metalness={0.02} />
          </mesh>
          <mesh position={[0.45 * isl.scale[0] * 0.4, -0.1, 0.1]} scale={[isl.scale[0] * 0.65, isl.scale[1] * 0.65, isl.scale[2] * 0.7]}>
            <coneGeometry args={[1, 1.35, 8]} />
            <meshStandardMaterial color="#243054" roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Iconic glowing ARK-style Obelisk rising from the island peak */
function Obelisk({ mood }: { mood: LightingMood }) {
  const crystalRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const beamMatRef = useRef<THREE.ShaderMaterial>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const obPos = useMemo<[number, number, number]>(() => [-0.2, 4.02, -1.75], []);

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
      crystalRef.current.rotation.y = t * 0.6;
      crystalRef.current.position.y = 4.65 + Math.sin(t * 1.4) * 0.16;
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.45;
      ring1Ref.current.rotation.x = Math.PI / 2.6 + Math.sin(t * 0.5) * 0.08;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.y = -t * 0.6;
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
    <group position={obPos} scale={0.76}>
      {/* Stepped octagonal obsidian platform */}
      <mesh position={[0, 0.15, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.45, 1.85, 0.42, 8]} />
        <meshStandardMaterial color="#182235" roughness={0.5} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.42, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.05, 1.32, 0.24, 8]} />
        <meshStandardMaterial color="#202e47" roughness={0.38} metalness={0.68} />
      </mesh>
      {/* Glowing rune ring */}
      <mesh position={[0, 0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.05, 32]} />
        <meshBasicMaterial color="#00f0ff" transparent opacity={0.85} side={THREE.DoubleSide} />
      </mesh>

      {/* Four sleek outer buttress pylons */}
      {[0, 1, 2, 3].map((i) => {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        return (
          <group key={i} rotation={[0, angle, 0]}>
            <mesh position={[0.72, 2.35, 0]} rotation={[0, 0, 0.14]} castShadow>
              <boxGeometry args={[0.26, 3.85, 0.44]} />
              <meshStandardMaterial color="#1c2a42" roughness={0.32} metalness={0.78} />
            </mesh>
            {/* Cyan trim edge */}
            <mesh position={[0.56, 2.4, 0]} rotation={[0, 0, 0.14]}>
              <boxGeometry args={[0.04, 3.3, 0.1]} />
              <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={1.6} />
            </mesh>
            {/* Tall upper wing */}
            <mesh position={[0.4, 5.4, 0]} rotation={[0, 0, 0.085]} castShadow>
              <boxGeometry args={[0.18, 3.6, 0.28]} />
              <meshStandardMaterial color="#22324f" roughness={0.28} metalness={0.82} />
            </mesh>
          </group>
        );
      })}

      {/* Central floating diamond prism crystal */}
      <group ref={crystalRef} position={[0, 4.65, 0]}>
        <mesh scale={[0.56, 1.45, 0.56]}>
          <octahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color="#d9ffff"
            emissive="#00f0ff"
            emissiveIntensity={2.8}
            roughness={0.08}
            metalness={0.2}
          />
        </mesh>
        <mesh scale={[0.78, 1.72, 0.78]}>
          <octahedronGeometry args={[0.68, 0]} />
          <meshBasicMaterial color="#67e8f9" wireframe transparent opacity={0.45} />
        </mesh>
      </group>

      {/* Upper spire crown */}
      <mesh position={[0, 7.6, 0]}>
        <coneGeometry args={[0.38, 2.2, 4]} />
        <meshStandardMaterial color="#1d2c46" roughness={0.26} metalness={0.85} />
      </mesh>
      <mesh position={[0, 8.95, 0]}>
        <octahedronGeometry args={[0.2, 0]} />
        <meshStandardMaterial color="#e0faff" emissive="#00f0ff" emissiveIntensity={3.2} />
      </mesh>

      {/* Orbiting holographic energy rings */}
      <mesh ref={ring1Ref} position={[0, 4.65, 0]}>
        <torusGeometry args={[1.38, 0.025, 8, 64]} />
        <meshBasicMaterial color="#67e8f9" transparent opacity={0.7} />
      </mesh>
      <mesh ref={ring2Ref} position={[0, 4.65, 0]}>
        <torusGeometry args={[1.68, 0.018, 8, 64]} />
        <meshBasicMaterial color="#ff7a59" transparent opacity={0.48} />
      </mesh>

      {/* Vertical sky-beam */}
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
              gl_FragColor = vec4(uColor, fade * pulse * 0.42);
            }
          `}
        />
      </mesh>

      <pointLight ref={lightRef} position={[0, 4.6, 0.4]} color="#00f0ff" intensity={7} distance={15} decay={2} />
    </group>
  );
}

/** Shared curved feather-like palm frond geometry */
function usePalmFrondGeometry(): THREE.BufferGeometry {
  return useMemo(() => {
    const segs = 12;
    const length = 2.15;
    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const z = t * length;
      const y = Math.sin(t * Math.PI * 0.85) * 0.36 - t * t * 0.78;
      // Tapered curved frond silhouette
      const halfW = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.34;
      const droop = halfW * 0.32;

      positions.push(-halfW, y - droop, z);
      positions.push(0, y + 0.04, z);
      positions.push(halfW, y - droop, z);
    }

    for (let i = 0; i < segs; i++) {
      const row = i * 3;
      const next = (i + 1) * 3;
      indices.push(row, next, row + 1);
      indices.push(row + 1, next, next + 1);
      indices.push(row + 1, next + 1, row + 2);
      indices.push(row + 2, next + 1, next + 2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);
}

/** Stylized swaying tropical palm tree */
function PalmTree({
  position,
  scale = 1,
  rotationY = 0,
  lean = 0.45,
  phase = 0,
  frondGeo,
}: {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
  lean?: number;
  phase?: number;
  frondGeo: THREE.BufferGeometry;
}) {
  const crownRef = useRef<THREE.Group>(null);

  const { trunkGeo, topPos } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.35, 1.05, 0.05),
      new THREE.Vector3(lean * 0.85, 2.25, -0.04),
      new THREE.Vector3(lean * 1.15, 3.25, 0.02),
    ]);
    const geo = new THREE.TubeGeometry(curve, 14, 0.13, 7, false);

    // Taper tube smoothly from thick base to narrow crown
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const py = p.getY(i);
      const t = Math.max(0, Math.min(1, py / 3.25));
      const c = curve.getPoint(t);
      const taper = 1.38 - t * 0.65;
      p.setX(i, c.x + (p.getX(i) - c.x) * taper);
      p.setZ(i, c.z + (p.getZ(i) - c.z) * taper);
    }
    geo.computeVertexNormals();
    return { trunkGeo: geo, topPos: curve.getPoint(1) };
  }, [lean]);

  useFrame((state) => {
    if (!crownRef.current) return;
    const t = state.clock.elapsedTime + phase;
    crownRef.current.rotation.z = Math.sin(t * 1.15) * 0.055;
    crownRef.current.rotation.x = Math.cos(t * 0.9) * 0.04;
  });

  const frondCount = 9;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh geometry={trunkGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#8f603e" roughness={0.88} />
      </mesh>
      <group ref={crownRef} position={[topPos.x, topPos.y, topPos.z]}>
        {/* Coconuts */}
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.14, -0.14, Math.sin(a) * 0.14]} castShadow>
              <sphereGeometry args={[0.1, 8, 8]} />
              <meshStandardMaterial color="#5c3a23" roughness={0.85} />
            </mesh>
          );
        })}
        {/* Arching fronds */}
        {Array.from({ length: frondCount }).map((_, i) => {
          const yaw = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.12;
          const pitch = i % 2 === 0 ? -0.16 : -0.44;
          const frondScale = i % 2 === 0 ? 1.05 : 0.86;
          return (
            <mesh
              key={i}
              geometry={frondGeo}
              rotation={[pitch, yaw, 0]}
              scale={[frondScale, frondScale, frondScale]}
              castShadow
            >
              <meshStandardMaterial
                color={i % 2 === 0 ? '#37a85c' : '#58cf70'}
                roughness={0.58}
                side={THREE.DoubleSide}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/** Articulated stylized T-Rex overlooking the bay from the volcanic ridge */
function TRex() {
  const headRef = useRef<THREE.Group>(null);
  const jawRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);

  const pos = useMemo<[number, number, number]>(() => {
    const x = 4.05;
    const z = 1.25;
    return [x, mainIslandHeight(x, z) - 0.04, z];
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(t * 1.9) * 0.028;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.65) * 0.22;
      headRef.current.rotation.z = Math.sin(t * 1.0) * 0.04;
    }
    if (jawRef.current) {
      // Periodic dramatic open-mouth roar silhouette
      const roarCycle = Math.max(0, Math.sin(t * 0.55 - 0.8));
      jawRef.current.rotation.x = 0.08 + Math.pow(roarCycle, 3) * 0.34;
    }
    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 1.3) * 0.14;
    }
  });

  const skin = '#7b8052';
  const belly = '#bfb47c';
  const ridge = '#484f31';

  return (
    <group position={pos} rotation={[0, -2.02, 0]} scale={0.9}>
      <group ref={bodyRef}>
        {/* Torso */}
        <mesh position={[0, 1.35, 0]} rotation={[0.26, 0, 0]} scale={[0.92, 0.98, 1.48]} castShadow>
          <boxGeometry args={[0.85, 0.95, 1.15]} />
          <meshStandardMaterial color={skin} roughness={0.72} />
        </mesh>
        {/* Warm belly underside */}
        <mesh position={[0, 1.02, 0.08]} rotation={[0.28, 0, 0]} scale={[0.76, 0.42, 1.3]}>
          <boxGeometry args={[0.8, 0.6, 1.05]} />
          <meshStandardMaterial color={belly} roughness={0.8} />
        </mesh>
        {/* Dorsal spines */}
        {[-0.45, -0.1, 0.25, 0.6].map((zOff, i) => (
          <mesh key={i} position={[0, 1.84 + i * 0.06, zOff]} rotation={[-0.25, 0, 0]}>
            <coneGeometry args={[0.09, 0.26, 4]} />
            <meshStandardMaterial color={ridge} roughness={0.75} />
          </mesh>
        ))}

        {/* Tail */}
        <group ref={tailRef} position={[0, 1.28, -0.85]}>
          <mesh position={[0, 0.04, -0.55]} rotation={[0.06, 0, 0]} castShadow>
            <boxGeometry args={[0.56, 0.56, 1.15]} />
            <meshStandardMaterial color={skin} roughness={0.74} />
          </mesh>
          <mesh position={[0, 0.14, -1.42]} rotation={[0.1, 0, 0]} castShadow>
            <boxGeometry args={[0.36, 0.36, 0.9]} />
            <meshStandardMaterial color={skin} roughness={0.76} />
          </mesh>
          <mesh position={[0, 0.24, -2.1]} rotation={[0.12, 0, 0]} castShadow>
            <coneGeometry args={[0.18, 0.78, 4]} />
            <meshStandardMaterial color={ridge} roughness={0.78} />
          </mesh>
        </group>

        {/* Neck & articulated head */}
        <group position={[0, 1.65, 0.72]}>
          <mesh position={[0, 0.38, 0.32]} rotation={[-0.55, 0, 0]} castShadow>
            <boxGeometry args={[0.58, 0.85, 0.62]} />
            <meshStandardMaterial color={skin} roughness={0.7} />
          </mesh>

          <group ref={headRef} position={[0, 0.76, 0.58]}>
            {/* Upper skull */}
            <mesh position={[0, 0.1, 0.42]} castShadow>
              <boxGeometry args={[0.62, 0.48, 0.92]} />
              <meshStandardMaterial color={skin} roughness={0.68} />
            </mesh>
            {/* Snout */}
            <mesh position={[0, 0.08, 0.98]} castShadow>
              <boxGeometry args={[0.48, 0.36, 0.44]} />
              <meshStandardMaterial color={skin} roughness={0.7} />
            </mesh>
            {/* Brow crests */}
            {[-0.24, 0.24].map((xOff, i) => (
              <mesh key={i} position={[xOff, 0.34, 0.36]}>
                <boxGeometry args={[0.16, 0.1, 0.46]} />
                <meshStandardMaterial color={ridge} roughness={0.75} />
              </mesh>
            ))}
            {/* Amber glowing eyes */}
            {[-0.31, 0.31].map((xOff, i) => (
              <mesh key={i} position={[xOff, 0.16, 0.5]}>
                <sphereGeometry args={[0.055, 8, 8]} />
                <meshStandardMaterial color="#ffe08a" emissive="#ff9f1c" emissiveIntensity={1.6} />
              </mesh>
            ))}
            {/* Upper teeth */}
            {[-0.18, -0.06, 0.06, 0.18].map((xOff, i) => (
              <mesh key={i} position={[xOff, -0.14, 0.96]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.032, 0.11, 4]} />
                <meshStandardMaterial color="#f8f4e8" roughness={0.4} />
              </mesh>
            ))}
            {/* Hinged lower jaw */}
            <group ref={jawRef} position={[0, -0.12, 0.2]}>
              <mesh position={[0, -0.08, 0.48]} castShadow>
                <boxGeometry args={[0.44, 0.16, 0.88]} />
                <meshStandardMaterial color={belly} roughness={0.78} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Tiny iconic forearms */}
        {[-0.4, 0.4].map((xOff, i) => (
          <group key={i} position={[xOff, 1.28, 0.72]} rotation={[0.55, 0, i === 0 ? -0.15 : 0.15]}>
            <mesh position={[0, -0.18, 0.1]}>
              <boxGeometry args={[0.12, 0.32, 0.12]} />
              <meshStandardMaterial color={skin} roughness={0.74} />
            </mesh>
            <mesh position={[0, -0.32, 0.22]} rotation={[0.75, 0, 0]}>
              <boxGeometry args={[0.09, 0.22, 0.09]} />
              <meshStandardMaterial color={belly} roughness={0.74} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Muscular hind legs grounded on the cliff */}
      {[-0.48, 0.48].map((xOff, i) => (
        <group key={i} position={[xOff, 1.05, -0.12]}>
          {/* Thigh */}
          <mesh position={[0, -0.18, -0.06]} rotation={[0.18, 0, 0]} castShadow>
            <boxGeometry args={[0.38, 0.72, 0.48]} />
            <meshStandardMaterial color={skin} roughness={0.74} />
          </mesh>
          {/* Shin */}
          <mesh position={[0, -0.68, -0.12]} rotation={[-0.22, 0, 0]} castShadow>
            <boxGeometry args={[0.24, 0.56, 0.28]} />
            <meshStandardMaterial color={skin} roughness={0.74} />
          </mesh>
          {/* Foot + claws */}
          <mesh position={[0, -0.98, 0.08]} castShadow>
            <boxGeometry args={[0.34, 0.14, 0.52]} />
            <meshStandardMaterial color={ridge} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Peaceful stylized Triceratops grazing on the left palm terrace */
function Triceratops() {
  const headRef = useRef<THREE.Group>(null);
  const pos = useMemo<[number, number, number]>(() => {
    const x = -4.25;
    const z = 0.75;
    return [x, mainIslandHeight(x, z) - 0.04, z];
  }, []);

  useFrame((state) => {
    if (!headRef.current) return;
    const t = state.clock.elapsedTime;
    headRef.current.rotation.x = 0.12 + Math.sin(t * 0.8) * 0.1;
    headRef.current.rotation.y = Math.sin(t * 0.5) * 0.18;
  });

  const hide = '#3c8078';
  const accent = '#24524e';
  const horn = '#f5ead0';

  return (
    <group position={pos} rotation={[0, 1.15, 0]} scale={0.58}>
      {/* Barrel body */}
      <mesh position={[0, 0.95, 0]} scale={[1.0, 0.88, 1.5]} castShadow>
        <boxGeometry args={[1.05, 0.95, 1.15]} />
        <meshStandardMaterial color={hide} roughness={0.75} />
      </mesh>
      {/* Tail */}
      <mesh position={[0, 0.85, -1.1]} rotation={[-0.25, 0, 0]} castShadow>
        <coneGeometry args={[0.28, 1.05, 6]} />
        <meshStandardMaterial color={hide} roughness={0.75} />
      </mesh>
      {/* Legs */}
      {[
        [-0.38, 0.5, 0.45],
        [0.38, 0.5, 0.45],
        [-0.38, 0.5, -0.48],
        [0.38, 0.5, -0.48],
      ].map(([lx, ly, lz], i) => (
        <mesh key={i} position={[lx, ly, lz]} castShadow>
          <boxGeometry args={[0.28, 0.95, 0.3]} />
          <meshStandardMaterial color={accent} roughness={0.8} />
        </mesh>
      ))}
      {/* Frill + horned head */}
      <group ref={headRef} position={[0, 1.02, 0.88]}>
        {/* Decorative frill shield */}
        <mesh position={[0, 0.25, -0.02]} rotation={[-0.32, 0, 0]} castShadow>
          <cylinderGeometry args={[0.74, 0.52, 0.16, 8]} />
          <meshStandardMaterial color="#ff7a59" roughness={0.62} />
        </mesh>
        {/* Inner frill crest */}
        <mesh position={[0, 0.28, 0.04]} rotation={[-0.32, 0, 0]}>
          <cylinderGeometry args={[0.56, 0.4, 0.14, 8]} />
          <meshStandardMaterial color={accent} roughness={0.72} />
        </mesh>
        {/* Head */}
        <mesh position={[0, -0.02, 0.42]} castShadow>
          <boxGeometry args={[0.56, 0.46, 0.72]} />
          <meshStandardMaterial color={hide} roughness={0.72} />
        </mesh>
        {/* Two brow horns */}
        {[-0.22, 0.22].map((hx, i) => (
          <mesh key={i} position={[hx, 0.26, 0.55]} rotation={[1.05, 0, i === 0 ? 0.14 : -0.14]}>
            <coneGeometry args={[0.065, 0.68, 6]} />
            <meshStandardMaterial color={horn} roughness={0.42} />
          </mesh>
        ))}
        {/* Nose horn */}
        <mesh position={[0, 0.14, 0.72]} rotation={[0.55, 0, 0]}>
          <coneGeometry args={[0.055, 0.3, 6]} />
          <meshStandardMaterial color={horn} roughness={0.42} />
        </mesh>
      </group>
    </group>
  );
}

/** Graceful flapping Pteranodons circling the glowing Obelisk */
function PteranodonFlock() {
  const configs = useMemo(
    () => [
      { radius: 7.4, height: 8.6, speed: 0.34, phase: 0.2, tilt: 0.12, scale: 0.72, color: '#5c3c4f' },
      { radius: 9.8, height: 10.4, speed: -0.25, phase: 2.1, tilt: -0.08, scale: 0.58, color: '#45324a' },
      { radius: 6.2, height: 7.1, speed: 0.42, phase: 4.0, tilt: 0.16, scale: 0.52, color: '#6b4252' },
      { radius: 11.4, height: 9.4, speed: 0.21, phase: 5.4, tilt: -0.12, scale: 0.62, color: '#3b2c44' },
    ],
    [],
  );

  return (
    <group>
      {configs.map((cfg, i) => (
        <Pteranodon key={i} {...cfg} />
      ))}
    </group>
  );
}

function Pteranodon({
  radius,
  height,
  speed,
  phase,
  tilt,
  scale,
  color,
}: {
  radius: number;
  height: number;
  speed: number;
  phase: number;
  tilt: number;
  scale: number;
  color: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime * speed + phase;
    const x = Math.cos(t) * radius;
    const z = Math.sin(t) * radius * 0.78 - 1.2;
    const y = height + Math.sin(t * 2.0) * 0.55;

    if (groupRef.current) {
      groupRef.current.position.set(x, y, z);
      // Face travel tangent
      const nx = Math.cos(t + Math.sign(speed) * 0.05) * radius;
      const nz = Math.sin(t + Math.sign(speed) * 0.05) * radius * 0.78 - 1.2;
      groupRef.current.lookAt(nx, y, nz);
      groupRef.current.rotation.z += tilt + Math.sin(t) * 0.14;
    }

    const flap = Math.sin(state.clock.elapsedTime * 5.2 + phase * 3.0) * 0.44;
    if (leftWingRef.current) leftWingRef.current.rotation.z = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -flap;
  });

  return (
    <group ref={groupRef} scale={scale}>
      {/* Sleek body */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.2, 0.95, 5]} />
        <meshStandardMaterial color={color} roughness={0.65} />
      </mesh>
      {/* Head crest & long beak */}
      <mesh position={[0, 0.08, 0.58]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.1, 0.72, 4]} />
        <meshStandardMaterial color="#ff7a59" roughness={0.58} />
      </mesh>
      <mesh position={[0, 0.24, 0.2]} rotation={[-0.75, 0, 0]}>
        <coneGeometry args={[0.09, 0.65, 4]} />
        <meshStandardMaterial color="#3b2238" roughness={0.65} />
      </mesh>
      {/* Left wing */}
      <group ref={leftWingRef} position={[0.12, 0, 0.05]}>
        <mesh position={[0.72, 0, -0.05]} rotation={[0, -0.15, 0]}>
          <boxGeometry args={[1.45, 0.04, 0.44]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        <mesh position={[1.7, 0, -0.18]} rotation={[0, -0.35, 0]}>
          <boxGeometry args={[0.75, 0.03, 0.24]} />
          <meshStandardMaterial color="#a8556f" roughness={0.6} />
        </mesh>
      </group>
      {/* Right wing */}
      <group ref={rightWingRef} position={[-0.12, 0, 0.05]}>
        <mesh position={[-0.72, 0, -0.05]} rotation={[0, 0.15, 0]}>
          <boxGeometry args={[1.45, 0.04, 0.44]} />
          <meshStandardMaterial color={color} roughness={0.62} />
        </mesh>
        <mesh position={[-1.7, 0, -0.18]} rotation={[0, 0.35, 0]}>
          <boxGeometry args={[0.75, 0.03, 0.24]} />
          <meshStandardMaterial color="#a8556f" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/** Cozy flickering campfire on the sandy cove */
function BeachCampfire() {
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  const pos = useMemo<[number, number, number]>(() => {
    const x = -1.65;
    const z = 2.65;
    return [x, Math.max(0.28, mainIslandHeight(x, z)), z];
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const flicker = 0.88 + Math.sin(t * 11) * 0.08 + Math.cos(t * 17) * 0.06;
    if (flameRef.current) {
      flameRef.current.scale.set(flicker, 0.9 + Math.sin(t * 9) * 0.18, flicker);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 2.8 + Math.sin(t * 12) * 0.65;
    }
  });

  return (
    <group position={pos}>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.28, 0.05, Math.sin(a) * 0.28]}>
            <dodecahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial color="#4a4e69" roughness={0.9} />
          </mesh>
        );
      })}
      {/* Driftwood logs */}
      <mesh rotation={[0, 0.4, Math.PI / 2.2]} position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 0.46, 6]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.92} />
      </mesh>
      <mesh rotation={[0, -0.8, Math.PI / 2.2]} position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.04, 0.045, 0.44, 6]} />
        <meshStandardMaterial color="#4f311b" roughness={0.92} />
      </mesh>
      {/* Flame */}
      <mesh ref={flameRef} position={[0, 0.24, 0]}>
        <coneGeometry args={[0.14, 0.36, 6]} />
        <meshBasicMaterial color="#ffb347" transparent opacity={0.92} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 0.55, 0]} color="#ff8c42" intensity={3} distance={6.5} decay={2} />
    </group>
  );
}

/** Scattered volcanic rocks for terrain silhouette detail */
function Rocks() {
  const rocks = useMemo(() => {
    const spots: Array<[number, number, number, number]> = [
      [3.1, 2.2, 0.52, 0.6],
      [4.95, 0.45, 0.68, 1.3],
      [3.3, -0.65, 0.42, 2.1],
      [-2.9, 2.7, 0.48, 0.8],
      [-4.9, -1.2, 0.58, 1.7],
      [1.45, 2.35, 0.36, 0.2],
      [-0.9, 0.6, 0.4, 2.6],
      [1.7, -2.5, 0.62, 1.1],
    ];
    return spots.map(([x, z, s, rot]) => ({
      pos: [x, mainIslandHeight(x, z) - 0.12 * s, z] as [number, number, number],
      scale: s,
      rot,
    }));
  }, []);

  return (
    <group>
      {rocks.map((r, i) => (
        <mesh key={i} position={r.pos} rotation={[r.rot * 0.4, r.rot, r.rot * 0.2]} scale={[r.scale * 1.25, r.scale * 0.82, r.scale]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#373b52' : '#4a4352'} roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
}

/** Stylized golden-pink sunset clouds drifting across the distant horizon */
function SunsetClouds({ mood }: { mood: LightingMood }) {
  const groupRef = useRef<THREE.Group>(null);
  const topMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const clusters = useMemo(
    () => [
      { pos: [-18, 14, -36] as [number, number, number], scale: 2.1 },
      { pos: [14, 16, -42] as [number, number, number], scale: 2.6 },
      { pos: [-2, 19, -46] as [number, number, number], scale: 1.9 },
      { pos: [30, 12, -30] as [number, number, number], scale: 2.0 },
      { pos: [-32, 11, -24] as [number, number, number], scale: 1.7 },
    ],
    [],
  );

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.03) * 0.09;
    }
    if (topMatRef.current) {
      topMatRef.current.color.lerp(new THREE.Color(MOODS[mood].cloudTop), Math.min(1, delta * 2.2));
      topMatRef.current.emissive.lerp(new THREE.Color(MOODS[mood].cloudBottom), Math.min(1, delta * 2.2));
    }
  });

  return (
    <group ref={groupRef}>
      {clusters.map((c, idx) => (
        <group key={idx} position={c.pos} scale={c.scale}>
          {[
            [0, 0, 0, 1.5],
            [-1.3, -0.25, 0.2, 1.05],
            [1.35, -0.2, -0.1, 1.15],
            [0.5, 0.55, 0.15, 1.0],
          ].map(([cx, cy, cz, cr], j) => (
            <mesh key={j} position={[cx, cy, cz]} scale={[1.25, 0.62, 0.85]}>
              <icosahedronGeometry args={[cr, 1]} />
              <meshStandardMaterial
                ref={idx === 0 && j === 0 ? topMatRef : undefined}
                color={MOODS[mood].cloudTop}
                emissive={MOODS[mood].cloudBottom}
                emissiveIntensity={mood === 'lagoon' ? 0.15 : 0.36}
                roughness={0.95}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Floating soft bokeh golden sunset dust & rising cyan Obelisk energy motes */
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
      grad.addColorStop(0.65, 'rgba(255,214,153,0.18)');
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
    const count = 88;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 1.4 + rand() * 10.5;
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
    pointsRef.current.rotation.y += delta * 0.04;
    pointsRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.28;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.42}
        map={glowTexture}
        alphaMap={glowTexture}
        color={mood === 'dusk' ? '#67e8f9' : '#ffd899'}
        transparent
        opacity={0.72}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/** Smoothly crossfading scene lighting + fog + responsive camera framing */
function IslandWorld({
  mood,
  reducedMotion,
  controlsEnabled,
}: {
  mood: LightingMood;
  reducedMotion: boolean;
  controlsEnabled: boolean;
}) {
  const frondGeo = usePalmFrondGeometry();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const { scene, camera, size } = useThree();

  // Keep the full island + full Obelisk spire + crystal + T-Rex framed cleanly beside hero copy
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (camera instanceof THREE.PerspectiveCamera) {
      if (aspect < 0.65) {
        camera.fov = 54;
        camera.position.set(0.0, 7.6, 27.2);
      } else if (aspect < 1.05) {
        camera.fov = 48;
        camera.position.set(-0.6, 6.8, 24.5);
      } else {
        camera.fov = 42;
        camera.position.set(-3.2, 6.4, 22.8);
      }
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      if (aspect < 0.65) {
        controlsRef.current.target.set(0.0, 3.3, -0.8);
      } else if (aspect < 1.05) {
        controlsRef.current.target.set(-0.3, 3.6, -0.8);
      } else {
        // Slight negative X shifts island gracefully to the right of hero typography
        controlsRef.current.target.set(-2.3, 3.8, -0.6);
      }
      controlsRef.current.update();
    }
  }, [size.width, size.height, camera]);

  const palms = useMemo(() => {
    // Arranged so the Obelisk crystal & T-Rex cliff silhouette stay gloriously unobstructed
    const spots: Array<[number, number, number, number, number, number]> = [
      // [x, z, scale, rotY, lean, phase]
      [-3.15, 1.55, 1.08, 0.55, 0.52, 0.0],
      [-3.8, -0.95, 1.02, 1.4, 0.48, 1.1],
      [-2.35, -2.7, 0.9, 2.2, 0.42, 2.3],
      [1.85, 3.35, 0.86, -0.65, 0.58, 3.0],
      [5.55, 1.55, 0.94, -2.4, 0.52, 4.1],
      [2.1, -2.25, 0.92, 2.7, 0.38, 1.9],
      [-5.15, 1.4, 0.88, 0.1, 0.55, 2.8],
      [-0.85, 2.8, 0.66, -0.35, 0.48, 5.1],
    ];
    return spots.map(([x, z, scale, rotationY, lean, phase]) => ({
      pos: [x, mainIslandHeight(x, z) - 0.12, z] as [number, number, number],
      scale,
      rotationY,
      lean,
      phase,
    }));
  }, []);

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
        position={[-18, 12, -26]}
        color={MOODS.sunset.sunLightColor}
        intensity={MOODS.sunset.sunLightIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
      />
      <directionalLight
        ref={rimRef}
        position={[14, 12, 16]}
        color={MOODS.sunset.rimColor}
        intensity={MOODS.sunset.rimIntensity}
      />
      {/* Warm front-left sunset bounce light so beach sand, palms & dinos read richly */}
      <directionalLight
        position={[-10, 9, 18]}
        color={mood === 'lagoon' ? '#fff4d4' : mood === 'dusk' ? '#e879f9' : '#ffd2a1'}
        intensity={mood === 'dusk' ? 0.95 : 1.15}
      />

      <LagoonOcean mood={mood} />
      <MainIsland />
      <DistantIslets />
      <Obelisk mood={mood} />

      {palms.map((p, i) => (
        <PalmTree
          key={i}
          position={p.pos}
          scale={p.scale}
          rotationY={p.rotationY}
          lean={p.lean}
          phase={p.phase}
          frondGeo={frondGeo}
        />
      ))}

      <TRex />
      <Triceratops />
      <PteranodonFlock />
      <BeachCampfire />
      <Rocks />
      <SunsetClouds mood={mood} />
      <AmbientParticles mood={mood} />

      <OrbitControls
        ref={controlsRef}
        enabled={controlsEnabled}
        target={[0.0, 2.55, -0.4]}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.05}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.32}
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

  // On phones/tablets, leave canvas non-interactive by default so vertical swipe scrolling never traps users
  const controlsEnabled = !isTouchDevice || interactiveTouch;

  return (
    <SceneErrorBoundary fallbackSrc={fallbackSrc} alt="Caribbean's Server Islands">
      <div className="relative h-full w-full overflow-hidden bg-[#050712]">
        {/* Key-art backdrop visible immediately with zero black flash while WebGL warms up */}
        <img
          src={fallbackSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
            sceneReady ? 'opacity-0' : 'opacity-75'
          }`}
        />
        <div
          className={`relative h-full w-full transition-opacity duration-700 ${
            sceneReady ? 'opacity-100' : 'opacity-0'
          } ${
            controlsEnabled
              ? 'cursor-grab touch-none active:cursor-grabbing'
              : 'pointer-events-none touch-pan-y'
          }`}
        >
          <Canvas
            shadows
            dpr={isTouchDevice ? [1, 1.5] : [1, 1.75]}
            camera={{ position: [-3.2, 6.4, 22.8], fov: 42, near: 0.1, far: 160 }}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.12,
              powerPreference: 'default',
            }}
            style={{ touchAction: controlsEnabled ? 'none' : 'pan-y' }}
            onCreated={({ gl }) => {
              const canvas = gl.domElement;
              canvas.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
              requestAnimationFrame(() => setSceneReady(true));
            }}
          >
            <IslandWorld
              mood={mood}
              reducedMotion={reducedMotion}
              controlsEnabled={controlsEnabled}
            />
          </Canvas>
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
