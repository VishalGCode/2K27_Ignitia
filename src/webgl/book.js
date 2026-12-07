/**
 * 3D WebGL curved page-curl effect aligned 1:1 with the EventsBook DOM spread.
 * Renders only the curved paper arch during page turns so there is one unified book.
 */

const PAGE_VERTEX_SHADER = /* glsl */ `
  uniform float uTurn;      // 0.0 (right side) -> 1.0 (turned left)
  varying vec2 vUv;
  varying float vBend;

  void main() {
    vUv = uv;
    float x = position.x; // 0 .. 1 (spine at x = 0)
    float u = clamp(uv.x, 0.0, 1.0);

    float angle = -uTurn * 3.14159265;
    float arch = sin(uTurn * 3.14159265) * sin(u * 3.14159265) * 0.22;
    vBend = arch;

    float c = cos(angle);
    float s = sin(angle);

    vec3 rotated = vec3(
      x * c,
      position.y + arch * 0.06,
      -x * s + arch * 0.65
    );

    gl_Position = projectionMatrix * modelViewMatrix * vec4(rotated, 1.0);
  }
`;

const PAGE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform vec3 uFrontColor;
  uniform vec3 uBackColor;
  uniform vec3 uSpineAccent;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vBend;

  void main() {
    vec3 base = gl_FrontFacing ? uFrontColor : uBackColor;
    float spineShadow = smoothstep(0.0, 0.14, vUv.x);
    float marginLine = smoothstep(0.012, 0.0, abs(vUv.x - 0.04)) * 0.35;
    float curlShade = 1.0 - abs(vBend) * 0.55;

    vec3 col = base * mix(0.78, 1.0, spineShadow) * curlShade;
    col = mix(col, uSpineAccent, marginLine);

    gl_FragColor = vec4(col, uOpacity);
  }
`;

export function createBookModule(THREE, scene, camera, pageCount = 5) {
  const group = new THREE.Group();
  group.position.set(0, 0, 0.15);
  group.visible = false;
  group.renderOrder = 3;
  scene.add(group);

  // Unit page [0..1] in X (spine at x = 0) and [-0.5..0.5] in Y
  const geometry = new THREE.PlaneGeometry(1, 1, 28, 12);
  geometry.translate(0.5, 0, 0);

  const uniforms = {
    uTurn: { value: 0 },
    uFrontColor: { value: new THREE.Color('#fbf3e2') },
    uBackColor: { value: new THREE.Color('#f4e8cf') },
    uSpineAccent: { value: new THREE.Color('#e8c27a') },
    uOpacity: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: PAGE_VERTEX_SHADER,
    fragmentShader: PAGE_FRAGMENT_SHADER,
    uniforms,
    side: THREE.DoubleSide,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

  const turningLeaf = new THREE.Mesh(geometry, material);
  group.add(turningLeaf);

  let spreadRect = null;
  let bookProgress = 0;
  let bookVisible = false;

  const syncTransform = () => {
    if (!spreadRect) return;
    const viewW = Math.max(1, window.innerWidth);
    const viewH = Math.max(1, window.innerHeight);
    const dist = camera.position.z - group.position.z;
    const worldH = 2 * Math.tan((camera.fov * Math.PI) / 360) * dist;
    const worldW = worldH * (viewW / viewH);

    // spreadRect spans the 2-page spread; single page is half its width
    const pageWFrac = (spreadRect.width * 0.5) / viewW;
    const pageHFrac = spreadRect.height / viewH;
    group.scale.set(Math.max(0.1, worldW * pageWFrac), Math.max(0.1, worldH * pageHFrac), 1);

    // Spine sits at the horizontal center of spreadRect
    const spineXFrac = (spreadRect.left + spreadRect.width * 0.5) / viewW - 0.5;
    const centerYFrac = 0.5 - (spreadRect.top + spreadRect.height * 0.5) / viewH;
    group.position.x = spineXFrac * worldW;
    group.position.y = centerYFrac * worldH;
  };

  return {
    setState({ progress = 0, visible = false, rect = null }) {
      bookProgress = Math.max(0, Math.min(pageCount, progress));
      bookVisible = visible;
      if (rect) spreadRect = rect;

      const idx = Math.min(pageCount - 1, Math.floor(bookProgress));
      const localTurn = Math.max(0, Math.min(1, bookProgress - idx));
      const eased = localTurn * localTurn * (3 - 2 * localTurn);
      const midTurnCurl = Math.sin(Math.PI * eased);

      uniforms.uTurn.value = eased;
      uniforms.uOpacity.value = bookVisible ? midTurnCurl * 0.42 : 0;
      group.visible = bookVisible && midTurnCurl > 0.03;

      syncTransform();
    },
    resize() {
      syncTransform();
    },
    update() {},
    dispose() {
      scene.remove(group);
      geometry.dispose();
      material.dispose();
    },
  };
}
