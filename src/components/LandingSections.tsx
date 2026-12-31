import React, { useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Terminal,
  Sparkles,
  Plug,
  Search,
  Globe,
  Lightbulb,
  Mic,
  ArrowUp,
  Bell,
  Home,
  Inbox,
  MessageSquare,
  BookOpen,
  SquarePen,
  Layers,
} from 'lucide-react';
import { PageRoute } from './Navbar';

interface LandingSectionsProps {
  onNavigate: (route: PageRoute, slug?: string) => void;
}

const BROWSE_GROUPS: Record<
  string,
  { count: number; cards: { title: string; slug: string; tag?: string; preview: React.ReactNode }[] }
> = {
  'AI agents': {
    count: 139,
    cards: [
      {
        title: 'Plan card',
        slug: 'agent-run-card',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Prep the Figma renewal</span>
              <span style={{ color: 'var(--status-paid)' }}>Done</span>
            </div>
            {['Read last 3 calls', 'Check support tickets', 'Pull seat usage', 'Post one-page brief'].map((s) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--fg-muted)' }}>
                <Check size={11} style={{ color: 'var(--status-paid)' }} /> <span>{s}</span>
              </div>
            ))}
          </div>
        ),
      },
      {
        title: 'Agent map',
        slug: 'tool-call-stream',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fg-muted)' }}>
              <span>4 agents · 4 tools</span>
              <span>92 calls / min</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              {['Claude', 'ChatGPT', 'Gemini', 'Perplexity'].map((a) => (
                <div key={a} className="felt-inset" style={{ padding: '6px 8px', fontWeight: 550, fontSize: '11px' }}>
                  {a}
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        title: 'Trace waterfall',
        slug: 'reasoning-trace',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fg-muted)' }}>
              <span>7.6s</span>
              <span>$0.15 · 12.6k tok</span>
            </div>
            {[75, 52, 88, 40].map((w, i) => (
              <div key={i} style={{ height: '7px', borderRadius: '999px', background: 'var(--soft-bg)', overflow: 'hidden' }}>
                <div style={{ width: `${w}%`, height: '100%', background: i === 2 ? 'var(--accent-blue)' : 'var(--status-paid)' }} />
              </div>
            ))}
          </div>
        ),
      },
      {
        title: 'MCP servers',
        slug: 'approval-request',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
            {[
              { name: 'GitHub', tools: '4 tools', on: true },
              { name: 'Linear', tools: '5 tools', on: true },
              { name: 'Slack', tools: '3 tools', on: true },
              { name: 'Stripe', tools: 'Timed out', on: false },
            ].map((m) => (
              <div key={m.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{m.name}</span>
                <span style={{ fontSize: '10px', color: m.on ? 'var(--status-paid)' : 'var(--status-overdue)' }}>{m.tools}</span>
              </div>
            ))}
          </div>
        ),
      },
      {
        title: 'Live runs',
        slug: 'agent-run-card',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
            <div style={{ color: 'var(--fg-muted)' }}>2 running · 5 done</div>
            {['Pay Costco invoice #4821', 'Scan supplier prices', 'Triage GitHub issues'].map((r) => (
              <div key={r} className="felt-inset" style={{ padding: '5px 8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {r}
              </div>
            ))}
          </div>
        ),
      },
      {
        title: 'Spend breakdown',
        slug: 'context-meter',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
            <div style={{ fontSize: '18px', fontWeight: 600 }}>$2.48</div>
            <div style={{ color: 'var(--fg-muted)' }}>$0.52 left of $3.00</div>
            <div style={{ height: '6px', borderRadius: '999px', background: 'var(--soft-bg)', overflow: 'hidden' }}>
              <div style={{ width: '82%', height: '100%', background: 'var(--accent-blue)' }} />
            </div>
          </div>
        ),
      },
      {
        title: 'Agent roster',
        slug: 'handoff-banner',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
              <span>Holiday launch</span>
              <span>$0.68</span>
            </div>
            <div style={{ color: 'var(--fg-muted)' }}>Claude · Orchestrator · Idle</div>
            <div style={{ color: 'var(--status-paid)' }}>ChatGPT · Writer · Done</div>
            <div style={{ color: 'var(--fg-muted)' }}>Gemini · Researcher · Done</div>
          </div>
        ),
      },
      {
        title: 'Cost estimate',
        slug: 'approval-request',
        tag: 'Pro',
        preview: (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '11px' }}>
            <div style={{ fontWeight: 550 }}>Summarize 48 Zendesk tickets</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--fg-muted)' }}>
              <span>~177K tok</span>
              <span>~$2.64</span>
              <span>~1m 44s</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <span className="felt-btn felt-btn--primary felt-btn--sm" style={{ height: '24px', fontSize: '10.5px', padding: '0 10px' }}>
                Run for ~$2.64
              </span>
            </div>
          </div>
        ),
      },
    ],
  },
};

