import React, { useState } from 'react';
import { Copy, Check, Terminal, Sparkles } from 'lucide-react';
import { CATALOG, findComponent, LookMode } from '../data/catalog';
import { ComponentPreview } from './demos/ComponentPreview';

interface CatalogShellProps {
  activeSlug: string;
  onSelectSlug: (slug: string) => void;
  look: LookMode;
  onLookChange: (look: LookMode) => void;
}

export const CatalogShell: React.FC<CatalogShellProps> = ({
  activeSlug,
  onSelectSlug,
  look,
  onLookChange,
}) => {
  const item = findComponent(activeSlug);
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const cliCmd = `npx shadcn add https://feltui.dev/r/${item.slug}`;
  const agentPrompt = `Add the FeltUI "${item.name}" component (${cliCmd}) with Studio/Standard/Glass tokens and wire it into our screen.`;

  return (
    <div
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: '28px 20px 64px',
        display: 'grid',
        gridTemplateColumns: '240px minmax(0, 1fr)',
        gap: '32px',
        alignItems: 'start',
      }}
    >
      {/* Sidebar */}
      <aside
        style={{
          position: 'sticky',
          top: '76px',
          maxHeight: 'calc(100vh - 96px)',
          overflowY: 'auto',
          paddingRight: '8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        {CATALOG.map((group) => (
          <div key={group.id} style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div
              style={{
                fontSize: '11.5px',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: 'var(--fg-faint)',
                padding: '0 10px 4px',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>{group.label}</span>
              <span>{group.items.length}</span>
            </div>
            {group.items.map((comp) => {
              const active = comp.slug === item.slug;
              return (
                <button
                  key={comp.slug}
                  type="button"
                  onClick={() => onSelectSlug(comp.slug)}
                  style={{
                    border: 0,
                    background: active ? 'var(--soft-bg)' : 'transparent',
                    color: active ? 'var(--fg)' : 'var(--fg-muted)',
                    fontSize: '13px',
                    fontWeight: active ? 550 : 450,
                    padding: '6px 10px',
                    borderRadius: '8px',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                  }}
                >
                  <span>{comp.name}</span>
                  {comp.badge && (
                    <span
                      style={{
                        fontSize: '10.5px',
                        padding: '1px 6px',
                        borderRadius: '999px',
                        background: comp.badge === 'Live' ? 'rgba(74, 222, 128, 0.14)' : 'var(--soft-bg)',
                        color: comp.badge === 'Live' ? 'var(--status-paid)' : 'var(--fg-muted)',
                        fontWeight: 550,
                      }}
                    >
                      {comp.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </aside>

      {/* Main Detail */}
      <main style={{ display: 'flex', flexDirection: 'column', gap: '28px', minWidth: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)' }}>
            Components / {item.category}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: '30px', fontWeight: 650, letterSpacing: '-0.03em' }}>{item.name}</h1>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="felt-btn felt-btn--secondary felt-btn--sm"
                onClick={() => copy('prompt', agentPrompt)}
              >
                {copiedKey === 'prompt' ? <Check size={13} /> : <Sparkles size={13} />}
                <span>{copiedKey === 'prompt' ? 'Prompt copied' : 'Copy prompt'}</span>
              </button>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: '15px', lineHeight: 1.55, color: 'var(--fg-muted)', maxWidth: '680px' }}>
            {item.description}
          </p>
        </div>

        {/* Preview / Code Tabs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div className="felt-seg">
              <button type="button" className="felt-seg-btn" aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>
                Preview
              </button>
              <button type="button" className="felt-seg-btn" aria-pressed={tab === 'code'} onClick={() => setTab('code')}>
                Code
              </button>
            </div>

            <div className="felt-seg" role="group" aria-label="Stage look">
              {(['studio', 'standard', 'glass'] as LookMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className="felt-seg-btn"
                  aria-pressed={look === m}
                  onClick={() => onLookChange(m)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {tab === 'preview' ? (
            <div
              className="felt-stage"
              style={{
                minHeight: '420px',
                padding: '32px 20px',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ComponentPreview item={item} />
            </div>
          ) : (
            <div className="felt-card" style={{ padding: '18px', position: 'relative' }}>
              <button
                type="button"
                className="felt-btn felt-btn--secondary felt-btn--sm"
                onClick={() => copy('code', item.code)}
                style={{ position: 'absolute', top: '12px', right: '12px' }}
              >
                {copiedKey === 'code' ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
              </button>
              <pre
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  lineHeight: 1.6,
                  overflowX: 'auto',
                  color: 'var(--fg)',
                }}
              >
                <code>{item.code}</code>
              </pre>
            </div>
          )}
        </div>

        {/* Install CLI */}
        <div className="felt-card" style={{ padding: '16px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
            <Terminal size={15} style={{ color: 'var(--fg-muted)' }} />
            <span>{cliCmd}</span>
          </div>
          <button type="button" className="felt-btn felt-btn--secondary felt-btn--sm" onClick={() => copy('cli', cliCmd)}>
            {copiedKey === 'cli' ? <Check size={13} /> : <Copy size={13} />}
            <span>{copiedKey === 'cli' ? 'Copied' : 'Copy CLI'}</span>
          </button>
        </div>

        {/* Props Table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 600 }}>Props</h2>
          <div className="felt-card" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--row-divider)', color: 'var(--fg-muted)' }}>
                  <th style={{ padding: '11px 14px', fontWeight: 550 }}>Prop</th>
                  <th style={{ padding: '11px 14px', fontWeight: 550 }}>Type</th>
                  <th style={{ padding: '11px 14px', fontWeight: 550 }}>Default</th>
                  <th style={{ padding: '11px 14px', fontWeight: 550 }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {item.props.map((p) => (
                  <tr key={p.name} style={{ borderBottom: '1px solid var(--row-divider)' }}>
                    <td style={{ padding: '11px 14px', fontFamily: 'var(--font-mono)', fontWeight: 550 }}>{p.name}</td>
                    <td style={{ padding: '11px 14px', fontFamily: 'var(--font-mono)', color: 'var(--fg-muted)' }}>{p.type}</td>
                    <td style={{ padding: '11px 14px', fontFamily: 'var(--font-mono)', color: 'var(--fg-muted)' }}>{p.defaultVal}</td>
                    <td style={{ padding: '11px 14px', color: 'var(--fg-muted)' }}>{p.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* A11y & Motion */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 600 }}>Accessibility &amp; Motion</h2>
          <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--fg-muted)', fontSize: '13.5px', lineHeight: 1.7 }}>
            {item.a11yNotes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
};
