import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronDown, Globe, RotateCcw } from 'lucide-react';

export interface ThinkingSource {
  label: string;
  href?: string;
  domain?: string;
}

export interface ThinkingStep {
  id?: string;
  title: string;
  detail?: string;
  sources?: ThinkingSource[];
  moreSources?: ThinkingSource[];
}

export interface ThinkingStateProps {
  steps: ThinkingStep[];
  doneLabel?: string;
  stepMs?: number;
  loop?: boolean;
  collapseOnDone?: boolean;
  onDone?: (seconds: number) => void;
  className?: string;
}

const DEFAULT_STEPS: ThinkingStep[] = [
  {
    id: 'intent',
    title: 'Breaking down the renewal question',
    detail: 'Checking seat growth, open support escalations, and FY26 pricing tiers.',
  },
  {
    id: 'search-crm',
    title: 'Searching account usage & billing records',
    sources: [
      { label: 'Stacks CRM · Seat usage', href: 'https://crm.feltui.dev/accounts/figma/seats', domain: 'crm.feltui.dev' },
      { label: 'FY26 Enterprise ledger', href: 'https://billing.feltui.dev/ledgers/fy26', domain: 'billing.feltui.dev' },
      { label: 'QBR deck notes', href: 'https://drive.feltui.dev/files/qbr-q4', domain: 'drive.feltui.dev' },
    ],
    moreSources: [
      { label: 'Renewal playbook', href: 'https://handbook.feltui.dev/renewals', domain: 'handbook.feltui.dev' },
      { label: 'Discount policy v3', href: 'https://handbook.feltui.dev/pricing-v3', domain: 'handbook.feltui.dev' },
    ],
  },
  {
    id: 'search-support',
    title: 'Reading recent Zendesk threads & call notes',
    sources: [
      { label: 'Zendesk #4812 · SSO', href: 'https://support.feltui.dev/tickets/4812', domain: 'support.feltui.dev' },
      { label: 'Call · Oct 18 sync', href: 'https://calls.feltui.dev/rec/oct-18', domain: 'calls.feltui.dev' },
    ],
    moreSources: [
      { label: 'Call · Oct 4 sync', href: 'https://calls.feltui.dev/rec/oct-04', domain: 'calls.feltui.dev' },
    ],
  },
  {
    id: 'synthesize',
    title: 'Cross-checking contract terms & drafting summary',
    detail: 'Comparing 18% seat expansion against multi-year uplift cap.',
  },
];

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

function PixelMark3x3({ twinkling }: { twinkling: boolean }) {
  const cells = [
    [1, 1], [5.5, 1], [10, 1],
    [1, 5.5], [5.5, 5.5], [10, 5.5],
    [1, 10], [5.5, 10], [10, 10],
  ];
  const delays = [0, 140, 280, 210, 70, 350, 110, 250, 180];
  return (
    <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true" style={{ flexShrink: 0 }}>
      {cells.map(([x, y], i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width="2.2"
          height="2.2"
          rx="0.55"
          fill="var(--accent-blue)"
          className={twinkling ? 'felt-ts-pixel-twinkle' : undefined}
          style={
            twinkling
              ? { animationDelay: `${delays[i]}ms` }
              : { opacity: i % 2 === 0 ? 0.85 : 0.45 }
          }
        />
      ))}
    </svg>
  );
}

function BlueCheckMark({ reduced }: { reduced: boolean }) {
  return (
    <span
      className={reduced ? 'felt-ts-check felt-ts-check--static' : 'felt-ts-check'}
      aria-hidden="true"
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="6.25" fill="var(--accent-blue)" />
        <path
          d="M4.2 7.2L6.1 9.1L9.9 5.1"
          stroke="#ffffff"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={reduced ? undefined : 'felt-ts-check-path'}
        />
      </svg>
    </span>
  );
}

