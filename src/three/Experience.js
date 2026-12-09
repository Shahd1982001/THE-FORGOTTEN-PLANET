import * as THREE from 'three';
import { Planet } from './Planet.js';
import { Starfield } from './Starfield.js';
import { Nebula } from './Nebula.js';
import { DustField } from './DustField.js';
import { NearDustField } from './DustField.js';
import { Moon } from './Moon.js';
import { SignalPulse } from './SignalPulse.js';
import { CameraRig } from './CameraRig.js';
import { Civilization } from './Civilization.js';
import { PlanetAtmosphere } from './PlanetAtmosphere.js';
import { openingParams } from './choreography.js';

/**
 * Owns the WebGL renderer, scene, camera and the render loop. React never touches
 * three.js objects directly: it animates `experience.params` (a plain object) with GSAP
 * and the loop applies those numbers every frame.
 */
export class Experience {
  constructor(canvas, { reducedMotion = false, isDesktop = true, onReady = null, onShaderError = null } = {}) {
    this.canvas = canvas;
    this.reducedMotion = reducedMotion;
    this.onReady = onReady;
    this.isCoarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    this.params = openingParams(isDesktop);
    this.pointer = new THREE.Vector2();
    this.pointerSmooth = new THREE.Vector2();
    this.sunDir = new THREE.Vector3();
    this._cityLook = new THREE.Vector3();
    this.time = 0;
    this.width = 1;
    this.height = 1;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setClearColor(0x030408, 1);
    // Only the surface key light casts shadows; it is disabled in earlier scenes.
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMappingExposure = this.params.exposure;
    if (onShaderError) this.renderer.debug.onShaderError = onShaderError;

    // device pixel ratio bounds + adaptive resolution state (see _samplePerformance)
    this.maxDpr = Math.min(window.devicePixelRatio || 1, this.isCoarse ? 1.5 : 2);
    this.minDpr = 1;
    this.dpr = this.maxDpr;
    this._perf = { acc: 0, frames: 0, lowStreak: 0, lastChange: 0 };

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.params.fov, 1, 0.1, 400);
    this.rig = new CameraRig(this.camera);

    // Desktop gets the extra surface-detail octaves; touch devices use the lean shader.
    this.planet = new Planet({ detail: this.isCoarse ? 0 : 1 });
    this.stars = new Starfield();
    this.nebula = new Nebula();
    this.dust = new DustField();
    this.nearDust = new NearDustField();
    this.moon = new Moon();
    this.pulse = new SignalPulse();
    this.civilization = new Civilization(this.renderer, { isCoarse: this.isCoarse });
    this.planetAtmosphere = new PlanetAtmosphere();
    this._surfaceUp = new THREE.Vector3(0,1,0).applyQuaternion(this.civilization.group.quaternion);
    this.params.cityBlend = 0;
    this.params.cityTravel = 0;
    this.isDesktop = isDesktop;
    this.scene.add(
      this.planet.group,
      this.stars.group,
      this.nebula.group,
      this.dust.points,
      this.nearDust.points,
      this.moon.mesh,
      this.pulse.group,
      this.civilization.group,
      this.planetAtmosphere.sky,
      this.planetAtmosphere.smoke,
    );

    this.timer = new THREE.Timer();
    this._firstFrameDone = false;

    this._onPointerMove = this._onPointerMove.bind(this);
    this._onResize = this._onResize.bind(this);
    this._tick = this._tick.bind(this);

    window.addEventListener('pointermove', this._onPointerMove, { passive: true });
    window.addEventListener('resize', this._onResize);
    this.resize();

