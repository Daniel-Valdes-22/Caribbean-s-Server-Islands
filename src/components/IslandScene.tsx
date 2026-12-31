import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, useProgress } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type { LightingMood } from '../content';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import {
  MOODS,
  MOOD_COLORS,
  detectWebGL,
  preloadIslandAssets,
} from '../scene/config';
import {
  AmbientParticles,
  CoastalMist,
  DistantIslets,
  LagoonOcean,
  MainIsland,
  SunsetSky,
} from '../scene/IslandEnvironment';
import {
  Obelisk,
  RealBoulders,
  RealCampfire,
  RealFerns,
  RealPalmGrove,
} from '../scene/IslandLandmarks';
import {
  RealBrachiosaurus,
  RealPterodactylFlock,
  RealTRex,
  RealTriceratops,
} from '../scene/Dinosaurs';

interface IslandSceneProps {
  mood: LightingMood;
  fallbackSrc: string;
  fallbackAlt?: string;
  loadingLabel?: string;
  interactiveTouch?: boolean;
  isTouchDevice?: boolean;
}

/** Triggers a one-shot static shadow map bake when a progressive Suspense stage mounts */
function ShadowRefresh() {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      gl.shadowMap.needsUpdate = true;
      invalidate();
    });
    return () => cancelAnimationFrame(id);
  }, [gl, invalidate]);
  return null;
}

/** Signals the canvas fade-in immediately once frame 1 mounts */
function ReadySignal({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    const id = requestAnimationFrame(() => onReady());
    return () => cancelAnimationFrame(id);
  }, [onReady]);
  return null;
}

