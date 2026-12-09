import * as THREE from 'three';
import { NOISE_GLSL } from '../lib/noise.glsl.js';

export const PLANET_RADIUS = 2;
const ATMO_SCALE = 1.18;
const HAZE_SCALE = 1.05;

const planetVert = /* glsl */ `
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

/**
 * Terrain / cloud field functions. `DETAIL` selects the quality tier:
 *   1 = high (desktop): an extra fine octave in the height field, mountains, clouds and veins
 *       so the surface stays crisp when the planet fills the frame.
 *   0 = lean (mobile): fewer octaves for fragment cost.
 */
const terrainFns = /* glsl */ `
  const mat3 ROT = mat3(0.36, 0.48, -0.80, -0.80, 0.60, 0.00, 0.48, 0.64, 0.60);

  float fbm5(vec3 p) {
    float s = 0.0; float a = 0.5;
    for (int i = 0; i < 5; i++) { s += a * snoise(p); p = ROT * p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
    return s;
  }
  float fbm4(vec3 p) {
    float s = 0.0; float a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * snoise(p); p = ROT * p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
    return s;
  }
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
  float ridged4(vec3 p) {
    float s = 0.0; float a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * (1.0 - abs(snoise(p))); p = ROT * p * 2.05 + vec3(2.0, 1.0, 4.0); a *= 0.5; }
    return s;
  }
  float ridged3(vec3 p) {
    float s = 0.0; float a = 0.5;
    for (int i = 0; i < 3; i++) { s += a * (1.0 - abs(snoise(p))); p = ROT * p * 2.05 + vec3(2.0, 1.0, 4.0); a *= 0.5; }
    return s;
  }

  vec3 rotY(vec3 v, float a) {
    float c = cos(a); float s = sin(a);
    return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z);
  }

  float heightAt(vec3 p) {
    float h = fbm4(p * 1.65 + vec3(2.3, 1.1, 4.7)) * 0.64 + fbm3(p * 5.1 + vec3(7.1, 3.3, 9.2)) * 0.27;
    #if DETAIL == 1
      h += fbm2(p * 14.0 + vec3(1.9, 6.3, 2.8)) * 0.09;
    #endif
    return h;
  }

  float mountainsAt(vec3 p) {
    #if DETAIL == 1
      return ridged4(p * 5.5 + vec3(0.0, 3.0, 0.0));
    #else
      return ridged3(p * 5.5 + vec3(0.0, 3.0, 0.0));
    #endif
  }

  float cloudDensity(vec3 p, float shift) {
    vec3 q = p + vec3(shift, 0.0, 0.0);
    float c = fbm3(q * 2.3 + vec3(4.2, 1.7, 8.9)) * 0.62 + fbm3(q * 6.1 + vec3(1.3, 8.8, 2.2)) * 0.3;
    #if DETAIL == 1
      c += fbm2(q * 14.0 + vec3(7.7, 0.4, 5.1)) * 0.08;
    #endif
    float band = 0.82 + 0.18 * sin(p.y * 7.0 + c * 3.0);
    return smoothstep(0.05, 0.5, c * band + 0.1);
  }
