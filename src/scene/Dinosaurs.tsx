import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { LightingMood } from '../content';
import { MODEL_URLS, MOOD_COLORS, SUN_DIRECTION, mainIslandHeight, remapClonedMaterials } from './config';
import {
  applyDinoLifeShader,
  applyPteranodonFlapShader,
  createContactAOTexture,
  type DinoLifeUniforms,
  type PteranodonFlapUniforms,
} from './materials';

/** Shared helper for grounded hero dinosaurs with GPU breathing/sway & contact AO shadow */
function useLivingHeroDino(
  url: string,
  targetHeight: number,
  options: { phase: number; strength: number; envIntensity: number; roughnessBoost: number },
) {
  const { scene } = useGLTF(url);
  const uniforms = useMemo<DinoLifeUniforms>(
    () => ({
      uTime: { value: 0 },
      uMinY: { value: -0.8 },
      uHeight: { value: 1.6 },
      uPhase: { value: options.phase },
      uStrength: { value: options.strength },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uSunColor: { value: MOOD_COLORS.sunset.sunColor.clone() },
    }),
    [options.phase, options.strength],
  );

  const { pivot, clonedMaterials, footprint } = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    uniforms.uMinY.value = box.min.y;
    uniforms.uHeight.value = Math.max(0.001, size.y);

    const s = targetHeight / Math.max(0.001, size.y);
    clone.scale.setScalar(s);
    clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);

    const cache = new Map<THREE.Material, THREE.Material>();
    remapClonedMaterials(clone, cache, (mat) => {
      mat.envMapIntensity = options.envIntensity;
      mat.roughness = THREE.MathUtils.clamp(mat.roughness * options.roughnessBoost, 0.18, 1);
      mat.normalScale.set(1.38, 1.38);
      applyDinoLifeShader(mat, uniforms);
    });

    const group = new THREE.Group();
    group.add(clone);
    return {
      pivot: group,
      clonedMaterials: Array.from(cache.values()),
      footprint: [size.x * s * 1.45, size.z * s * 0.95] as [number, number],
    };
  }, [scene, targetHeight, options.envIntensity, options.roughnessBoost, uniforms]);

  useEffect(() => () => clonedMaterials.forEach((m) => m.dispose()), [clonedMaterials]);

  return { pivot, uniforms, footprint };
}