const OTHER_GROUPS = ['AI chat', 'Charts', 'Data', 'Inputs', 'Choice', 'Commerce', 'Finance', 'Effects'];

export const LandingSections: React.FC<LandingSectionsProps> = ({ onNavigate }) => {
  const [browseTab, setBrowseTab] = useState('AI agents');
  const [appTab, setAppTab] = useState<'AI assistant' | 'Agents' | 'CRM' | 'Analytics' | 'Commerce'>('AI assistant');
  const [promptInput, setPromptInput] = useState('');
  const [wayTab, setWayTab] = useState<'code' | 'prompt' | 'cli' | 'mcp'>('code');
  const [copiedWay, setCopiedWay] = useState(false);

  const activeCards = BROWSE_GROUPS['AI agents'].cards;

  const copySnippet = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedWay(true);
    window.setTimeout(() => setCopiedWay(false), 1500);
  };

  const codeText = `"use client";

import { useRef, useState } from "react";
import { ShieldCheck, Check, X } from "lucide-react";

export type ApprovalStatus = "pending" | "approved" | "always" | "denied";

export interface ApprovalRequestProps {
  agentName: string;
  risk: "low" | "medium" | "high";
  onDecision: (status: ApprovalStatus) => void;
}`;

  const cliText = `npx shadcn add https://feltui.dev/r/approval-request`;

  return (
    <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '0 20px 96px', display: 'flex', flexDirection: 'column', gap: '96px' }}>
      {/* 1. Stats Band */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          borderTop: '1px solid var(--stage-border)',
          borderBottom: '1px solid var(--stage-border)',
          padding: '28px 0',
          gap: '16px',
          textAlign: 'center',
        }}
      >
        {[
          { val: '751', label: 'components' },
          { val: '79', label: 'free to use' },
          { val: '1', label: 'command to install' },
          { val: '100%', label: 'TypeScript' },
        ].map((s, idx) => (
          <div
            key={s.label}
            style={{
              borderRight: idx < 3 ? '1px solid var(--stage-border)' : 'none',
              padding: '4px 12px',
            }}
          >
            <div style={{ fontSize: '34px', fontWeight: 600, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>{s.val}</div>
            <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)', marginTop: '4px' }}>{s.label}</div>
          </div>
        ))}
      </section>

      {/* 2. Browse by what you're building */}
      <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '26px' }}>
        <div style={{ textAlign: 'center', maxWidth: '640px' }}>
          <h2 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 700, letterSpacing: '-0.03em' }}>
            Browse by what you&apos;re building
          </h2>
          <p style={{ margin: '10px 0 0', fontSize: '15px', color: 'var(--fg-muted)', lineHeight: 1.55 }}>
            751 components in 23 groups. Pick a group to see eight of them live, from agent runs and chat to the inputs, charts and checkout around them.
          </p>
        </div>

        <div className="felt-seg" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {['AI agents', ...OTHER_GROUPS].map((g) => (
            <button
              key={g}
              type="button"
              className="felt-seg-btn"
              aria-pressed={browseTab === g}
              onClick={() => setBrowseTab(g)}
            >
              {g}
            </button>
          ))}
        </div>

        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '16px',
          }}
        >
          {activeCards.map((c) => (
            <button
              key={c.title}
              type="button"
              onClick={() => onNavigate('components', c.slug)}
              className="felt-card"
              style={{
                padding: '16px',
                textAlign: 'left',
                color: 'var(--fg)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
                minHeight: '188px',
              }}
            >
              <div className="felt-inset" style={{ padding: '12px', flex: 1 }}>
                {c.preview}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', fontWeight: 600 }}>
                <span>{c.title}</span>
                {c.tag && <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--fg-muted)' }}>{c.tag}</span>}
              </div>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="felt-btn felt-btn--secondary" onClick={() => onNavigate('components', 'approval-request')}>
            All 139 {browseTab} components
          </button>
          <button type="button" className="felt-btn felt-btn--secondary" onClick={() => onNavigate('components', 'hold-to-confirm')}>
            Browse all 751 components
          </button>
        </div>
      </section>

      {/* 3. Assembled into real apps */}
      <section style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
        <div style={{ textAlign: 'center', maxWidth: '580px' }}>
          <h2 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 700, letterSpacing: '-0.03em' }}>
            Assembled into real apps
          </h2>
          <p style={{ margin: '10px 0 0', fontSize: '15px', color: 'var(--fg-muted)', lineHeight: 1.55 }}>
            Five FeltUI apps made only from FeltUI components. Everything on the screen is live, so click around.
          </p>
        </div>

        <div className="felt-seg" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {(['AI assistant', 'Agents', 'CRM', 'Analytics', 'Commerce'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className="felt-seg-btn"
              aria-pressed={appTab === tab}
              onClick={() => setAppTab(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <div
          className="felt-card"
          style={{
            width: '100%',
            minHeight: '460px',
            display: 'grid',
            gridTemplateColumns: '52px 1fr',
            overflow: 'hidden',
          }}
        >
          {/* Left Icon Rail */}
          <div
            style={{
              borderRight: '1px solid var(--row-divider)',
              padding: '14px 0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', color: 'var(--fg-muted)' }}>
              <Layers size={18} style={{ color: 'var(--fg)' }} />
              <Search size={16} />
              <SquarePen size={16} style={{ color: 'var(--fg)' }} />
              <Home size={16} />
              <Inbox size={16} />
              <MessageSquare size={16} />
              <BookOpen size={16} />
            </div>
            <div
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '999px',
                background: 'var(--accent-blue)',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 600,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              C
            </div>
          </div>

          {/* App Workspace */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid var(--row-divider)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12.5px',
              }}
            >
              <span style={{ color: 'var(--fg-muted)' }}>
                {appTab} <span style={{ color: 'var(--fg)', fontWeight: 550 }}>› Workspace</span>
              </span>
              <span style={{ position: 'relative', display: 'inline-flex', color: 'var(--fg-muted)' }}>
                <Bell size={15} />
                <span style={{ position: 'absolute', top: '-4px', right: '-5px', fontSize: '9px', background: '#ef4444', color: '#fff', borderRadius: '999px', padding: '0 4px' }}>
                  3
                </span>
              </span>
            </div>

            <div style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '32px 20px' }}>
              <div style={{ width: '100%', maxWidth: '580px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '20px', fontWeight: 600 }}>Good afternoon, Clara</div>
                  <div style={{ fontSize: '13px', color: 'var(--fg-muted)', marginTop: '4px' }}>
                    {appTab === 'AI assistant'
                      ? 'Ask about your stores, or start from a suggestion.'
                      : `Live ${appTab} workspace assembled with FeltUI Studio · Standard · Glass primitives.`}
                  </div>
                </div>

                <div className="felt-inset" style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <input
                    value={promptInput}
                    onChange={(e) => setPromptInput(e.target.value)}
                    placeholder="Ask FeltUI Assist about your stores..."
                    style={{ border: 0, background: 'transparent', color: 'var(--fg)', fontSize: '13.5px', outline: 'none', width: '100%' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="felt-btn felt-btn--secondary felt-btn--sm" style={{ height: '28px', fontSize: '12px' }}>
                        <Globe size={12} /> Search
                      </span>
                      <span className="felt-btn felt-btn--secondary felt-btn--sm" style={{ height: '28px', fontSize: '12px' }}>
                        <Lightbulb size={12} /> Reason
                      </span>
                      <span className="felt-btn felt-btn--secondary felt-btn--sm" style={{ height: '28px', fontSize: '12px' }}>
                        <Bot size={12} /> Sonnet 5.5
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center', color: 'var(--fg-muted)' }}>
                      <Mic size={15} />
                      <button
                        type="button"
                        aria-label="Send prompt"
                        onClick={() => setPromptInput('')}
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '999px',
                          border: 0,
                          background: 'var(--ink-bg)',
                          color: 'var(--ink-fg)',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <ArrowUp size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                  {[
                    { title: 'Catch me up on #feltui-ops since Friday', src: 'Slack' },
                    { title: 'Which stores ran low on oat milk this week?', src: 'Shopify' },
                    { title: 'Turn the holiday launch board into tasks', src: 'Notion' },
                    { title: 'Sum up refunds over $200 this week', src: 'Stripe' },
                  ].map((q) => (
                    <button
                      key={q.title}
                      type="button"
                      onClick={() => setPromptInput(q.title)}
                      className="felt-inset"
                      style={{
                        padding: '12px',
                        textAlign: 'left',
                        color: 'var(--fg)',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <span style={{ fontSize: '12.5px', fontWeight: 500 }}>{q.title}</span>
                      <span style={{ fontSize: '11.5px', color: 'var(--fg-muted)' }}>{q.src}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <button type="button" className="felt-btn felt-btn--primary" onClick={() => onNavigate('components', 'hold-to-confirm')}>
          View components
        </button>
      </section>

      {/* 4. Four ways in */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 38px)', fontWeight: 700, letterSpacing: '-0.03em' }}>
            Four ways in
          </h2>
          <p style={{ margin: '8px 0 0', fontSize: '14.5px', color: 'var(--fg-muted)', maxWidth: '460px', lineHeight: 1.55 }}>
            Copy it, prompt it, install it or ask for it. However you build, you end up with the same file.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(
              [
                { id: 'code', title: 'Copy the code', desc: 'Plain React and CSS tokens. Paste it and go.', Icon: Copy },
                { id: 'prompt', title: 'Paste a prompt', desc: 'Your agent installs the file and wires the callbacks.', Icon: Sparkles },
                { id: 'cli', title: 'Run the CLI', desc: 'One shadcn command brings the file and its packages.', Icon: Terminal },
                { id: 'mcp', title: 'Ask over MCP', desc: 'Connect feltui.dev/mcp once and your agent wires any component.', Icon: Plug },
              ] as const
            ).map(({ id, title, desc, Icon }) => {
              const active = wayTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setWayTab(id)}
                  className={active ? 'felt-card' : ''}
                  style={{
                    border: active ? '1px solid var(--card-border)' : '1px solid transparent',
                    background: active ? 'var(--card-bg)' : 'transparent',
                    borderRadius: '14px',
                    padding: '14px 16px',
                    textAlign: 'left',
                    color: 'var(--fg)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                  }}
                >
                  <div className="felt-inset" style={{ width: '32px', height: '32px', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Icon size={15} />
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600 }}>{title}</div>
                    <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)', marginTop: '3px', lineHeight: 1.45 }}>{desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="felt-card" style={{ padding: '18px', minHeight: '300px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: 'var(--fg-muted)' }}>
                {wayTab === 'code'
                  ? 'components/feltui/approval-request.tsx'
                  : wayTab === 'prompt'
                    ? 'Claude · new chat'
                    : wayTab === 'cli'
                      ? 'Terminal · zsh'
                      : 'Claude Code · MCP: feltui'}
              </span>
              <button
                type="button"
                className="felt-btn felt-btn--secondary felt-btn--sm"
                onClick={() => copySnippet(wayTab === 'cli' ? cliText : codeText)}
              >
                {copiedWay ? <Check size={13} /> : <Copy size={13} />}
                <span>{copiedWay ? 'Copied' : wayTab === 'cli' ? 'Copy command' : 'Copy'}</span>
              </button>
            </div>

            {wayTab === 'code' && (
              <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '12.5px', lineHeight: 1.6, overflowX: 'auto' }}>
                <code>{codeText}</code>
              </pre>
            )}

            {wayTab === 'prompt' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                <div className="felt-inset" style={{ padding: '10px 12px', alignSelf: 'flex-end' }}>
                  Add the FeltUI &quot;Approval request&quot; component to my React project.
                </div>
                {['Read the prompt', 'shadcn add approval-request', 'Wired onApprove / onDeny to sendEmail()', 'Ran the type check'].map((step) => (
                  <div key={step} className="felt-inset" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between' }}>
                    <span>{step}</span>
                    <span style={{ color: 'var(--status-paid)', fontSize: '12px' }}>✓ Done</span>
                  </div>
                ))}
              </div>
            )}

            {wayTab === 'cli' && (
              <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: '12.5px', lineHeight: 1.7, overflowX: 'auto' }}>
{`~/feltui-app $ npx shadcn add https://feltui.dev/r/approval-request
✓ Checking registry.
✓ Resolving approval-request: 1 file, 2 packages.
✓ Writing components/feltui/approval-request.tsx
✓ Created 1 file in 1.4s`}
              </pre>
            )}

            {wayTab === 'mcp' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                <div className="felt-inset" style={{ padding: '10px 12px', alignSelf: 'flex-end' }}>
                  Make the agent ask before it sends reminders
                </div>
                <div className="felt-inset" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>feltui · search_components</span>
                  <span style={{ color: 'var(--status-paid)', fontSize: '12px' }}>found Approval request ✓ Done</span>
                </div>
                <div className="felt-inset" style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between' }}>
                  <span>feltui · install_command</span>
                  <span style={{ color: 'var(--accent-blue)', fontSize: '12px' }}>Running</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