`;

const surfaceFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uSunDirObj;
  uniform mat3 uModelRot;
  uniform float uSunIntensity;
  uniform float uAtmosphere;
  uniform float uNightGlow;
  uniform float uCloudShift;
  uniform float uCloudDelta;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  ${NOISE_GLSL}
  ${terrainFns}

  void main() {
    vec3 p = normalize(vObjPos);

    // ---- terrain --------------------------------------------------------
    float h = heightAt(p);
    float sea = 0.06;
    float land = smoothstep(sea, sea + 0.05, h);
    float depth = smoothstep(sea - 0.55, sea, h);

    vec3 oceanCol = mix(vec3(0.008, 0.025, 0.07), vec3(0.03, 0.11, 0.2), depth);

    float moisture = fbm2(p * 3.1 + vec3(5.5, 2.2, 0.9)) * 0.5 + 0.5;
    float mountains = mountainsAt(p);
    float highland = smoothstep(0.2, 0.55, h);
    vec3 landCol = mix(vec3(0.11, 0.13, 0.15), vec3(0.36, 0.39, 0.44), smoothstep(sea, 0.45, h));
    landCol = mix(landCol, vec3(0.62, 0.66, 0.72), mountains * highland * 0.7);
    float moss = smoothstep(0.45, 0.75, moisture) * (1.0 - smoothstep(0.25, 0.45, h));
    landCol = mix(landCol, vec3(0.2, 0.12, 0.3), moss * 0.7);

    vec3 albedo = mix(oceanCol, landCol, land);

    float lat = abs(p.y);
    float ice = smoothstep(0.74, 0.9, lat + fbm2(p * 4.0) * 0.1);
    albedo = mix(albedo, vec3(0.72, 0.78, 0.88), ice);

    // micro-grain keeps the surface from looking airbrushed at close range
    albedo *= 0.93 + 0.07 * snoise(p * 42.0);

    // ---- bump normal (finite differences along the tangent frame) -------
    vec3 tangentRef = abs(p.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t = normalize(cross(p, tangentRef));
    vec3 b = cross(p, t);
    float e = 0.012;
    float h1 = heightAt(normalize(p + t * e));
    float h2 = heightAt(normalize(p + b * e));
    float bumpAmt = (0.9 * land + 0.08) * (1.0 - ice * 0.6);
    vec3 nObj = normalize(p - (t * (h1 - h) + b * (h2 - h)) / e * 0.06 * bumpAmt);
    vec3 N = normalize(uModelRot * nObj);

    // ---- lighting -------------------------------------------------------
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    float NdotL = dot(N, L);
    float diffuse = clamp((NdotL + 0.08) / 1.08, 0.0, 1.0);
    diffuse = diffuse * diffuse * (3.0 - 2.0 * diffuse);

    // cloud shadows: sample the cloud field (in cloud-object space) slightly toward the sun
    vec3 cObj = rotY(normalize(p + normalize(uSunDirObj) * 0.035), uCloudDelta);
    float shadow = cloudDensity(cObj, uCloudShift);
    diffuse *= 1.0 - shadow * 0.5;

    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 120.0) * (1.0 - land) * (1.0 - ice) * smoothstep(0.0, 0.2, NdotL);

    vec3 sunCol = vec3(1.0, 0.97, 0.93) * uSunIntensity;
    // atmosphere tint on the surface rim: cold blue on the lit side, violet along the terminator
    float terminator = 1.0 - smoothstep(0.0, 0.45, abs(NdotL));
    vec3 atmCol = mix(vec3(0.32, 0.52, 1.0), vec3(0.52, 0.38, 0.95), terminator * 0.6);
    float NdotV = max(dot(N, V), 0.0);
    float fres = pow(1.0 - NdotV, 3.5);

    vec3 color = albedo * diffuse * sunCol * 1.15;
    color += spec * sunCol * 0.9;
    color += atmCol * fres * (0.18 + 0.82 * diffuse) * uAtmosphere * 0.55;
    color += albedo * vec3(0.015, 0.02, 0.04);

    // ---- night side: bioluminescent veins ("something is still alive") --
    float night = 1.0 - smoothstep(-0.25, 0.05, NdotL);
    float v1 = 1.0 - abs(snoise(p * 9.0 + vec3(3.1, 1.9, 6.4)));
    float v2 = 1.0 - abs(snoise(p * 17.0 + vec3(8.3, 0.2, 2.7)));
    float veins = smoothstep(0.91, 0.995, v1) + 0.55 * smoothstep(0.94, 0.998, v2) * smoothstep(0.9, 0.99, v1);
    #if DETAIL == 1
      float v3 = 1.0 - abs(snoise(p * 29.0 + vec3(1.7, 5.9, 0.3)));
      veins += 0.35 * smoothstep(0.95, 0.998, v3) * smoothstep(0.9, 0.99, v1);
    #endif
    float region = smoothstep(0.1, 0.5, fbm2(p * 2.2 + vec3(9.2, 4.4, 1.1)));
    float veinMask = veins * region * land * (1.0 - ice) * (1.0 - shadow * 0.8);
    vec3 veinCol = mix(vec3(0.35, 0.85, 1.0), vec3(0.6, 0.5, 1.0), fbm2(p * 3.0) * 0.5 + 0.5);
    color += veinCol * veinMask * night * uNightGlow * 1.3;

    // faint rim so the dark limb stays readable against space
    color += atmCol * pow(1.0 - NdotV, 6.0) * uAtmosphere * 0.08 * (0.3 + 0.7 * night);

    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const cloudFrag = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uSunIntensity;
  uniform float uOpacity;
  uniform float uCloudShift;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  ${NOISE_GLSL}
  ${terrainFns}

  void main() {
    vec3 p = normalize(vObjPos);
    float dens = cloudDensity(p, uCloudShift);
    if (dens < 0.01) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    float NdotL = dot(N, L);
    float diffuse = clamp((NdotL + 0.1) / 1.1, 0.0, 1.0);

    vec3 col = vec3(0.9, 0.93, 1.0) * (0.04 + diffuse * uSunIntensity * 1.05);
    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.0);
    col = mix(col, vec3(0.35, 0.5, 0.9) * (0.1 + 0.9 * diffuse), fres * 0.4);

    float alpha = dens * uOpacity * (0.25 + 0.75 * diffuse);
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// High-altitude cirrus: thin, streak-like clouds stretched along the longitude, drifting
// faster than the main deck. Purely additive detail — no shadows.
const cirrusFrag = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uSunIntensity;
  uniform float uOpacity;
  uniform float uShift;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  ${NOISE_GLSL}
  ${terrainFns}

  void main() {
    vec3 p = normalize(vObjPos);
    vec3 q = vec3(p.x, p.y * 3.2, p.z) + vec3(uShift, 0.0, 0.0);
    float c = fbm3(q * 3.0 + vec3(2.0, 7.0, 1.0)) * 0.6 + fbm2(q * 8.0 + vec3(5.0, 0.5, 3.0)) * 0.4;
    float dens = smoothstep(0.2, 0.55, c) * 0.9;
    if (dens < 0.01) discard;

    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    float diffuse = clamp((dot(N, L) + 0.1) / 1.1, 0.0, 1.0);
    vec3 col = vec3(0.92, 0.95, 1.0) * (0.03 + diffuse * uSunIntensity * 1.1);
    gl_FragColor = vec4(col, dens * uOpacity * (0.15 + 0.85 * diffuse));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const atmosphereFrag = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uColor;
  uniform vec3 uColorOuter;
  uniform vec3 uColorTerminator;
  uniform float uIntensity;
  uniform float uFalloff;
  uniform float uR;
  uniform float uRg;
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    // Rendered on the back faces of a larger sphere. For each fragment find where its
    // view ray passes closest to the planet centre — that gives the limb normal used to
    // light the glow, and the impact parameter gives the altitude for the falloff.
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 toP = vWorldPos; // planet sits at the world origin
    float along = dot(toP, V);
    vec3 closest = toP - V * along;
    float b = length(closest);
    vec3 limbN = closest / max(b, 1e-4);

    float x = clamp((b - uR) / (uRg - uR), 0.0, 1.0); // 0 at planet edge → 1 at outer edge
    float falloff = pow(1.0 - x, uFalloff);
    float sun = dot(limbN, normalize(uSunDir));
    float lit = smoothstep(-0.45, 0.55, sun);
    vec3 col = mix(uColor, uColorOuter, smoothstep(0.25, 1.0, x) * 0.6);
    // the band of atmosphere catching the last light shifts toward violet
    col = mix(col, uColorTerminator, (1.0 - smoothstep(0.0, 0.5, abs(sun))) * 0.55);

    vec3 c = col * falloff * (0.12 + 0.88 * lit) * uIntensity * 0.8;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export class Planet {
  constructor({ detail = 1 } = {}) {
    this.group = new THREE.Group();
    this.group.rotation.z = 0.38; // axial tilt
    this.group.rotation.x = 0.1;

    const define = `#define DETAIL ${detail ? 1 : 0}\n`;
    const inject = (src) => define + src.replace('${NOISE_GLSL}', NOISE_GLSL).replace('${terrainFns}', terrainFns);

    this.surfaceMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uSunDirObj: { value: new THREE.Vector3(1, 0, 0) },
        uModelRot: { value: new THREE.Matrix3() },
        uSunIntensity: { value: 1 },
        uAtmosphere: { value: 1 },
        uNightGlow: { value: 1 },
        uCloudShift: { value: 0 },
        uCloudDelta: { value: 0 },
      },
      vertexShader: planetVert,
      fragmentShader: inject(surfaceFrag),
    });

    this.cloudMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uSunIntensity: { value: 1 },
        uOpacity: { value: 1 },
        uCloudShift: { value: 0 },
      },
      vertexShader: planetVert,
      fragmentShader: inject(cloudFrag),
      transparent: true,
      depthWrite: false,
    });

    const atmosphereUniforms = (outer) => ({
      uSunDir: { value: new THREE.Vector3(1, 0, 0) },
      uColor: { value: new THREE.Color(0.32, 0.55, 1.0) },
      uColorOuter: { value: new THREE.Color(0.42, 0.32, 0.9) },
      uColorTerminator: { value: new THREE.Color(0.56, 0.38, 0.96) },
      uIntensity: { value: 1 },
      uFalloff: { value: outer ? 3.4 : 5.5 },
      uR: { value: PLANET_RADIUS },
      uRg: { value: PLANET_RADIUS * (outer ? ATMO_SCALE : HAZE_SCALE) },
    });
    const atmosphereOptions = {
      vertexShader: planetVert,
      fragmentShader: atmosphereFrag,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    };

    // broad outer glow
    this.atmoMat = new THREE.ShaderMaterial({ ...atmosphereOptions, uniforms: atmosphereUniforms(true) });
    // tight inner limb haze: a hotter, thinner edge right above the surface
    this.hazeMat = new THREE.ShaderMaterial({
      ...atmosphereOptions,
      uniforms: {
        ...atmosphereUniforms(false),
        uColor: { value: new THREE.Color(0.62, 0.8, 1.0) },
        uColorOuter: { value: new THREE.Color(0.5, 0.6, 1.0) },
      },
    });

    // high-altitude cirrus (separate shell, faster drift, no shadow contribution)
    this.cirrusMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(1, 0, 0) },
        uSunIntensity: { value: 1 },
        uOpacity: { value: 0.45 },
        uShift: { value: 0 },
      },
      vertexShader: planetVert,
      fragmentShader: inject(cirrusFrag),
      transparent: true,
      depthWrite: false,
    });

    this.surface = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS, 160, 160), this.surfaceMat);
    this.clouds = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * 1.012, 96, 96), this.cloudMat);
    this.cirrus = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * 1.03, 96, 96), this.cirrusMat);
    this.atmosphere = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * ATMO_SCALE, 64, 64), this.atmoMat);
    this.haze = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * HAZE_SCALE, 96, 96), this.hazeMat);
    this.cirrus.renderOrder = 1;
    this.clouds.renderOrder = 2;
    this.atmosphere.renderOrder = 3;
    this.haze.renderOrder = 4;

    this.group.add(this.surface, this.clouds, this.cirrus, this.atmosphere, this.haze);

    this.cloudShift = 0;
    this.cirrusShift = 0;
    this._inv = new THREE.Matrix4();
  }

  update(dt, time, sunDir, params) {
    this.surface.rotation.y += dt * 0.012;
    this.clouds.rotation.y += dt * 0.0165;
    this.cloudShift += dt * 0.0035;

    const su = this.surfaceMat.uniforms;
    su.uTime.value = time;
    su.uSunDir.value.copy(sunDir);
    su.uSunIntensity.value = params.sunIntensity;
    su.uAtmosphere.value = params.atmosphere;
    su.uNightGlow.value = params.nightGlow;
    su.uCloudShift.value = this.cloudShift;
    su.uCloudDelta.value = this.surface.rotation.y - this.clouds.rotation.y;

    // Sun direction expressed in the surface mesh's object space (for cloud-shadow offset)
    this.surface.updateWorldMatrix(true, false);
    this._inv.copy(this.surface.matrixWorld).invert();
    su.uSunDirObj.value.copy(sunDir).transformDirection(this._inv);
    // object → world rotation for the perturbed normal (uniform scale → upper 3x3 is a pure rotation)
    su.uModelRot.value.setFromMatrix4(this.surface.matrixWorld);

    const cu = this.cloudMat.uniforms;
    cu.uSunDir.value.copy(sunDir);
    cu.uSunIntensity.value = params.sunIntensity;
    cu.uOpacity.value = params.clouds ?? 1;
    cu.uCloudShift.value = this.cloudShift;

    for (const mat of [this.atmoMat, this.hazeMat]) {
      mat.uniforms.uSunDir.value.copy(sunDir);
      mat.uniforms.uIntensity.value = params.atmosphere;
    }

    // cirrus drifts faster than the main deck and evolves on its own clock
    this.cirrus.rotation.y += dt * 0.03;
    this.cirrusShift += dt * 0.006;
    const hu = this.cirrusMat.uniforms;
    hu.uSunDir.value.copy(sunDir);
    hu.uSunIntensity.value = params.sunIntensity;
    hu.uShift.value = this.cirrusShift;
  }

  dispose() {
    for (const mesh of [this.surface, this.clouds, this.cirrus, this.atmosphere, this.haze]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }
}
