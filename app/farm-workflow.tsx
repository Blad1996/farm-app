'use client';

import { useState } from 'react';
import { ArrowRight, Bell, Boxes, Check, Droplets, Layers, Sprout } from 'lucide-react';
import styles from './landing.module.css';

const steps = [
  { icon: Sprout, title: 'Bring your farm together', description: 'Set up your workspace with crops, products, warehouses, suppliers and equipment.', label: '01 / PLAN', heading: 'A place for every part of your farm.', sample: 'North field · Corn', detail: 'Field, variety and season in one record', nodes: ['Create a crop', 'Choose a field', 'Plan the season'], metric: 'Ready for the season', tag: 'Planned' },
  { icon: Layers, title: 'Capture the everyday', description: 'Record stock movements, watering, seed distribution, purchases and payments as the work happens.', label: '02 / RECORD', heading: 'Small actions. Connected records.', sample: 'Seed distribution · 10 kg', detail: 'Link the crop, warehouse and seed lot', nodes: ['Choose a lot', 'Record the delivery', 'Update stock'], metric: 'One connected operation', tag: 'Recorded' },
  { icon: Bell, title: 'Know what needs attention', description: 'Review your overview and upcoming harvest, irrigation and maintenance reminders.', label: '03 / REVIEW', heading: 'Keep the next step in sight.', sample: 'Tractor 02 · Maintenance', detail: 'Next service date and equipment history', nodes: ['Review reminders', 'Plan the work', 'Log the service'], metric: 'A clearer view of what’s next', tag: 'Due soon' },
];

export default function FarmWorkflow() {
  const [active, setActive] = useState(0);
  const step = steps[active];
  return <div className={styles.workflowExplorer}>
    <div className={styles.workflowChoices} aria-label="Explore the farm workflow">{steps.map(({ icon: Icon, title, description }, index) => <button type="button" key={title} aria-pressed={active === index} aria-controls="workflow-example" className={styles.workflowChoice} onClick={() => setActive(index)}><span className={styles.workflowNumber}>0{index + 1}</span><span><strong>{title}</strong><span>{description}</span></span><Icon size={23} aria-hidden="true" /></button>)}</div>
    <div id="workflow-example" className={styles.workflowExample} aria-live="polite"><div key={active} className={styles.workflowScene}>
      <p className={styles.eyebrow}>{step.label}</p><h3>{step.heading}</h3>
      <div className={styles.workflowNodes} aria-hidden="true">{[Sprout, Boxes, Droplets].map((Icon, index) => <span key={index}><Icon size={24} />{index < 2 && <ArrowRight size={17} />}</span>)}</div>
      <div className={styles.workflowRecord}><span className={styles.workflowRecordIcon}>{active === 2 ? <Bell size={22} /> : <Sprout size={22} />}</span><div><strong>{step.sample}</strong><span>{step.detail}</span></div><span className={styles.workflowTag}>{step.tag}</span></div>
      <ol className={styles.workflowChecklist}>{step.nodes.map(node => <li key={node}><Check size={14} aria-hidden="true" />{node}</li>)}</ol>
      <p className={styles.workflowOutcome}><Check size={16} aria-hidden="true" />{step.metric}</p><p className={styles.previewDisclaimer}>Illustrative workflow · Select a step to explore</p>
    </div></div>
  </div>;
}
