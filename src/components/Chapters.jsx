import { CHAPTERS, EXIT_HEIGHT, FOOTER_HEIGHT, CITY_HEIGHT, LAYOUT } from '../lib/chapters.js';
import { gsap, ScrollTrigger } from '../gsap/gsap.js';
import SplitText from './SplitText.jsx';

const CONTENT = {
  signal: {
    headline: 'A pulse. Repeating. Older than the maps.',
    body:
      'Forty-one seconds apart, a narrow-band emission crosses the dark. It carries no language, only rhythm. Long-range arrays trace it to a body that appears in no catalogue — orbiting a star that went dark ten thousand years ago.',
    data: ['ORIGIN · UNCHARTED', 'PERIOD · 41.0 S', 'CLASS · NON-STELLAR'],
  },
  approach: {
    headline: 'An unknown world. Beyond everything we know.',
    body: 'A thin atmosphere, veined with storms, emerges from the dark.',
    data: [],
  },
  discovery: {
    headline: 'The dark side is glowing.',
    body: 'Below the cloud deck, fissures trace the surface in violet light — the same rhythm, forty-one seconds apart. Whatever is transmitting is not a storm, and it is not dead. The descent begins here.',
    data: ['EMISSION · 41.0 S PERIOD', 'THERMAL · ANOMALOUS', 'NEXT · DESCENT'],
  },
  civilization: {
    headline: 'A civilization lost in time',
    body: 'They were here. Long before we arrived.',
    data: [],
  },
};

function Chapter({ chapter }) {
  return (
    <section
      id={chapter.id}
      className={`chapter chapter--${chapter.id}`}
      style={{ height: `${chapter.height}vh` }}
      aria-labelledby={`${chapter.id}-title`}
    >
      <div className="chapter__stage">
        <article className="chapter__content">
          <p className="eyebrow">
            <span className="eyebrow__index">{chapter.index}</span>
            <span className="eyebrow__line" aria-hidden="true" />
            <span className="eyebrow__label">{chapter.label}</span>
          </p>
          <h2 id={`${chapter.id}-title`} className="headline">
            <SplitText text={CONTENT[chapter.id].headline} by="words" />
          </h2>
          {chapter.id !== 'civilization' && <p className="body">{CONTENT[chapter.id].body}</p>}
          {CONTENT[chapter.id].data.length > 0 && (
            <ul className="data" aria-label="Telemetry">
              {CONTENT[chapter.id].data.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </article>
        {chapter.id === 'civilization' && (
          <p className="city-voice">{CONTENT.civilization.body}</p>
        )}
      </div>
    </section>
  );
}

/** Scroll container: three cinematic chapters + footer. */
export default function Chapters({ ref, active }) {

  const backToSignal = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.to(window, { scrollTo: { y: LAYOUT[0].focus * (document.documentElement.scrollHeight - window.innerHeight), autoKill: false }, duration: reduce ? 0 : 2.4, ease: 'power3.inOut' });
  };

  return (
    <main ref={ref} className={`chapters${active ? ' is-active' : ''}`} aria-hidden={!active}>
      {/* Scroll room for the Scene 01 → Scene 02 transition. No content: the opening overlay
          and the camera own this segment. */}
      <div className="exit-spacer" style={{ height: `${EXIT_HEIGHT}vh` }} aria-hidden="true" />

      {CHAPTERS.map((chapter) => (
        <Chapter key={chapter.id} chapter={chapter} />
      ))}

      <Chapter chapter={{ id: 'civilization', index: '03', label: 'Discovery', height: CITY_HEIGHT }} />

      <footer className="footer" style={{ height: `${FOOTER_HEIGHT}vh` }}>
        <div className="footer__inner">
          <p className="footer__title">The Forgotten Planet</p>
          <p className="footer__meta">
            <span>Phase 03 — The lost civilization</span>
            <span>React · Three.js · GSAP ScrollTrigger</span>
          </p>
          <button type="button" className="footer__back" onClick={backToSignal}>
            <span className="footer__back-arrow" aria-hidden="true">↑</span>
            Return to the signal
          </button>
        </div>
      </footer>
    </main>
  );
}
