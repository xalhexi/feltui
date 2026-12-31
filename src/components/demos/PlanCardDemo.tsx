import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Pencil, RotateCcw, Square } from 'lucide-react';

export type PlanStatus = 'drafting' | 'ready' | 'running' | 'done';

export interface PlanStep {
  id: string;
  label: string;
  app: 'zoom' | 'zendesk' | 'crm' | 'drive' | 'slack';
  detail?: string;
  minutes: number;
  credits: number;
}

export interface PlanSource {
  label: string;
  app: 'zoom' | 'zendesk' | 'crm' | 'drive' | 'slack';
  detail?: string;
}

export interface PlanCardProps {
  title?: string;
  steps?: PlanStep[];
  sources?: PlanSource[];
  runLabel?: string;
  note?: string;
  defaultStatus?: PlanStatus;
}

const DEFAULT_STEPS: PlanStep[] = [
  { id: 'calls', label: 'Read the last 3 calls with Figma', app: 'zoom', detail: '3 recordings', minutes: 2, credits: 6 },
  { id: 'tickets', label: 'Check their open support tickets', app: 'zendesk', detail: '5 open', minutes: 2, credits: 5 },
  { id: 'usage', label: 'Pull seat usage since July', app: 'crm', detail: 'Stacks CRM', minutes: 2, credits: 7 },
  { id: 'contract', label: 'Find the current contract', app: 'drive', minutes: 2, credits: 6 },
  { id: 'brief', label: 'Post a one-page brief', app: 'slack', detail: '#figma-renewal', minutes: 2, credits: 6 },
];

const DEFAULT_SOURCES: PlanSource[] = [
  { label: 'Zoom', app: 'zoom', detail: '3 recordings' },
  { label: 'Zendesk', app: 'zendesk', detail: '5 open tickets' },
  { label: 'Stacks CRM', app: 'crm', detail: 'Seat usage' },
  { label: 'Google Drive', app: 'drive', detail: 'Contracts folder' },
  { label: 'Slack', app: 'slack', detail: '#figma-renewal' },
  { label: 'Billing ledger', app: 'crm', detail: 'FY26 invoices' },
  { label: 'Account notes', app: 'drive', detail: 'QBR deck' },
  { label: 'Renewal playbook', app: 'slack', detail: 'Enterprise tier' },
];

function DotMatrix({ active = true, size = 14 }: { active?: boolean; size?: number }) {
  const dots = [
    [2, 2], [7, 2], [12, 2],
    [2, 7], [7, 7], [12, 7],
    [2, 12], [7, 12], [12, 12],
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden="true" style={{ flexShrink: 0 }}>
      {dots.map(([cx, cy], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={1.3}
          fill="#60a5fa"
          style={
            active
              ? {
                  animation: 'felt-dot-pulse 800ms linear infinite',
                  animationDelay: `${(i % 4) * 180}ms`,
                }
              : { opacity: 0.7 }
          }
        />
      ))}
    </svg>
  );
}

function AppGlyph({ app, size = 16 }: { app: PlanStep['app']; size?: number }) {
  switch (app) {
    case 'zoom':
      return (
        <span
          style={{
            width: size,
            height: size,
            borderRadius: '999px',
            background: '#2d8cff',
            color: '#fff',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.max(7, Math.round(size * 0.42)),
            fontWeight: 700,
            letterSpacing: '-0.04em',
            flexShrink: 0,
          }}
        >
          zm
        </span>
      );
    case 'zendesk':
      return (
        <span
          style={{
            width: size,
            height: size,
            borderRadius: '4px',
            background: 'var(--fg)',
            color: 'var(--card-bg)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.max(9, Math.round(size * 0.62)),
            fontWeight: 800,
            flexShrink: 0,
          }}
        >
          Z
        </span>
      );
    case 'crm':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flexShrink: 0 }}>
          <path d="M8 2.5L13.5 5.3L8 8.1L2.5 5.3Z" fill="var(--fg)" />
          <path d="M2.5 8.2L8 11L13.5 8.2" stroke="var(--fg)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <path d="M2.5 11.1L8 13.9L13.5 11.1" stroke="var(--fg-muted)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'drive':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flexShrink: 0 }}>
          <path d="M5.6 2.5H10.4L14 8.8L11.6 13H4.4L2 8.8Z" fill="none" />
          <path d="M5.6 2.5L9.8 9.8H14L10.4 2.5Z" fill="#fbbc04" />
          <path d="M5.6 2.5L2 8.8L4.4 13L8 6.7Z" fill="#0f9d58" />
          <path d="M4.4 13H11.6L14 8.8H6.8Z" fill="#4285f4" />
        </svg>
      );
    case 'slack':
      return (
        <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={{ flexShrink: 0 }}>
          <rect x="6.6" y="1.5" width="2.4" height="5.5" rx="1.2" fill="#36c5f0" />
          <rect x="9.5" y="6.6" width="5" height="2.4" rx="1.2" fill="#2eb67d" />
          <rect x="7" y="9" width="2.4" height="5.5" rx="1.2" fill="#ecb22e" />
          <rect x="1.5" y="7" width="5" height="2.4" rx="1.2" fill="#e01e5a" />
        </svg>
      );
  }
}

