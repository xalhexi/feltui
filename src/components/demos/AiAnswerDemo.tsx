import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  RotateCcw,
  Square,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';

export interface AiSource {
  id: string;
  title: string;
  domain: string;
  href: string;
  snippet: string;
}

export interface AiAnswerRun {
  text: string;
  sources: AiSource[];
  followUps: string[];
}

export interface AiAnswerProps {
  answer: string;
  sources: AiSource[];
  followUps?: string[];
  streamMs?: number;
  onRegenerate?: () => void;
  onFollowUp?: (question: string) => void;
  onFeedback?: (value: 'up' | 'down' | null) => void;
  className?: string;
}

const DEFAULT_SOURCES: AiSource[] = [
  {
    id: '1',
    title: 'Stacks CRM · Figma Seat Usage Q4',
    domain: 'crm.feltui.dev',
    href: 'https://crm.feltui.dev/accounts/figma',
    snippet: 'Active seats grew from 142 to 168 (+18.3%) between July and November across Design and Product.',
  },
  {
    id: '2',
    title: 'FY26 Enterprise Renewal Playbook',
    domain: 'handbook.feltui.dev',
    href: 'https://handbook.feltui.dev/renewals',
    snippet: 'Accounts above 15% seat growth qualify for a 7% multi-year uplift cap when signed before Dec 31.',
  },
  {
    id: '3',
    title: 'Zendesk #4812 · SAML SSO Escalation',
    domain: 'support.feltui.dev',
    href: 'https://support.feltui.dev/tickets/4812',
    snippet: 'Resolved on Oct 24 after IdP metadata refresh; customer confirmed zero remaining login blockers.',
  },
];

const DEFAULT_ANSWER =
  'Figma’s renewal looks healthy overall: active seats grew 18.3% since July to 168 seats [1], putting them above the 15% expansion threshold for the 7% multi-year uplift cap [2].\n\nTheir only open escalation—SAML SSO metadata drift—was resolved on October 24 with no remaining blockers [3]. Recommend leading with a 2-year lock at 175 seats before December 31 [2].';

const FOLLOW_UP_RUNS: Record<string, AiAnswerRun> = {
  'Draft the 2-year renewal email': {
    text: 'Subject: Figma × FeltUI — 2-year renewal options\n\nHi Maya, with your team up 18.3% to 168 seats [1], we can lock in a 2-year agreement at 175 seats with a 7% uplift cap if finalized before Dec 31 [2]. Happy to send the order form whenever you’re ready.',
    sources: DEFAULT_SOURCES.slice(0, 2),
    followUps: ['Compare 1-year vs 2-year ARR', 'Summarize SSO resolution for QBR'],
  },
  'Compare 1-year vs 2-year ARR': {
    text: 'At 175 seats, a 1-year renewal projects $147,000 ARR with standard 12% uplift next cycle, whereas the 2-year lock holds the 7% cap [2] and saves $14,200 over 24 months while locking in current seat expansion [1].',
    sources: DEFAULT_SOURCES.slice(0, 2),
    followUps: ['Draft the 2-year renewal email', 'Summarize SSO resolution for QBR'],
  },
  'Summarize SSO resolution for QBR': {
    text: 'On Oct 24, Engineering refreshed the SAML IdP metadata certificate on Zendesk #4812, restoring single sign-on for all 168 seats with zero repeat tickets since [1][3].',
    sources: [DEFAULT_SOURCES[0], DEFAULT_SOURCES[2]],
    followUps: ['Draft the 2-year renewal email', 'Compare 1-year vs 2-year ARR'],
  },
};

const DEFAULT_FOLLOW_UPS = Object.keys(FOLLOW_UP_RUNS);

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

type Token =
  | { type: 'text'; value: string }
  | { type: 'cite'; id: string };

