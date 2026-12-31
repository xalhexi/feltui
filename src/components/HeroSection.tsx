import React from 'react';
import { ArrowRight, Sparkles, Terminal, Bot, Cpu, Layers, Code2, Zap } from 'lucide-react';
import { ALL_COMPONENTS } from '../data/catalog';
import { AgentApprovalDemo } from './demos/AgentApprovalDemo';
import { HoldToConfirmDemo } from './demos/HoldToConfirmDemo';
import { MorphButtonDemo } from './demos/MorphButtonDemo';
import { SpeedDialDemo } from './demos/SpeedDialDemo';
import { LandingSections } from './LandingSections';
import { PageRoute } from './Navbar';

interface HeroSectionProps {
  onNavigate: (route: PageRoute, slug?: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  return (
    <div>
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: '72px 20px 56px',
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(255,255,255,0.06), transparent 55%), radial-gradient(rgba(148,163,184,0.16) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 24px 24px',
        }}
      >
        <div
          style={{
            maxWidth: '820px',
            margin: '0 auto',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '20px',
          }}
        >
          <button
            type="button"
            onClick={() => onNavigate('components', 'speed-dial')}
            style={{
              border: '1px solid var(--stage-border)',
              background: 'var(--card-bg)',
              color: 'var(--fg-muted)',
              padding: '5px 12px',
              borderRadius: '999px',
              fontSize: '12.5px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
            }}
          >
            <span>{ALL_COMPONENTS.length} free components · Studio, Standard &amp; Glass</span>
            <span style={{ color: 'var(--fg)', fontWeight: 550, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              What&apos;s new <ArrowRight size={12} />
            </span>
          </button>

          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(40px, 6.2vw, 64px)',
              fontWeight: 700,
              letterSpacing: '-0.04em',
              lineHeight: 1.04,
              color: 'var(--fg)',
            }}
          >
            The UI Library for AI Agents
          </h1>

          <p
            style={{
              margin: 0,
              maxWidth: '580px',
              fontSize: '16.5px',
              lineHeight: 1.55,
              color: 'var(--fg-muted)',
            }}
          >
            Tactile React components, blocks and templates for{' '}
            <span style={{ color: 'var(--fg)', textDecoration: 'underline', textUnderlineOffset: '4px' }}>AI chat</span> and{' '}
            <span style={{ color: 'var(--fg)', textDecoration: 'underline', textUnderlineOffset: '4px' }}>agents</span>,{' '}
            <span style={{ color: 'var(--fg)', textDecoration: 'underline', textUnderlineOffset: '4px' }}>dashboards</span> and{' '}
            <span style={{ color: 'var(--fg)', textDecoration: 'underline', textUnderlineOffset: '4px' }}>checkout</span>.
            Paste the code or hand your agent the prompt.
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="felt-btn felt-btn--primary"
              onClick={() => onNavigate('components', 'hold-to-confirm')}
            >
              Browse components
            </button>
            <button
              type="button"
              className="felt-btn felt-btn--secondary"
              onClick={() => onNavigate('pricing')}
            >
              Get Pro · $159
            </button>
          </div>

          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>Works with your AI agent and React stack</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
              {[
                { label: 'Claude', Icon: Sparkles },
                { label: 'Cursor', Icon: Terminal },
                { label: 'OpenAI', Icon: Bot },
                { label: 'React 19', Icon: Cpu },
                { label: 'Tailwind 4', Icon: Layers },
                { label: 'shadcn CLI', Icon: Code2 },
                { label: 'Motion', Icon: Zap },
              ].map(({ label, Icon }) => (
                <span
                  key={label}
                  title={label}
                  style={{
                    height: '32px',
                    padding: '0 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--stage-border)',
                    background: 'var(--card-bg)',
                    color: 'var(--fg-muted)',
                    fontSize: '12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Icon size={13} />
                  <span>{label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Showcase Deck with Feathered Bottom Blur */}
        <div style={{ position: 'relative', maxWidth: '1240px', margin: '52px auto 0', paddingBottom: '36px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '18px',
              alignItems: 'start',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginTop: '24px' }}>
              <AgentApprovalDemo />
              <MorphButtonDemo />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <HoldToConfirmDemo />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginTop: '14px' }}>
              <SpeedDialDemo />
            </div>
          </div>

          {/* Progressive bottom blur + mist fade matching the UI Stacks hero */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: '150px',
              pointerEvents: 'none',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              maskImage: 'linear-gradient(to top, black 0%, black 32%, transparent 100%)',
              WebkitMaskImage: 'linear-gradient(to top, black 0%, black 32%, transparent 100%)',
              background: 'linear-gradient(to top, var(--page-bg) 12%, transparent 100%)',
            }}
          />
        </div>
      </section>
      <LandingSections onNavigate={onNavigate} />
    </div>
  );
};
