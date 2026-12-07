/**
 * Subdivided WebGL silk cloth shader for the Home hero.
 * Pointer movement injects damped concentric ripples and subtle fold lighting
 * matched to the Ignitia day-sunset-night palette.
 */

const CLOTH_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uReducedMotion;
  uniform vec4 uRipples[6]; // xy = uv pos, z = startTime, w = strength

  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vNormalApprox;

  float evalDisplacement(vec2 uv, float t) {
    float base =
      sin(uv.x * 5.2 + t * 0.65) * 0.045 +
      cos(uv.y * 4.4 - t * 0.52) * 0.04 +
      sin((uv.x + uv.y) * 3.1 + t * 0.35) * 0.03;

    float rippleSum = 0.0;
    for (int i = 0; i < 6; i++) {
      vec4 rp = uRipples[i];
      if (rp.w > 0.001) {
        float age = max(0.0, t - rp.z);
        if (age < 2.6) {
          float d = length(uv - rp.xy);
          float wave = sin(d * 28.0 - age * 11.5);
          float env = exp(-d * 6.5) * exp(-age * 1.9);
          rippleSum += wave * env * rp.w * 0.14;
        }
      }
    }

    return (base + rippleSum) * (1.0 - uReducedMotion * 0.85);
  }

  void main() {
    vUv = uv;
    float eps = 0.015;
    float h = evalDisplacement(uv, uTime);
    float hx = evalDisplacement(uv + vec2(eps, 0.0), uTime);
    float hy = evalDisplacement(uv + vec2(0.0, eps), uTime);

    vHeight = h;
    vNormalApprox = normalize(vec3((h - hx) / eps * 0.28, (h - hy) / eps * 0.28, 1.0));

    vec3 displaced = position + vec3(0.0, 0.0, h);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const CLOTH_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uProgress;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vHeight;
  varying vec3 vNormalApprox;

  void main() {
    float p = clamp(uProgress, 0.0, 1.0);

    vec3 lightDir = normalize(vec3(-0.45, 0.65, 0.75));
    float diff = clamp(dot(vNormalApprox, lightDir), -1.0, 1.0);
    float sheen = pow(clamp(diff * 0.5 + 0.5, 0.0, 1.0), 2.2);

    vec3 dayHighlight = vec3(0.984, 0.953, 0.886);   // #fbf3e2
    vec3 dayShadow = vec3(0.949, 0.706, 0.369);      // #f2b45e

    vec3 sunHighlight = vec3(0.941, 0.541, 0.294);   // #f08a4b
    vec3 sunShadow = vec3(0.478, 0.290, 0.447);      // #7a4a72

    vec3 nitHighlight = vec3(0.910, 0.761, 0.486);   // #e8c27a
    vec3 nitShadow = vec3(0.165, 0.137, 0.314);      // #2a2350

    float t1 = smoothstep(0.0, 0.56, p);
    float t2 = smoothstep(0.44, 1.0, p);

    vec3 hi = mix(mix(dayHighlight, sunHighlight, t1), nitHighlight, t2);
    vec3 lo = mix(mix(dayShadow, sunShadow, t1), nitShadow, t2);
    vec3 col = mix(lo, hi, sheen) + vec3(0.05) * smoothstep(0.0, 0.08, vHeight);

    // Soft feathering near edges so the cloth merges into the sky
    float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
    float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
    float alpha = edgeX * edgeY * uOpacity * (0.20 + 0.24 * sheen);

    gl_FragColor = vec4(col, alpha);
  }
`;

export function createClothModule(THREE, scene, camera) {
  const geometry = new THREE.PlaneGeometry(1, 1, 64, 42);
  const ripples = Array.from({ length: 6 }, () => new THREE.Vector4(0.5, 0.5, -10, 0));
  let rippleCursor = 0;

  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uReducedMotion: { value: 0 },
    uOpacity: { value: 1 },
    uRipples: { value: ripples },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: CLOTH_VERTEX_SHADER,
    fragmentShader: CLOTH_FRAGMENT_SHADER,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, 0, -0.4);
  mesh.renderOrder = 1;
  scene.add(mesh);

  let heroRect = { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };

  const syncTransform = () => {
    const viewW = Math.max(1, window.innerWidth);
    const viewH = Math.max(1, window.innerHeight);
    const dist = camera.position.z - mesh.position.z;
    const worldH = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;
    const worldW = worldH * (viewW / viewH);

    const wFrac = heroRect.width / viewW;
    const hFrac = heroRect.height / viewH;
    mesh.scale.set(Math.max(0.1, worldW * wFrac), Math.max(0.1, worldH * hFrac), 1);

    const centerXFrac = (heroRect.left + heroRect.width * 0.5) / viewW - 0.5;
    const centerYFrac = 0.5 - (heroRect.top + heroRect.height * 0.5) / viewH;
    mesh.position.x = centerXFrac * worldW;
    mesh.position.y = centerYFrac * worldH;

    // Fade out cleanly once scrolled past hero
    const visibleRatio = Math.max(0, Math.min(1, (heroRect.top + heroRect.height) / (viewH * 0.8)));
    mesh.visible = visibleRatio > 0.01;
    uniforms.uOpacity.value = visibleRatio;
  };

  syncTransform();

  return {
    setHeroRect(rect) {
      if (!rect) return;
      heroRect = rect;
      syncTransform();
    },
    addRipple(uvX, uvY, strength = 0.7) {
      const slot = ripples[rippleCursor];
      slot.set(
        Math.min(1, Math.max(0, uvX)),
        Math.min(1, Math.max(0, uvY)),
        uniforms.uTime.value,
        Math.min(1.2, Math.max(0.05, strength))
      );
      rippleCursor = (rippleCursor + 1) % ripples.length;
    },
    update(progress, elapsed, reducedMotion) {
      uniforms.uProgress.value = progress;
      uniforms.uTime.value = elapsed;
      uniforms.uReducedMotion.value = reducedMotion ? 1 : 0;
    },
    resize() {
      syncTransform();
    },
    dispose() {
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
    },
  };
}
