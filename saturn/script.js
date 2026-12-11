import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

/* -------------------------------------------------------------------------- */
/*  Binary Saturn — dense 0/1 glyph planet + rings on a black starfield        */
/* -------------------------------------------------------------------------- */

const PLANET_RADIUS = 1;
const PLANET_GLYPHS = 32000;
const RING_GLYPHS = 18000;
const STAR_COUNT = 2800;
const AXIAL_TILT = THREE.MathUtils.degToRad(26.7);
const SPIN_SPEED = 0.12; // rad/sec — slow natural axial spin

const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: "high-performance",
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  40,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);
// Slight side + top view; planet ~80% of frame with rings fully visible
camera.position.set(0.85, 1.55, 5.4);
camera.lookAt(0, -0.05, 0);

/* ------------------------------ glyph atlas ------------------------------- */

function createGlyphAtlas() {
  const cell = 64;
  const atlas = document.createElement("canvas");
  atlas.width = cell * 2;
  atlas.height = cell;
  const ctx = atlas.getContext("2d");
  ctx.clearRect(0, 0, atlas.width, atlas.height);
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${Math.floor(cell * 0.78)}px "Courier New", Courier, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("0", cell * 0.5, cell * 0.54);
  ctx.fillText("1", cell * 1.5, cell * 0.54);
  const texture = new THREE.CanvasTexture(atlas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

const glyphAtlas = createGlyphAtlas();

/* --------------------------- shared point shader -------------------------- */

const glyphVertexShader = /* glsl */ `
  attribute float aDigit;
  attribute float aSize;
  attribute vec3 aColor;

  varying float vDigit;
  varying vec3 vColor;
  varying float vAlpha;

  uniform float uPixelRatio;
  uniform float uSizeScale;
  uniform float uIsRing;

  void main() {
    vDigit = aDigit;

    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vec4 mvPosition = viewMatrix * worldPos;

    vec3 worldNormal = uIsRing > 0.5
      ? normalize((modelMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)
      : normalize((modelMatrix * vec4(position, 0.0)).xyz);

    vec3 lightDir = normalize(vec3(0.85, 0.45, 0.4));
    float ndl = max(dot(worldNormal, lightDir), 0.0);
    float ambient = uIsRing > 0.5 ? 0.42 : 0.28;
    float lit = ambient + ndl * (uIsRing > 0.5 ? 0.7 : 0.85);

    if (uIsRing < 0.5) {
      vec3 viewDir = normalize(cameraPosition - worldPos.xyz);
      // No abs(): cull the far hemisphere so front glyphs stay discrete
      float facing = dot(worldNormal, viewDir);
      lit *= mix(0.75, 1.0, clamp(facing, 0.0, 1.0));
      vAlpha = smoothstep(0.02, 0.18, facing);
    } else {
      vAlpha = 0.92;
    }

    vColor = aColor * lit;

    float dist = max(-mvPosition.z, 0.001);
    gl_PointSize = aSize * uPixelRatio * (uSizeScale / dist);
    gl_PointSize = clamp(gl_PointSize, 1.0, uIsRing > 0.5 ? 28.0 : 18.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const glyphFragmentShader = /* glsl */ `
  uniform sampler2D uAtlas;
  varying float vDigit;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = vec2(gl_PointCoord.x * 0.5 + step(0.5, vDigit) * 0.5, 1.0 - gl_PointCoord.y);
    vec4 glyph = texture2D(uAtlas, uv);
    float alpha = glyph.a * glyph.r * vAlpha;
    if (alpha < 0.08) discard;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

function makeGlyphMaterial(isRing, sizeScale) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uAtlas: { value: glyphAtlas },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uSizeScale: { value: sizeScale },
      uIsRing: { value: isRing ? 1 : 0 },
    },
    vertexShader: glyphVertexShader,
    fragmentShader: glyphFragmentShader,
    transparent: true,
    // Planet writes depth so far-side ring glyphs are occluded by the disk
    depthWrite: !isRing,
    depthTest: true,
    blending: THREE.NormalBlending,
  });
}

