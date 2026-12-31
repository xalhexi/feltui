import React, { useId, useMemo, useState } from 'react';
import { Layers } from 'lucide-react';

export type UsageMetric = 'tokens' | 'cost' | 'requests';

export interface ModelSegmentUsage {
  id: string;
  name: string;
  tokens: number;
  cost: number;
  requests: number;
  tone?: 'accent' | 'paid' | 'muted' | 'faint';
}

export interface ModelProviderUsage {
  id: string;
  name: string;
  models: ModelSegmentUsage[];
}

export interface UsageCategory {
  id: string;
  label: string;
  tokens: number;
  cost: number;
  requests: number;
}

export interface ModelUsageProps {
  title?: string;
  subtitle?: string;
  providers: ModelProviderUsage[];
  breakdown?: UsageCategory[];
  metric?: UsageMetric;
  onMetricChange?: (metric: UsageMetric) => void;
  className?: string;
}

const METRICS: { id: UsageMetric; label: string }[] = [
  { id: 'tokens', label: 'Tokens' },
  { id: 'cost', label: 'Cost' },
  { id: 'requests', label: 'Requests' },
];

function formatMetric(value: number, metric: UsageMetric): string {
  if (metric === 'cost') {
    if (value >= 1000) return `$${value.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

function formatMetricLong(value: number, metric: UsageMetric): string {
  const base = formatMetric(value, metric);
  if (metric === 'tokens') return `${base} tokens`;
  if (metric === 'requests') return `${base} requests`;
  return base;
}

export const ModelUsage: React.FC<ModelUsageProps> = ({
  title = 'Model usage',
  subtitle = 'Last 30 days',
  providers,
  breakdown = [],
  metric: controlledMetric,
  onMetricChange,
  className = '',
}) => {
  const radioId = useId();
  const [uncontrolledMetric, setUncontrolledMetric] = useState<UsageMetric>('tokens');
  const activeMetric = controlledMetric ?? uncontrolledMetric;
  const [hoveredModel, setHoveredModel] = useState<{
    providerId: string;
    modelId: string;
  } | null>(null);

  const selectMetric = (m: UsageMetric) => {
    if (controlledMetric === undefined) setUncontrolledMetric(m);
    onMetricChange?.(m);
  };

  const handleRadioKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + dir + METRICS.length) % METRICS.length;
    const nextId = METRICS[nextIdx].id;
    selectMetric(nextId);
    document.getElementById(`${radioId}-${nextId}`)?.focus();
  };

  const computed = useMemo(() => {
    const providerTotals = providers.map((p) => {
      const total = p.models.reduce((acc, m) => acc + m[activeMetric], 0);
      return { ...p, total };
    });
    const maxProviderTotal = Math.max(1, ...providerTotals.map((p) => p.total));
    const grandTotal = providerTotals.reduce((acc, p) => acc + p.total, 0);

    const breakdownTotal = Math.max(
      1,
      breakdown.reduce((acc, b) => acc + b[activeMetric], 0)
    );
    const breakdownRows = breakdown.map((b) => ({
      ...b,
      val: b[activeMetric],
      share: b[activeMetric] / breakdownTotal,
    }));

    return { providerTotals, maxProviderTotal, grandTotal, breakdownRows };
  }, [providers, breakdown, activeMetric]);

  const inspected = useMemo(() => {
    if (!hoveredModel) return null;
    const prov = computed.providerTotals.find((p) => p.id === hoveredModel.providerId);
    const mod = prov?.models.find((m) => m.id === hoveredModel.modelId);
    if (!prov || !mod) return null;
    const pct = computed.grandTotal > 0 ? Math.round((mod[activeMetric] / computed.grandTotal) * 100) : 0;
    return {
      providerName: prov.name,
      modelName: mod.name,
      valueStr: formatMetricLong(mod[activeMetric], activeMetric),
      pct,
    };
  }, [hoveredModel, computed, activeMetric]);

  return (
    <section className={`felt-mu-root ${className}`.trim()} aria-label={title}>
      <header className="felt-mu-header">
        <div className="felt-mu-title-row">
          <Layers size={14} aria-hidden="true" className="felt-mu-ico" />
          <h3 className="felt-mu-title">{title}</h3>
          {subtitle && (
            <>
              <span className="felt-mu-sep" aria-hidden="true">|</span>
              <span className="felt-mu-subtitle">{subtitle}</span>
            </>
          )}
        </div>

        <div className="felt-mu-radiogroup" role="radiogroup" aria-label="Usage metric">
          {METRICS.map((m, idx) => {
            const checked = m.id === activeMetric;
            return (
              <button
                key={m.id}
                id={`${radioId}-${m.id}`}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                className="felt-mu-radio"
                onClick={() => selectMetric(m.id)}
                onKeyDown={(e) => handleRadioKeyDown(e, idx)}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="felt-mu-hero">
        <span className="felt-mu-hero-val">
          {formatMetricLong(computed.grandTotal, activeMetric)}
        </span>
        <span className="felt-mu-hero-note">
          {inspected
            ? `${inspected.providerName} · ${inspected.modelName}: ${inspected.valueStr} (${inspected.pct}%)`
            : `Across ${providers.length} providers`}
        </span>
      </div>

      {/* One stacked bar per company with a segment per model */}
      <div
        className="felt-mu-providers"
        onPointerLeave={() => setHoveredModel(null)}
      >
        {computed.providerTotals.map((prov) => {
          const trackPct = (prov.total / computed.maxProviderTotal) * 100;
          const isProvDimmed =
            hoveredModel !== null && hoveredModel.providerId !== prov.id;

          return (
            <div
              key={prov.id}
              className="felt-mu-prov"
              data-dimmed={isProvDimmed ? 'true' : 'false'}
            >
              <div className="felt-mu-prov-top">
                <span className="felt-mu-prov-name">{prov.name}</span>
                <span className="felt-mu-prov-val">
                  {formatMetric(prov.total, activeMetric)}
                </span>
              </div>

              <div className="felt-mu-bar-track">
                <div className="felt-mu-bar-fill" style={{ width: `${trackPct}%` }}>
                  {prov.models.map((mod, mIdx) => {
                    const segPct = prov.total > 0 ? (mod[activeMetric] / prov.total) * 100 : 0;
                    const tone =
                      mod.tone ?? (mIdx === 0 ? 'accent' : mIdx === 1 ? 'paid' : 'muted');
                    const isSegDimmed =
                      hoveredModel !== null &&
                      (hoveredModel.providerId !== prov.id ||
                        hoveredModel.modelId !== mod.id);

                    return (
                      <button
                        key={mod.id}
                        type="button"
                        className="felt-mu-seg"
                        data-tone={tone}
                        data-dimmed={isSegDimmed ? 'true' : 'false'}
                        style={{ width: `${segPct}%` }}
                        aria-label={`${prov.name} ${mod.name}: ${formatMetricLong(mod[activeMetric], activeMetric)}`}
                        title={`${mod.name} · ${formatMetricLong(mod[activeMetric], activeMetric)}`}
                        onPointerEnter={(e) => {
                          if (e.pointerType !== 'touch') {
                            setHoveredModel({ providerId: prov.id, modelId: mod.id });
                          }
                        }}
                        onFocus={() =>
                          setHoveredModel({ providerId: prov.id, modelId: mod.id })
                        }
                        onBlur={() =>
                          setHoveredModel((cur) =>
                            cur?.providerId === prov.id && cur?.modelId === mod.id
                              ? null
                              : cur
                          )
                        }
                      />
                    );
                  })}
                </div>
              </div>

              <div className="felt-mu-models-row">
                {prov.models.map((mod, mIdx) => {
                  const tone =
                    mod.tone ?? (mIdx === 0 ? 'accent' : mIdx === 1 ? 'paid' : 'muted');
                  const isSegDimmed =
                    hoveredModel !== null &&
                    (hoveredModel.providerId !== prov.id ||
                      hoveredModel.modelId !== mod.id);
                  return (
                    <span
                      key={mod.id}
                      className="felt-mu-mod-chip"
                      data-dimmed={isSegDimmed ? 'true' : 'false'}
                    >
                      <span className="felt-mu-mod-dot" data-tone={tone} aria-hidden="true" />
                      <span className="felt-mu-mod-name">{mod.name}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* What it all went into */}
      {computed.breakdownRows.length > 0 && (
        <div className="felt-mu-breakdown">
          <div className="felt-mu-breakdown-title">What it went into</div>
          <div className="felt-mu-breakdown-list">
            {computed.breakdownRows.map((cat) => (
              <div key={cat.id} className="felt-mu-cat">
                <div className="felt-mu-cat-top">
                  <span className="felt-mu-cat-label">{cat.label}</span>
                  <span className="felt-mu-cat-val">
                    {formatMetric(cat.val, activeMetric)}
                  </span>
                </div>
                <div className="felt-mu-cat-track" aria-hidden="true">
                  <div
                    className="felt-mu-cat-fill"
                    style={{ width: `${Math.round(cat.share * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        .felt-mu-root {
          width: 100%;
          max-width: 560px;
          min-width: 280px;
          padding: 20px;
          border-radius: 14px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          backdrop-filter: var(--card-blur);
          color: var(--fg);
          font-family: var(--font-sans);
          display: flex;
          flex-direction: column;
          gap: 14px;
          container-type: inline-size;
        }

        .felt-mu-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .felt-mu-title-row {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-width: 0;
        }
        .felt-mu-ico {
          color: var(--accent-blue);
          flex-shrink: 0;
        }
        .felt-mu-title {
          margin: 0;
          font-size: 0.875rem;
          font-weight: 600;
          letter-spacing: -0.015em;
          white-space: nowrap;
        }
        .felt-mu-sep {
          color: var(--fg-faint);
          font-size: 0.8125rem;
          flex-shrink: 0;
          user-select: none;
        }
        .felt-mu-subtitle {
          font-size: 0.8125rem;
          color: var(--fg-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          min-width: 0;
        }

        .felt-mu-radiogroup {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          flex-shrink: 0;
        }
        .felt-mu-radio {
          min-height: 24px;
          min-width: 24px;
          padding: 4px 8px;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-mu-radio[aria-checked="true"] {
          background: var(--soft-bg);
          color: var(--fg);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-mu-radio[aria-checked="false"]:hover {
            color: var(--fg);
          }
        }
        .felt-mu-radio:not(:disabled):active {
          transform: scale(0.96);
        }
        .felt-mu-radio:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-mu-hero {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .felt-mu-hero-val {
          font-size: 1.625rem;
          font-weight: 600;
          letter-spacing: -0.03em;
          line-height: 1.15;
          font-variant-numeric: tabular-nums;
        }
        .felt-mu-hero-note {
          font-size: 0.75rem;
          color: var(--fg-muted);
          min-height: 1.2em;
          font-variant-numeric: tabular-nums;
        }

        .felt-mu-providers {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .felt-mu-prov {
          display: flex;
          flex-direction: column;
          gap: 6px;
          transition: opacity 160ms var(--ease-out);
        }
        .felt-mu-prov[data-dimmed="true"] {
          opacity: 0.42;
        }
        .felt-mu-prov-top {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
        }
        .felt-mu-prov-name {
          font-size: 0.8125rem;
          font-weight: 500;
          color: var(--fg);
        }
        .felt-mu-prov-val {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--fg-muted);
          font-variant-numeric: tabular-nums;
        }

        .felt-mu-bar-track {
          width: 100%;
          height: 12px;
          border-radius: 6px;
          background: var(--inset-bg);
          overflow: hidden;
        }
        .felt-mu-bar-fill {
          display: flex;
          height: 100%;
          gap: 2px;
          transition: width 240ms var(--ease-out);
        }
        .felt-mu-seg {
          height: 100%;
          min-width: 4px;
          padding: 0;
          border: none;
          border-radius: 3px;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: width 240ms var(--ease-out), opacity 160ms var(--ease-out);
        }
        .felt-mu-seg[data-tone="accent"] {
          background: var(--accent-blue);
        }
        .felt-mu-seg[data-tone="paid"] {
          background: var(--status-paid);
        }
        .felt-mu-seg[data-tone="muted"] {
          background: var(--fg-muted);
        }
        .felt-mu-seg[data-tone="faint"] {
          background: var(--fg-faint);
        }
        .felt-mu-seg[data-dimmed="true"] {
          opacity: 0.28;
        }
        .felt-mu-seg:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: -1px;
        }

        .felt-mu-models-row {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
        .felt-mu-mod-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.6875rem;
          color: var(--fg-muted);
          transition: opacity 160ms var(--ease-out);
        }
        .felt-mu-mod-chip[data-dimmed="true"] {
          opacity: 0.4;
        }
        .felt-mu-mod-dot {
          width: 7px;
          height: 7px;
          border-radius: 2px;
          flex-shrink: 0;
        }
        .felt-mu-mod-dot[data-tone="accent"] {
          background: var(--accent-blue);
        }
        .felt-mu-mod-dot[data-tone="paid"] {
          background: var(--status-paid);
        }
        .felt-mu-mod-dot[data-tone="muted"] {
          background: var(--fg-muted);
        }
        .felt-mu-mod-dot[data-tone="faint"] {
          background: var(--fg-faint);
        }

        .felt-mu-breakdown {
          display: flex;
          flex-direction: column;
          gap: 9px;
          padding: 12px 13px;
          border-radius: 10px;
          background: var(--inset-bg);
          border: 1px solid var(--inset-border);
        }
        .felt-mu-breakdown-title {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--fg);
        }
        .felt-mu-breakdown-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px 14px;
        }
        .felt-mu-cat {
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }
        .felt-mu-cat-top {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 6px;
        }
        .felt-mu-cat-label {
          font-size: 0.75rem;
          color: var(--fg-muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .felt-mu-cat-val {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--fg);
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
        }
        .felt-mu-cat-track {
          width: 100%;
          height: 4px;
          border-radius: 999px;
          background: var(--soft-bg);
          overflow: hidden;
        }
        .felt-mu-cat-fill {
          height: 100%;
          border-radius: 999px;
          background: var(--fg-muted);
          transition: width 240ms var(--ease-out);
        }

        @media (prefers-reduced-motion: reduce) {
          .felt-mu-radio:not(:disabled):active {
            transform: none;
          }
          .felt-mu-bar-fill,
          .felt-mu-seg,
          .felt-mu-cat-fill {
            transition: none;
          }
        }

        @container (max-width: 420px) {
          .felt-mu-sep,
          .felt-mu-subtitle {
            display: none;
          }
          .felt-mu-breakdown-list {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </section>
  );
};

const DEMO_PROVIDERS: ModelProviderUsage[] = [
  {
    id: 'anthropic',
    name: 'Anthropic',
    models: [
      { id: 'sonnet', name: 'Claude 3.7 Sonnet', tokens: 58_400_000, cost: 742, requests: 920_000, tone: 'accent' },
      { id: 'haiku', name: 'Claude 3.5 Haiku', tokens: 24_200_000, cost: 118, requests: 680_000, tone: 'paid' },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    models: [
      { id: 'gpt4o', name: 'GPT-4o', tokens: 34_800_000, cost: 512, requests: 410_000, tone: 'accent' },
      { id: 'o3mini', name: 'o3-mini', tokens: 12_600_000, cost: 194, requests: 145_000, tone: 'muted' },
    ],
  },
  {
    id: 'google',
    name: 'Google',
    models: [
      { id: 'gemini-pro', name: 'Gemini 2.5 Pro', tokens: 14_100_000, cost: 215, requests: 162_000, tone: 'accent' },
      { id: 'gemini-flash', name: 'Gemini 2.5 Flash', tokens: 9_800_000, cost: 61, requests: 294_000, tone: 'paid' },
    ],
  },
];

const DEMO_BREAKDOWN: UsageCategory[] = [
  { id: 'coding', label: 'Code generation', tokens: 64_200_000, cost: 890, requests: 840_000 },
  { id: 'support', label: 'Support assistant', tokens: 41_500_000, cost: 432, requests: 1_020_000 },
  { id: 'migration', label: 'Codebase migration', tokens: 29_800_000, cost: 368, requests: 412_000 },
  { id: 'docs', label: 'Docs & search', tokens: 18_400_000, cost: 152, requests: 339_000 },
];

export const ModelUsageDemo: React.FC = () => {
  return <ModelUsage providers={DEMO_PROVIDERS} breakdown={DEMO_BREAKDOWN} />;
};
