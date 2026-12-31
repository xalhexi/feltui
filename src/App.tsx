import React, { useEffect, useState } from 'react';
import { Navbar, PageRoute } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { CatalogShell } from './components/CatalogShell';
import { DocsView } from './components/DocsView';
import { PricingView } from './components/PricingView';
import { SignInView } from './components/SignInView';
import { CommandSearch } from './components/CommandSearch';
import { GrowthAnalyticsDemo } from './components/demos/GrowthAnalyticsDemo';
import { LookMode } from './data/catalog';

function suppressTransitionsDuring(fn: () => void) {
  const root = document.documentElement;
  root.classList.add('theme-switching');
  fn();
  void root.offsetHeight;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });
  });
}

export const App: React.FC = () => {
  const [route, setRoute] = useState<PageRoute>('home');
  const [activeSlug, setActiveSlug] = useState('hold-to-confirm');
  const [look, setLook] = useState<LookMode>('standard');
  const [dark, setDark] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const blockParam = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('block') : null;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qLook = params.get('look') as LookMode | null;
    const qTheme = params.get('theme');
    if (qLook === 'studio' || qLook === 'standard' || qLook === 'glass') {
      setLook(qLook);
      document.documentElement.setAttribute('data-look', qLook);
    }
    if (qTheme === 'light' || qTheme === 'dark') {
      const isDark = qTheme === 'dark';
      setDark(isDark);
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, []);

  const handleLookChange = (next: LookMode) => {
    suppressTransitionsDuring(() => {
      setLook(next);
      document.documentElement.setAttribute('data-look', next);
    });
  };

  const handleToggleDark = () => {
    suppressTransitionsDuring(() => {
      setDark((prev) => {
        const next = !prev;
        document.documentElement.classList.toggle('dark', next);
        return next;
      });
    });
  };

  const handleNavigate = (nextRoute: PageRoute, slug?: string) => {
    setRoute(nextRoute);
    if (slug) setActiveSlug(slug);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isInput)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (blockParam === 'growth-analytics') {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'var(--stage-bg)',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <button
          type="button"
          className="replay"
          aria-label="Replay"
          onClick={() => setReplayKey((k) => k + 1)}
          style={{ position: 'fixed', top: '12px', right: '12px', opacity: 0.01, pointerEvents: 'auto' }}
        >
          Replay
        </button>
        <div id="board" style={{ width: '100%', maxWidth: '935px' }}>
          <GrowthAnalyticsDemo key={replayKey} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        route={route}
        onNavigate={handleNavigate}
        look={look}
        onLookChange={handleLookChange}
        dark={dark}
        onToggleDark={handleToggleDark}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <div style={{ flex: 1 }}>
        {route === 'home' && <HeroSection onNavigate={handleNavigate} />}
        {route === 'components' && (
          <CatalogShell
            activeSlug={activeSlug}
            onSelectSlug={(slug) => setActiveSlug(slug)}
            look={look}
            onLookChange={handleLookChange}
          />
        )}
        {route === 'docs' && <DocsView />}
        {route === 'pricing' && <PricingView />}
        {route === 'signin' && <SignInView />}
      </div>

      <footer
        style={{
          borderTop: '1px solid var(--stage-border)',
          padding: '22px 20px',
          fontSize: '12.5px',
          color: 'var(--fg-muted)',
          textAlign: 'center',
        }}
      >
        FeltUI · Studio, Standard &amp; Glass · MIT Licensed
      </footer>

      <CommandSearch
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={(slug) => handleNavigate('components', slug)}
      />
    </div>
  );
};

export default App;
