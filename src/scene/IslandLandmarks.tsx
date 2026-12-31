import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { LightingMood } from '../content';
import {
  MODEL_URLS,
  MOODS,
  MOOD_COLORS,
  SUN_DIRECTION,
  mainIslandHeight,
  remapClonedMaterials,
  seededRandom,
  useNormalizedModel,
} from './config';
import {
  applyFoliageWindShader,
  createContactAOTexture,
  createGlowSpriteTexture,
  type FoliageWindUniforms,
} from './materials';
import {
  BEAM_FRAGMENT_SHADER,
  BEAM_VERTEX_SHADER,
  FLAME_FRAGMENT_SHADER,
  FLAME_VERTEX_SHADER,
} from './shaders';

/** Brushed obsidian & plasma-core ARK Obelisk with glowing halo and rising energy motes */
export function Obelisk({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const crystalRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const beamMatRef = useRef<THREE.ShaderMaterial>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const motesRef = useRef<THREE.Points>(null);

  const glowTex = useMemo(() => createGlowSpriteTexture(), []);
  useEffect(() => () => glowTex.dispose(), [glowTex]);

  const obPos = useMemo<[number, number, number]>(() => [-0.25, 3.85, -2.0], []);

  const moteData = useMemo(() => {
    const rand = seededRandom(5512);
    const count = 18;
    const base = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 0.28 + rand() * 0.85;
      base[i * 3] = Math.cos(a) * r;
      base[i * 3 + 1] = 1.2 + rand() * 9.0;
      base[i * 3 + 2] = Math.sin(a) * r;
      phases[i] = rand();
    }
    return { positions: base, phases, count };
  }, []);

  const beamUniforms = useMemo(
    () => ({
      uColor: { value: MOOD_COLORS[mood].obeliskGlow.clone() },
      uTime: { value: 0 },
    }),
    // Initialize once from the starting mood; subsequent transitions lerp in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const glowColor = MOOD_COLORS[mood].obeliskGlow;
    const k = Math.min(1, delta * 3);

    if (!reducedMotion) {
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
      }
      if (coreMatRef.current) {
        coreMatRef.current.emissiveIntensity = 2.8 + Math.sin(t * 2.8) * 0.5;
      }
      if (lightRef.current) {
        lightRef.current.intensity = 7.2 + Math.sin(t * 2.6) * 1.4;
      }
      if (haloRef.current) {
        const s = 3.4 + Math.sin(t * 2.4) * 0.35;
        haloRef.current.scale.set(s, s, 1);
        haloRef.current.position.y = 4.65 + Math.sin(t * 1.4) * 0.14;
      }
      if (motesRef.current) {
        const attr = motesRef.current.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < moteData.count; i++) {
          const y = 1.0 + ((t * 0.95 + moteData.phases[i] * 10.5) % 10.5);
          const a = moteData.phases[i] * Math.PI * 2 + t * 0.9 + y * 0.4;
          const r = 0.35 + Math.sin(y * 0.5) * 0.48;
          attr.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
        }
        attr.needsUpdate = true;
      }
    }

    if (beamMatRef.current) {
      beamMatRef.current.uniforms.uColor.value.lerp(glowColor, k);
    }
    if (coreMatRef.current) {
      coreMatRef.current.emissive.lerp(glowColor, k);
    }
    if (lightRef.current) {
      lightRef.current.color.lerp(glowColor, k);
    }
    if (haloRef.current) {
      (haloRef.current.material as THREE.SpriteMaterial).color.lerp(glowColor, k);
    }
  });

  return (
    <group position={obPos} scale={0.78}>
      <mesh position={[0, 0.16, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.45, 1.9, 0.44, 8]} />
        <meshStandardMaterial color="#1f2a3e" roughness={0.26} metalness={0.88} envMapIntensity={1.65} />
      </mesh>
      <mesh position={[0, 0.44, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[1.05, 1.32, 0.24, 8]} />
        <meshStandardMaterial color="#2a3954" roughness={0.2} metalness={0.94} envMapIntensity={1.85} />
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
              <meshStandardMaterial color="#263652" roughness={0.18} metalness={0.94} envMapIntensity={1.95} />
            </mesh>
            <mesh position={[0.56, 2.4, 0]} rotation={[0, 0, 0.14]}>
              <boxGeometry args={[0.045, 3.3, 0.1]} />
              <meshStandardMaterial color="#67e8f9" emissive="#00e5ff" emissiveIntensity={2.1} />
            </mesh>
            <mesh position={[0.4, 5.4, 0]} rotation={[0, 0, 0.085]} castShadow>
              <boxGeometry args={[0.18, 3.6, 0.3]} />
              <meshStandardMaterial color="#2c3e5e" roughness={0.16} metalness={0.95} envMapIntensity={2.05} />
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

      {/* Soft additive core halo around hovering plasma crystal */}
      <sprite ref={haloRef} position={[0, 4.65, 0]} scale={[3.4, 3.4, 1]}>
        <spriteMaterial
          map={glowTex}
          color={MOODS[mood].obeliskGlow}
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Spiraling plasma motes rising up the beam */}
      <points ref={motesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[moteData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.22}
          map={glowTex}
          color="#a5f3fc"
          transparent
          opacity={0.85}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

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
          vertexShader={BEAM_VERTEX_SHADER}
          fragmentShader={BEAM_FRAGMENT_SHADER}
        />
      </mesh>

      <pointLight ref={lightRef} position={[0, 4.6, 0.4]} color="#00f0ff" intensity={7.2} distance={16} decay={2} />
    </group>
  );
}

