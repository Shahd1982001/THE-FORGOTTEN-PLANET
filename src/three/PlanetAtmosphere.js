import * as THREE from 'three';

// Both shells are genuine Three.js geometry in the existing scene. They follow
// the existing camera, have no new camera or render loop, and are never lit or
// shadow-casting. The short-lived descent shell samples scrolling 3D noise; the
// permanent background shell keeps the horizon aligned with the local planet.
const vertex = `
varying vec3 vDirection;
void main() {
  vDirection = mat3(modelMatrix) * position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const skyFragment = `
varying vec3 vDirection;
uniform vec3 uUp;
void main() {
  vec3 dir = normalize(vDirection);
  float altitude = dot(dir, normalize(uUp));
  float horizon = exp(-abs(altitude) * 5.2);
  float upper = smoothstep(-0.03, 0.78, altitude);
  vec3 low = vec3(0.009, 0.017, 0.029);
  vec3 high = vec3(0.002, 0.005, 0.012);
  vec3 color = mix(low, high, upper);
  color += vec3(0.013, 0.020, 0.027) * horizon;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`;
const smokeFragment = `
varying vec3 vDirection;
uniform float uOpacity;
uniform float uDepth;
float hash3(vec3 p) { return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float noise3(vec3 p) {
  vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),
                 mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
                 mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p) {
  float a=.57, v=0.;
  for(int i=0;i<3;i++) { v+=a*noise3(p); p=p*2.06+vec3(11.7,3.1,8.3); a*=.48; }
  return v;
}
void main() {
  vec3 ray=normalize(vDirection);
  // Two offset noise layers create parallax-like depth as the scroll advances.
  float a=fbm(ray*5.4 + vec3(.4,-uDepth*2.0,uDepth*1.3));
  float b=fbm(ray*10.0 + vec3(7.1,-uDepth*3.4,2.0+uDepth*.7));
  float density=smoothstep(.27,.70,a*.78+b*.38);
  float contour=smoothstep(.37,.7,b)*.15;
  vec3 shadow=vec3(.012,.020,.032);
  vec3 illuminated=vec3(.15,.20,.25);
  vec3 color=mix(shadow, illuminated, clamp(density*.85+contour,0.,1.));
  // Fully covers the orbital/surface representation handoff at the peak;
  // billowing structure remains visible rather than a flat opaque veil.
  gl_FragColor=vec4(color,uOpacity);
  #include <colorspace_fragment>
}`;
export class PlanetAtmosphere {
  constructor() {
    this.geometry = new THREE.SphereGeometry(1, 32, 20);
    this.skyMaterial = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: skyFragment,
      uniforms: { uUp: { value: new THREE.Vector3(0,1,0) } }, side: THREE.BackSide,
      depthWrite: false, depthTest: false, toneMapped: false });
    this.smokeMaterial = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: smokeFragment,
      uniforms: { uOpacity: { value: 0 }, uDepth: { value: 0 } }, side: THREE.BackSide,
      transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
    this.sky = new THREE.Mesh(this.geometry, this.skyMaterial);
    this.sky.name = 'Planetary night sky'; this.sky.scale.setScalar(100);
    this.sky.renderOrder = -1000; this.sky.frustumCulled = false; this.sky.visible = false;
    this.smoke = new THREE.Mesh(this.geometry, this.smokeMaterial);
    this.smoke.name = 'Descent cloud shell'; this.smoke.scale.setScalar(3);
    this.smoke.renderOrder = 1000; this.smoke.frustumCulled = false; this.smoke.visible = false;
  }
  update(camera, surface, opacity, depth, up) {
    this.sky.position.copy(camera.position); this.smoke.position.copy(camera.position);
    this.sky.visible = surface;
    this.skyMaterial.uniforms.uUp.value.copy(up);
    this.smoke.visible = opacity > .001;
    this.smokeMaterial.uniforms.uOpacity.value = opacity;
    this.smokeMaterial.uniforms.uDepth.value = depth;
  }
  dispose() { this.geometry.dispose(); this.skyMaterial.dispose(); this.smokeMaterial.dispose(); }
}
