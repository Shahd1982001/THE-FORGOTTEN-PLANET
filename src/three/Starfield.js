import * as THREE from 'three';

const starVert = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  uniform float uPixelRatio;
  uniform float uTime;
  varying vec3 vColor;
  varying float vPhase;
  varying float vBright;
  void main() {
    vColor = aColor;
    vPhase = aPhase;
    vBright = aSize > 2.6 ? 1.0 : 0.0;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float ps = aSize * uPixelRatio * clamp(110.0 / -mv.z, 0.6, 1.6);
    gl_PointSize = max(ps, 1.0);
  }
`;

const starFrag = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vPhase;
  varying float vBright;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    float inner = clamp(1.0 - d, 0.0, 1.0);
    float tw = 0.78 + 0.22 * sin(uTime * (0.6 + fract(vPhase) * 1.4) + vPhase);
    float a = pow(inner, 2.2);
    a += pow(inner, 12.0) * 0.9;
    if (vBright > 0.5) {
      float sx = max(0.0, 1.0 - abs(uv.x) * 18.0);
      float sy = max(0.0, 1.0 - abs(uv.y) * 18.0);
      a += (sx + sy) * pow(inner, 1.5) * 0.35;
    }
    gl_FragColor = vec4(vColor * a * tw * uOpacity, 1.0);
  }
`;

function randomUnitVector(out) {
  const z = Math.random() * 2 - 1;
  const phi = Math.random() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return out.set(r * Math.cos(phi), z, r * Math.sin(phi));
}

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function buildLayer({ count, bandNormal, bandFraction, bandSpread, radiusMin, radiusMax, sizeMin, sizeMax, sizePow, brightChance, alphaScale }) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const dir = new THREE.Vector3();
  const inBand = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    randomUnitVector(dir);
    if (Math.random() < bandFraction) {
      const d = dir.dot(bandNormal);
      const lat = Math.asin(THREE.MathUtils.clamp(d, -1, 1));
      const newLat = lat * bandSpread + gaussian() * 0.06;
      inBand.copy(dir).addScaledVector(bandNormal, -d).normalize();
      dir.copy(inBand.multiplyScalar(Math.cos(newLat))).addScaledVector(bandNormal, Math.sin(newLat)).normalize();
    }
    const r = radiusMin + Math.random() * (radiusMax - radiusMin);
    positions[i * 3] = dir.x * r;
    positions[i * 3 + 1] = dir.y * r;
    positions[i * 3 + 2] = dir.z * r;

    const bright = Math.random() < brightChance;
    const s = sizeMin + Math.pow(Math.random(), sizePow) * (sizeMax - sizeMin) * (bright ? 1.6 : 1);
    sizes[i] = s;

    // colour temperature: mostly white, some cold blue, a few warm, rare violet
    const t = Math.random();
    const c = tmp;
    if (t < 0.58) c.setScalar(0.88 + Math.random() * 0.12);
    else if (t < 0.82) c.set(0.68 + Math.random() * 0.1, 0.78 + Math.random() * 0.1, 1.0);
    else if (t < 0.95) c.set(1.0, 0.84 + Math.random() * 0.08, 0.66 + Math.random() * 0.1);
    else c.set(0.8, 0.7, 1.0);
    colors[i * 3] = c.r * alphaScale;
    colors[i * 3 + 1] = c.g * alphaScale;
    colors[i * 3 + 2] = c.b * alphaScale;

    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  return geo;
}

export class Starfield {
  constructor() {
    this.group = new THREE.Group();
    const bandNormal = new THREE.Vector3(0.35, 0.82, -0.45).normalize();

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: starVert,
      fragmentShader: starFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    const layers = [
      // fine, distant field
      buildLayer({ count: 4200, bandNormal, bandFraction: 0.3, bandSpread: 0.35, radiusMin: 110, radiusMax: 170, sizeMin: 0.5, sizeMax: 1.6, sizePow: 2.5, brightChance: 0.01, alphaScale: 0.75 }),
      // mid-depth stars with the galactic band concentrated in them
      buildLayer({ count: 1800, bandNormal, bandFraction: 0.65, bandSpread: 0.16, radiusMin: 90, radiusMax: 140, sizeMin: 0.8, sizeMax: 2.4, sizePow: 2.2, brightChance: 0.035, alphaScale: 0.95 }),
      // dense, dim haze that gives the band its glow
      buildLayer({ count: 2600, bandNormal, bandFraction: 0.95, bandSpread: 0.08, radiusMin: 100, radiusMax: 150, sizeMin: 1.2, sizeMax: 2.2, sizePow: 1.5, brightChance: 0, alphaScale: 0.22 }),
    ];

    this.points = layers.map((geo) => new THREE.Points(geo, this.material));
    this.group.add(...this.points);
  }

  setPixelRatio(dpr) {
    this.material.uniforms.uPixelRatio.value = dpr;
  }

  update(time, opacity) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uOpacity.value = opacity;
    this.group.visible = opacity > 0.001;
  }

  dispose() {
    for (const p of this.points) p.geometry.dispose();
    this.material.dispose();
  }
}