/** Real CC0 PBR Palm Tree Grove with GPU vertex wind bend, rippling fronds & backlit translucency */
export function RealPalmGrove({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const { scene: curvedScene } = useGLTF(MODEL_URLS.palmCurved);
  const { scene: coconutScene } = useGLTF(MODEL_URLS.palmCoconut);

  const windUniforms = useMemo<Record<'curved' | 'coconut', FoliageWindUniforms>>(
    () => ({
      curved: {
        uTime: { value: 0 },
        uMinY: { value: -0.96 },
        uHeight: { value: 1.91 },
        uSwayAmp: { value: 0.055 },
        uSunDir: { value: SUN_DIRECTION.clone() },
        uSunColor: { value: MOOD_COLORS[mood].sunColor.clone() },
      },
      coconut: {
        uTime: { value: 0 },
        uMinY: { value: -0.95 },
        uHeight: { value: 1.89 },
        uSwayAmp: { value: 0.048 },
        uSunDir: { value: SUN_DIRECTION.clone() },
        uSunColor: { value: MOOD_COLORS[mood].sunColor.clone() },
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const placements = useMemo(() => {
    const spots: Array<{
      x: number;
      z: number;
      h: number;
      rot: number;
      kind: 'curved' | 'coconut';
    }> = [
      { x: -3.25, z: 1.95, h: 4.15, rot: 0.45, kind: 'curved' },
      { x: -4.45, z: -1.25, h: 4.85, rot: 1.9, kind: 'coconut' },
      { x: -2.4, z: -2.75, h: 4.0, rot: 2.8, kind: 'curved' },
      { x: -5.65, z: 1.35, h: 3.7, rot: 0.15, kind: 'curved' },
      { x: 2.2, z: -2.4, h: 4.6, rot: -1.4, kind: 'coconut' },
      { x: 5.95, z: 0.45, h: 4.2, rot: -2.5, kind: 'curved' },
      { x: 2.45, z: 3.45, h: 3.35, rot: -0.7, kind: 'curved' },
      { x: -1.15, z: 2.95, h: 2.7, rot: 1.1, kind: 'coconut' },
    ];
    return spots.map((s) => ({
      ...s,
      pos: [s.x, Math.max(0.05, mainIslandHeight(s.x, s.z) - 0.14), s.z] as [number, number, number],
    }));
  }, []);

  const { trees, clonedMaterials } = useMemo(() => {
    const caches: Record<'curved' | 'coconut', Map<THREE.Material, THREE.Material>> = {
      curved: new Map(),
      coconut: new Map(),
    };
    const list = placements.map((p) => {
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
      remapClonedMaterials(clone, caches[p.kind], (mat) => {
        mat.side = THREE.DoubleSide;
        mat.envMapIntensity = 0.95;
        mat.normalScale.set(1.2, 1.2);
        applyFoliageWindShader(mat, windUniforms[p.kind], `palm-wind-${p.kind}-v1`);
      });
      return { ...p, obj: clone };
    });
    const allMats = [
      ...Array.from(caches.curved.values()),
      ...Array.from(caches.coconut.values()),
    ];
    return { trees: list, clonedMaterials: allMats };
  }, [curvedScene, coconutScene, placements, windUniforms]);

  useEffect(() => {
    return () => {
      clonedMaterials.forEach((mat) => mat.dispose());
    };
  }, [clonedMaterials]);

  useFrame((state, delta) => {
    const targetSun = MOOD_COLORS[mood].sunColor;
    const k = Math.min(1, delta * 2.2);
    windUniforms.curved.uSunColor.value.lerp(targetSun, k);
    windUniforms.coconut.uSunColor.value.lerp(targetSun, k);
    if (!reducedMotion) {
      const t = state.clock.elapsedTime;
      windUniforms.curved.uTime.value = t;
      windUniforms.coconut.uTime.value = t;
    }
  });

  return (
    <group>
      {trees.map((tree, idx) => (
        <group key={idx} position={tree.pos} rotation={[0, tree.rot, 0]}>
          <primitive object={tree.obj} />
        </group>
      ))}
    </group>
  );
}

/** Real Poly Haven photogrammetry coastal boulders (CC0) with contact AO & enhanced normal relief */
export function RealBoulders() {
  const { scene } = useGLTF(MODEL_URLS.rock);
  const aoTex = useMemo(() => createContactAOTexture(), []);
  useEffect(() => () => aoTex.dispose(), [aoTex]);

  const { rocks, clonedMaterials } = useMemo(() => {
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
    const cache = new Map<THREE.Material, THREE.Material>();
    const list = spots.map(([x, z, h, rot]) => {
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
      remapClonedMaterials(clone, cache, (mat) => {
        mat.normalScale.set(1.4, 1.4);
        mat.envMapIntensity = 0.88;
      });
      const yGround = mainIslandHeight(x, z);
      return {
        obj: clone,
        pos: [x, yGround - 0.3 * h, z] as [number, number, number],
        aoPos: [x, yGround + 0.03, z] as [number, number, number],
        aoSize: h * 1.9,
        rot,
      };
    });
    return { rocks: list, clonedMaterials: Array.from(cache.values()) };
  }, [scene]);

  useEffect(() => () => clonedMaterials.forEach((m) => m.dispose()), [clonedMaterials]);

  return (
    <group>
      {rocks.map((r, i) => (
        <group key={i}>
          <group position={r.pos} rotation={[0, r.rot, 0]}>
            <primitive object={r.obj} />
          </group>
          <mesh position={r.aoPos} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[r.aoSize, r.aoSize]} />
            <meshBasicMaterial map={aoTex} transparent opacity={0.48} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Real Poly Haven photogrammetry tropical ferns (CC0) with gentle breeze flutter & backlit SSS */
export function RealFerns({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const { scene } = useGLTF(MODEL_URLS.fern);

  const windUniforms = useMemo<FoliageWindUniforms>(
    () => ({
      uTime: { value: 0 },
      uMinY: { value: 0 },
      uHeight: { value: 1 },
      uSwayAmp: { value: 0.03 },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uSunColor: { value: MOOD_COLORS[mood].sunColor.clone() },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const { ferns, clonedMaterials } = useMemo(() => {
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
    const cache = new Map<THREE.Material, THREE.Material>();
    const list = spots.map(([x, z, h, rot], idx) => {
      const clone = scene.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      if (idx === 0) {
        windUniforms.uMinY.value = box.min.y;
        windUniforms.uHeight.value = Math.max(0.001, size.y);
      }
      const s = h / Math.max(0.001, size.y);
      clone.scale.setScalar(s);
      clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
      remapClonedMaterials(clone, cache, (mat) => {
        mat.side = THREE.DoubleSide;
        mat.normalScale.set(1.2, 1.2);
        applyFoliageWindShader(mat, windUniforms, 'fern-wind-v1');
      });
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = false;
          child.receiveShadow = true;
        }
      });
      return {
        obj: clone,
        pos: [x, mainIslandHeight(x, z) - 0.08, z] as [number, number, number],
        rot,
      };
    });
    return { ferns: list, clonedMaterials: Array.from(cache.values()) };
  }, [scene, windUniforms]);

  useEffect(() => {
    return () => {
      clonedMaterials.forEach((mat) => mat.dispose());
    };
  }, [clonedMaterials]);

  useFrame((state, delta) => {
    windUniforms.uSunColor.value.lerp(MOOD_COLORS[mood].sunColor, Math.min(1, delta * 2.2));
    if (!reducedMotion) {
      windUniforms.uTime.value = state.clock.elapsedTime;
    }
  });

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

/** Living CC0 stone-ringed campfire with volumetric animated flames, rising sparks, smoke & contact AO */
export function RealCampfire({ reducedMotion }: { reducedMotion: boolean }) {
  const model = useNormalizedModel(MODEL_URLS.campfire, 0.72, { envIntensity: 0.9 });
  const lightRef = useRef<THREE.PointLight>(null);
  const emberRef = useRef<THREE.Points>(null);
  const smokeRef = useRef<THREE.Points>(null);

  const glowTex = useMemo(() => createGlowSpriteTexture(), []);
  const aoTex = useMemo(() => createContactAOTexture(), []);
  useEffect(() => {
    return () => {
      glowTex.dispose();
      aoTex.dispose();
    };
  }, [glowTex, aoTex]);

  const flameUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const emberData = useMemo(() => {
    const rand = seededRandom(8842);
    const count = 12;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      seeds[i] = rand();
      positions[i * 3 + 1] = 0.25 + rand() * 1.4;
    }
    return { positions, seeds, count };
  }, []);

  const smokeData = useMemo(() => {
    const rand = seededRandom(3319);
    const count = 8;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      seeds[i] = rand();
      positions[i * 3 + 1] = 0.6 + rand() * 2.2;
    }
    return { positions, seeds, count };
  }, []);

  const pos = useMemo<[number, number, number]>(() => {
    const x = -1.65;
    const z = 2.85;
    return [x, Math.max(0.16, mainIslandHeight(x, z) - 0.08), z];
  }, []);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (lightRef.current) {
      lightRef.current.intensity = 5.2 + Math.sin(t * 11) * 0.9 + Math.cos(t * 17) * 0.55;
    }
    flameUniforms.uTime.value = t;
    if (emberRef.current) {
      const attr = emberRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < emberData.count; i++) {
        const s = emberData.seeds[i];
        const life = (t * 0.52 + s) % 1;
        const y = 0.28 + life * 1.7;
        const swirl = life * 4.5 + s * Math.PI * 2;
        const r = 0.06 + life * 0.28;
        attr.setXYZ(i, Math.cos(swirl) * r + life * 0.14, y, Math.sin(swirl) * r);
      }
      attr.needsUpdate = true;
    }
    if (smokeRef.current) {
      const attr = smokeRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < smokeData.count; i++) {
        const s = smokeData.seeds[i];
        const life = (t * 0.18 + s) % 1;
        attr.setXYZ(
          i,
          Math.sin(t * 0.6 + s * 6.0) * 0.16 + life * 0.65,
          0.65 + life * 2.5,
          Math.cos(t * 0.5 + s * 6.0) * 0.14 - life * 0.25,
        );
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group position={pos}>
      <primitive object={model} />

      {/* Grounded contact AO shadow ring */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.65, 1.65]} />
        <meshBasicMaterial map={aoTex} transparent opacity={0.58} depthWrite={false} />
      </mesh>

      {/* Crossed animated volumetric flame planes */}
      {[0, Math.PI / 3, (Math.PI * 2) / 3].map((rot, idx) => (
        <mesh key={idx} position={[0, 0.54, 0]} rotation={[0, rot, 0]}>
          <planeGeometry args={[0.58, 0.72, 1, 8]} />
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            uniforms={flameUniforms}
            vertexShader={FLAME_VERTEX_SHADER}
            fragmentShader={FLAME_FRAGMENT_SHADER}
          />
        </mesh>
      ))}

      {/* Glowing embers base */}
      <sprite position={[0, 0.34, 0]} scale={[0.9, 0.65, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#ff8a2b"
          transparent
          opacity={0.72}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>

      {/* Rising glowing spark embers */}
      <points ref={emberRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[emberData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.095}
          map={glowTex}
          color="#ffcc66"
          transparent
          opacity={0.95}
          sizeAttenuation
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Soft curling smoke plume */}
      <points ref={smokeRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[smokeData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.85}
          map={glowTex}
          color="#8a8694"
          transparent
          opacity={0.14}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      <pointLight ref={lightRef} position={[0, 0.72, 0]} color="#ff8e42" intensity={5.2} distance={9.5} decay={2} />
    </group>
  );
}
