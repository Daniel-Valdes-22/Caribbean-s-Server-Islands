export const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SKY_FRAGMENT_SHADER = /* glsl */ `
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

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += a * noise2(p);
      p = rot * p * 2.05 + vec2(1.7, -1.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    vec3 sunDir = normalize(uSunDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Rayleigh-inspired vertical atmosphere gradient
    vec3 col = mix(uHorizon, uLow, smoothstep(0.0, 0.14, h));
    col = mix(col, uMid, smoothstep(0.10, 0.42, h));
    col = mix(col, uZenith, smoothstep(0.32, 0.90, h));

    if (dir.y < 0.0) {
      col = mix(uHorizon * 0.62, uZenith * 0.30, smoothstep(0.0, -0.35, dir.y));
    }

    // Mie forward-scattering golden atmospheric bloom concentrated near horizon sun azimuth
    float sunDot = max(dot(dir, sunDir), 0.0001);
    float horizonBand = exp(-abs(dir.y) * 5.2);
    float mieWide = pow(sunDot, 4.0) * horizonBand * 0.38;
    float mieTight = pow(sunDot, 16.0) * 0.45 + pow(sunDot, 96.0) * 0.65;
    col += uSunColor * (mieWide + mieTight * smoothstep(-0.08, 0.08, dir.y));

    // Crisp sun disk with warm solar corona
    float disk = smoothstep(0.9954, 0.9972, sunDot);
    col = mix(col, mix(uSunColor, vec3(1.0, 0.99, 0.95), 0.55), disk * smoothstep(-0.02, 0.03, dir.y));

    // Multi-layered volumetric sunset clouds (3-octave fast path)
    if (dir.y > 0.015) {
      vec2 uv = dir.xz / (dir.y + 0.16) * 1.35;
      uv.x += uTime * 0.007;

      float c = fbm3(uv + vec2(2.3, -1.1));
      float cMask = smoothstep(0.45, 0.76, c) * smoothstep(0.018, 0.14, dir.y) * (1.0 - smoothstep(0.52, 0.90, h));
      if (cMask > 0.005) {
        float cOffset = fbm3(uv + sunDir.xz * 0.22 + vec2(2.3, -1.1));
        float lightVal = clamp((c - cOffset) * 2.6 + 0.52 + pow(sunDot, 3.0) * 0.45, 0.0, 1.0);
        vec3 cloudShade = mix(uZenith * 1.05, uMid * 0.65, 0.5);
        vec3 cloudLit = mix(uLow * 1.05, uSunColor * 1.15, 0.48 + pow(sunDot, 2.0) * 0.45);
        vec3 cloudCol = mix(cloudShade, cloudLit, smoothstep(0.18, 0.86, lightVal));
        float rim = (1.0 - smoothstep(0.45, 0.62, c)) * smoothstep(0.38, 0.46, c) * pow(sunDot, 3.0);
        cloudCol += uSunColor * rim * 1.8;
        col = mix(col, cloudCol, cMask * 0.76);
      }
    }

    // Crisp pinpoint stars twinkling softly near zenith
    if (h > 0.18 && uStarOpacity > 0.01) {
      vec3 cell = floor(dir * 185.0);
      float rnd = hash(cell);
      if (rnd > 0.9968) {
        float twinkle = 0.62 + 0.38 * sin(uTime * 2.1 + rnd * 140.0);
        float sizeMask = smoothstep(0.9968, 0.9996, rnd);
        col += vec3(0.94, 0.97, 1.0) * twinkle * (0.45 + sizeMask * 0.7) * smoothstep(0.18, 0.55, h) * uStarOpacity;
      }
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying float vWaveHeight;

  void main() {
    vec3 pos = position;
    // Multi-directional crossed ocean swell (3 Gerstner-inspired waves)
    float w1 = sin(pos.x * 0.42 + pos.y * 0.18 + uTime * 0.92) * 0.068;
    float w2 = sin(pos.x * -0.28 + pos.y * 0.55 + uTime * 1.18) * 0.044;
    float w3 = cos(pos.x * 1.15 - pos.y * 0.92 + uTime * 1.65) * 0.022;
    float w4 = sin(pos.x * 2.25 + pos.y * 1.85 - uTime * 2.05) * 0.010;
    float w = w1 + w2 + w3 + w4;
    pos.z += w;
    vWaveHeight = w;
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorldPos = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uSunColor;
  uniform vec3 uHorizon;
  uniform vec3 uSkyMid;
  uniform vec3 uSunDir;
  uniform sampler2D uHeightMap;
  varying vec3 vWorldPos;
  varying float vWaveHeight;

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

  // Animated Voronoi-like reef caustic network shimmering across shallow submerged sand
  float caustics(vec2 p, float t) {
    float c1 = abs(sin(p.x * 2.8 + sin(p.y * 2.1 + t * 1.1) * 1.1 + t * 0.8));
    float c2 = abs(sin(p.y * 3.1 + sin(p.x * 2.4 - t * 0.9) * 1.2 - t * 0.7));
    float net = pow(1.0 - min(c1, c2), 4.0);
    return net;
  }

  void main() {
    vec2 p = vWorldPos.xz;

    // Sample the EXACT baked mainIslandHeight across [-10, 10] x [-10, 10]
    vec2 hUv = p / 20.0 + 0.5;
    float inBounds = step(0.0, hUv.x) * step(hUv.x, 1.0) * step(0.0, hUv.y) * step(hUv.y, 1.0);
    float rawH = texture2D(uHeightMap, clamp(hUv, 0.0, 1.0)).r;
    float terrainH = mix(-2.0, 5.0, rawH);
    float waterDepth = inBounds > 0.5 ? max(0.0, -terrainH) : 2.0;

    // 2-octave fast procedural wave normal for crisp sparkle & high FPS
    vec2 uv1 = p * 0.85 + vec2(uTime * 0.14, -uTime * 0.09);
    vec2 uv2 = p * 2.10 + vec2(-uTime * 0.21, uTime * 0.18);
    float n1 = noise2(uv1);
    float n2 = noise2(uv2);
    float nx = (noise2(uv1 + vec2(0.05, 0.0)) - n1) * 2.2
             + (noise2(uv2 + vec2(0.05, 0.0)) - n2) * 1.3;
    float nz = (noise2(uv1 + vec2(0.0, 0.05)) - n1) * 2.2
             + (noise2(uv2 + vec2(0.0, 0.05)) - n2) * 1.3;
    vec3 n = normalize(vec3(-nx, 1.0, -nz));

    // Beer-Lambert-inspired shallow turquoise reef -> deep ocean color absorption
    float distFromCenter = length(p * vec2(0.85, 1.0));
    float shallowByDepth = 1.0 - smoothstep(0.08, 1.65, waterDepth);
    float shallowByRadius = (1.0 - smoothstep(6.0, 18.5, distFromCenter)) * 0.55;
    float shallowMix = clamp(max(shallowByDepth, shallowByRadius), 0.0, 1.0);
    vec3 base = mix(uDeep, uShallow, shallowMix * 0.92);

    // Subtle sunlit reef sand visible beneath the crystal-clear shallows + dancing caustics
    if (waterDepth < 0.95) {
      float clarity = 1.0 - smoothstep(0.0, 0.95, waterDepth);
      float caust = caustics(p * 1.35 + n.xz * 0.35, uTime) * clarity;
      vec3 sandyBed = vec3(0.82, 0.78, 0.64);
      base = mix(base, sandyBed * 0.78, clarity * 0.32);
      base += uShallow * caust * 0.34;
    }

    // Schlick Fresnel sky reflection blending horizon -> mid sky cleanly
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 reflDir = reflect(-viewDir, n);
    float NoV = max(dot(viewDir, n), 0.0);
    float fresnel = 0.03 + 0.97 * pow(1.0 - NoV, 4.4);
    vec3 skyRefl = mix(uHorizon, uSkyMid, smoothstep(0.0, 0.42, max(reflDir.y, 0.0)));
    base = mix(base, skyRefl, fresnel * 0.68);

    // Dual-lobe glittering sun path across wave crests
    vec3 sunDir = normalize(uSunDir);
    vec3 halfVec = normalize(sunDir + viewDir);
    float specSharp = pow(max(dot(n, halfVec), 0.0001), 320.0) * 3.1;
    float specBroad = pow(max(dot(n, halfVec), 0.0001), 28.0) * 0.32;
    float crestBoost = 0.85 + smoothstep(-0.04, 0.08, vWaveHeight) * 0.45;
    base += uSunColor * (specSharp + specBroad) * crestBoost;

    // Exact shoreline-hugging surf waves & lacy receding whitewater foam (skipped offshore)
    float foam = 0.0;
    if (inBounds > 0.5 && waterDepth < 1.1) {
      float foamNoise = noise2(p * 2.2 + vec2(uTime * 0.20, -uTime * 0.14));
      float dWarped = waterDepth + (foamNoise - 0.5) * 0.20;
      float contactFoam = 1.0 - smoothstep(0.0, 0.22, dWarped);
      float waveRing = smoothstep(0.18, 0.82, sin(dWarped * 15.0 - uTime * 2.1 + foamNoise * 2.4) * 0.5 + 0.5);
      float surfZone = (1.0 - smoothstep(0.05, 0.92, dWarped)) * smoothstep(0.0, 0.06, waterDepth + 0.02);
      foam = clamp(contactFoam * (0.7 + foamNoise * 0.3) + surfZone * waveRing * 0.52, 0.0, 1.0);
      vec3 foamCol = mix(vec3(0.86, 0.95, 1.0), uSunColor * 1.08, 0.22);
      base = mix(base, foamCol, foam * 0.82);
    }

    // Subtle distance atmospheric haze into horizon
    float distFade = smoothstep(26.0, 92.0, length(p));
    base = mix(base, mix(uDeep, uHorizon, 0.42), distFade * 0.78);

    // Crystal-clear transparent edge right where shallow water laps onto the wet sand
    float alpha = mix(0.32, 0.96, smoothstep(0.0, 0.28, waterDepth));
    alpha = max(alpha, foam * 0.88);
    if (inBounds < 0.5) alpha = 0.96;

    gl_FragColor = vec4(base, alpha);
  }
`;

