/** Original Acrevo lockups. Keep their proportions and clear space intact. */
export default function AcrevoBrand({ tone = 'auto' }: { tone?: 'auto' | 'light' | 'dark' }) {
  return <div className={`acrevo-brand acrevo-brand-${tone}`}>
    {tone !== 'dark' && <img className="acrevo-logo acrevo-logo-color" src="/brand/acrevo-logo-horizontal.svg" width={290} height={64} alt="Acrevo" />}
    {tone !== 'light' && <img className="acrevo-logo acrevo-logo-reversed" src="/brand/acrevo-logo-horizontal-white.svg" width={290} height={64} alt="Acrevo" />}
  </div>;
}