/** Zero-download procedural Lightformer environments for instant load & snappy mood switching */
function MoodEnvironment({ mood }: { mood: LightingMood }) {
  if (mood === 'dusk') {
    return (
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#67e8f9"
          position={[12, 8, 10]}
          scale={[18, 10, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#ff4f8b"
          position={[-14, 5, -12]}
          scale={[20, 10, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.2}
          color="#818cf8"
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          color="#0e1d36"
          position={[0, -6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[30, 30, 1]}
        />
      </Environment>
    );
  }

  if (mood === 'lagoon') {
    return (
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="circle"
          intensity={3.0}
          color="#fff6d6"
          position={[-12, 11, -18]}
          scale={10}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#7dd3fc"
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[32, 32, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#14ebd5"
          position={[12, 2, 10]}
          scale={[20, 8, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#bae6fd"
          position={[-10, 3, 14]}
          scale={[22, 10, 1]}
          target={[0, 0, 0]}
        />
      </Environment>
    );
  }

  // Rich golden/coral/cyan sunset rig — replaces the 1.44 MB HDRI download & RGBE parse
  return (
    <Environment resolution={128} frames={1}>
      <Lightformer
        form="circle"
        intensity={3.2}
        color="#ffd89e"
        position={[-14, 8, -20]}
        scale={12}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.5}
        color="#ff7a8a"
        position={[0, 5, -18]}
        scale={[30, 10, 1]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={1.1}
        color="#c084fc"
        position={[0, 14, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[28, 28, 1]}
      />
      <Lightformer
        form="rect"
        intensity={1.0}
        color="#48e5ff"
        position={[14, 6, 12]}
        scale={[18, 10, 1]}
        target={[0, 0, 0]}
      />
      <Lightformer
        form="rect"
        intensity={0.55}
        color="#2a4842"
        position={[0, -6, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[30, 30, 1]}
      />
    </Environment>
  );
}

/** Subtle non-blocking streaming progress pill shown only while models are downloading */
function LoadingPill({ label }: { label: string }) {
  const { active, progress } = useProgress();
  const rounded = Math.min(100, Math.round(progress));
  const visible = active && rounded < 100;

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none absolute bottom-24 right-5 z-[2] transition-opacity duration-500 sm:bottom-20 sm:right-8 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="glass-pill flex items-center gap-2.5 rounded-full px-3.5 py-2 text-[11px] font-bold text-white/85">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#00e5ff] shadow-[0_0_10px_#00e5ff]" />
        <span>{label}</span>
        <span className="w-8 text-right font-mono text-[#67e8f9]">{rounded}%</span>
      </div>
    </div>
  );
}

function IslandWorld({
  mood,
  reducedMotion,
  controlsEnabled,
  isTouchDevice,
  onReady,
}: {
  mood: LightingMood;
  reducedMotion: boolean;
  controlsEnabled: boolean;
  isTouchDevice: boolean;
  onReady: () => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const fogRef = useRef<THREE.Fog>(null);
  const sunLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const rimRef = useRef<THREE.DirectionalLight>(null);
  const lastBucketRef = useRef<'portrait' | 'tablet' | 'desktop' | null>(null);
  const { scene, camera, size, gl, invalidate } = useThree();

  // Disable per-frame shadow re-rendering; static sun shadows bake once per Suspense stage.
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  // Trigger a redraw when mood or reducedMotion updates while frameloop is 'demand'
  useEffect(() => {
    invalidate();
  }, [mood, reducedMotion, invalidate]);

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const bucket: 'portrait' | 'tablet' | 'desktop' =
      aspect < 0.65 ? 'portrait' : aspect < 1.05 ? 'tablet' : 'desktop';
    // Only re-frame when crossing a layout breakpoint so mobile URL-bar resizes never snap the camera.
    if (lastBucketRef.current === bucket) return;
    lastBucketRef.current = bucket;

    if (camera instanceof THREE.PerspectiveCamera) {
      if (bucket === 'portrait') {
        camera.fov = 54;
        camera.position.set(0.0, 7.6, 27.6);
      } else if (bucket === 'tablet') {
        camera.fov = 48;
        camera.position.set(-0.6, 6.8, 24.8);
      } else {
        camera.fov = 42;
        camera.position.set(-3.4, 6.2, 23.0);
      }
      camera.updateProjectionMatrix();
    }
    if (controlsRef.current) {
      if (bucket === 'portrait') {
        controlsRef.current.target.set(0.0, 3.3, -0.8);
      } else if (bucket === 'tablet') {
        controlsRef.current.target.set(-0.3, 3.6, -0.8);
      } else {
        controlsRef.current.target.set(-2.3, 3.65, -0.6);
      }
      controlsRef.current.update();
    }
  }, [size.width, size.height, camera]);

  useEffect(() => {
    const fog = new THREE.Fog(MOODS[mood].fogColor, MOODS[mood].fogNear, MOODS[mood].fogFar);
    scene.fog = fog;
    scene.environmentIntensity = MOODS[mood].envIntensity;
    fogRef.current = fog;
    return () => {
      if (scene.fog === fog) scene.fog = null;
      fogRef.current = null;
    };
    // Only create/dispose fog when the scene changes; mood updates lerp in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  useFrame((_, delta) => {
    const target = MOODS[mood];
    const targetColors = MOOD_COLORS[mood];
    const k = Math.min(1, delta * 2.2);

    scene.environmentIntensity = THREE.MathUtils.lerp(
      scene.environmentIntensity,
      target.envIntensity,
      k,
    );

    if (fogRef.current) {
      fogRef.current.color.lerp(targetColors.fogColor, k);
      fogRef.current.near = THREE.MathUtils.lerp(fogRef.current.near, target.fogNear, k);
      fogRef.current.far = THREE.MathUtils.lerp(fogRef.current.far, target.fogFar, k);
    }
    if (sunLightRef.current) {
      sunLightRef.current.color.lerp(targetColors.sunLightColor, k);
      sunLightRef.current.intensity = THREE.MathUtils.lerp(
        sunLightRef.current.intensity,
        target.sunLightIntensity,
        k,
      );
    }
    if (fillLightRef.current) {
      fillLightRef.current.color.lerp(targetColors.fillLightColor, k);
      fillLightRef.current.intensity = THREE.MathUtils.lerp(
        fillLightRef.current.intensity,
        target.fillLightIntensity,
        k,
      );
    }
    if (hemiRef.current) {
      hemiRef.current.color.lerp(targetColors.hemiSky, k);
      hemiRef.current.groundColor.lerp(targetColors.hemiGround, k);
      hemiRef.current.intensity = THREE.MathUtils.lerp(hemiRef.current.intensity, target.hemiIntensity, k);
    }
    if (rimRef.current) {
      rimRef.current.color.lerp(targetColors.rimColor, k);
      rimRef.current.intensity = THREE.MathUtils.lerp(rimRef.current.intensity, target.rimIntensity, k);
    }
  });

  return (
    <>
      {/* Frame 1 (0 KB download): Sky, ocean, mist, islets, obelisk & procedural mood environment */}
      <MoodEnvironment mood={mood} />
      <SunsetSky mood={mood} reducedMotion={reducedMotion} />

      <hemisphereLight
        ref={hemiRef}
        color={MOODS[mood].hemiSky}
        groundColor={MOODS[mood].hemiGround}
        intensity={MOODS[mood].hemiIntensity}
      />
      <directionalLight
        ref={sunLightRef}
        position={[-16, 13, -24]}
        color={MOODS[mood].sunLightColor}
        intensity={MOODS[mood].sunLightIntensity}
        castShadow
        shadow-mapSize={isTouchDevice ? [512, 512] : [1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
        shadow-radius={2.2}
      />
      <directionalLight
        ref={fillLightRef}
        position={[-10, 9, 18]}
        color={MOODS[mood].fillLightColor}
        intensity={MOODS[mood].fillLightIntensity}
      />
      <directionalLight
        ref={rimRef}
        position={[14, 12, 16]}
        color={MOODS[mood].rimColor}
        intensity={MOODS[mood].rimIntensity}
      />

      <LagoonOcean mood={mood} reducedMotion={reducedMotion} />
      <CoastalMist mood={mood} reducedMotion={reducedMotion} />
      <DistantIslets />
      <Obelisk mood={mood} reducedMotion={reducedMotion} />
      <AmbientParticles mood={mood} reducedMotion={reducedMotion} />
      <ReadySignal onReady={onReady} />

      {/* Stage 1 (~103 KB): Main Island terrain appears almost instantly */}
      <Suspense fallback={null}>
        <MainIsland reducedMotion={reducedMotion} />
        <ShadowRefresh />
      </Suspense>

      {/* Stage 2: Hero dinosaurs, palms & soaring pteranodons stream in independently */}
      <Suspense fallback={null}>
        <RealTRex mood={mood} reducedMotion={reducedMotion} />
        <ShadowRefresh />
      </Suspense>
      <Suspense fallback={null}>
        <RealTriceratops mood={mood} reducedMotion={reducedMotion} />
        <ShadowRefresh />
      </Suspense>
      <Suspense fallback={null}>
        <RealPterodactylFlock mood={mood} reducedMotion={reducedMotion} />
      </Suspense>
      <Suspense fallback={null}>
        <RealPalmGrove mood={mood} reducedMotion={reducedMotion} />
        <ShadowRefresh />
      </Suspense>

      {/* Stage 3: Secondary atmosphere & landmarks pop in without blocking hero interaction */}
      <Suspense fallback={null}>
        <RealBrachiosaurus mood={mood} reducedMotion={reducedMotion} />
        <ShadowRefresh />
      </Suspense>
      <Suspense fallback={null}>
        <RealBoulders />
        <ShadowRefresh />
      </Suspense>
      <Suspense fallback={null}>
        <RealFerns mood={mood} reducedMotion={reducedMotion} />
      </Suspense>
      <Suspense fallback={null}>
        <RealCampfire reducedMotion={reducedMotion} />
        <ShadowRefresh />
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        enabled={controlsEnabled}
        target={[-2.3, 3.65, -0.6]}
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.095}
        autoRotate={!reducedMotion}
        autoRotateSpeed={0.32}
        minPolarAngle={Math.PI * 0.24}
        maxPolarAngle={Math.PI * 0.465}
        rotateSpeed={0.82}
      />
    </>
  );
}

export function IslandScene({
  mood,
  fallbackSrc,
  fallbackAlt = "Caribbean's Server Islands",
  loadingLabel = 'Loading 3D island…',
  interactiveTouch = false,
  isTouchDevice = false,
}: IslandSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglReady, setWebglReady] = useState<boolean>(() => detectWebGL());
  const [contextLost, setContextLost] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [inView, setInView] = useState(true);
  const canvasCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const supported = detectWebGL();
    setWebglReady(supported);
    if (supported) {
      preloadIslandAssets();
    }

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    return undefined;
  }, []);

  // Pause continuous rendering when the hero scrolls out of view to save battery.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [webglReady, contextLost]);

  useEffect(() => {
    return () => {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    };
  }, []);

  if (!webglReady || contextLost) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#050712]">
        <img
          src={fallbackSrc}
          alt={fallbackAlt}
          className="h-full w-full object-cover object-center opacity-85"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050712] via-[#050712]/25 to-[#050712]/50" />
      </div>
    );
  }

  const controlsEnabled = !isTouchDevice || interactiveTouch;

  return (
    <SceneErrorBoundary fallbackSrc={fallbackSrc} alt={fallbackAlt}>
      <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#050712]">
        {/* Key-art backdrop fades out immediately as frame 1 sky/ocean/obelisk mount */}
        <img
          src={fallbackSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
            sceneReady ? 'opacity-0' : 'opacity-78'
          }`}
        />
        <LoadingPill label={loadingLabel} />
        <div
          className={`relative h-full w-full transition-opacity duration-500 ${
            sceneReady ? 'opacity-100' : 'opacity-0'
          } ${
            controlsEnabled
              ? 'cursor-grab touch-none active:cursor-grabbing'
              : 'pointer-events-none touch-pan-y'
          }`}
        >
          <Canvas
            frameloop={inView ? 'always' : 'demand'}
            shadows={{ type: THREE.PCFShadowMap }}
            dpr={isTouchDevice ? [1, 1] : [1, 1.25]}
            camera={{ position: [-3.4, 6.2, 23.0], fov: 42, near: 0.1, far: 170 }}
            gl={{
              antialias: true,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
              powerPreference: 'high-performance',
            }}
            style={{ touchAction: controlsEnabled ? 'none' : 'pan-y' }}
            onCreated={({ gl }) => {
              canvasCleanupRef.current?.();
              const canvas = gl.domElement;
              const onContextLost = (e: Event) => {
                e.preventDefault();
                setContextLost(true);
              };
              canvas.addEventListener('webglcontextlost', onContextLost);
              canvasCleanupRef.current = () => {
                canvas.removeEventListener('webglcontextlost', onContextLost);
              };
            }}
          >
            <IslandWorld
              mood={mood}
              reducedMotion={reducedMotion}
              controlsEnabled={controlsEnabled}
              isTouchDevice={isTouchDevice}
              onReady={() => setSceneReady(true)}
            />
          </Canvas>
        </div>
      </div>
    </SceneErrorBoundary>
  );
}