    this.renderer.setAnimationLoop(this._tick);
  }

  setParams(values) {
    Object.assign(this.params, values);
  }

  _onPointerMove(event) {
    if (this.isCoarse || this.reducedMotion) return;
    this.pointer.set(
      (event.clientX / window.innerWidth) * 2 - 1,
      (event.clientY / window.innerHeight) * 2 - 1,
    );
  }

  _onResize() {
    this.resize();
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.width = w;
    this.height = h;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, this.isCoarse ? 1.5 : 2);
    this.setDpr(THREE.MathUtils.clamp(this.dpr, this.minDpr, this.maxDpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setDpr(dpr) {
    this.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.stars.setPixelRatio(dpr);
    this.dust.setPixelRatio(dpr);
    this.nearDust.setPixelRatio(dpr);
  }

  /**
   * Adaptive resolution: sample average frame time once per second; step the pixel ratio
   * down when we're under ~36 fps, and cautiously back up after sustained headroom.
   */
  _samplePerformance(dt, time) {
    if (time < 2 || document.hidden) return;
    const perf = this._perf;
    perf.acc += dt;
    perf.frames += 1;
    if (perf.acc < 1) return;

    const avg = perf.acc / perf.frames;
    perf.acc = 0;
    perf.frames = 0;

    if (avg > 1 / 36) {
      perf.lowStreak = 0;
      if (this.dpr > this.minDpr + 1e-3) {
        this.setDpr(Math.max(this.minDpr, this.dpr - 0.25));
        this.renderer.setSize(this.width, this.height, false);
        perf.lastChange = time;
      }
    } else if (avg < 1 / 57) {
      perf.lowStreak += 1;
      if (perf.lowStreak >= 4 && time - perf.lastChange > 6 && this.dpr < this.maxDpr - 1e-3) {
        this.setDpr(Math.min(this.maxDpr, this.dpr + 0.25));
        this.renderer.setSize(this.width, this.height, false);
        perf.lastChange = time;
        perf.lowStreak = 0;
      }
    } else {
      perf.lowStreak = 0;
    }
  }

  _tick(time) {
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.1);
    this.update(dt);
    // Render directly on all devices. Some WebGL implementations produce an
    // empty frame with the HDR post-processing chain; native MSAA and adaptive
    // DPR keep edges smooth without putting the city behind a fragile pipeline.
    this.renderer.render(this.scene, this.camera);
    if (!this._firstFrameDone) {
      this._firstFrameDone = true;
      this.onReady?.();
    }
  }

  update(dt) {
    this.time += dt;
    const p = this.params;

    // smooth pointer for parallax
    const k = 1 - Math.exp(-dt * 3.2);
    this.pointerSmooth.lerp(this.pointer, k);

    // sun direction from choreography angles
    const ce = Math.cos(p.sunElevation);
    this.sunDir.set(ce * Math.sin(p.sunAngle), Math.sin(p.sunElevation), ce * Math.cos(p.sunAngle));

    this.renderer.toneMappingExposure = p.exposure;

    const still = this.reducedMotion;
    this.rig.update(this.params, this.pointerSmooth, this.time, { parallax: !still, drift: !still });
    const blend = THREE.MathUtils.clamp(p.cityBlend || 0, 0, 1);
    if (blend > 0.001) {
      const pose = p.archiveTravel > 0
        ? this.civilization.archivePose(p.archiveTravel)
        : this.civilization.cameraPose(p.cityTravel || 0, this.width >= 900, this.pointerSmooth, !still && !this.isCoarse, p.innerTravel || 0);
      // One camera and one renderer: blend position, target, and up vector into the
      // surface-level flight path. The existing orbital/pointer rig remains its base.
      this.camera.position.lerp(pose.pos, blend);
      this.camera.up.lerp(pose.up, blend).normalize();
      const look = this._cityLook.copy(this.rig._target).lerp(pose.target, blend);
      this.camera.lookAt(look);
      // Wider surface lens exposes the monument and sky on narrow screens.
      this.camera.fov = THREE.MathUtils.lerp(p.fov, this.width >= 900 ? 46 : 58, blend);
      // The shallow chamber needs a wider portrait lens to keep the existing
      // rings in frame; widen gradually on the approach, not as a fake entry.
      if (this.width < 900 && p.archiveTravel > 0) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 80, THREE.MathUtils.smoothstep(p.archiveTravel, 0, 1));
      }
      this.camera.updateProjectionMatrix();
    }
    const near = blend > 0.5 ? 0.005 : 0.1;
    if (this.camera.near !== near) { this.camera.near = near; this.camera.updateProjectionMatrix(); }
    // Do not blend transparent buildings over the orbital globe: that makes the
    // city look suspended. Switch both inside the opaque descent cloud shell.
    const onSurface = blend >= .9;
    this.civilization.update(onSurface ? 1 : 0, p.gateOpen || 0, this.camera, p.archiveOpen || 0);
    this.planet.surface.visible = !onSurface;
    // Orbital scattering shells are designed to be seen from space; once the
    // camera is inside them they wash out the city. Surface haze remains 3D.
    this.planet.atmosphere.visible = !onSurface;
    this.planet.haze.visible = !onSurface;
    this.planet.update(still ? 0 : dt, this.time, this.sunDir, p);
    // As the camera reaches the surface, thin the orbital cloud shells so they
    // cannot obscure the ground. Earlier approved orbital scenes are unchanged.
    const cloudVisibility = 1 - THREE.MathUtils.smoothstep(blend, .55, .98);
    this.planet.cloudMat.uniforms.uOpacity.value *= cloudVisibility;
    this.planet.cirrusMat.uniforms.uOpacity.value = .45 * cloudVisibility;
    const spaceVisibility = 1 - THREE.MathUtils.smoothstep(blend, .35, .9);
    this.stars.update(this.time, p.stars * spaceVisibility);
    this.nebula.update(p.stars * spaceVisibility);
    this.dust.update(this.time, p.dust * spaceVisibility, still ? 0 : 1);
    this.nearDust.update(this.time, p.dust * spaceVisibility, still ? 0 : 1);
    this.moon.mesh.visible = !onSurface;
    this.moon.update(still ? 0 : dt, this.time, this.sunDir, p);
    this.pulse.update(this.camera, still ? 0 : p.pulse * spaceVisibility);
    this.planetAtmosphere.update(this.camera, onSurface, p.descentCloud || 0, p.descentDepth || 0, this._surfaceUp);

    this._samplePerformance(dt, this.time);
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('resize', this._onResize);
    this.planet.dispose();
    this.stars.dispose();
    this.nebula.dispose();
    this.dust.dispose();
    this.nearDust.dispose();
    this.moon.dispose();
    this.pulse.dispose();
    this.civilization.dispose();
    this.planetAtmosphere.dispose();
    this.renderer.dispose();
  }
}
