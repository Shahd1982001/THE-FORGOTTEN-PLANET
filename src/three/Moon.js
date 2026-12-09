import * as THREE from 'three';
import { NOISE_GLSL } from '../lib/noise.glsl.js';

// A small, cratered companion on an inclined orbit. Its orbital angle is choreographed with
// the scroll (params.moonAngle) so it reads as a scale reference and a depth cue during the
// approach. Lit by the same sun as the planet, plus a faint blue "planet-shine".
export const MOON_RADIUS = 0.26;
export const MOON_ORBIT_RADIUS = 6.8;
const INCLINATION = 0.32;

const moonVert = /* glsl */ `
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vObjPos = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const moonFrag = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uMoonPos;
  uniform mat3 uModelRot;
  uniform float uSunIntensity;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  ${NOISE_GLSL}

  const mat3 ROT = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.00, 0.48, 0.64, 0.60);
  float fbm3(vec3 p) {
    float s = 0.0; float a = 0.5;
    for (int i = 0; i < 3; i++) { s += a * snoise(p); p = ROT * p * 2.07 + vec3(5.1, 1.3, 7.7); a *= 0.5; }
    return s;
  }
  float fbm2(vec3 p) {
    float s = 0.0; float a = 0.5;
    for (int i = 0; i < 2; i++) { s += a * snoise(p); p = ROT * p * 2.11 + vec3(3.3, 6.1, 0.4); a *= 0.5; }
    return s;
  }
  // relief: rolling terrain + raised rims where a noise field crosses zero (crater rings)
  float heightAt(vec3 p) {
    float h = fbm3(p * 3.0) * 0.6;
    float c = 1.0 - abs(snoise(p * 5.5 + vec3(2.0, 1.0, 4.0)));
    h += smoothstep(0.9, 0.985, c) * 0.5;
    return h;
  }

  void main() {
    vec3 p = normalize(vObjPos);

    float maria = smoothstep(0.5, 0.72, fbm2(p * 1.7 + vec3(4.0, 1.0, 7.0)) * 0.5 + 0.5);
    vec3 albedo = mix(vec3(0.46, 0.47, 0.5), vec3(0.22, 0.23, 0.27), maria);
    albedo *= 0.86 + 0.28 * (fbm2(p * 6.0) * 0.5 + 0.5);

    vec3 tangentRef = abs(p.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t = normalize(cross(p, tangentRef));
    vec3 b = cross(p, t);
    float e = 0.02;
    float h = heightAt(p);
    float h1 = heightAt(normalize(p + t * e));
    float h2 = heightAt(normalize(p + b * e));
    vec3 nObj = normalize(p - (t * (h1 - h) + b * (h2 - h)) / e * 0.08);
    vec3 N = normalize(uModelRot * nObj);

    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    float NdotL = dot(N, L);
    float diff = clamp((NdotL + 0.03) / 1.03, 0.0, 1.0);
    diff = diff * diff * (3.0 - 2.0 * diff);

    // planet-shine: faint blue light arriving from the planet's direction
    float shine = max(dot(N, -normalize(uMoonPos)), 0.0);

    vec3 sunCol = vec3(1.0, 0.97, 0.93) * uSunIntensity * 1.5;
    vec3 col = albedo * diff * sunCol;
    col += albedo * shine * vec3(0.25, 0.4, 0.85) * 0.12;
    col += albedo * 0.015;
    col *= 0.85 + 0.15 * max(dot(N, V), 0.0);

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Moon {
  constructor() {
    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uMoonPos: { value: new THREE.Vector3() },
        uModelRot: { value: new THREE.Matrix3() },
        uSunIntensity: { value: 1 },
      },
      vertexShader: moonVert,
      fragmentShader: moonFrag,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(MOON_RADIUS, 64, 64), this.material);
    this._cosInc = Math.cos(INCLINATION);
    this._sinInc = Math.sin(INCLINATION);
  }

  update(dt, time, sunDir, params) {
    const theta = (params.moonAngle ?? 2.4) + time * 0.0006;
    const r = MOON_ORBIT_RADIUS;
    this.mesh.position.set(
      r * this._cosInc * Math.sin(theta),
      r * this._sinInc,
      r * this._cosInc * Math.cos(theta),
    );
    this.mesh.rotation.y += dt * 0.02;

    const u = this.material.uniforms;
    u.uSunDir.value.copy(sunDir);
    u.uSunIntensity.value = params.sunIntensity;
    u.uMoonPos.value.copy(this.mesh.position);
    this.mesh.updateWorldMatrix(true, false);
    u.uModelRot.value.setFromMatrix4(this.mesh.matrixWorld);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
