/**
 * Full-screen sunset sky shader + sun disc/glow + procedural stars + <300 drifting ember Points.
 */

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uReducedMotion;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float starLayer(vec2 uv, float scale, float density) {
    vec2 gv = fract(uv * scale) - 0.5;
    vec2 id = floor(uv * scale);
    float n = hash21(id);
    if (n < density) return 0.0;
    vec2 offset = vec2(fract(n * 31.7) - 0.5, fract(n * 73.1) - 0.5) * 0.65;
    float d = length(gv - offset);
    float twinkle = uReducedMotion > 0.5
      ? 1.0
      : 0.72 + 0.28 * sin(uTime * (1.4 + fract(n * 19.3) * 2.0) + n * 6.2831);
    float core = smoothstep(0.085, 0.01, d);
    return core * twinkle * (0.55 + 0.45 * fract(n * 11.7));
  }

  void main() {
    float p = clamp(uProgress, 0.0, 1.0);

    // Palette colors (linear-ish blending in sRGB space matching CSS tokens)
    vec3 dayTop = vec3(0.953, 0.851, 0.643);    // #f3d9a4
    vec3 dayMid = vec3(0.969, 0.780, 0.478);    // #f7c77a
    vec3 dayBot = vec3(0.949, 0.706, 0.369);    // #f2b45e

    vec3 sunTop = vec3(0.478, 0.290, 0.447);    // #7a4a72
    vec3 sunMid = vec3(0.831, 0.376, 0.310);    // #d4604f
    vec3 sunBot = vec3(0.941, 0.541, 0.294);    // #f08a4b

    vec3 nitTop = vec3(0.047, 0.063, 0.188);    // #0c1030
    vec3 nitMid = vec3(0.082, 0.102, 0.271);    // #151a45
    vec3 nitBot = vec3(0.165, 0.137, 0.314);    // #2a2350

    float t1 = smoothstep(0.0, 0.56, p);
    float t2 = smoothstep(0.44, 1.0, p);

    vec3 topCol = mix(mix(dayTop, sunTop, t1), nitTop, t2);
    vec3 midCol = mix(mix(dayMid, sunMid, t1), nitMid, t2);
    vec3 botCol = mix(mix(dayBot, sunBot, t1), nitBot, t2);

    float y = vUv.y;
    vec3 sky = y > 0.48
      ? mix(midCol, topCol, smoothstep(0.48, 1.0, y))
      : mix(botCol, midCol, smoothstep(0.0, 0.48, y));

    // Aspect-corrected sun position descending across the sky
    float aspect = max(0.5, uResolution.x / max(1.0, uResolution.y));
    vec2 uvAspect = vec2((vUv.x - 0.5) * aspect, vUv.y);
    vec2 sunPos = vec2(sin(p * 1.4) * 0.14 * aspect, mix(0.76, 0.06, smoothstep(0.0, 0.82, p)));
    float dist = length(uvAspect - sunPos);

    float sunVisibility = 1.0 - smoothstep(0.68, 0.94, p);
    vec3 sunCoreCol = mix(vec3(1.0, 0.96, 0.82), vec3(1.0, 0.62, 0.38), smoothstep(0.1, 0.8, p));
    float disc = smoothstep(0.085, 0.072, dist);
    float halo = exp(-dist * 4.8) * 0.58 + exp(-dist * 1.8) * 0.22;
    sky += sunCoreCol * (disc * 0.92 + halo) * sunVisibility;

    // Horizon warm band at sunset
    float horizonGlow = exp(-abs(y - 0.14) * 6.5) * sin(clamp(p, 0.0, 1.0) * 3.14159) * 0.22;
    sky += vec3(0.94, 0.54, 0.29) * horizonGlow;

    // Stars fade in during dusk and night
    float starVis = smoothstep(0.54, 0.9, p) * smoothstep(0.18, 0.75, y);
    if (starVis > 0.005) {
      vec2 starUv = vec2(vUv.x * aspect, vUv.y);
      float stars = starLayer(starUv, 22.0, 0.94) + starLayer(starUv + 3.7, 38.0, 0.965) * 0.7;
      vec3 starCol = mix(vec3(0.984, 0.953, 0.886), vec3(0.910, 0.761, 0.486), 0.35);
      sky += starCol * stars * starVis;
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

const EMBER_VERTEX_SHADER = /* glsl */ `
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aScale;

  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float drift = uTime * aSpeed;
    pos.y = mod(pos.y + drift * 0.08 + 1.1, 2.2) - 1.1;
    pos.x += sin(uTime * 0.45 + aPhase) * 0.04;

    float duskBoost = 0.35 + 0.65 * smoothstep(0.2, 0.85, uProgress);
    vAlpha = duskBoost * (0.45 + 0.55 * sin(uTime * 1.2 + aPhase));

    gl_Position = vec4(pos.xy, 0.5, 1.0);
    gl_PointSize = aScale * uPixelRatio;
  }
`;

const EMBER_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying float vAlpha;
  uniform vec3 uColor;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float mask = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(uColor, mask * clamp(vAlpha, 0.0, 0.75));
  }
`;

export function createSkySystem(THREE, { width, height, pixelRatio, reducedMotion }) {
  const skyGeo = new THREE.PlaneGeometry(2, 2);
  const skyUniforms = {
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(width, height) },
    uReducedMotion: { value: reducedMotion ? 1 : 0 },
  };

  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERTEX_SHADER,
    fragmentShader: SKY_FRAGMENT_SHADER,
    uniforms: skyUniforms,
    depthTest: false,
    depthWrite: false,
  });

  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -10;

  // Under 300 drifting ember/dust particles (220 points)
  const COUNT = 220;
  const positions = new Float32Array(COUNT * 3);
  const phases = new Float32Array(COUNT);
  const speeds = new Float32Array(COUNT);
  const scales = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i += 1) {
    positions[i * 3] = Math.random() * 2 - 1;
    positions[i * 3 + 1] = Math.random() * 2.2 - 1.1;
    positions[i * 3 + 2] = 0;
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.25 + Math.random() * 0.8;
    scales[i] = 2.0 + Math.random() * 3.5;
  }

  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  emberGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  emberGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  emberGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const emberUniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uPixelRatio: { value: pixelRatio },
    uColor: { value: new THREE.Color('#e8c27a') },
  };

  const emberMat = new THREE.ShaderMaterial({
    vertexShader: EMBER_VERTEX_SHADER,
    fragmentShader: EMBER_FRAGMENT_SHADER,
    uniforms: emberUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  emberPoints.renderOrder = -5;
  emberPoints.visible = !reducedMotion;

  return {
    skyMesh,
    emberPoints,
    update(progress, elapsed, isReduced) {
      skyUniforms.uProgress.value = progress;
      skyUniforms.uTime.value = elapsed;
      skyUniforms.uReducedMotion.value = isReduced ? 1 : 0;

      emberUniforms.uProgress.value = progress;
      emberUniforms.uTime.value = elapsed;
      emberPoints.visible = !isReduced;
    },
    resize(w, h, dpr) {
      skyUniforms.uResolution.value.set(w, h);
      emberUniforms.uPixelRatio.value = dpr;
    },
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      emberGeo.dispose();
      emberMat.dispose();
    },
  };
}
