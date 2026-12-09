import * as THREE from 'three';

// Foreground cosmic particles. They live between the camera's start and end positions
// so the approach to the planet reads as travel, with real parallax as the camera moves.
const dustVert = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aAlpha;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uDrift;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.12 + aPhase) * 0.25 * uDrift;
    p.y += cos(uTime * 0.09 + aPhase * 1.3) * 0.2 * uDrift;
    p.z += sin(uTime * 0.07 + aPhase * 0.7) * 0.25 * uDrift;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float dist = max(-mv.z, 0.001);
    float ps = aSize * uPixelRatio * (6.0 / dist);
    gl_PointSize = clamp(ps, 1.0, 36.0 * uPixelRatio);
    // fade very close (would smear across the lens) and very far (reads as noise)
    vAlpha = aAlpha * smoothstep(0.6, 2.2, dist) * smoothstep(34.0, 12.0, dist);
  }
`;

const dustFrag = /* glsl */ `
  uniform float uOpacity;
  uniform float uSoftness;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = pow(clamp(1.0 - d, 0.0, 1.0), uSoftness);
    gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * a * vAlpha * uOpacity, 1.0);
  }
`;

export class DustField {
  /**
   * `near`: a sparser layer of larger, softer motes hugging the camera path. They pass
   * close to the lens during the approach, which is what sells the sense of travel.
   */
  constructor({ count = 900, near = false } = {}) {
    this.near = near;
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const alphas = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      let x;
      let y;
      let z;
      if (near) {
        x = (Math.random() - 0.5) * 7;
        y = (Math.random() - 0.5) * 5;
        z = 3 + Math.random() * 7;
      } else if (Math.random() < 0.6) {
        // corridor along the camera's approach path (+z axis)
        x = (Math.random() - 0.5) * 11;
        y = (Math.random() - 0.5) * 8;
        z = 2.8 + Math.random() * 14;
      } else {
        // spherical shell around the planet
        const r = 3 + Math.random() * 13;
        const u = Math.random() * 2 - 1;
        const phi = Math.random() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        x = r * s * Math.cos(phi);
        y = r * u;
        z = r * s * Math.sin(phi);
      }
      const rr = Math.hypot(x, y, z);
      if (rr < 2.9) {
        const k = 2.9 / rr;
        x *= k; y *= k; z *= k;
      }
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      sizes[i] = near ? 3 + Math.pow(Math.random(), 1.6) * 6 : 0.8 + Math.pow(Math.random(), 2.2) * 2.6;
      phases[i] = Math.random() * Math.PI * 2;
      alphas[i] = near ? 0.05 + Math.random() * 0.12 : 0.25 + Math.random() * 0.55;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uDrift: { value: 1 },
        uSoftness: { value: near ? 2.8 : 1.8 },
      },
      vertexShader: dustVert,
      fragmentShader: dustFrag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
  }

  setPixelRatio(dpr) {
    this.material.uniforms.uPixelRatio.value = dpr;
  }

  update(time, opacity, drift = 1) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uOpacity.value = opacity;
    this.material.uniforms.uDrift.value = drift;
    this.points.visible = opacity > 0.001;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}

/** Sparse, soft, near-camera motes for the approach parallax (see `DustField`). */
export class NearDustField extends DustField {
  constructor() {
    super({ count: 140, near: true });
  }
}
