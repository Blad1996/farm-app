'use client';

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import styles from './landing.module.css';

const MotionContext = createContext(false);
export const useHomeMotion = () => useContext(MotionContext);

export default function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false), [reduced, setReduced] = useState(true), [paused, setPaused] = useState(false);
  const enabled = ready && !reduced && !paused;
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const changed = () => setReduced(media.matches); changed();
    try { setPaused(localStorage.getItem('acrevo-home-motion') === 'paused'); } catch { /* Motion can still be paused for this visit. */ }
    setReady(true); media.addEventListener('change', changed);
    return () => media.removeEventListener('change', changed);
  }, []);
  useEffect(() => {
    const element = root.current;
    if (!element || !enabled || !('IntersectionObserver' in window)) return;
    const targets = element.querySelectorAll<HTMLElement>('[data-reveal]');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        (entry.target as HTMLElement).dataset.visible = 'true'; observer.unobserve(entry.target);
      }
    }, { threshold: 0.08 });
    targets.forEach(target => {
      // Content stays visible without JavaScript, and while motion is disabled.
      if (target.dataset.visible !== 'true') target.dataset.visible = target.getBoundingClientRect().top < window.innerHeight * .92 ? 'true' : 'false';
      observer.observe(target);
    });
    return () => observer.disconnect();
  }, [enabled]);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const distance = document.documentElement.scrollHeight - window.innerHeight;
      root.current?.style.setProperty('--reading-progress', String(distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update(); window.addEventListener('scroll', schedule, { passive: true }); window.addEventListener('resize', schedule);
    const observer = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
    if (root.current) observer?.observe(root.current);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); };
  }, []);
  return <MotionContext.Provider value={enabled}><div className={styles.landing} ref={root} data-motion={enabled ? 'on' : 'off'}>
    <div className={styles.readingProgress} aria-hidden="true" />
    {children}
    {ready && <button type="button" className={styles.motionControl} disabled={reduced} aria-pressed={enabled} aria-label={reduced ? 'Animations disabled by your device preference' : enabled ? 'Pause page animations' : 'Enable page animations'} onClick={() => {
      const next = !paused; setPaused(next); try { localStorage.setItem('acrevo-home-motion', next ? 'paused' : 'enabled'); } catch { /* Keep the preference in memory. */ }
    }}>{enabled ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}{reduced ? 'Reduced motion' : enabled ? 'Pause motion' : 'Enable motion'}</button>}
  </div></MotionContext.Provider>;
}
