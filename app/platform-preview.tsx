'use client';

import { useEffect, useRef, useState } from 'react';
import { Boxes, Droplets, Sprout, Tractor, Pause, Play } from 'lucide-react';
import { useHomeMotion } from './home-motion';
import styles from './landing.module.css';

const views = {
  overview: { label: 'Overview', title: 'A little clarity goes a long way.', subtitle: 'Your season at a glance', metrics: [['Active crops', '08'], ['Stock lots', '24'], ['Upcoming reminders', '03']], rows: [{ icon: Sprout, name: 'North field · Corn', detail: 'Expected harvest · Sep 18', status: 'Growing', tone: 'green' }, { icon: Droplets, name: 'East block · Irrigation', detail: 'Drip irrigation · Sep 12', status: 'Planned', tone: 'blue' }, { icon: Tractor, name: 'Tractor 02 · Maintenance', detail: 'Service due · Sep 14', status: 'Due soon', tone: 'amber' }] },
  inventory: { label: 'Inventory', title: 'Know what’s on hand.', subtitle: 'Stock by product, lot and warehouse', metrics: [['Products', '18'], ['Stock lots', '24'], ['Warehouses', '02']], rows: [{ icon: Boxes, name: 'Corn seed · LOT-104', detail: 'Main warehouse · 120 kg', status: 'In stock', tone: 'green' }, { icon: Boxes, name: 'Fertilizer · LOT-208', detail: 'Main warehouse · 480 kg', status: 'In stock', tone: 'green' }, { icon: Boxes, name: 'Vegetable seed · LOT-312', detail: 'Field storage · 12 kg', status: 'Low stock', tone: 'amber' }] },
  operations: { label: 'Operations', title: 'Keep the next step in sight.', subtitle: 'Crops, irrigation and equipment', metrics: [['Active crops', '08'], ['Irrigation plans', '04'], ['Equipment assets', '06']], rows: [{ icon: Sprout, name: 'South field · Planting', detail: 'Vegetables · Sep 10', status: 'Planned', tone: 'blue' }, { icon: Droplets, name: 'North field · Irrigation', detail: 'Water use recorded · 2,400 L', status: 'Completed', tone: 'green' }, { icon: Tractor, name: 'Tractor 01 · Service', detail: 'Maintenance record · Sep 08', status: 'Recorded', tone: 'green' }] },
};

function PreviewNumber({ value, animate }: { value: string; animate: boolean }) {
  const [display, setDisplay] = useState(value);
  const previous = useRef(0);
  useEffect(() => {
    const target = Number(value), from = previous.current; previous.current = target;
    if (!animate) { setDisplay(value); return; }
    let frame = 0; const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 600), eased = 1 - (1 - progress) ** 3;
      setDisplay(String(Math.round(from + (target - from) * eased)).padStart(value.length, '0'));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [value, animate]);
  return <strong><span className={styles.numberLabel}>{value}</span><span aria-hidden="true">{display}</span></strong>;
}

export default function PlatformPreview() {
  const [active, setActive] = useState<keyof typeof views>('overview');
  const [playing, setPlaying] = useState(false), [inView, setInView] = useState(false), [pageVisible, setPageVisible] = useState(true);
  const root = useRef<HTMLElement>(null), motion = useHomeMotion();
  useEffect(() => {
    const changed = () => setPageVisible(!document.hidden); changed(); document.addEventListener('visibilitychange', changed);
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => setInView(entries[0].isIntersecting), { threshold: .25 }) : null;
    if (root.current) observer?.observe(root.current); if (!observer) setInView(true);
    return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', changed); };
  }, []);
  useEffect(() => { if (!motion) setPlaying(false); }, [motion]);
  useEffect(() => {
    if (!playing || !motion || !inView || !pageVisible) return;
    const keys = Object.keys(views) as (keyof typeof views)[];
    const timer = setInterval(() => setActive(current => keys[(keys.indexOf(current) + 1) % keys.length]), 6000);
    return () => clearInterval(timer);
  }, [playing, motion, inView, pageVisible]);
  const view = views[active];
  return <section ref={root} className={styles.preview} aria-label="Interactive platform preview with illustrative data">
    <div className={styles.previewHeader}><div><img src="/brand/acrevo-mark.svg" width={22} height={22} alt="" /><strong>Greenfield Farm</strong></div><span>Workspace preview</span></div>
    <div className={styles.previewTabs} aria-label="Preview views">{(Object.keys(views) as (keyof typeof views)[]).map(key => <button key={key} type="button" aria-pressed={active === key} aria-controls="platform-preview-content" onClick={() => { setActive(key); setPlaying(false); }}>{views[key].label}</button>)}</div>
    <div id="platform-preview-content" className={styles.previewBody} aria-live={playing ? 'off' : 'polite'}><div key={active} className={styles.previewScene}><p className={styles.previewEyebrow}>{view.subtitle}</p><h2>{view.title}</h2><div className={styles.previewMetrics}>{view.metrics.map(([label, value]) => <div key={label}><span>{label}</span><PreviewNumber value={value} animate={motion && inView && pageVisible} /></div>)}</div>
      <div className={styles.previewRows}>{view.rows.map(({ icon: Icon, name, detail, status, tone }) => <div className={styles.previewRow} key={name}><div className={`${styles.rowIcon} ${styles[tone]}`}><Icon size={18} strokeWidth={1.6} aria-hidden="true" /></div><div><strong>{name}</strong><span>{detail}</span></div><span className={`${styles.status} ${styles[tone]}`}>{status}</span></div>)}</div></div>
      <div className={styles.previewTour}><span><i aria-hidden="true" />{playing ? 'Sample tour playing' : 'Take a look around'}</span><button type="button" disabled={!motion} aria-pressed={playing} title={!motion ? 'The tour respects your device’s reduced-motion preference' : undefined} onClick={() => setPlaying(current => !current)}>{playing ? <Pause size={12} aria-hidden="true" /> : <Play size={12} aria-hidden="true" />}{playing ? 'Pause tour' : 'Play tour'}</button></div>
      <p className={styles.previewDisclaimer}>Illustrative data · Explore the views above</p>
    </div>
  </section>;
}
