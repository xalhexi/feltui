import React from 'react';
import { Check } from 'lucide-react';

export const PricingView: React.FC = () => {
  const tiers = [
    {
      name: 'Free (MIT)',
      price: '$0',
      sub: 'Forever open source',
      features: ['80 core components', 'Studio, Standard & Glass tokens', 'shadcn registry + AI prompts', 'Light & Dark mode'],
      cta: 'Browse components',
      primary: false,
    },
    {
      name: 'FeltUI Pro',
      price: '$159',
      sub: 'Lifetime license · 40% off New Year',
      features: ['750+ components & 360+ blocks', '49 full AI agent & SaaS templates', 'Private MCP server & skill pack', 'Unlimited commercial projects'],
      cta: 'Get Pro lifetime',
      primary: true,
    },
  ];

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', padding: '56px 20px 80px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ margin: 0, fontSize: '36px', fontWeight: 700, letterSpacing: '-0.035em' }}>Simple, one-time pricing</h1>
        <p style={{ margin: '10px 0 0', fontSize: '15.5px', color: 'var(--fg-muted)' }}>
          Start free with 80 MIT components, or unlock the full 750+ component library.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
        {tiers.map((t) => (
          <div key={t.name} className="felt-card" style={{ padding: '26px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 600 }}>{t.name}</div>
              <div style={{ fontSize: '36px', fontWeight: 700, letterSpacing: '-0.03em', marginTop: '6px' }}>{t.price}</div>
              <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)' }}>{t.sub}</div>
            </div>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13.5px' }}>
              {t.features.map((f) => (
                <li key={f} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Check size={14} style={{ color: 'var(--status-paid)' }} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <button type="button" className={`felt-btn ${t.primary ? 'felt-btn--primary' : 'felt-btn--secondary'}`} style={{ marginTop: 'auto' }}>
              {t.cta}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