function tokenizeAnswer(text: string): Token[] {
  const parts = text.split(/(\[\d+\])/g);
  return parts
    .filter((p) => p.length > 0)
    .map((p) => {
      const m = p.match(/^\[(\d+)\]$/);
      return m ? { type: 'cite', id: m[1] } : { type: 'text', value: p };
    });
}

export const AiAnswer: React.FC<AiAnswerProps> = ({
  answer,
  sources,
  followUps = [],
  streamMs = 22,
  onRegenerate,
  onFollowUp,
  onFeedback,
  className = '',
}) => {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const [charCount, setCharCount] = useState<number>(() => (reduced ? answer.length : 0));
  const [streaming, setStreaming] = useState<boolean>(() => !reduced && answer.length > 0);
  const [activeCite, setActiveCite] = useState<{ id: string; key: string } | null>(null);
  const [hoveredSourceId, setHoveredSourceId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const sourceMap = useMemo(() => {
    const map = new Map<string, AiSource>();
    sources.forEach((s) => map.set(s.id, s));
    return map;
  }, [sources]);

  // Reset stream when answer changes
  useEffect(() => {
    setActiveCite(null);
    setCopied(false);
    if (reduced || answer.length === 0) {
      setCharCount(answer.length);
      setStreaming(false);
      return;
    }
    setCharCount(0);
    setStreaming(true);
  }, [answer, reduced]);

  // Stream text chunk by chunk
  useEffect(() => {
    if (!streaming || reduced) return;
    if (charCount >= answer.length) {
      setStreaming(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setCharCount((c) => Math.min(answer.length, c + 4));
    }, streamMs);
    return () => window.clearTimeout(timer);
  }, [streaming, charCount, answer.length, streamMs, reduced]);

  // Close citation preview on Escape or outside pointerdown
  useEffect(() => {
    if (!activeCite) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveCite(null);
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setActiveCite(null);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [activeCite]);

  const handleStopStream = () => {
    setCharCount(answer.length);
    setStreaming(false);
  };

  const handleCopy = async () => {
    const plain = answer.replace(/\[(\d+)\]/g, '[$1]');
    try {
      await navigator.clipboard?.writeText(plain);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleFeedback = (next: 'up' | 'down') => {
    const val = feedback === next ? null : next;
    setFeedback(val);
    onFeedback?.(val);
  };

  const visibleText = answer.slice(0, charCount);
  const tokens = useMemo(() => tokenizeAnswer(visibleText), [visibleText]);
  const highlightedSourceId = activeCite?.id ?? hoveredSourceId;

  return (
    <div ref={rootRef} className={`felt-aa-root ${className}`.trim()}>
      {sources.length > 0 && (
        <div className="felt-aa-sources" role="list" aria-label="Sources">
          {sources.map((src, idx) => {
            const isHighlighted = highlightedSourceId === src.id;
            return (
              <a
                key={src.id}
                role="listitem"
                href={src.href}
                target="_blank"
                rel="noreferrer"
                title={src.title}
                data-highlighted={isHighlighted ? 'true' : 'false'}
                className={reduced ? 'felt-aa-source-card felt-aa-source-card--static' : 'felt-aa-source-card'}
                style={reduced ? undefined : { animationDelay: `${Math.min(idx * 65, 260)}ms` }}
                onMouseEnter={() => setHoveredSourceId(src.id)}
                onMouseLeave={() => setHoveredSourceId(null)}
              >
                <div className="felt-aa-source-top">
                  <span className="felt-aa-source-idx">{src.id}</span>
                  <Globe size={11} aria-hidden="true" style={{ color: 'var(--fg-muted)', flexShrink: 0 }} />
                  <span className="felt-aa-source-domain">{src.domain}</span>
                </div>
                <div className="felt-aa-source-title">{src.title}</div>
              </a>
            );
          })}
        </div>
      )}

      <div className="felt-aa-body" aria-live="polite">
        {tokens.map((tok, i) => {
          if (tok.type === 'text') {
            return <React.Fragment key={i}>{tok.value}</React.Fragment>;
          }
          const src = sourceMap.get(tok.id);
          const citeKey = `${tok.id}-${i}`;
          const isOpen = activeCite?.key === citeKey;

          return (
            <span key={citeKey} className="felt-aa-cite-wrap">
              <button
                type="button"
                className="felt-aa-cite"
                aria-expanded={isOpen}
                aria-controls={isOpen ? popoverId : undefined}
                aria-label={src ? `Preview source ${tok.id}: ${src.title}` : `Source ${tok.id}`}
                data-active={isOpen ? 'true' : 'false'}
                onMouseEnter={() => setHoveredSourceId(tok.id)}
                onMouseLeave={() => setHoveredSourceId(null)}
                onClick={() => setActiveCite(isOpen ? null : { id: tok.id, key: citeKey })}
              >
                {tok.id}
              </button>

              {isOpen && src && (
                <div id={popoverId} role="region" aria-label={src.title} className="felt-aa-popover">
                  <div className="felt-aa-popover-head">
                    <span className="felt-aa-source-idx">{src.id}</span>
                    <span className="felt-aa-popover-domain">{src.domain}</span>
                  </div>
                  <div className="felt-aa-popover-title">{src.title}</div>
                  <p className="felt-aa-popover-snippet">{src.snippet}</p>
                  <a
                    href={src.href}
                    target="_blank"
                    rel="noreferrer"
                    className="felt-aa-popover-link"
                  >
                    Open source
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </a>
                </div>
              )}
            </span>
          );
        })}

        {streaming && !reduced && <span className="felt-aa-cursor" aria-hidden="true" />}
      </div>

      <div className="felt-aa-actions">
        {streaming ? (
          <button
            type="button"
            className="felt-btn felt-btn--secondary felt-btn--sm"
            onClick={handleStopStream}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <Square size={11} aria-hidden="true" />
            Stop
          </button>
        ) : (
          <div className="felt-aa-action-group">
            <button
              type="button"
              className="felt-aa-icon-btn"
              onClick={handleCopy}
              aria-label={copied ? 'Copied answer' : 'Copy answer'}
              title={copied ? 'Copied' : 'Copy'}
            >
              <span className="felt-aa-icon-swap" aria-hidden="true">
                <Copy size={13} className={copied ? 'felt-aa-ico--out' : 'felt-aa-ico--in'} />
                <Check size={13} className={copied ? 'felt-aa-ico--in' : 'felt-aa-ico--out'} style={{ color: 'var(--status-paid)' }} />
              </span>
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {onRegenerate && (
              <button
                type="button"
                className="felt-aa-icon-btn"
                onClick={onRegenerate}
                aria-label="Regenerate answer"
                title="Regenerate"
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Regenerate</span>
              </button>
            )}

            <div className="felt-aa-feedback" role="group" aria-label="Answer feedback">
              <button
                type="button"
                className="felt-aa-thumb"
                aria-label="Helpful"
                aria-pressed={feedback === 'up'}
                data-tone={feedback === 'up' ? 'up' : undefined}
                onClick={() => handleFeedback('up')}
              >
                <ThumbsUp size={13} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="felt-aa-thumb"
                aria-label="Not helpful"
                aria-pressed={feedback === 'down'}
                data-tone={feedback === 'down' ? 'down' : undefined}
                onClick={() => handleFeedback('down')}
              >
                <ThumbsDown size={13} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {!streaming && followUps.length > 0 && (
        <div className="felt-aa-followups" role="group" aria-label="Follow-up questions">
          {followUps.map((q, idx) => (
            <button
              key={q}
              type="button"
              className={reduced ? 'felt-aa-followup felt-aa-followup--static' : 'felt-aa-followup'}
              style={reduced ? undefined : { animationDelay: `${Math.min(idx * 75, 225)}ms` }}
              onClick={() => onFollowUp?.(q)}
            >
              <span>{q}</span>
              <ArrowUpRight size={12} aria-hidden="true" style={{ color: 'var(--fg-muted)', flexShrink: 0 }} />
            </button>
          ))}
        </div>
      )}

      <style>{`
        .felt-aa-root {
          width: 100%;
          max-width: 560px;
          min-width: 280px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          color: var(--fg);
          font-family: var(--font-sans);
        }

        .felt-aa-sources {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(152px, 1fr));
          gap: 8px;
        }
        .felt-aa-source-card {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
          padding: 9px 11px;
          border-radius: 10px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          text-decoration: none;
          color: var(--fg);
          transition: border-color 150ms var(--ease-out), transform 150ms var(--ease-out), box-shadow 150ms var(--ease-out);
          animation: felt-aa-in 320ms var(--ease-out) both;
        }
        .felt-aa-source-card--static {
          animation: none;
        }
        .felt-aa-source-card[data-highlighted="true"] {
          border-color: var(--accent-blue);
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-blue) 18%, transparent);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aa-source-card:hover {
            transform: translateY(-1px);
            border-color: var(--fg-faint);
          }
        }
        .felt-aa-source-card:active {
          transform: scale(0.98);
        }
        .felt-aa-source-card:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }
        .felt-aa-source-top {
          display: flex;
          align-items: center;
          gap: 5px;
          min-width: 0;
        }
        .felt-aa-source-idx {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 16px;
          height: 16px;
          padding: 0 4px;
          border-radius: 999px;
          background: var(--soft-bg);
          color: var(--fg-muted);
          font-size: 0.75rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
        }
        .felt-aa-source-domain {
          font-size: 0.75rem;
          color: var(--fg-muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .felt-aa-source-title {
          font-size: 0.75rem;
          font-weight: 500;
          line-height: 1.35;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .felt-aa-body {
          font-size: 0.875rem;
          line-height: 1.62;
          color: var(--fg);
          white-space: pre-line;
          overflow-wrap: anywhere;
        }

        .felt-aa-cite-wrap {
          position: relative;
          display: inline-block;
          vertical-align: baseline;
          margin-inline: 2px;
        }
        .felt-aa-cite {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          border: 1px solid var(--inset-border);
          border-radius: 999px;
          background: var(--soft-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          line-height: 1;
          cursor: pointer;
          transition: background-color 140ms var(--ease-out), color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-aa-cite[data-active="true"] {
          background: var(--accent-blue);
          border-color: var(--accent-blue);
          color: #ffffff;
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aa-cite:hover {
            color: var(--fg);
            border-color: var(--fg-faint);
          }
        }
        .felt-aa-cite:active {
          transform: scale(0.95);
        }
        .felt-aa-cite:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-aa-popover {
          position: absolute;
          inset-inline-start: 0;
          bottom: calc(100% + 8px);
          z-index: 30;
          width: min(290px, calc(100vw - 48px));
          padding: 11px 12px;
          border-radius: 11px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          transform-origin: bottom left;
          animation: felt-aa-pop 180ms var(--ease-out) both;
          white-space: normal;
        }
        [dir="rtl"] .felt-aa-popover {
          transform-origin: bottom right;
        }
        .felt-aa-popover-head {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 5px;
        }
        .felt-aa-popover-domain {
          font-size: 0.75rem;
          color: var(--fg-muted);
        }
        .felt-aa-popover-title {
          font-size: 0.8125rem;
          font-weight: 600;
          line-height: 1.35;
          margin-bottom: 4px;
        }
        .felt-aa-popover-snippet {
          margin: 0 0 8px;
          font-size: 0.75rem;
          line-height: 1.45;
          color: var(--fg-muted);
        }
        .felt-aa-popover-link {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--accent-blue);
          text-decoration: none;
        }
        .felt-aa-popover-link:hover {
          text-decoration: underline;
        }

        .felt-aa-cursor {
          display: inline-block;
          width: 6px;
          height: 14px;
          margin-inline-start: 3px;
          vertical-align: text-bottom;
          border-radius: 2px;
          background: var(--accent-blue);
          animation: felt-aa-blink 900ms steps(2, start) infinite;
        }

        .felt-aa-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px 12px;
        }
        .felt-aa-action-group {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }
        .felt-aa-icon-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 9px;
          border-radius: 8px;
          border: 1px solid var(--inset-border);
          background: var(--inset-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aa-icon-btn:hover {
            color: var(--fg);
            border-color: var(--card-border);
          }
        }
        .felt-aa-icon-btn:active {
          transform: scale(0.96);
        }
        .felt-aa-icon-btn:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-aa-icon-swap {
          position: relative;
          display: inline-flex;
          width: 13px;
          height: 13px;
        }
        .felt-aa-ico--in,
        .felt-aa-ico--out {
          position: absolute;
          inset: 0;
          transition: opacity 220ms var(--ease-out), transform 220ms var(--ease-out);
        }
        .felt-aa-ico--in {
          opacity: 1;
          transform: scale(1);
        }
        .felt-aa-ico--out {
          opacity: 0;
          transform: scale(0.65);
        }

        .felt-aa-feedback {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .felt-aa-thumb {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          padding: 0;
          border-radius: 8px;
          border: 1px solid var(--inset-border);
          background: var(--inset-bg);
          color: var(--fg-muted);
          cursor: pointer;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-aa-thumb[data-tone="up"] {
          color: var(--accent-blue);
          border-color: var(--accent-blue);
        }
        .felt-aa-thumb[data-tone="down"] {
          color: var(--status-overdue);
          border-color: var(--status-overdue);
        }
        .felt-aa-thumb:active {
          transform: scale(0.95);
        }
        .felt-aa-thumb:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-aa-followups {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          padding-top: 10px;
          border-top: 1px solid var(--row-divider);
        }
        .felt-aa-followup {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border-radius: 999px;
          border: 1px solid var(--card-border);
          background: var(--card-bg);
          color: var(--fg);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          animation: felt-aa-in 320ms var(--ease-out) both;
          transition: border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-aa-followup--static {
          animation: none;
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aa-followup:hover {
            border-color: var(--fg-faint);
            transform: translateY(-1px);
          }
        }
        .felt-aa-followup:active {
          transform: scale(0.97);
        }
        .felt-aa-followup:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        @media (prefers-reduced-motion: reduce) {
          .felt-aa-source-card,
          .felt-aa-popover,
          .felt-aa-followup,
          .felt-aa-cursor {
            animation: none !important;
          }
          .felt-aa-ico--in,
          .felt-aa-ico--out {
            transition: opacity 150ms var(--ease-out);
            transform: none;
          }
        }

        @keyframes felt-aa-in {
          from { opacity: 0; filter: blur(4px); transform: translateY(6px); }
          to { opacity: 1; filter: blur(0); transform: translateY(0); }
        }
        @keyframes felt-aa-pop {
          from { opacity: 0; filter: blur(3px); transform: translateY(4px) scale(0.95); }
          to { opacity: 1; filter: blur(0); transform: translateY(0) scale(1); }
        }
        @keyframes felt-aa-blink {
          to { opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export const AiAnswerDemo: React.FC = () => {
  const [run, setRun] = useState<AiAnswerRun>({
    text: DEFAULT_ANSWER,
    sources: DEFAULT_SOURCES,
    followUps: DEFAULT_FOLLOW_UPS,
  });
  const [nonce, setNonce] = useState(0);

  const handleRegenerate = () => {
    setNonce((n) => n + 1);
  };

  const handleFollowUp = (question: string) => {
    const next = FOLLOW_UP_RUNS[question];
    if (next) {
      setRun(next);
      setNonce((n) => n + 1);
    }
  };

  return (
    <AiAnswer
      key={nonce}
      answer={run.text}
      sources={run.sources}
      followUps={run.followUps}
      onRegenerate={handleRegenerate}
      onFollowUp={handleFollowUp}
    />
  );
};
