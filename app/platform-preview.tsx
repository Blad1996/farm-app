'use client';

import { useState } from 'react';
import { Boxes, Droplets, Sprout, Tractor } from 'lucide-react';
import styles from './landing.module.css';

const views = {
  overview: { label: 'Overview', title: 'A little clarity goes a long way.', subtitle: 'Your season at a glance', metrics: [['Active crops', '08'], ['Stock lots', '24'], ['Upcoming reminders', '03']], rows: [{ icon: Sprout, name: 'North field · Corn', detail: 'Expected harvest · Sep 18', status: 'Growing', tone: 'green' }, { icon: Droplets, name: 'East block · Irrigation', detail: 'Drip irrigation · Sep 12', status: 'Planned', tone: 'blue' }, { icon: Tractor, name: 'Tractor 02 · Maintenance', detail: 'Service due · Sep 14', status: 'Due soon', tone: 'amber' }] },
  inventory: { label: 'Inventory', title: 'Know what’s on hand.', subtitle: 'Stock by product, lot and warehouse', metrics: [['Products', '18'], ['Stock lots', '24'], ['Warehouses', '02']], rows: [{ icon: Boxes, name: 'Corn seed · LOT-104', detail: 'Main warehouse · 120 kg', status: 'In stock', tone: 'green' }, { icon: Boxes, name: 'Fertilizer · LOT-208', detail: 'Main warehouse · 480 kg', status: 'In stock', tone: 'green' }, { icon: Boxes, name: 'Vegetable seed · LOT-312', detail: 'Field storage · 12 kg', status: 'Low stock', tone: 'amber' }] },
  operations: { label: 'Operations', title: 'Keep the next step in sight.', subtitle: 'Crops, irrigation and equipment', metrics: [['Active crops', '08'], ['Irrigation plans', '04'], ['Equipment assets', '06']], rows: [{ icon: Sprout, name: 'South field · Planting', detail: 'Vegetables · Sep 10', status: 'Planned', tone: 'blue' }, { icon: Droplets, name: 'North field · Irrigation', detail: 'Water use recorded · 2,400 L', status: 'Completed', tone: 'green' }, { icon: Tractor, name: 'Tractor 01 · Service', detail: 'Maintenance record · Sep 08', status: 'Recorded', tone: 'green' }] },
};

export default function PlatformPreview() {
  const [active, setActive] = useState<keyof typeof views>('overview');
  const view = views[active];
  return <section className={styles.preview} aria-label="Interactive platform preview with illustrative data">
    <div className={styles.previewHeader}><div><img src="/brand/acrevo-mark.svg" width={22} height={22} alt="" /><strong>Greenfield Farm</strong></div><span>Workspace preview</span></div>
    <div className={styles.previewTabs} aria-label="Preview views">{(Object.keys(views) as (keyof typeof views)[]).map(key => <button key={key} type="button" aria-pressed={active === key} onClick={() => setActive(key)}>{views[key].label}</button>)}</div>
    <div className={styles.previewBody} aria-live="polite"><p className={styles.previewEyebrow}>{view.subtitle}</p><h2>{view.title}</h2><div className={styles.previewMetrics}>{view.metrics.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div className={styles.previewRows}>{view.rows.map(({ icon: Icon, name, detail, status, tone }) => <div className={styles.previewRow} key={name}><div className={`${styles.rowIcon} ${styles[tone]}`}><Icon size={18} strokeWidth={1.6} aria-hidden="true" /></div><div><strong>{name}</strong><span>{detail}</span></div><span className={`${styles.status} ${styles[tone]}`}>{status}</span></div>)}</div>
      <p className={styles.previewDisclaimer}>Illustrative data · Explore the views above</p>
    </div>
  </section>;
}