/* ----------------------------- color helpers ------------------------------ */

function planetBandColor(lat) {
  const bands =
    0.62 +
    0.2 * Math.sin(lat * Math.PI * 7.2) +
    0.1 * Math.sin(lat * Math.PI * 14.5 + 0.7) +
    0.07 * Math.sin(lat * Math.PI * 3.1 - 0.4);

  const shade = THREE.MathUtils.clamp(bands, 0.35, 1.0);

  // Brighter gold / sand / beige / amber so 0/1 read on the globe
  const warm = new THREE.Color().setRGB(
    0.82 + 0.16 * shade,
    0.64 + 0.26 * shade,
    0.34 + 0.2 * shade
  );
  const coolBand = new THREE.Color().setRGB(0.58, 0.48, 0.32);
  return warm.lerp(coolBand, (1 - shade) * 0.28);
}

function ringBandColor(radiusNorm) {
  const tone =
    0.6 +
    0.28 * Math.sin(radiusNorm * Math.PI * 9) +
    0.14 * Math.sin(radiusNorm * Math.PI * 21);
  const t = THREE.MathUtils.clamp(tone, 0.35, 1);
  return new THREE.Color().setRGB(
    0.7 + 0.26 * t,
    0.55 + 0.28 * t,
    0.3 + 0.16 * t
  );
}

/* --------------------------- fibonacci sphere ----------------------------- */

function fibonacciSphere(count, radius) {
  const positions = new Float32Array(count * 3);
  const digits = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;

    positions[i * 3] = x * radius;
    positions[i * 3 + 1] = y * radius;
    positions[i * 3 + 2] = z * radius;

    digits[i] = Math.random() < 0.5 ? 0 : 1;

    const c = planetBandColor(y);
    const jitter = 0.9 + Math.random() * 0.2;
    colors[i * 3] = c.r * jitter;
    colors[i * 3 + 1] = c.g * jitter;
    colors[i * 3 + 2] = c.b * jitter;

    // Sized so glyphs stay discrete (not overdraw mush) while reading as a solid far-off
    sizes[i] = 2.4 + Math.random() * 1.6;
  }

  return { positions, digits, colors, sizes };
}

/* ------------------------------- ring cloud ------------------------------- */

const RING_BANDS = [
  { inner: 1.24, outer: 1.52, density: 0.55, size: 2.8 }, // C
  { inner: 1.52, outer: 1.95, density: 1.0, size: 3.2 }, // B
  { inner: 2.02, outer: 2.27, density: 0.75, size: 3.0 }, // A
  { inner: 2.3, outer: 2.34, density: 0.22, size: 2.6 }, // F
];

function buildRingCloud(totalCount, planetRadius) {
  const weights = RING_BANDS.map(
    (b) => b.density * (b.outer * b.outer - b.inner * b.inner)
  );
  const weightSum = weights.reduce((a, b) => a + b, 0);

  const positions = new Float32Array(totalCount * 3);
  const digits = new Float32Array(totalCount);
  const colors = new Float32Array(totalCount * 3);
  const sizes = new Float32Array(totalCount);

  let written = 0;
  for (let b = 0; b < RING_BANDS.length; b++) {
    const band = RING_BANDS[b];
    const n =
      b === RING_BANDS.length - 1
        ? totalCount - written
        : Math.floor((weights[b] / weightSum) * totalCount);

    const r0 = band.inner * planetRadius;
    const r1 = band.outer * planetRadius;

    for (let i = 0; i < n; i++) {
      const idx = written + i;
      const u = Math.random();
      const radius = Math.sqrt(r0 * r0 + u * (r1 * r1 - r0 * r0));
      const angle = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 0.016 * planetRadius;

      positions[idx * 3] = Math.cos(angle) * radius;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = Math.sin(angle) * radius;

      digits[idx] = Math.random() < 0.5 ? 0 : 1;

      const radiusNorm =
        (radius / planetRadius - RING_BANDS[0].inner) /
        (RING_BANDS[RING_BANDS.length - 1].outer - RING_BANDS[0].inner);
      const c = ringBandColor(radiusNorm);
      const jitter = 0.92 + Math.random() * 0.16;
      colors[idx * 3] = c.r * jitter;
      colors[idx * 3 + 1] = c.g * jitter;
      colors[idx * 3 + 2] = c.b * jitter;

      sizes[idx] = band.size * (0.85 + Math.random() * 0.35);
    }
    written += n;
  }

  return { positions, digits, colors, sizes };
}

