// Camera + lighting choreography. Every number here is a keyframe on a single
// scroll-scrubbed timeline, so the 3D scene and the typography always move together.
//
// Geometry cheat-sheet (planet radius R = 2, camera at distance d from the centre):
//   apparent angular radius  α = asin(R / d)
//   fraction of frame height f = α / (fov / 2)          → how much of the viewport the planet fills
//   to place the planet's limb at a given height, the look-at target is offset by
//   ty = d · tan(β) where β = α − (limb angle from the view centre, negative = below centre)

import { LAYOUT, BEATS, previousBeat } from '../lib/chapters.js';

const deg = (r) => (r * 180) / Math.PI;
const rad = (d) => (d * Math.PI) / 180;

/** Distance for which the planet fills `fraction` of the frame height at `fov`. */
export const distanceForFill = (fraction, fov) => 2 / Math.sin(rad((fraction * fov) / 2));

/** Look-at Y offset that puts the planet's upper limb `atFraction` of the frame height (0.5 = centre). */
export const targetForLimb = (distance, fov, atFraction) => {
  const alpha = deg(Math.asin(2 / distance));
  const limbAngle = (0.5 - atFraction) * fov; // positive = limb above the view centre
  const beta = alpha - limbAngle;
  return distance * Math.tan(rad(beta));
};

/** Scene state before the ENTER interaction: the planet is barely visible. */
export function introParams(isDesktop) {
  return {
    distance: isDesktop ? 14 : 16.5,
    azimuth: 0,
    elevation: 0.17,
    targetX: isDesktop ? -3.2 : 0,
    targetY: isDesktop ? 0.9 : -1.7,
    fov: 45,
    exposure: 0.4,
    sunIntensity: 0.55,
    sunAngle: -2.1,
    sunElevation: 0.3,
    atmosphere: 0.38,
    nightGlow: 0.3,
    roll: 0,
    moonAngle: 2.38,
    clouds: 1,
    pulse: 1,
    stars: 0,
    dust: 0,
  };
}

/** Scene state at scroll progress 0 — the opening as presented once its timeline has finished. */
export function openingParams(isDesktop) {
  return { ...introParams(isDesktop), exposure: 0.47, stars: 1, dust: 1 };
}

/** Scene state once the opening has scrolled away: start of chapter 01. */
export function p0Params(isDesktop) {
  return {
    ...openingParams(isDesktop),
    distance: isDesktop ? 11.5 : 14.5,
    azimuth: 0,
    elevation: 0.15,
    targetX: isDesktop ? -2.3 : 0,
    targetY: isDesktop ? 0.15 : -2.4,
    exposure: 0.72,
    sunIntensity: 0.65,
    sunAngle: -2.0,
    atmosphere: 0.45,
    nightGlow: 0.35,
    moonAngle: 2.59,
  };
}

/**
 * Scroll keyframes. `p` is normalised scroll progress; the camera interpolates
 * linearly between consecutive keyframes (ease: none) so motion is continuous.
 * Keyframe positions come from the chapter layout, so camera beats and pinned copy coincide.
 */
