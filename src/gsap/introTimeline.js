import { gsap } from './gsap.js';

/**
 * Opening sequence — "THE SIGNAL".
 * One timeline choreographs the environment (stars, dust, exposure, pulse) and every
 * typographic layer, so nothing moves independently of the whole.
 */
export function buildIntroTimeline(root, experience, { reduce = false } = {}) {
  const q = gsap.utils.selector(root);
  const d = (seconds) => (reduce ? 0.001 : seconds);
  const params = experience.params;

  const labelChars = q('.intro__label .char');
  const rule = q('.intro__rule');
  const the = q('.intro__the');
  const titleChars = q('.intro__title .char');
  const quote = q('.intro__quote');
  const enter = q('.intro__enter');
  const corners = q('.intro__corner');

  // initial states (CSS mirrors these so nothing flashes before GSAP runs)
  gsap.set(labelChars, { opacity: 0, y: 8 });
  gsap.set(rule, { scaleX: 0 });
  gsap.set(the, { opacity: 0, letterSpacing: '0.75em' });
  gsap.set(titleChars, { yPercent: 112, opacity: 0 });
  gsap.set(quote, { opacity: 0, y: 20 });
  gsap.set(enter, { opacity: 0, y: 14 });
  gsap.set(corners, { opacity: 0 });

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });

  // environment
  tl.to(params, { stars: 1, duration: d(3.4), ease: 'power1.inOut' }, 0);
  tl.to(params, { dust: 1, duration: d(3.8), ease: 'power1.inOut' }, 0.4);
  tl.to(params, { exposure: 0.47, duration: d(3.6), ease: 'power1.inOut' }, 1.1);
  if (!reduce) tl.call(() => experience.pulse.start(), [], 1.5);

  // typography
  tl.to(labelChars, { opacity: 1, y: 0, duration: d(0.08), stagger: d(0.032), ease: 'power1.out' }, 0.5);
  tl.to(rule, { scaleX: 1, duration: d(1.6), ease: 'power3.inOut' }, 0.8);
  tl.to(the, { opacity: 1, letterSpacing: '0.55em', duration: d(1.5), ease: 'power3.out' }, 1.4);
  tl.to(titleChars, { yPercent: 0, opacity: 1, duration: d(1.5), stagger: d(0.045) }, 1.6);
  tl.to(quote, { opacity: 1, y: 0, duration: d(1.6), ease: 'power3.out' }, 3.0);
  tl.to(enter, { opacity: 1, y: 0, duration: d(1.1), ease: 'power3.out' }, 3.6);
  tl.to(corners, { opacity: 1, duration: d(1.2), stagger: d(0.18), ease: 'power2.out' }, 3.8);

  // the moment the ENTER interaction becomes available
  tl.call(() => root.dispatchEvent(new CustomEvent('intro:ready')), [], 3.6);

  return tl;
}
