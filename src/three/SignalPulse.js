import * as THREE from 'three';
import { gsap } from 'gsap';

// "The signal": thin wavefronts expanding from the planet, billboarded to the camera.
// Depth testing hides the part of each ring that passes behind the planet.
const pulseVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const pulseFrag = /* glsl */ `
  uniform float uProgress;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    // thin wavefront, soft-emerging, dissipating as it travels
    float ring = smoothstep(0.016, 0.0, abs(d - 0.86));
    float fill = smoothstep(0.86, 0.0, d) * 0.025 * (1.0 - uProgress);
    float emerge = smoothstep(0.0, 0.14, uProgress);
    float a = (ring + fill) * uOpacity * emerge * 0.5;
    gl_FragColor = vec4(uColor * a, 1.0);
  }
`;

export class SignalPulse {
  constructor() {
    this.group = new THREE.Group();
    this.tweens = [];
    this.rings = [0, 1].map(() => {
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uProgress: { value: 0 },
          uOpacity: { value: 0 },
          uColor: { value: new THREE.Color(0.55, 0.72, 1.0) },
        },
        vertexShader: pulseVert,
        fragmentShader: pulseFrag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
      mesh.visible = false;
      this.group.add(mesh);
      return mesh;
    });
    this.started = false;
  }

  /** Begin the repeating emission pattern (called from the intro timeline). */
  start() {
    if (this.started) return;
    this.started = true;
    this.rings.forEach((ring, i) => {
      const tween = gsap.fromTo(
        ring.material.uniforms.uProgress,
        { value: 0 },
        { value: 1, duration: 4.4, ease: 'power1.out', repeat: -1, delay: 0.2 + i * 2.2 },
      );
      this.tweens.push(tween);
    });
  }

  stop() {
    this.tweens.forEach((t) => t.kill());
    this.tweens = [];
    this.started = false;
  }

  update(camera, opacity) {
    const visible = opacity > 0.002 && this.started;
    this.group.visible = visible;
    if (!visible) return;
    this.group.quaternion.copy(camera.quaternion);
    for (const ring of this.rings) {
      ring.visible = true;
      const u = ring.material.uniforms;
      const pr = u.uProgress.value;
      // plane half-size = scale; ring drawn at d = 0.86 → world radius 0.86 * scale.
      // Start just outside the planet silhouette (r = 2.05) and expand outward.
      ring.scale.setScalar(2.4 + pr * 5.6);
      u.uOpacity.value = opacity * Math.pow(1 - pr, 1.8);
    }
  }

  dispose() {
    this.stop();
    for (const ring of this.rings) {
      ring.geometry.dispose();
      ring.material.dispose();
    }
  }
}
