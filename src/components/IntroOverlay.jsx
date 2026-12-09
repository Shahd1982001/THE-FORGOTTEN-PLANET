import { useEffect, useRef, useState } from 'react';
import { gsap } from '../gsap/gsap.js';
import { buildIntroTimeline } from '../gsap/introTimeline.js';
import SplitText from './SplitText.jsx';

/**
 * Opening scene overlay: UNKNOWN SIGNAL DETECTED → THE FORGOTTEN PLANET → quote → ENTER.
 * It is never unmounted: the scroll-scrubbed timeline owns its exit and re-entry, so the
 * DOM must persist. Once the journey is under way (`gone`) it is merely hidden and
 * non-interactive; scrolling back to the top fades it in again.
 */
export default function IntroOverlay({ ref, ready, entering, gone, experienceRef, reducedMotion, onEnter }) {
  const [canEnter, setCanEnter] = useState(false);
  const timelineRef = useRef(null);

  // Built once, on the first rendered frame — and deliberately NOT re-run when `ready`
  // flips false after ENTER: the intro's end state (visible typography) must persist until
  // the scroll timeline takes over and lifts it away.
  const startedRef = useRef(false);
  useEffect(() => {
    if (!ready || startedRef.current || !experienceRef.current || !ref?.current) return undefined;
    startedRef.current = true;

    const root = ref.current;
    const onIntroReady = () => setCanEnter(true);
    root.addEventListener('intro:ready', onIntroReady);

    let cancelled = false;
    let tl;
    // Build immediately (paused) so initial states are applied before first paint of text,
    // then play once fonts are available (with a timeout fallback).
    tl = buildIntroTimeline(root, experienceRef.current, { reduce: reducedMotion });
    timelineRef.current = tl;

    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      if (!cancelled) tl.play();
    });

    return () => {
      cancelled = true;
      root.removeEventListener('intro:ready', onIntroReady);
      tl.kill(); // kill (not revert): scene params animated by the intro must persist
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  return (
    <div
      ref={ref}
      className={`intro${entering ? ' is-entering' : ''}${gone ? ' is-gone' : ''}`}
      aria-live="polite"
      aria-hidden={gone ? 'true' : undefined}
    >
      <div className="intro__inner">
        <p className="intro__label">
          <span className="intro__dot" aria-hidden="true" />
          <SplitText text="UNKNOWN SIGNAL DETECTED" as="span" className="intro__label-text" />
        </p>
        <span className="intro__rule" aria-hidden="true" />

        <h1 className="intro__title">
          <span className="intro__the">THE</span>
          <SplitText text="FORGOTTEN" as="span" className="intro__line" />
          <SplitText text="PLANET" as="span" className="intro__line" />
        </h1>

        <p className="intro__quote">
          “Somewhere beyond the edge of the known universe... something is still alive.”
        </p>

        <button type="button" className="intro__enter" disabled={!canEnter} onClick={onEnter}>
          <span className="intro__enter-label">Enter the unknown</span>
          <span className="intro__enter-line" aria-hidden="true" />
        </button>
      </div>

      <p className="intro__corner intro__corner--bl">PHASE 01 — THE SIGNAL</p>
      <p className="intro__corner intro__corner--br">RA 17h 45m · DEC −29° 00′</p>
    </div>
  );
}
