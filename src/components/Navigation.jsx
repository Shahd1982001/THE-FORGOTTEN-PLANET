import { LAYOUT } from '../lib/chapters.js';
import { gsap, ScrollTrigger } from '../gsap/gsap.js';

/** Minimal chapter navigation (01 SIGNAL / 02 APPROACH / 03 DISCOVERY). */
export default function Navigation({ ref }) {
  const goTo = (progress) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(window, {
      scrollTo: { y: progress * ScrollTrigger.maxScroll(window), autoKill: false },
      duration: reduce ? 0 : 1.8,
      ease: 'power3.inOut',
      overwrite: 'auto',
    });
  };

  return (
    <header ref={ref} className="nav" data-active="0" aria-label="Chapters">
      <a
        className="nav__brand"
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          goTo(0);
        }}
        aria-label="The Forgotten Planet — back to the opening"
      >
        <svg className="nav__glyph" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="5.5" />
          <ellipse cx="12" cy="12" rx="10.5" ry="3.6" transform="rotate(-22 12 12)" />
        </svg>
        <span className="nav__brand-text">The Forgotten Planet</span>
      </a>

      <nav className="nav__items" aria-label="Scenes">
        {LAYOUT.map((chapter) => (
          <a
            key={chapter.id}
            href={`#${chapter.id}`}
            className="nav__item"
            onClick={(e) => {
              e.preventDefault();
              goTo(chapter.focus);
            }}
          >
            <span className="nav__index">{chapter.index}</span>
            <span className="nav__label">{chapter.label}</span>
          </a>
        ))}
      </nav>
    </header>
  );
}