export function cameraKeyframes(isDesktop) {
  const k = (p, values) => ({ p, values });
  const [SIGNAL, APPROACH, DISCOVERY] = LAYOUT;
  const P = {
    opening: 0,
    signal: BEATS.exit.camera[1],
    signalEnd: SIGNAL.stuckEnd,
    approach: APPROACH.stuckStart,
    approachEnd: APPROACH.stuckEnd,
    discovery: DISCOVERY.stuckStart,
    discoveryEnd: DISCOVERY.stuckEnd,
    end: previousBeat(1),
  };

  if (isDesktop) {
    // Chapter 01: wide shot, planet right of centre (~44% of frame height).
    // Chapter 02: approach 64% → 98% (planet fills the frame as the copy leaves).
    // Chapter 03: the camera tilts up; the limb settles low, copy above.
    const d1 = 11.5;
    const d2 = distanceForFill(0.52, 44);
    const d3 = distanceForFill(0.64, 42);
    const d4 = distanceForFill(0.98, 38);
    const d5 = distanceForFill(1.18, 36);
    const d6 = distanceForFill(1.3, 35);
    return [
      k(P.opening, { ...openingParams(true) }),
      k(P.signal, { distance: d1, azimuth: 0.0, elevation: 0.15, targetX: -2.3, targetY: 0.15, fov: 45,
        exposure: 0.72, sunIntensity: 0.65, sunAngle: -2.0, sunElevation: 0.3, atmosphere: 0.45, nightGlow: 0.35, roll: 0, moonAngle: 2.59, pulse: 1 }),
      k(P.signalEnd, { distance: d2, azimuth: 0.08, elevation: 0.13, targetX: -1.9, targetY: 0.1, fov: 44,
        exposure: 0.8, sunIntensity: 0.75, sunAngle: -1.82, sunElevation: 0.3, atmosphere: 0.56, nightGlow: 0.45, roll: 0.012, moonAngle: 2.65, pulse: 0.5 }),
      k(P.approach, { distance: d3, azimuth: 0.22, elevation: 0.08, targetX: -0.6, targetY: 0.0, fov: 42,
        exposure: 0.9, sunIntensity: 0.9, sunAngle: -1.5, sunElevation: 0.28, atmosphere: 0.72, nightGlow: 0.62, roll: 0.03, moonAngle: 2.41, pulse: 0 }),
      k(P.approachEnd, { distance: d4, azimuth: 0.48, elevation: 0.02, targetX: 0.0, targetY: 0.0, fov: 38,
        exposure: 1.0, sunIntensity: 1.0, sunAngle: -1.2, sunElevation: 0.25, atmosphere: 0.9, nightGlow: 0.85, roll: 0.036, moonAngle: 2.43, pulse: 0 }),
      k(P.discovery, { distance: d5, azimuth: 0.62, elevation: -0.02, targetX: 0.0, targetY: targetForLimb(d5, 36, 0.76), fov: 36,
        exposure: 1.05, sunIntensity: 1.0, sunAngle: -1.1, sunElevation: 0.22, atmosphere: 1.0, nightGlow: 1.0, roll: 0.018, moonAngle: 2.55, pulse: 0 }),
      k(P.discoveryEnd, { distance: d6, azimuth: 0.72, elevation: -0.05, targetX: 0.0, targetY: targetForLimb(d6, 35, 0.79), fov: 35,
        exposure: 1.05, sunIntensity: 1.0, sunAngle: -1.0, sunElevation: 0.2, atmosphere: 1.0, nightGlow: 1.0, roll: 0, moonAngle: 2.63, pulse: 0 }),
      k(P.end, { distance: d6 * 0.99, azimuth: 0.75, elevation: -0.06, targetX: 0.0, targetY: targetForLimb(d6 * 0.99, 35, 0.795), fov: 35,
        exposure: 1.05, sunIntensity: 1.0, sunAngle: -1.0, sunElevation: 0.2, atmosphere: 1.0, nightGlow: 1.0, roll: 0, moonAngle: 2.63, pulse: 0 }),
    ];
  }

  // Portrait: planet above the copy in chapter 01, fills the frame in 02, horizon in 03.
  const m1 = 14.5;
  const m2 = distanceForFill(0.5, 44);
  const m3 = distanceForFill(0.62, 42);
  const m4 = distanceForFill(0.95, 38);
  const m5 = distanceForFill(1.18, 36);
  const m6 = distanceForFill(1.3, 35);
  return [
    k(P.opening, { ...openingParams(false) }),
    k(P.signal, { distance: m1, azimuth: 0.0, elevation: 0.15, targetX: 0, targetY: -2.4, fov: 45,
      exposure: 0.72, sunIntensity: 0.65, sunAngle: -2.0, sunElevation: 0.3, atmosphere: 0.45, nightGlow: 0.35, roll: 0, moonAngle: 2.59, pulse: 1 }),
    k(P.signalEnd, { distance: m2, azimuth: 0.08, elevation: 0.13, targetX: 0, targetY: -1.5, fov: 44,
      exposure: 0.8, sunIntensity: 0.75, sunAngle: -1.82, sunElevation: 0.3, atmosphere: 0.56, nightGlow: 0.45, roll: 0, moonAngle: 2.65, pulse: 0.5 }),
    k(P.approach, { distance: m3, azimuth: 0.22, elevation: 0.08, targetX: 0, targetY: -0.5, fov: 42,
      exposure: 0.9, sunIntensity: 0.9, sunAngle: -1.5, sunElevation: 0.28, atmosphere: 0.72, nightGlow: 0.62, roll: 0, moonAngle: 2.41, pulse: 0 }),
    k(P.approachEnd, { distance: m4, azimuth: 0.48, elevation: 0.02, targetX: 0, targetY: -0.3, fov: 38,
      exposure: 1.0, sunIntensity: 1.0, sunAngle: -1.2, sunElevation: 0.25, atmosphere: 0.9, nightGlow: 0.85, roll: 0, moonAngle: 2.43, pulse: 0 }),
    k(P.discovery, { distance: m5, azimuth: 0.62, elevation: -0.02, targetX: 0, targetY: targetForLimb(m5, 36, 0.7), fov: 36,
      exposure: 1.05, sunIntensity: 1.0, sunAngle: -1.1, sunElevation: 0.22, atmosphere: 1.0, nightGlow: 1.0, roll: 0, moonAngle: 2.55, pulse: 0 }),
    k(P.discoveryEnd, { distance: m6, azimuth: 0.72, elevation: -0.05, targetX: 0, targetY: targetForLimb(m6, 35, 0.73), fov: 35,
      exposure: 1.05, sunIntensity: 1.0, sunAngle: -1.0, sunElevation: 0.2, atmosphere: 1.0, nightGlow: 1.0, roll: 0, moonAngle: 2.63, pulse: 0 }),
    k(P.end, { distance: m6 * 0.99, azimuth: 0.75, elevation: -0.06, targetX: 0, targetY: targetForLimb(m6 * 0.99, 35, 0.735), fov: 35,
      exposure: 1.05, sunIntensity: 1.0, sunAngle: -1.0, sunElevation: 0.2, atmosphere: 1.0, nightGlow: 1.0, roll: 0, moonAngle: 2.63, pulse: 0 }),
  ];
}

/** Every scalar the scroll timeline interpolates (plus the opening-only stars/dust/pulse). */
export const CAMERA_KEYS = [
  'distance', 'azimuth', 'elevation', 'targetX', 'targetY', 'fov', 'roll',
  'exposure', 'sunIntensity', 'sunAngle', 'sunElevation', 'atmosphere', 'nightGlow', 'moonAngle', 'pulse',
];
