/** Scroll hint, progress line and the cinematic overlays (vignette + film grain). */

export function ScrollHint({ ref }) {
  return (
    <div ref={ref} className="scroll-hint" aria-hidden="true">
      <span className="scroll-hint__text">Scroll to approach</span>
      <span className="scroll-hint__line">
        <span className="scroll-hint__dot" />
      </span>
    </div>
  );
}

export function ProgressBar({ ref }) {
  return (
    <div ref={ref} className="progress" aria-hidden="true">
      <span className="progress__bar" />
    </div>
  );
}

export function Overlays() {
  return (
    <>
      <div className="vignette" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
