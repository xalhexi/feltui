import React from 'react';
import { Search, Sun, Moon, Github, Sparkles, ChevronDown } from 'lucide-react';
import { LookMode } from '../data/catalog';

export type PageRoute = 'home' | 'components' | 'docs' | 'pricing' | 'signin';

interface NavbarProps {
  route: PageRoute;
  onNavigate: (route: PageRoute, slug?: string) => void;
  look: LookMode;
  onLookChange: (look: LookMode) => void;
  dark: boolean;
  onToggleDark: () => void;
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  route,
  onNavigate,
  look,
  onLookChange,
  dark,
  onToggleDark,
  onOpenSearch,
}) => {
  return (
    <>
      <div
        style={{
          background: 'var(--card-bg)',
          borderBottom: '1px solid var(--stage-border)',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          fontSize: '12.5px',
          color: 'var(--fg-muted)',
        }}
      >
        <Sparkles size={14} style={{ color: 'var(--fg)' }} />
        <span>
          <strong style={{ color: 'var(--fg)', fontWeight: 600 }}>New Year release · 40% off Pro</strong>
          {' '}— 80 free components + 640 Pro blocks across Studio, Standard &amp; Glass
        </span>
        <button
          type="button"
          onClick={() => onNavigate('pricing')}
          style={{
            border: 0,
            background: 'var(--soft-bg)',
            color: 'var(--fg)',
            fontSize: '11.5px',
            fontWeight: 550,
            padding: '2px 9px',
            borderRadius: '999px',
            cursor: 'pointer',
          }}
        >
          $159 →
        </button>
      </div>

      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          background: dark ? 'rgba(11, 11, 12, 0.78)' : 'rgba(250, 250, 250, 0.82)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid var(--stage-border)',
        }}
      >
        <div
          style={{
            maxWidth: '1240px',
            margin: '0 auto',
            padding: '0 20px',
            height: '56px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              style={{
                border: 0,
                background: 'transparent',
                color: 'var(--fg)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '15px',
                fontWeight: 650,
                letterSpacing: '-0.02em',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <span
                style={{
                  width: '22px',
                  height: '22px',
                  borderRadius: '6px',
                  background: 'var(--ink-bg)',
                  color: 'var(--ink-fg)',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                F
              </span>
              <span>FeltUI</span>
            </button>

            <nav style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {(
                [
                  { id: 'components', label: 'Components', chevron: true },
                  { id: 'docs', label: 'Docs', chevron: false },
                  { id: 'pricing', label: 'Pricing', chevron: false },
                ] as const
              ).map((item) => {
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id, item.id === 'components' ? 'hold-to-confirm' : undefined)}
                    style={{
                      border: 0,
                      background: active ? 'var(--soft-bg)' : 'transparent',
                      color: active ? 'var(--fg)' : 'var(--fg-muted)',
                      fontSize: '13.5px',
                      fontWeight: 500,
                      padding: '6px 11px',
                      borderRadius: '8px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{item.label}</span>
                    {item.chevron && <ChevronDown size={13} />}
                  </button>
                );
              })}
            </nav>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={onOpenSearch}
              style={{
                border: '1px solid var(--stage-border)',
                background: 'var(--card-bg)',
                color: 'var(--fg-muted)',
                height: '32px',
                padding: '0 10px',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12.5px',
                cursor: 'pointer',
              }}
            >
              <Search size={13} />
              <span>Search</span>
              <kbd
                style={{
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  padding: '1px 5px',
                  borderRadius: '4px',
                  background: 'var(--soft-bg)',
                  color: 'var(--fg-muted)',
                }}
              >
                /
              </kbd>
            </button>

            <div className="felt-seg" role="group" aria-label="Surface look">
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

            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle light and dark theme"
              style={{
                border: 0,
                background: 'transparent',
                color: 'var(--fg-muted)',
                width: '32px',
                height: '32px',
                borderRadius: '999px',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <a
              href="https://github.com/xalhexi/feltui"
              target="_blank"
              rel="noreferrer"
              aria-label="FeltUI on GitHub"
              style={{
                color: 'var(--fg-muted)',
                width: '32px',
                height: '32px',
                borderRadius: '999px',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Github size={16} />
            </a>

            <button
              type="button"
              onClick={() => onNavigate('signin')}
              style={{
                border: 0,
                background: route === 'signin' ? 'var(--soft-bg)' : 'transparent',
                color: route === 'signin' ? 'var(--fg)' : 'var(--fg-muted)',
                fontSize: '13px',
                fontWeight: 500,
                padding: '6px 10px',
                borderRadius: '999px',
                cursor: 'pointer',
              }}
            >
              Sign in
            </button>

            <button
              type="button"
              className="felt-btn felt-btn--primary felt-btn--sm"
              onClick={() => onNavigate('pricing')}
            >
              Get Pro
            </button>
          </div>
        </div>
      </header>
    </>
  );
};
