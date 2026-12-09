import { useEffect, useRef } from 'react';
import { Experience } from '../three/Experience.js';

/** Mounts the three.js Experience on a single fixed canvas. */
export default function ExperienceCanvas({ onReady, onInstance, onError, reducedMotion, isDesktop, visible }) {
  const ref = useRef(null);
  const experienceRef = useRef(null);

  useEffect(() => {
    let experience;
    try {
      experience = new Experience(ref.current, {
        reducedMotion,
        isDesktop,
        onReady: () => onReady?.(),
        onShaderError: (gl, program, vs, fs) => {
          const log = gl.getProgramInfoLog(program) || '';
          const vsLog = gl.getShaderInfoLog(vs) || '';
          const fsLog = gl.getShaderInfoLog(fs) || '';
          console.error('[shader error]', log, vsLog, fsLog);
        },
      });
    } catch (error) {
      onError?.(error);
      return undefined;
    }
    experienceRef.current = experience;
    onInstance?.(experience);
    return () => {
      experience.dispose();
      experienceRef.current = null;
    };
    // The scene is created once; layout changes are handled inside Experience / GSAP.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} className={`webgl${visible ? ' is-visible' : ''}`} aria-hidden="true" />;
}
