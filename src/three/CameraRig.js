import * as THREE from 'three';

/**
 * Orbital camera rig. The camera lives on a sphere around the planet (origin) described by
 * `distance / azimuth / elevation`, looks at a target offset (which is how the planet is
 * composed off-centre in the frame), and layers subtle idle drift + pointer parallax on top.
 * GSAP only ever animates the plain `params` object; the rig reads it every frame.
 */
export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this._pos = new THREE.Vector3();
    this._target = new THREE.Vector3();
    this._drift = new THREE.Vector2();
  }

  update(params, pointer, time, { parallax = true, drift = true } = {}) {
    const cam = this.camera;
    const driftScale = drift ? 1 : 0;
    const parallaxScale = parallax ? 1 : 0;

    // Idle drift: a slow, almost imperceptible orbit + handheld micro-motion.
    this._drift.set(
      Math.sin(time * 0.07) * 0.02 + Math.sin(time * 0.023) * 0.015,
      Math.cos(time * 0.05) * 0.012,
    );

    const az = params.azimuth + this._drift.x * driftScale + pointer.x * 0.045 * parallaxScale;
    const el = params.elevation + this._drift.y * driftScale - pointer.y * 0.028 * parallaxScale;
    const r = params.distance;
    const cosEl = Math.cos(el);

    const pos = this._pos.set(r * cosEl * Math.sin(az), r * Math.sin(el), r * cosEl * Math.cos(az));

    if (drift) {
      const m = r * 0.0006;
      pos.x += Math.sin(time * 0.9) * m;
      pos.y += Math.cos(time * 1.1) * m;
    }

    cam.position.copy(pos);
    this._target.set(
      params.targetX + pointer.x * 0.12 * parallaxScale,
      params.targetY - pointer.y * 0.08 * parallaxScale,
      0,
    );

    // Roll: a gentle bank about the view axis (choreographed with the approach).
    const roll = params.roll || 0;
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(this._target);

    if (Math.abs(cam.fov - params.fov) > 1e-4) {
      cam.fov = params.fov;
      cam.updateProjectionMatrix();
    }
  }
}
