import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from './gsap.js';
import { buildScrollTimeline } from './scrollTimeline.js';
import { BEATS, chapterFromProgress, previousBeat } from '../lib/chapters.js';

/**
 * Creates the scroll-scrubbed master timeline once the experience is unlocked, and
 * rebuilds it responsively via gsap.matchMedia (desktop / mobile compositions,
 * reduced-motion). All cleanup is handled by the matchMedia context revert.
 */
export function useScrollSequence({
  enabled,
  experienceRef,
  chaptersRef,
  introRef,
  navRef,
  hintRef,
  progressRef,
  onExitChange,
}) {
  const mmRef = useRef(null);
  const onExitChangeRef = useRef(onExitChange);
  onExitChangeRef.current = onExitChange;

  useEffect(() => {
    if (!enabled || !experienceRef.current || !chaptersRef.current || !introRef.current) return undefined;

    const mm = gsap.matchMedia();
    mmRef.current = mm;

    mm.add(
      {
        desktop: '(min-width: 900px)',
        mobile: '(max-width: 899.98px)',
        reduce: '(prefers-reduced-motion: reduce)',
      },
      (ctx) => {
        const { desktop, reduce } = ctx.conditions;
        const nav = navRef.current;
        const bar = progressRef.current?.querySelector('.progress__bar') ?? null;

        let lastChapter = -1;
        let lastExited = false;
        const exitEnd = BEATS.exit.overlay[1];

        const tl = buildScrollTimeline({
          experience: experienceRef.current,
          root: chaptersRef.current,
          introRoot: introRef.current,
          navEl: nav,
          progressEl: progressRef.current,
          hintEl: hintRef.current,
          isDesktop: Boolean(desktop),
          reduce: Boolean(reduce),
          onProgress: (progress) => {
            if (bar) bar.style.transform = `scaleX(${progress})`;

            // opening overlay presence follows the scroll (edge-triggered, both directions)
            const exited = progress > exitEnd + previousBeat(0.002);
            if (exited !== lastExited) {
              lastExited = exited;
              onExitChangeRef.current?.(exited);
            }

            const chapter = chapterFromProgress(progress);
            if (chapter !== lastChapter && nav) {
              lastChapter = chapter;
              nav.dataset.active = String(chapter);
              nav.querySelectorAll('.nav__item').forEach((item, i) => {
                if (i === chapter) item.setAttribute('aria-current', 'true');
                else item.removeAttribute('aria-current');
              });
            }
          },
        });

        requestAnimationFrame(() => ScrollTrigger.refresh());

        return () => {
          tl.scrollTrigger?.kill();
          tl.kill();
        };
      },
    );

    return () => {
      mm.revert();
      mmRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]);

  return mmRef;
}