function SourceChip({
  source,
  index,
  reduced,
}: {
  source: ThinkingSource;
  index: number;
  reduced: boolean;
}) {
  const [hovered, setHovered] = useState(false);
  const labelDomain = source.domain || (source.href ? source.href.replace(/^https?:\/\//, '').split('/')[0] : '');

  const content = (
    <>
      <Globe size={11} strokeWidth={1.8} style={{ color: 'var(--fg-faint)', flexShrink: 0 }} aria-hidden="true" />
      <span className="felt-ts-chip-label">{source.label}</span>
    </>
  );

  return (
    <span
      className="felt-ts-chip-wrap"
      style={
        reduced
          ? undefined
          : { animationDelay: `${Math.min(index * 85, 420)}ms` }
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      {source.href ? (
        <a
          href={source.href}
          target="_blank"
          rel="noreferrer"
          className={reduced ? 'felt-ts-chip felt-ts-chip--static' : 'felt-ts-chip'}
        >
          {content}
        </a>
      ) : (
        <span className={reduced ? 'felt-ts-chip felt-ts-chip--static' : 'felt-ts-chip'}>
          {content}
        </span>
      )}

      {(source.href || labelDomain) && hovered && (
        <span className="felt-ts-tooltip" role="tooltip">
          {source.href || labelDomain}
        </span>
      )}
    </span>
  );
}

export const ThinkingState: React.FC<ThinkingStateProps> = ({
  steps,
  doneLabel = 'Finished thinking',
  stepMs = 1300,
  loop = false,
  collapseOnDone = false,
  onDone,
  className = '',
}) => {
  const reduced = usePrefersReducedMotion();
  const stepsId = useId();

  const [revealedCount, setRevealedCount] = useState<number>(() =>
    reduced ? steps.length : Math.min(1, steps.length)
  );
  const [done, setDone] = useState<boolean>(() => reduced);
  const [expanded, setExpanded] = useState<boolean>(() => !(reduced && collapseOnDone));
  const [elapsedTenths, setElapsedTenths] = useState<number>(() =>
    reduced ? Math.max(1, Math.round((steps.length * stepMs) / 100)) : 0
  );
  const [expandedMore, setExpandedMore] = useState<Record<number, boolean>>({});
  const [runCycle, setRunCycle] = useState(0);

  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const startTsRef = useRef<number>(Date.now());
  const firedDoneRef = useRef<boolean>(false);

  // Reset when steps or runCycle changes
  useEffect(() => {
    firedDoneRef.current = false;
    startTsRef.current = Date.now();
    setExpandedMore({});

    if (reduced) {
      const secs = Math.max(1, Math.round((steps.length * stepMs) / 1000));
      setRevealedCount(steps.length);
      setDone(true);
      setElapsedTenths(secs * 10);
      setExpanded(!collapseOnDone);
      if (!firedDoneRef.current) {
        firedDoneRef.current = true;
        onDoneRef.current?.(secs);
      }
      return;
    }

    setRevealedCount(Math.min(1, steps.length));
    setDone(steps.length === 0);
    setExpanded(true);
    setElapsedTenths(0);
  }, [steps, stepMs, reduced, runCycle, collapseOnDone]);

  // Live timer while thinking
  useEffect(() => {
    if (reduced || done) return;
    const id = window.setInterval(() => {
      const tenths = Math.max(0, Math.floor((Date.now() - startTsRef.current) / 100));
      setElapsedTenths(tenths);
    }, 100);
    return () => window.clearInterval(id);
  }, [reduced, done, runCycle]);

  // Step-by-step reveal cadence
  useEffect(() => {
    if (reduced || done) return;
    if (revealedCount < steps.length) {
      const t = window.setTimeout(() => {
        setRevealedCount((c) => Math.min(steps.length, c + 1));
      }, stepMs);
      return () => window.clearTimeout(t);
    }

    // All steps shown; pause one beat then finish
    const finishTimer = window.setTimeout(() => {
      const secs = Math.max(1, Math.round((Date.now() - startTsRef.current) / 1000));
      setElapsedTenths(secs * 10);
      setDone(true);
      if (collapseOnDone) {
        setExpanded(false);
      }
      if (!firedDoneRef.current) {
        firedDoneRef.current = true;
        onDoneRef.current?.(secs);
      }
    }, Math.max(450, Math.round(stepMs * 0.65)));
    return () => window.clearTimeout(finishTimer);
  }, [revealedCount, steps.length, stepMs, done, reduced, collapseOnDone]);

  // Optional loop restart after finishing
  useEffect(() => {
    if (!loop || !done || reduced) return;
    const t = window.setTimeout(() => {
      setRunCycle((c) => c + 1);
    }, 2600);
    return () => window.clearTimeout(t);
  }, [loop, done, reduced]);

  const formattedSeconds = useMemo(() => {
    if (done) {
      const whole = Math.max(1, Math.round(elapsedTenths / 10));
      return `${whole}s`;
    }
    return `${(elapsedTenths / 10).toFixed(1)}s`;
  }, [done, elapsedTenths]);

  const visibleSteps = steps.slice(0, revealedCount);
  const activeIndex = done ? -1 : revealedCount - 1;

  return (
    <div className={`felt-ts-root ${className}`.trim()}>
      <button
        type="button"
        className="felt-ts-header"
        aria-expanded={expanded}
        aria-controls={stepsId}
        onClick={() => setExpanded((v) => !v)}
      >
        <PixelMark3x3 twinkling={!done && !reduced} />
        <span className={!done && !reduced ? 'felt-ts-header-text felt-ts-shimmer' : 'felt-ts-header-text'}>
          {done ? `Worked for ${formattedSeconds}` : `Thinking · ${formattedSeconds}`}
        </span>
        <ChevronDown
          size={14}
          strokeWidth={2}
          aria-hidden="true"
          className={expanded ? 'felt-ts-chevron felt-ts-chevron--open' : 'felt-ts-chevron'}
        />
      </button>

      <div
        id={stepsId}
        className={expanded ? 'felt-ts-collapse felt-ts-collapse--open' : 'felt-ts-collapse'}
        aria-hidden={!expanded}
      >
        <div className="felt-ts-collapse-inner">
          <ol className="felt-ts-list" aria-live="polite" aria-relevant="additions text">
            {visibleSteps.map((step, idx) => {
              const isActive = idx === activeIndex;
              const hasMore = (step.moreSources?.length ?? 0) > 0;
              const showMore = Boolean(expandedMore[idx]);
              const allSources = [
                ...(step.sources ?? []),
                ...(showMore ? step.moreSources ?? [] : []),
              ];
              const isLastRendered = idx === visibleSteps.length - 1 && !done;

              return (
                <li
                  key={step.id ?? idx}
                  className={reduced ? 'felt-ts-step felt-ts-step--static' : 'felt-ts-step'}
                >
                  <div className="felt-ts-rail" aria-hidden="true">
                    <span
                      className={
                        isActive && !reduced
                          ? 'felt-ts-node felt-ts-node--active'
                          : 'felt-ts-node'
                      }
                    />
                    {!isLastRendered && (
                      <span
                        className={
                          reduced ? 'felt-ts-line felt-ts-line--static' : 'felt-ts-line'
                        }
                      />
                    )}
                  </div>

                  <div className="felt-ts-body">
                    <div
                      className={
                        isActive && !reduced
                          ? 'felt-ts-step-title felt-ts-shimmer'
                          : 'felt-ts-step-title'
                      }
                    >
                      {step.title}
                    </div>
                    {step.detail && (
                      <div className="felt-ts-step-detail">{step.detail}</div>
                    )}

                    {(allSources.length > 0 || (hasMore && !showMore)) && (
                      <div className="felt-ts-sources">
                        {allSources.map((src, sIdx) => (
                          <SourceChip
                            key={`${src.label}-${sIdx}`}
                            source={src}
                            index={sIdx}
                            reduced={reduced}
                          />
                        ))}
                        {hasMore && !showMore && (
                          <button
                            type="button"
                            className="felt-ts-more-chip"
                            onClick={() =>
                              setExpandedMore((prev) => ({ ...prev, [idx]: true }))
                            }
                          >
                            +{step.moreSources!.length} more
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}

            {done && (
              <li
                key="done-row"
                className={
                  reduced
                    ? 'felt-ts-step felt-ts-step--done felt-ts-step--static'
                    : 'felt-ts-step felt-ts-step--done'
                }
              >
                <div className="felt-ts-rail" aria-hidden="true">
                  <BlueCheckMark reduced={reduced} />
                </div>
                <div className="felt-ts-body">
                  <div className="felt-ts-step-title felt-ts-step-title--done">
                    {doneLabel}
                  </div>
                </div>
              </li>
            )}
          </ol>
        </div>
      </div>

      <style>{`
        .felt-ts-root {
          width: 100%;
          min-width: 280px;
          max-width: 520px;
          padding: 4px 2px;
          background: transparent;
          color: var(--fg);
          font-family: var(--font-sans);
          container-type: inline-size;
        }

        .felt-ts-header {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 2px;
          margin: 0;
          border: none;
          background: transparent;
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 13px;
          font-weight: 500;
          line-height: 1.3;
          letter-spacing: -0.01em;
          cursor: pointer;
          border-radius: 6px;
          transition: color 160ms var(--ease-out);
        }
        .felt-ts-header:hover {
          color: var(--fg);
        }
        .felt-ts-header:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }
        .felt-ts-header-text {
          font-variant-numeric: tabular-nums;
        }

        .felt-ts-chevron {
          opacity: 0;
          transform: translateX(-3px) rotate(-90deg);
          color: var(--fg-muted);
          transition: opacity 150ms var(--ease-out), transform 180ms var(--ease-out);
        }
        .felt-ts-header:focus-visible .felt-ts-chevron {
          opacity: 1;
          transform: translateX(0) rotate(-90deg);
        }
        .felt-ts-header:focus-visible .felt-ts-chevron--open {
          opacity: 1;
          transform: translateX(0) rotate(0deg);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-ts-header:hover .felt-ts-chevron {
            opacity: 1;
            transform: translateX(0) rotate(-90deg);
          }
          .felt-ts-header:hover .felt-ts-chevron--open {
            opacity: 1;
            transform: translateX(0) rotate(0deg);
          }
        }

        .felt-ts-collapse {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          visibility: hidden;
          transition: grid-template-rows 280ms var(--ease-swift), opacity 240ms var(--ease-out), visibility 0s linear 280ms;
        }
        .felt-ts-collapse--open {
          grid-template-rows: 1fr;
          opacity: 1;
          visibility: visible;
          transition: grid-template-rows 280ms var(--ease-swift), opacity 240ms var(--ease-out), visibility 0s;
        }
        .felt-ts-collapse-inner {
          overflow: hidden;
        }

        .felt-ts-list {
          list-style: none;
          margin: 6px 0 0;
          padding: 0;
        }

        .felt-ts-step {
          display: grid;
          grid-template-columns: 16px minmax(0, 1fr);
          gap: 10px;
          animation: felt-ts-step-in 340ms var(--ease-out) both;
        }
        .felt-ts-step--static {
          animation: none;
        }

        .felt-ts-rail {
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-top: 5px;
        }
        .felt-ts-step--done .felt-ts-rail {
          padding-top: 2px;
        }

        .felt-ts-node {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: var(--fg-faint);
          flex-shrink: 0;
          transition: background-color 200ms var(--ease-out);
        }
        .felt-ts-node--active {
          background: var(--accent-blue);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent-blue) 22%, transparent);
          animation: felt-ts-node-pulse 1600ms ease-in-out infinite;
        }

        .felt-ts-line {
          width: 1.5px;
          flex: 1;
          min-height: 14px;
          margin-top: 4px;
          margin-bottom: 2px;
          border-radius: 999px;
          background: var(--row-divider);
          transform-origin: top center;
          animation: felt-ts-line-grow 380ms var(--ease-out) both;
        }
        .felt-ts-line--static {
          animation: none;
        }

        .felt-ts-body {
          padding-bottom: 12px;
          min-width: 0;
        }
        .felt-ts-step--done .felt-ts-body {
          padding-bottom: 2px;
        }

        .felt-ts-step-title {
          font-size: 13px;
          font-weight: 500;
          line-height: 1.4;
          color: var(--fg);
        }
        .felt-ts-step-title--done {
          color: var(--fg-muted);
        }

        .felt-ts-step-detail {
          margin-top: 2px;
          font-size: 12px;
          line-height: 1.45;
          color: var(--fg-muted);
        }

        .felt-ts-sources {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 8px;
        }

        .felt-ts-chip-wrap {
          position: relative;
          display: inline-flex;
          animation: felt-ts-chip-in 280ms var(--ease-spring) both;
        }
        .felt-ts-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          max-width: 100%;
          padding: 3px 8px;
          border-radius: 999px;
          background: #ffffff;
          color: #18181b;
          border: 1px solid rgba(24, 24, 27, 0.1);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
          font-size: 11.5px;
          font-weight: 500;
          line-height: 1.35;
          text-decoration: none;
          transition: transform 140ms var(--ease-out), border-color 140ms var(--ease-out), box-shadow 140ms var(--ease-out);
        }
        .felt-ts-chip--static {
          animation: none;
        }
        @media (hover: hover) and (pointer: fine) {
          a.felt-ts-chip:hover {
            transform: translateY(-1px);
            border-color: rgba(24, 24, 27, 0.2);
            box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
          }
        }
        a.felt-ts-chip:active {
          transform: scale(0.97);
        }
        a.felt-ts-chip:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }
        .felt-ts-chip-label {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          max-width: 180px;
        }

        html.dark .felt-ts-chip,
        [data-theme="dark"] .felt-ts-chip {
          background: var(--card-bg);
          color: var(--fg);
          border-color: var(--card-border);
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.25);
        }
        html.dark a.felt-ts-chip:hover,
        [data-theme="dark"] a.felt-ts-chip:hover {
          border-color: rgba(255, 255, 255, 0.22);
        }

        .felt-ts-more-chip {
          display: inline-flex;
          align-items: center;
          padding: 3px 8px;
          border-radius: 999px;
          border: 1px dashed var(--inset-border);
          background: var(--soft-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 11.5px;
          font-weight: 500;
          line-height: 1.35;
          cursor: pointer;
          transition: color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-ts-more-chip:hover {
          color: var(--fg);
        }
        .felt-ts-more-chip:active {
          transform: scale(0.97);
        }

        .felt-ts-tooltip {
          position: absolute;
          left: 0;
          bottom: calc(100% + 6px);
          z-index: 20;
          padding: 4px 8px;
          border-radius: 7px;
          background: #ffffff;
          color: #18181b;
          border: 1px solid rgba(24, 24, 27, 0.12);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.12);
          font-family: var(--font-mono);
          font-size: 10.5px;
          line-height: 1.3;
          white-space: nowrap;
          max-width: 260px;
          overflow: hidden;
          text-overflow: ellipsis;
          pointer-events: none;
          transform-origin: bottom left;
          animation: felt-ts-tip-in 150ms var(--ease-out) both;
        }
        html.dark .felt-ts-tooltip,
        [data-theme="dark"] .felt-ts-tooltip {
          background: var(--card-bg);
          color: var(--fg);
          border-color: var(--card-border);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.45);
        }

        .felt-ts-check {
          display: inline-flex;
          animation: felt-ts-check-pop 360ms var(--ease-spring) both;
        }
        .felt-ts-check--static {
          animation: none;
        }
        .felt-ts-check-path {
          stroke-dasharray: 12;
          stroke-dashoffset: 12;
          animation: felt-ts-check-draw 340ms var(--ease-out) 120ms forwards;
        }

        .felt-ts-shimmer {
          background: linear-gradient(
            90deg,
            var(--fg-muted) 0%,
            var(--fg-muted) 35%,
            var(--fg) 50%,
            var(--fg-muted) 65%,
            var(--fg-muted) 100%
          );
          background-size: 220% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          animation: felt-ts-shimmer 2400ms linear infinite;
        }

        .felt-ts-pixel-twinkle {
          animation: felt-ts-twinkle 1400ms ease-in-out infinite;
        }

        @container (max-width: 340px) {
          .felt-ts-step {
            gap: 8px;
          }
          .felt-ts-body {
            padding-bottom: 10px;
          }
          .felt-ts-chip-label {
            max-width: 135px;
          }
        }

        @media (pointer: coarse) {
          .felt-ts-header {
            min-height: 44px;
          }
          .felt-ts-chip,
          .felt-ts-more-chip {
            min-height: 34px;
            padding: 6px 10px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .felt-ts-shimmer {
            background: none;
            color: var(--fg);
            animation: none;
          }
          .felt-ts-pixel-twinkle,
          .felt-ts-node--active,
          .felt-ts-step,
          .felt-ts-line,
          .felt-ts-chip-wrap,
          .felt-ts-check,
          .felt-ts-check-path {
            animation: none !important;
          }
          .felt-ts-collapse {
            transition: opacity 180ms var(--ease-out), visibility 0s linear 180ms;
          }
          .felt-ts-collapse--open {
            transition: opacity 180ms var(--ease-out), visibility 0s;
          }
          .felt-ts-chevron {
            transition: opacity 150ms var(--ease-out);
          }
        }

        @keyframes felt-ts-shimmer {
          0% { background-position: 100% 0; }
          100% { background-position: -120% 0; }
        }
        @keyframes felt-ts-twinkle {
          0%, 100% { opacity: 0.28; transform: scale(0.88); }
          50% { opacity: 1; transform: scale(1); }
        }
        @keyframes felt-ts-node-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.22); opacity: 0.72; }
        }
        @keyframes felt-ts-step-in {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes felt-ts-line-grow {
          from { transform: scaleY(0); }
          to { transform: scaleY(1); }
        }
        @keyframes felt-ts-chip-in {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes felt-ts-tip-in {
          from { opacity: 0; transform: translateY(3px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes felt-ts-check-pop {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes felt-ts-check-draw {
          to { stroke-dashoffset: 0; }
        }
      `}</style>
    </div>
  );
};

export const ThinkingStateDemo: React.FC = () => {
  const [replayKey, setReplayKey] = useState(0);
  const [collapseOnDone, setCollapseOnDone] = useState(false);
  const [loop, setLoop] = useState(false);
  const [lastDoneSeconds, setLastDoneSeconds] = useState<number | null>(null);

  const handleReplay = () => {
    setLastDoneSeconds(null);
    setReplayKey((k) => k + 1);
  };

  return (
    <div style={{ width: '100%', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <ThinkingState
        key={`${replayKey}-${collapseOnDone}-${loop}`}
        steps={DEFAULT_STEPS}
        stepMs={1800}
        collapseOnDone={collapseOnDone}
        loop={loop}
        onDone={(secs) => setLastDoneSeconds(secs)}
      />

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px 14px',
          paddingTop: '12px',
          borderTop: '1px solid var(--row-divider)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px', fontSize: '12px', color: 'var(--fg-muted)' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={collapseOnDone}
              onChange={(e) => setCollapseOnDone(e.target.checked)}
            />
            Collapse on done
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={loop}
              onChange={(e) => setLoop(e.target.checked)}
            />
            Loop
          </label>
          {lastDoneSeconds !== null && (
            <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--fg-faint)' }}>
              onDone({lastDoneSeconds}s)
            </span>
          )}
        </div>

        <button
          type="button"
          className="felt-btn felt-btn--secondary felt-btn--sm"
          onClick={handleReplay}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
        >
          <RotateCcw size={12} />
          Replay
        </button>
      </div>
    </div>
  );
};