function makeGlyphPoints(data, isRing, sizeScale) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
  geometry.setAttribute("aDigit", new THREE.BufferAttribute(data.digits, 1));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(data.colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(data.sizes, 1));
  geometry.computeBoundingSphere();

  const material = makeGlyphMaterial(isRing, sizeScale);
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = true;
  return points;
}

/* --------------------------------- stars ---------------------------------- */

function createStars(count) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = 45 + Math.random() * 90;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);

    const b = 0.6 + Math.random() * 0.4;
    colors[i * 3] = b;
    colors[i * 3 + 1] = b;
    colors[i * 3 + 2] = b;
    sizes[i] = 0.7 + Math.random() * 2.0;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      varying vec3 vColor;
      uniform float uPixelRatio;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (70.0 / max(-mv.z, 0.001));
        gl_PointSize = clamp(gl_PointSize, 0.5, 4.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float a = smoothstep(0.5, 0.1, length(d));
        if (a < 0.02) discard;
        gl_FragColor = vec4(vColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    vertexColors: true,
  });

  return new THREE.Points(geometry, material);
}

/* ---------------------------- scene assembly ------------------------------ */

const stars = createStars(STAR_COUNT);
scene.add(stars);

const tilted = new THREE.Group();
tilted.rotation.z = AXIAL_TILT;
tilted.rotation.x = THREE.MathUtils.degToRad(14);
scene.add(tilted);

const spinner = new THREE.Group();
tilted.add(spinner);

// Invisible depth occluder (no color) so rings hide behind the disk — not a visible surface
const occluder = new THREE.Mesh(
  new THREE.SphereGeometry(PLANET_RADIUS * 0.985, 48, 32),
  new THREE.MeshBasicMaterial({
    color: 0x000000,
    colorWrite: false,
    depthWrite: true,
  })
);
occluder.renderOrder = 0;
spinner.add(occluder);

const planetData = fibonacciSphere(PLANET_GLYPHS, PLANET_RADIUS);
const planet = makeGlyphPoints(planetData, false, 110);
planet.renderOrder = 1;
spinner.add(planet);

const ringData = buildRingCloud(RING_GLYPHS, PLANET_RADIUS);
const rings = makeGlyphPoints(ringData, true, 145);
rings.renderOrder = 2;
spinner.add(rings);

/* ------------------------------- animation -------------------------------- */

const clock = new THREE.Clock();

function onResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  const pr = Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(pr);
  planet.material.uniforms.uPixelRatio.value = pr;
  rings.material.uniforms.uPixelRatio.value = pr;
  stars.material.uniforms.uPixelRatio.value = pr;
}

window.addEventListener("resize", onResize);

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);

  // Physical surface rotation: glyphs ride the spinning group (spherical motion)
  spinner.rotation.y += SPIN_SPEED * delta;

  renderer.render(scene, camera);
}

animate();

window.__binarySaturn = {
  planetGlyphs: PLANET_GLYPHS,
  ringGlyphs: RING_GLYPHS,
  stars: STAR_COUNT,
  technique:
    "THREE.Points + CanvasTexture 0/1 atlas + custom ShaderMaterial; Fibonacci sphere; Object3D axial spin (true surface rotation)",
};
