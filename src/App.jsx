import { useCallback, useEffect, useRef, useState } from 'react';
import ErrorBoundary, { Fallback } from './components/ErrorBoundary.jsx';
import ExperienceCanvas from './components/ExperienceCanvas.jsx';
import IntroOverlay from './components/IntroOverlay.jsx';
import Navigation from './components/Navigation.jsx';
import Chapters from './components/Chapters.jsx';
import { ScrollHint, ProgressBar, Overlays } from './components/Chrome.jsx';
import { useMediaQuery } from './lib/useMediaQuery.js';
import { useScrollSequence } from './gsap/useScrollSequence.js';
import { registerGsap, gsap } from './gsap/gsap.js';
import { LAYOUT } from './lib/chapters.js';

/**
 * Phases: 'intro' (opening scene, scroll locked) → 'explore' (scroll unlocked, master
 * timeline live). ENTER releases the lock and smooth-scrolls through the exit segment:
 * the opening typography lifts away while the camera begins its approach — the same
 * journey a wheel / touch scroll performs, just guided.
 */
export default function App() {
  registerGsap();

  const isDesktop = useMediaQuery('(min-width: 900px)');
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  const [phase, setPhase] = useState('intro');
  const [firstFrame, setFirstFrame] = useState(false);
  const [fatal, setFatal] = useState(null);
  // true once the scroll has passed the end of the exit segment (overlay hidden, non-interactive)
  const [exited, setExited] = useState(false);

  const experienceRef = useRef(null);
  const introRef = useRef(null);
  const navRef = useRef(null);
  const chaptersRef = useRef(null);
  const hintRef = useRef(null);
  const progressRef = useRef(null);
  const glideRef = useRef(null);

  // Always start at the top with the scroll locked behind the opening scene.
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    const root = document.documentElement;
    root.classList.add('is-locked');
    return () => {
      root.classList.remove('is-locked');
      glideRef.current?.kill();
    };
  }, []);

  // The scroll sequence is built at ENTER — once the opening has fully played — so that
  // progress 0 equals the opening's end state (no visual jump) and the scrub can take the
  // typography away. Scrolling back to the top reverses the whole transition.
  useScrollSequence({
    enabled: phase === 'explore',
    experienceRef,
    chaptersRef,
    introRef,
    navRef,
    hintRef,
    progressRef,
    // edge-triggered from scroll progress, both directions: scrolling back to the top
    // brings the opening back.
    onExitChange: (exited) => setExited(exited),
  });

  const handleReady = useCallback(() => setFirstFrame(true), []);
  const handleInstance = useCallback((experience) => {
    experienceRef.current = experience;
  }, []);
  const handleError = useCallback((error) => {
    console.error('[webgl]', error);
    setFatal(error);
    document.documentElement.classList.remove('is-locked');
  }, []);

  const handleEnter = useCallback(() => {
    if (!experienceRef.current || !introRef.current) return;
    setPhase('explore');

    const root = document.documentElement;
    root.classList.remove('is-locked');

    // Glide through the exit segment to chapter 01's focus point (just inside its pinned
    // range, copy fully in). The scrubbed timeline performs the transition; this tween only
    // moves the scroll position.
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const target = Math.min(max, LAYOUT[0].focus * max);
    if (reducedMotion) {
      window.scrollTo(0, target);
      return;
    }
    glideRef.current = gsap.to(window, {
      scrollTo: { y: target, autoKill: false },
      duration: 2.6,
      ease: 'power2.inOut',
      overwrite: 'auto',
    });
  }, [reducedMotion]);

  if (fatal) {
    return (
      <div className="experience">
        <Overlays />
        <Fallback message={String(fatal?.message || fatal)} />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="experience">
        <ExperienceCanvas
          onReady={handleReady}
          onInstance={handleInstance}
          reducedMotion={reducedMotion}
          isDesktop={isDesktop}
          visible={firstFrame}
        />
        <Overlays />
        <Navigation ref={navRef} />
        <Chapters ref={chaptersRef} active={phase !== 'intro'} />
        <ScrollHint ref={hintRef} />
        <ProgressBar ref={progressRef} />
        <IntroOverlay
          ref={introRef}
          ready={firstFrame}
          entering={phase !== 'intro'}
          gone={exited}
          experienceRef={experienceRef}
          reducedMotion={reducedMotion}
          onEnter={handleEnter}
        />
      </div>
    </ErrorBoundary>
  );
}
