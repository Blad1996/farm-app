import type { Metadata } from 'next';
import Link from 'next/link';
import { Boxes, Droplets, Sprout, Tractor, ShoppingCart, Wallet, Check, ShieldCheck, Layers } from 'lucide-react';
import AcrevoBrand from './acrevo-brand';
import PlatformPreview from './platform-preview';
import HomeMotion from './home-motion';
import FarmWorkflow from './farm-workflow';
import EmailConfirmationRedirect from './email-confirmation-redirect';
import styles from './landing.module.css';

export const metadata: Metadata = {
  title: 'Acrevo | Every acre, accounted for.',
  description: 'Bring crops, inventory, irrigation, equipment and farm expenses into one clear workspace. Get to know Acrevo, the farm management platform.',
};

const capabilities = [
  { icon: Sprout, name: 'Crops & fields', text: 'Organize plots, crop varieties, planting dates and expected harvests. Keep the season in view, from the first seed onward.', detail: 'Make room for the next harvest.' },
  { icon: Boxes, name: 'Inventory & warehouses', text: 'Know what you have and where it belongs. Track stock by product, lot and warehouse, with receipts, issues and transfers.', detail: 'Every movement has a record.' },
  { icon: Droplets, name: 'Irrigation & seeds', text: 'Plan watering, record water use and connect seed distribution to your crops and inventory.', detail: 'Give every input a clear purpose.' },
  { icon: Tractor, name: 'Vehicles & equipment', text: 'Keep machinery records, service history and upcoming maintenance together, so important dates stay on your radar.', detail: 'Keep the work moving.' },
  { icon: ShoppingCart, name: 'Suppliers & purchasing', text: 'Keep supplier details close, create purchase orders and receive deliveries into inventory, including partial receipts.', detail: 'From the order to the warehouse.' },
  { icon: Wallet, name: 'Expenses & payments', text: 'Record farm expenses and review payments linked to crops, irrigation and equipment, with totals grouped by currency.', detail: 'See where your resources go.' },
];

