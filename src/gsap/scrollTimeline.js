import { gsap, ScrollTrigger, CustomEase } from './gsap.js';
import { cameraKeyframes, CAMERA_KEYS, openingParams } from '../three/choreography.js';
import { BEATS, LAYOUT, CITY, previousBeat, vhToProgress } from '../lib/chapters.js';

/**
 * The scroll-driven cinematic sequence. A single timeline, scrubbed by the document scroll,
 * drives (a) every camera / lighting / atmosphere parameter and (b) the typography beats.
 * Positions are normalised scroll progress (0..1) derived from the chapter layout.
 *
 * Progress 0 is the opening scene; the first `EXIT_HEIGHT` vh are the Scene 01 → Scene 02
 * transition (opening typography lifts away while the camera starts its approach).
 */
export function buildScrollTimeline({
  experience,
  root,
  introRoot,
  navEl,
  progressEl,
  hintEl,
  isDesktop,
  reduce = false,
  onProgress,
}) {
  const params = experience.params;
  // Deterministic start values regardless of any previous state (the opening state).
  Object.assign(params, openingParams(isDesktop), { cityBlend: 0, cityTravel: 0, gateOpen: 0, innerTravel: 0, archiveTravel: 0, archiveOpen: 0, descentCloud: 0, descentDepth: 0 });

  const keys = cameraKeyframes(isDesktop);
  const span = (a, b) => Math.max(b - a, 0.001);

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: root,
      start: 'top top',
      end: () => ScrollTrigger.maxScroll(window),
      scrub: reduce ? true : 0.8,
      onUpdate: (self) => onProgress?.(self.progress),
    },
  });

  // ---- opening exit: typography lifts away ---------------------------------
  const iq = gsap.utils.selector(introRoot);
  const { exit } = BEATS;

  tl.fromTo(
    iq('.intro__title .char'),
    { yPercent: 0, opacity: 1 },
    { yPercent: -118, opacity: 0, duration: span(...exit.title), stagger: previousBeat(0.004), ease: 'power1.in' },
    exit.title[0],
  );
  tl.fromTo(
    iq('.intro__label, .intro__rule, .intro__the, .intro__quote, .intro__enter, .intro__corner'),
    { opacity: 1, y: 0 },
    { opacity: 0, y: -18, duration: span(...exit.copy), ease: 'power1.in' },
    exit.copy[0],
  );
  tl.fromTo(introRoot, { opacity: 1 }, { opacity: 0, duration: span(...exit.overlay), ease: 'power1.inOut' }, exit.overlay[0]);

  // ---- camera / lighting keyframes -----------------------------------------
  // Within the pinned approach, travel eases from a measured coast into a faster
  // middle and settles again for arrival. This curve is monotonic and has unit
  // slope at both ends, avoiding an artificial stop at adjoining keyframes.
  // It applies to the scene parameters, never a CSS transform on the canvas.
  const approachEase = (t) => t + 4 * t * t * (1 - t) * (1 - t) * (2 * t - 1);
  for (const prop of CAMERA_KEYS) {
    for (let i = 1; i < keys.length; i++) {
      const prev = keys[i - 1];
      const cur = keys[i];
      const isApproach = prev.p === LAYOUT[1].stuckStart && cur.p === LAYOUT[1].stuckEnd;
      tl.to(params, { [prop]: cur.values[prop], duration: Math.max(cur.p - prev.p, 0.001), ease: isApproach ? approachEase : 'none' }, prev.p);
    }
  }

  // Hold the original discovery composition intact; only after it ends does the
  // surface descent begin. More scroll distance gives the reveal time to breathe.
  const surfaceStart = CITY.start;
  const surfaceArrival = CITY.start + vhToProgress(240);
  tl.to(params, { cityBlend: 1, duration: surfaceArrival - surfaceStart, ease: 'sine.inOut' }, surfaceStart);
  // Begin with an unobstructed wide sighting, then make a measured continuous
  // descent and glide between the existing buildings to the final composition.
  const travelStart = CITY.start + vhToProgress(300);
  const travelEnd = CITY.start + vhToProgress(710);
  tl.to(params, { cityTravel: 1, duration: travelEnd - travelStart, ease: 'sine.inOut' }, travelStart);
  // Continue from the exact last exterior pose. The existing slab rises slowly;
  // the camera follows through the real opening, not a screen-space transition.
  const gateStart = CITY.start + vhToProgress(750);
  const gateEase = CustomEase.create('etherianGate', '.42,0,.58,1');
  const travelEase = CustomEase.create('etherianJourney', '.36,0,.64,1');
  tl.to(params, { gateOpen: 1, duration: vhToProgress(125), ease: gateEase }, gateStart);
  const innerStart = CITY.start + vhToProgress(790);
  const innerEnd = CITY.start + vhToProgress(1690);
  tl.to(params, { innerTravel: 1, duration: innerEnd - innerStart, ease: travelEase }, innerStart);

  // Continue only after the approved inner-city arrival. Each eased segment
  // settles for a readable composition; reverse scroll naturally closes the seal.
  const archiveStart = CITY.start + vhToProgress(1750);
  const widths = [180,160,160,100,180,180,145,120,100,110,150,110,140,110,150,120,140,110,100,150,140,180];
  let elapsed = 0;
  widths.forEach((width, i) => {
    tl.to(params, { archiveTravel: i + 1, duration: vhToProgress(width), ease: 'sine.inOut' }, archiveStart + vhToProgress(elapsed));
    elapsed += width;
  });
  // The stationary approach reaches the archive entrance before its seal retracts;
  // crossing begins only once it has fully cleared the threshold.
  const atDoor = widths.slice(0,8).reduce((a,b)=>a+b,0);
  tl.to(params, { archiveOpen: 1, duration: vhToProgress(widths[4]), ease: gateEase }, archiveStart + vhToProgress(atDoor));

  // ---- typography beats ----------------------------------------------------
  const q = gsap.utils.selector(root);
  // A scroll-driven, spatial cloud shell replaces the former flat veil.
  // It fully covers the single surface representation handoff, then clears
  // to reveal the same city and its new planetary night sky. No time drift is
  // needed: the noise moves with scroll, including in reduced-motion mode.
  tl.to(params, { descentCloud: 1, duration: vhToProgress(80), ease: 'sine.inOut' }, CITY.start + vhToProgress(110));
  tl.to(params, { descentCloud: 0, duration: vhToProgress(70), ease: 'sine.inOut' }, CITY.start + vhToProgress(230));
  tl.to(params, { descentDepth: 1, duration: vhToProgress(190), ease: 'none' }, CITY.start + vhToProgress(110));
  const content = (id) => q(`.chapter--${id} .chapter__content`);
  const words = (id) => q(`.chapter--${id} .headline .word__inner`);

  // copy block fades + rises over the `in` window; each word unmasks over the same window,
  // staggered so the last word has started by half-way and the whole line is in by 1.5×
  const reveal = (id, [from, to]) => {
    const dur = span(from, to);
    const w = words(id);
    tl.fromTo(content(id), { opacity: 0, y: 48 }, { opacity: 1, y: 0, duration: dur }, from);
    tl.fromTo(
      w,
      { yPercent: 110 },
      { yPercent: 0, duration: dur, stagger: w.length > 1 ? (dur * 0.5) / (w.length - 1) : 0, ease: 'power2.out' },
      from,
    );
  };
  const conceal = (id, [from, to], dy = -48) =>
    tl.fromTo(content(id), { opacity: 1, y: 0 }, { opacity: 0, y: dy, duration: span(from, to), immediateRender: false }, from);

  const { signal, approach, discovery, city, footer, chrome } = BEATS;

  // chrome fades in once the opening is gone (nav / progress / hint live outside `root`)
  if (navEl) tl.fromTo(navEl, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: span(...chrome) }, chrome[0]);
  if (progressEl) tl.fromTo(progressEl, { opacity: 0 }, { opacity: 1, duration: span(...chrome) }, chrome[0]);
  // the hint invites the first scroll once chapter 01 is in, and retires as the journey continues
  if (hintEl) {
    tl.fromTo(hintEl, { opacity: 0 }, { opacity: 1, duration: previousBeat(0.012), ease: 'power1.out' }, chrome[1] + previousBeat(0.01));
    tl.fromTo(hintEl, { opacity: 1 }, { opacity: 0, duration: previousBeat(0.02) }, BEATS.hint.out[0]);
  }

  // chapter 01 copy arrives as its stage slides into the pin (right after the exit segment)
  reveal('signal', signal.in);
  conceal('signal', signal.out);

  reveal('approach', approach.in);
  conceal('approach', approach.out);

  reveal('discovery', discovery.in);
  conceal('discovery', discovery.out, -40);

  reveal('civilization', city.in);
  conceal('civilization', city.out, -40);
  // Separate line belongs to the movement through the city, not the first sight.
  const voice = q('.city-voice');
  tl.fromTo(voice, { opacity: 0, y: reduce ? 0 : 18 },
    { opacity: 1, y: 0, duration: vhToProgress(45), ease: 'sine.out' }, CITY.start + vhToProgress(520));
  tl.to(voice, { opacity: 0, y: reduce ? 0 : -12, duration: vhToProgress(45), ease: 'sine.inOut' }, CITY.start + vhToProgress(645));

  tl.fromTo(q('.footer__inner > *'), { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: previousBeat(0.03), stagger: previousBeat(0.012) }, footer.in[0]);

  // Anchor: the timeline's total duration MUST be exactly 1 so that scroll progress (0..1)
  // maps 1:1 onto the beat positions above, whatever the children's staggered end times are.
  tl.set({}, {}, 1);

  return tl;
}