export const PlanCardDemo: React.FC<PlanCardProps> = ({
  title = 'Prep the Figma renewal brief',
  steps = DEFAULT_STEPS,
  sources = DEFAULT_SOURCES,
  runLabel = 'Start research',
  note = 'Runs in background',
  defaultStatus = 'drafting',
}) => {
  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [status, setStatus] = useState<PlanStatus>(prefersReduced ? 'ready' : defaultStatus);
  const [draftCount, setDraftCount] = useState<number>(prefersReduced ? steps.length : 0);
  const [editing, setEditing] = useState(false);
  const [leftOut, setLeftOut] = useState<string[]>([]);
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [replaySeed, setReplaySeed] = useState(0);

  const checkRefs = useRef<(HTMLInputElement | null)[]>([]);
  const cardRef = useRef<HTMLElement | null>(null);

  // Stream steps in during drafting
  useEffect(() => {
    if (status !== 'drafting') return;
    setDraftCount(0);
    const timers: number[] = [];
    steps.forEach((_, idx) => {
      timers.push(
        window.setTimeout(() => {
          setDraftCount(idx + 1);
        }, 280 + idx * 320)
      );
    });
    timers.push(
      window.setTimeout(() => {
        setStatus('ready');
      }, 280 + steps.length * 320 + 220)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [status, steps, replaySeed]);

  const includedSteps = useMemo(
    () => steps.filter((s) => !leftOut.includes(s.id)),
    [steps, leftOut]
  );

  // Advance active step while running
  useEffect(() => {
    if (status !== 'running') return;
    const id = window.setInterval(() => {
      setActiveIdx((cur) => {
        if (cur >= includedSteps.length - 1) {
          setStatus('done');
          return cur;
        }
        return cur + 1;
      });
    }, 1050);
    return () => window.clearInterval(id);
  }, [status, includedSteps.length]);

  const totalMinutes = useMemo(
    () => includedSteps.reduce((acc, s) => acc + s.minutes, 0),
    [includedSteps]
  );
  const totalCredits = useMemo(
    () => includedSteps.reduce((acc, s) => acc + s.credits, 0),
    [includedSteps]
  );

  const visibleSteps = status === 'drafting' ? steps.slice(0, draftCount) : steps;

  const toggleStep = (id: string) => {
    setLeftOut((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (steps.length - prev.length <= 1) return prev; // keep at least 1 step
      return [...prev, id];
    });
  };

  const handleReplay = () => {
    setEditing(false);
    setSourcesOpen(false);
    setLeftOut([]);
    setActiveIdx(0);
    setStatus('drafting');
    setReplaySeed((s) => s + 1);
  };

  const handleRunOrStop = () => {
    if (status === 'drafting') return;
    if (status === 'running') {
      setStatus('ready');
      return;
    }
    setEditing(false);
    setActiveIdx(0);
    setStatus('running');
  };

  const handleEsc = () => {
    if (editing) {
      setEditing(false);
      return;
    }
    if (status === 'running') {
      setStatus('ready');
      return;
    }
    if (sourcesOpen) {
      setSourcesOpen(false);
    }
  };

  const statusText =
    status === 'drafting'
      ? 'Drafting the plan…'
      : status === 'running'
      ? `Step ${activeIdx + 1} of ${includedSteps.length}`
      : status === 'done'
      ? `Done · ${includedSteps.length} steps`
      : `Plan · ${includedSteps.length} steps`;

  return (
    <div style={{ width: '100%', maxWidth: '460px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      <style>{`
        @keyframes felt-dot-pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
        @keyframes felt-shimmer {
          0% { background-position: 100% 0; }
          100% { background-position: -100% 0; }
        }
        @keyframes felt-step-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .felt-plan-shimmer {
          background: linear-gradient(90deg, var(--fg-muted) 0%, var(--fg) 50%, var(--fg-muted) 100%);
          background-size: 200% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: felt-shimmer 1600ms linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .felt-plan-shimmer { animation: none; background: none; color: var(--fg-muted); }
        }
      `}</style>

      <section
        ref={cardRef}
        aria-labelledby="felt-plan-title"
        aria-busy={status === 'drafting' || status === 'running'}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            handleEsc();
          }
        }}
        className="felt-card"
        style={{
          width: '100%',
          maxWidth: '488px',
          borderRadius: '20px',
          padding: '10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '6px 6px 2px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
            <DotMatrix active={status === 'drafting' || status === 'running'} size={14} />
            <h3
              id="felt-plan-title"
              style={{
                margin: 0,
                fontSize: '14.5px',
                fontWeight: 600,
                letterSpacing: '-0.015em',
                color: 'var(--fg)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {title}
            </h3>
          </div>

          <button
            type="button"
            aria-label="Cancel or reset"
            onClick={handleReplay}
            title="Replay drafting"
            style={{
              border: '1px solid var(--inset-border)',
              background: 'var(--inset-bg)',
              color: 'var(--fg-muted)',
              borderRadius: '6px',
              padding: '2px 7px',
              fontSize: '11px',
              fontFamily: 'var(--font-mono)',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            esc
          </button>
        </div>

        {/* Inset Plan Panel */}
        <div
          style={{
            borderRadius: '14px',
            background: 'var(--inset-bg)',
            border: '1px solid var(--inset-border)',
            padding: '10px 10px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          {/* Status + Sources toggle */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              padding: '0 4px 4px',
            }}
          >
            <span
              role="status"
              aria-live="polite"
              className={status === 'drafting' ? 'felt-plan-shimmer' : undefined}
              style={{
                fontSize: '12px',
                fontWeight: 500,
                color: status === 'done' ? 'var(--status-paid)' : 'var(--fg-muted)',
              }}
            >
              {statusText}
            </span>

            {visibleSteps.length > 0 && (
              <button
                type="button"
                aria-expanded={sourcesOpen}
                aria-controls="felt-plan-sources"
                onClick={() => setSourcesOpen((o) => !o)}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: '2px 4px',
                  borderRadius: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer',
                  color: 'var(--fg-muted)',
                  fontSize: '12px',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                  {(['zoom', 'zendesk', 'drive', 'slack'] as const).map((app, i) => (
                    <span
                      key={app}
                      style={{
                        marginLeft: i === 0 ? 0 : '-4px',
                        borderRadius: '999px',
                        boxShadow: '0 0 0 1.5px var(--card-bg)',
                        display: 'inline-flex',
                      }}
                    >
                      <AppGlyph app={app} size={15} />
                    </span>
                  ))}
                </span>
                <span>{sources.length} sources</span>
                <ChevronDown
                  size={13}
                  style={{
                    transform: sourcesOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 180ms var(--ease-out)',
                  }}
                />
              </button>
            )}
          </div>

          {/* Expandable sources list */}
          {sourcesOpen && (
            <div
              id="felt-plan-sources"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '6px',
                padding: '6px 4px 8px',
                borderBottom: '1px solid var(--row-divider)',
                marginBottom: '2px',
              }}
            >
              {sources.map((src) => (
                <div
                  key={src.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    fontSize: '11.5px',
                    color: 'var(--fg)',
                  }}
                >
                  <AppGlyph app={src.app} size={14} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {src.label}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Ordered Steps */}
          <ol
            aria-label="Plan steps"
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            {visibleSteps.map((step, idx) => {
              const isExcluded = leftOut.includes(step.id);
              const includedIdx = includedSteps.findIndex((s) => s.id === step.id);
              const isRunning = status === 'running' && !isExcluded && includedIdx === activeIdx;
              const isDone =
                !isExcluded &&
                ((status === 'running' && includedIdx < activeIdx) || status === 'done');
              const isLastRemaining = !isExcluded && includedSteps.length === 1;

              return (
                <li
                  key={step.id}
                  aria-current={isRunning ? 'step' : undefined}
                  style={{
                    height: '36px',
                    padding: '0 8px',
                    borderRadius: '9px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    background: isRunning ? 'var(--soft-bg)' : 'transparent',
                    opacity: isExcluded ? 0.42 : 1,
                    transition: 'background-color 180ms var(--ease-out), opacity 180ms var(--ease-out)',
                    animation: prefersReduced ? undefined : 'felt-step-in 240ms var(--ease-out) both',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                    {editing ? (
                      <input
                        ref={(el) => {
                          checkRefs.current[idx] = el;
                        }}
                        type="checkbox"
                        checked={!isExcluded}
                        aria-label={step.label}
                        aria-disabled={isLastRemaining}
                        onChange={() => toggleStep(step.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            checkRefs.current[(idx + 1) % visibleSteps.length]?.focus();
                          } else if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            checkRefs.current[(idx - 1 + visibleSteps.length) % visibleSteps.length]?.focus();
                          } else if (e.key === 'Home') {
                            e.preventDefault();
                            checkRefs.current[0]?.focus();
                          } else if (e.key === 'End') {
                            e.preventDefault();
                            checkRefs.current[visibleSteps.length - 1]?.focus();
                          }
                        }}
                        style={{ width: '16px', height: '16px', accentColor: '#2563eb', cursor: isLastRemaining ? 'not-allowed' : 'pointer' }}
                      />
                    ) : isDone ? (
                      <span
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '999px',
                          background: 'rgba(22, 163, 74, 0.2)',
                          color: '#22c55e',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Check size={11} strokeWidth={2.8} />
                      </span>
                    ) : isRunning ? (
                      <span style={{ width: '18px', display: 'inline-flex', justifyContent: 'center', flexShrink: 0 }}>
                        <DotMatrix active size={12} />
                      </span>
                    ) : (
                      <span
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '999px',
                          background: 'var(--soft-bg)',
                          color: 'var(--fg-muted)',
                          fontSize: '10.5px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontVariantNumeric: 'tabular-nums',
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </span>
                    )}

                    <AppGlyph app={step.app} size={16} />

                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: isRunning ? 550 : 450,
                        color: 'var(--fg)',
                        textDecoration: isExcluded ? 'line-through' : 'none',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {step.label}
                    </span>
                  </div>

                  {step.detail && (
                    <span
                      style={{
                        fontSize: '11.5px',
                        color: 'var(--fg-faint)',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {step.detail}
                    </span>
                  )}
                </li>
              );
            })}

            {status === 'drafting' && draftCount < steps.length && (
              <li
                aria-hidden="true"
                style={{
                  height: '36px',
                  padding: '0 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                  opacity: 0.45,
                }}
              >
                <span style={{ width: '18px', height: '18px', borderRadius: '999px', background: 'var(--soft-bg)' }} />
                <span style={{ width: '130px', height: '10px', borderRadius: '999px', background: 'var(--soft-bg)' }} />
              </li>
            )}
          </ol>
        </div>

        {/* Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px 14px',
            padding: '4px 6px 2px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
            {status === 'drafting' ? (
              <>
                <div style={{ width: '74px', height: '20px', borderRadius: '6px', background: 'var(--soft-bg)' }} />
                <div style={{ width: '118px', height: '10px', borderRadius: '999px', background: 'var(--soft-bg)', marginTop: '4px' }} />
              </>
            ) : (
              <>
                <div
                  style={{
                    fontSize: '20px',
                    fontWeight: 550,
                    letterSpacing: '-0.025em',
                    fontVariantNumeric: 'tabular-nums',
                    color: 'var(--fg)',
                    lineHeight: 1.15,
                  }}
                >
                  ~{totalMinutes} min
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--fg-muted)', lineHeight: 1.35 }}>
                  About {totalCredits} credits · {note}
                </div>
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {status !== 'running' && (
              <button
                type="button"
                disabled={status === 'drafting'}
                onClick={() => setEditing((e) => !e)}
                className="felt-btn felt-btn--secondary felt-btn--sm"
                style={{
                  opacity: status === 'drafting' ? 0.5 : 1,
                  cursor: status === 'drafting' ? 'not-allowed' : 'pointer',
                }}
              >
                {!editing && <Pencil size={12} />}
                <span>{editing ? 'Done' : 'Edit plan'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={status === 'drafting'}
              onClick={status === 'done' ? handleReplay : handleRunOrStop}
              className={`felt-btn ${status === 'running' ? 'felt-btn--secondary' : 'felt-btn--primary'} felt-btn--sm`}
              style={{
                opacity: status === 'drafting' ? 0.5 : 1,
                cursor: status === 'drafting' ? 'not-allowed' : 'pointer',
              }}
            >
              {status === 'running' ? (
                <>
                  <Square size={11} />
                  <span>Stop</span>
                </>
              ) : status === 'done' ? (
                <>
                  <RotateCcw size={12} />
                  <span>Run again</span>
                </>
              ) : (
                <>
                  <ArrowRight size={13} />
                  <span>{runLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {status === 'running' && (
        <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>
          Running in the background.
        </div>
      )}
    </div>
  );
};