export default function Home() {
  return <HomeMotion>
    <EmailConfirmationRedirect />
    <a className={styles.skipLink} href="#main">Skip to content</a>
    <header className={styles.header}>
      <div className={styles.navInner}>
        <Link className={styles.logoLink} href="/" aria-label="Acrevo home"><AcrevoBrand tone="light" /></Link>
        <nav className={styles.navigation} aria-label="Main navigation"><a href="#platform">The platform</a><a href="#capabilities">Capabilities</a><a href="#how-it-works">How it works</a></nav>
        <Link className={styles.signIn} href="/login">Sign in</Link>
      </div>
    </header>
    <main id="main">
      <section className={`${styles.container} ${styles.hero}`} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}><span className={styles.smallMark} aria-hidden="true" /> ROOTED IN THE WAY YOU FARM</p>
          <h1 id="hero-title">Every acre,<br /><span>accounted for.</span></h1>
          <p className={styles.heroDescription}>Your fields. Your stock. Your next season.<br className={styles.desktopBreak} /> Bring the moving parts of your farm into one clear workspace.</p>
          <div className={styles.heroActions}><Link className={styles.primaryButton} href="/login">Sign in to Acrevo</Link><a className={styles.secondaryButton} href="#platform">Explore the platform</a></div>
          <p className={styles.heroNote}><Check size={16} aria-hidden="true" /> From field planning to everyday operations.</p>
          <a href="#how-it-works" className={styles.exploreHint}><span aria-hidden="true">↓</span> See how it comes together</a>
        </div>
        <div className={styles.heroVisual}>
          <div className={styles.heroOrbit} aria-hidden="true"><i /><i /><i /></div>
          <div className={styles.visualTopline}><span>THE BIG PICTURE. THE SMALL DETAILS.</span><Sprout size={19} aria-hidden="true" /></div>
          <PlatformPreview />
          <div className={styles.visualCaption}><span>Built around your farm.</span><span>Ready for what grows next.</span></div>
        </div>
      </section>
      <div className={styles.scopeStrip}><div className={styles.container}><span>ONE CONNECTED WORKSPACE</span><div className={styles.scopeCarousel}><div className={styles.scopeTrack}>{[0, 1].map(copy => <div className={styles.scopeGroup} key={copy} aria-hidden={copy === 1 ? true : undefined}>{['Crops', 'Inventory', 'Irrigation', 'Equipment', 'Expenses'].map(label => <span key={label}>{label}<i aria-hidden="true" /></span>)}</div>)}</div></div></div></div>
      <section id="platform" className={`${styles.container} ${styles.platformSection}`} aria-labelledby="platform-title" data-reveal>
        <div><p className={styles.eyebrow}>LESS SCATTERED. MORE CONNECTED.</p><h2 id="platform-title">Farming has enough<br />moving parts.<br /><span>Your records shouldn’t.</span></h2></div>
        <div className={styles.platformCopy}><p>There’s a lot behind a good season. Seeds leave the warehouse. Crops need water. Equipment needs attention. Every decision leaves a detail worth keeping.</p><p>Acrevo brings those details together, so you can plan the work, record what happens and understand your operation with a clearer view.</p><div className={styles.connectionNote}><Layers size={22} aria-hidden="true" /><span>One place for the field, the warehouse<br />and everything in between.</span></div></div>
      </section>
      <section id="capabilities" className={styles.capabilities} aria-labelledby="capabilities-title"><div className={styles.container}>
        <div className={styles.sectionHeading} data-reveal><div><p className={styles.eyebrow}>FROM THE GROUND UP</p><h2 id="capabilities-title">The tools behind<br />a well-run farm.</h2></div><p>Purposeful features for real farm work.<br />Connected where it matters.</p></div>
        <div className={styles.featureGrid}>{capabilities.map(({ icon: Icon, name, text, detail }, index) => <article className={styles.feature} key={name} data-reveal data-delay={index % 3}><div className={styles.featureIcon}><Icon size={25} strokeWidth={1.6} aria-hidden="true" /></div><h3>{name}</h3><p>{text}</p><span>{detail}</span></article>)}</div>
      </div></section>
      <section id="how-it-works" className={`${styles.container} ${styles.workflow}`} aria-labelledby="workflow-title" data-reveal>
        <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>A CLEARER WAY TO WORK</p><h2 id="workflow-title">Plan it. Record it.<br />Keep growing.</h2></div><p>A practical rhythm for your farm,<br />one day and one season at a time.</p></div>
        <FarmWorkflow />
      </section>
      <section className={styles.trustBand} aria-labelledby="trust-title" data-reveal><div className={styles.container}><div className={styles.trustIntro}><ShieldCheck size={34} strokeWidth={1.5} aria-hidden="true" /><h2 id="trust-title">Your farm’s records.<br />Your workspace.</h2></div><div><h3>Protected access</h3><p>Sign in with two-step verification to help protect your account.</p></div><div><h3>Clear responsibilities</h3><p>Company workspaces and administrator permissions keep access organized.</p></div></div></section>
      <section className={`${styles.container} ${styles.finalSection}`} aria-labelledby="start-title" data-reveal><div className={styles.finalCta}><div><p className={styles.eyebrow}>GROUNDED TODAY. GROWING TOMORROW.</p><h2 id="start-title">Make space for<br />a clearer season.</h2><p>Your farm’s next chapter starts with a better view.</p><Link className={styles.limeButton} href="/login">Sign in to Acrevo</Link></div><div className={styles.fieldArt} aria-hidden="true"><div /><div /><div /><Sprout size={88} strokeWidth={1.15} /></div></div></section>
    </main>
    <footer className={styles.footer}><div className={styles.container}><Link className={styles.logoLink} href="/" aria-label="Acrevo home"><AcrevoBrand tone="light" /></Link><p>Every acre, accounted for.</p><nav aria-label="Footer navigation"><a href="#capabilities">Capabilities</a><Link href="/login">Sign in</Link><a href="#main">Back to top</a></nav></div><div className={`${styles.container} ${styles.footerBottom}`}><span>© {new Date().getUTCFullYear()} Acrevo.</span><span>Farm management, from the field up.</span></div></footer>
  </HomeMotion>;
}