export const BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float pulse = 0.78 + 0.22 * sin(vUv.y * 18.0 - uTime * 3.2);
    float fade = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));
    gl_FragColor = vec4(uColor, fade * pulse * 0.48);
  }
`;

export const FLAME_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float sway = sin(uTime * 7.5 + pos.y * 8.0) * 0.045 * uv.y;
    pos.x += sway;
    pos.z += cos(uTime * 6.2 + pos.y * 6.5) * 0.035 * uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const FLAME_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  float fHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float fNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(fHash(i), fHash(i + vec2(1.0, 0.0)), f.x),
      mix(fHash(i + vec2(0.0, 1.0)), fHash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec2 uv = vUv;
    float n1 = fNoise(vec2(uv.x * 4.5, uv.y * 3.8 - uTime * 4.8));
    float n2 = fNoise(vec2(uv.x * 9.0 + 1.3, uv.y * 7.2 - uTime * 7.4));
    float turb = n1 * 0.65 + n2 * 0.35;

    float dx = abs(uv.x - 0.5) * 2.0;
    float taper = mix(0.95, 0.14, pow(max(uv.y, 0.0001), 0.85));
    float shape = 1.0 - smoothstep(taper * 0.4, taper, dx + (turb - 0.5) * 0.48 * uv.y);
    float vertFade = smoothstep(0.0, 0.14, uv.y) * (1.0 - smoothstep(0.55, 1.0, uv.y + (turb - 0.45) * 0.35));
    float alpha = shape * vertFade;

    vec3 innerCol = vec3(1.0, 0.96, 0.72);
    vec3 midCol = vec3(1.0, 0.48, 0.08);
    vec3 outerCol = vec3(0.85, 0.14, 0.04);
    float heat = clamp((1.0 - uv.y * 0.92) * (1.0 - dx * 0.8) + turb * 0.28, 0.0, 1.0);
    vec3 col = mix(outerCol, midCol, smoothstep(0.18, 0.62, heat));
    col = mix(col, innerCol, smoothstep(0.60, 0.92, heat));

    gl_FragColor = vec4(col * 2.1, alpha * 0.92);
  }
`;