/** Real CC0 PBR T-Rex perched majestically on the sunlit right cliff ridge */
export function RealTRex({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const { pivot, uniforms, footprint } = useLivingHeroDino(MODEL_URLS.trex, 2.55, {
    phase: 0.0,
    strength: 1.0,
    envIntensity: 0.72,
    roughnessBoost: 1.04,
  });
  const aoTex = useMemo(() => createContactAOTexture(), []);
  useEffect(() => () => aoTex.dispose(), [aoTex]);

  const pos = useMemo<[number, number, number]>(() => {
    const x = 4.35;
    const z = 1.1;
    return [x, mainIslandHeight(x, z) - 0.06, z];
  }, []);

  useFrame((state, delta) => {
    uniforms.uSunColor.value.lerp(MOOD_COLORS[mood].sunColor, Math.min(1, delta * 2.2));
    if (!reducedMotion) {
      uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group position={pos} rotation={[0, -1.78, 0]}>
      <primitive object={pivot} />
      <mesh position={[0, 0.08, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={footprint} />
        <meshBasicMaterial map={aoTex} transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Real CC0 museum-grade PBR Triceratops grazing by the left coastal palms & ferns */
export function RealTriceratops({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const { pivot, uniforms, footprint } = useLivingHeroDino(MODEL_URLS.triceratops, 1.56, {
    phase: 1.7,
    strength: 0.85,
    envIntensity: 0.76,
    roughnessBoost: 1.03,
  });
  const aoTex = useMemo(() => createContactAOTexture(), []);
  useEffect(() => () => aoTex.dispose(), [aoTex]);

  const pos = useMemo<[number, number, number]>(() => {
    const x = -4.1;
    const z = 1.25;
    return [x, mainIslandHeight(x, z) - 0.06, z];
  }, []);

  useFrame((state, delta) => {
    uniforms.uSunColor.value.lerp(MOOD_COLORS[mood].sunColor, Math.min(1, delta * 2.2));
    if (!reducedMotion) {
      uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group position={pos} rotation={[0, 1.02, 0]}>
      <primitive object={pivot} />
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={footprint} />
        <meshBasicMaterial map={aoTex} transparent opacity={0.56} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Real CC0 PBR Brachiosaurus silhouetted gracefully behind the tropical treeline */
export function RealBrachiosaurus({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const { pivot, uniforms, footprint } = useLivingHeroDino(MODEL_URLS.brachiosaurus, 3.25, {
    phase: 3.1,
    strength: 0.95,
    envIntensity: 0.7,
    roughnessBoost: 1.05,
  });
  const aoTex = useMemo(() => createContactAOTexture(), []);
  useEffect(() => () => aoTex.dispose(), [aoTex]);

  const pos = useMemo<[number, number, number]>(() => {
    const x = -1.9;
    const z = -1.75;
    return [x, mainIslandHeight(x, z) - 0.1, z];
  }, []);

  useFrame((state, delta) => {
    uniforms.uSunColor.value.lerp(MOOD_COLORS[mood].sunColor, Math.min(1, delta * 2.2));
    if (!reducedMotion) {
      uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  return (
    <group position={pos} rotation={[0, 0.65, 0]}>
      <primitive object={pivot} />
      <mesh position={[0, 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={footprint} />
        <meshBasicMaterial map={aoTex} transparent opacity={0.52} depthWrite={false} />
      </mesh>
    </group>
  );
}

interface PteroConfig {
  radius: number;
  height: number;
  speed: number;
  phase: number;
  wingspan: number;
  flapRate: number;
  glideOffset: number;
}

/**
 * Flock of Pteranodons with TRUE articulated GPU wing-flapping (shoulder hinge + wrist lag),
 * alternating active wingbeat bursts and thermal soaring glides, and backlit sunset membranes.
 */
export function RealPterodactylFlock({ mood, reducedMotion }: { mood: LightingMood; reducedMotion: boolean }) {
  const { scene } = useGLTF(MODEL_URLS.pterodactyl);

  const configs = useMemo<PteroConfig[]>(
    () => [
      { radius: 8.2, height: 8.6, speed: 0.29, phase: 0.3, wingspan: 3.35, flapRate: 4.9, glideOffset: 0.0 },
      { radius: 10.6, height: 10.1, speed: -0.22, phase: 2.1, wingspan: 2.85, flapRate: 4.4, glideOffset: 2.6 },
      { radius: 6.9, height: 7.3, speed: 0.34, phase: 4.1, wingspan: 2.6, flapRate: 5.4, glideOffset: 4.1 },
      { radius: 12.2, height: 9.4, speed: 0.19, phase: 5.2, wingspan: 3.05, flapRate: 4.1, glideOffset: 1.4 },
    ],
    [],
  );

  const flock = useMemo(() => {
    const allMats: THREE.Material[] = [];
    const items = configs.map((c) => {
      const clone = scene.clone(true);
      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      // Scale by true WINGSPAN (size.x), NOT vertical pose height!
      const s = c.wingspan / Math.max(0.001, size.x);
      clone.scale.setScalar(s);
      clone.position.set(-center.x * s, -center.y * s, -center.z * s);

      const uniforms: PteranodonFlapUniforms = {
        uFlapAngle: { value: 0 },
        uWristAngle: { value: 0 },
        // Flatten resting V-dihedral slightly so gliding pose looks natural & aerodynamic
        uWingFlatten: { value: 0.34 },
        uSunDir: { value: SUN_DIRECTION.clone() },
        uSunColor: { value: MOOD_COLORS.sunset.sunColor.clone() },
      };

      const cache = new Map<THREE.Material, THREE.Material>();
      remapClonedMaterials(clone, cache, (mat) => {
        mat.side = THREE.DoubleSide;
        mat.normalScale.set(1.25, 1.25);
        mat.envMapIntensity = 0.78;
        applyPteranodonFlapShader(mat, uniforms);
      });
      clone.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = false;
          child.receiveShadow = false;
        }
      });
      allMats.push(...Array.from(cache.values()));

      return { ...c, obj: clone, uniforms };
    });
    return { items, allMats };
  }, [scene, configs]);

  useEffect(() => () => flock.allMats.forEach((m) => m.dispose()), [flock]);

  return (
    <group>
      {flock.items.map((item, i) => (
        <FlappingPtero
          key={i}
          {...item}
          mood={mood}
          reducedMotion={reducedMotion}
        />
      ))}
    </group>
  );
}

function FlappingPtero({
  obj,
  uniforms,
  radius,
  height,
  speed,
  phase,
  flapRate,
  glideOffset,
  mood,
  reducedMotion,
}: PteroConfig & {
  obj: THREE.Object3D;
  uniforms: PteranodonFlapUniforms;
  mood: LightingMood;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const initializedRef = useRef(false);

  useFrame((state, delta) => {
    if (!ref.current) return;
    uniforms.uSunColor.value.lerp(MOOD_COLORS[mood].sunColor, Math.min(1, delta * 2.2));

    if (reducedMotion && initializedRef.current) return;
    initializedRef.current = true;

    const elapsed = reducedMotion ? 0 : state.clock.elapsedTime;
    const t = elapsed * speed + phase;

    // Alternating cycle: ~60% deep active wingbeat bursts, ~40% graceful thermal soaring glides
    const cycle = (elapsed * 0.24 + glideOffset) % (Math.PI * 2);
    const flapActivity = THREE.MathUtils.smoothstep(Math.sin(cycle), -0.35, 0.35);

    const beatPhase = elapsed * flapRate + phase * 3.1;
    // Asymmetric power-stroke curve (stronger snappy downstroke, softer arched upstroke)
    const rawBeat = Math.sin(beatPhase) + 0.22 * Math.sin(beatPhase * 2.0 - 0.6);
    const glideSway = Math.sin(elapsed * 0.9 + phase) * 0.08;
    const flapAngle = rawBeat * 0.56 * flapActivity + glideSway * (1 - flapActivity);

    // Outer wrist/wingtip follows the shoulder with realistic aerodynamic lag
    const wristRaw = Math.sin(beatPhase - 0.68) + 0.16 * Math.sin((beatPhase - 0.68) * 2.0);
    const wristAngle = wristRaw * 0.34 * flapActivity;

    uniforms.uFlapAngle.value = flapAngle;
    uniforms.uWristAngle.value = wristAngle;

    // Subtle lift heave opposite the downstroke for physical realism
    const heave = -Math.sin(beatPhase) * 0.14 * flapActivity;

    const x = Math.cos(t) * radius;
    const z = Math.sin(t) * radius * 0.76 - 1.3;
    const y = height + Math.sin(t * 1.9) * 0.58 + heave;
    ref.current.position.set(x, y, z);

    const step = Math.sign(speed) * 0.09;
    const nx = Math.cos(t + step) * radius;
    const nz = Math.sin(t + step) * radius * 0.76 - 1.3;
    const ny = height + Math.sin((t + step) * 1.9) * 0.58 + heave * 0.6;
    ref.current.lookAt(nx, ny, nz);

    // Natural inward soaring bank aligned with turn direction
    const bankDir = Math.sign(speed);
    ref.current.rotation.z += bankDir * 0.26 + Math.sin(t * 1.3) * 0.08;
  });

  return (
    <group ref={ref}>
      <primitive object={obj} />
    </group>
  );
}
