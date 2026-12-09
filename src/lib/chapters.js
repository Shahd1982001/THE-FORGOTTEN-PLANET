// Single source of truth for the scroll layout. Section heights are expressed in `vh`
// so that the GSAP timeline can map scroll positions to normalised progress (0..1)
// without measuring the DOM. React renders the heights; GSAP reads the fractions.
//
// Phase 02: the journey starts with an "opening exit" segment — a content-free spacer that
// gives the Scene 01 → Scene 02 transition its own scroll room. Scrolling (or ENTER) moves
// through it: the opening typography lifts away while the camera starts its approach.

export const EXIT_HEIGHT = 130; // vh — scroll room for the opening → chapter 01 transition

export const CHAPTERS = [
  {
    id: 'signal',
    index: '01',
    label: 'Signal',
    height: 220, // vh — sticky stage holds for (height - 100)vh of scroll
  },
  {
    id: 'approach',
    index: '02',
    label: 'Approach',
    height: 300,
  },
  {
    id: 'discovery',
    index: '03',
    label: 'Discovery',
    height: 220,
  },
];

// Additional scroll room after the original third scene; not a new nav item.
export const CITY_HEIGHT = 5000; // vh — existing city journey followed by archive exploration
export const FOOTER_HEIGHT = 70; // vh
export const TOTAL_HEIGHT = EXIT_HEIGHT + CHAPTERS.reduce((sum, c) => sum + c.height, 0) + CITY_HEIGHT + FOOTER_HEIGHT;
export const SCROLLABLE = TOTAL_HEIGHT - 100; // vh of actual scroll distance

export const vhToProgress = (vh) => vh / SCROLLABLE;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Where each chapter's sticky stage is pinned, in scroll-progress space.
let cursor = EXIT_HEIGHT;
export const LAYOUT = CHAPTERS.map((chapter) => {
  const start = cursor;
  const stuckStart = cursor;
  const stuckEnd = cursor + chapter.height - 100;
  cursor += chapter.height;
  return {
    ...chapter,
    startVh: start,
    endVh: cursor,
    stuckStart: vhToProgress(stuckStart),
    stuckEnd: vhToProgress(stuckEnd),
    start: vhToProgress(start),
    end: vhToProgress(Math.min(cursor, SCROLLABLE)),
    // scroll progress the navigation jumps to (and where ENTER lands): inside the pinned
    // range, after the copy's word-mask reveal has fully completed
    focus: vhToProgress(start + 50.4),
  };
});

export const CITY = {
  startVh: cursor,
  start: vhToProgress(cursor),
  end: vhToProgress(cursor + CITY_HEIGHT),
  stuckEnd: vhToProgress(cursor + CITY_HEIGHT - 100),
};
cursor += CITY_HEIGHT;
export const FOOTER = { startVh: cursor, start: vhToProgress(cursor) };
// Map the old normalised beat offsets back to their original vh distances, so extending
// the document doesn't retime the approved opening, signal, approach or discovery.
export const previousBeat = (value) => vhToProgress(value * 840);

const [SIGNAL, APPROACH, DISCOVERY] = LAYOUT;

// Text beats (scroll-progress space), derived from the layout so they stay aligned when
// section heights change. `in` / `out` = [start, end] of the fade.
export const BEATS = {
  exit: {
    overlay: [previousBeat(0.015), SIGNAL.stuckStart - previousBeat(0.03)],
    title: [0, SIGNAL.stuckStart - previousBeat(0.06)],
    copy: [0, SIGNAL.stuckStart - previousBeat(0.09)],
    camera: [0, SIGNAL.stuckStart - previousBeat(0.015)],
  },
  chrome: [previousBeat(0.05), previousBeat(0.11)],
  hint: { out: [previousBeat(0.27), previousBeat(0.3)] },
  signal: { in: [SIGNAL.stuckStart - previousBeat(0.03), SIGNAL.stuckStart + previousBeat(0.01)], out: [SIGNAL.stuckEnd - previousBeat(0.05), SIGNAL.stuckEnd] },
  approach: { in: [APPROACH.stuckStart, APPROACH.stuckStart + previousBeat(0.035)], out: [APPROACH.stuckEnd - previousBeat(0.055), APPROACH.stuckEnd] },
  discovery: { in: [DISCOVERY.stuckStart, DISCOVERY.stuckStart + previousBeat(0.035)], out: [DISCOVERY.stuckEnd - previousBeat(0.02), DISCOVERY.stuckEnd + previousBeat(0.02)] },
  city: { in: [CITY.start + vhToProgress(285), CITY.start + vhToProgress(320)], out: [CITY.start + vhToProgress(450), CITY.start + vhToProgress(495)] },
  footer: { in: [1 - previousBeat(0.07), 1 - previousBeat(0.02)] },
};

export const chapterFromProgress = (progress) => {
  if (progress < LAYOUT[1].start - previousBeat(0.03)) return 0;
  if (progress < LAYOUT[2].start - previousBeat(0.03)) return 1;
  return 2;
};

export { clamp01 };
