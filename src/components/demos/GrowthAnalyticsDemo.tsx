import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, ArrowUpDown, ArrowUp, ArrowDown, Globe, Link2, Sparkles, MessageSquare, Youtube } from 'lucide-react';

type PeriodKey = '30D' | '60D' | '90D';
type SortCol = 'source' | 'visitors' | 'signups' | 'rate';
type SortDir = 'desc' | 'asc' | null;

interface SourceRow {
  id: string;
  name: string;
  color: string;
  visitors: number;
  signups: number;
  rate: number;
  series: number[];
}

const PERIOD_META: Record<
  PeriodKey,
  {
    range: string;
    label: string;
    subtitle: string;
    scale: number;
    visitors: number;
    signups: number;
    paid: number;
    mrr: number;
    funnelRate: string;
    funnelValues: [number, number, number, number];
    drops: [string, string, string];
    deltas: [string, string, string, string];
    dates: string[];
    sourceOverrides?: Record<string, { visitors: number; signups: number }>;
  }
> = {
  '30D': {
    range: 'Oct 22 – Nov 20',
    label: 'Last 30 days',
    subtitle: 'Visitors per day',
    scale: 110730 / 293824,
    visitors: 110730,
    signups: 4550,
    paid: 757,
    mrr: 41763,
    funnelRate: '17%',
    funnelValues: [4550, 4004, 2912, 757],
    drops: ['-12%', '-27%', '-74%'],
    deltas: ['+15.6% vs prior 30 days', '+11.5% vs prior 30 days', '+50.5% vs prior 30 days', '+57.1% vs prior 30 days'],
    dates: ['Oct 22', 'Oct 25', 'Oct 28', 'Oct 31', 'Nov 3', 'Nov 6', 'Nov 9', 'Nov 12', 'Nov 15', 'Nov 18', 'Nov 20'],
    sourceOverrides: {
      google: { visitors: 44371, signups: 1686 },
      direct: { visitors: 23064, signups: 1476 },
      chatgpt: { visitors: 9582, signups: 680 },
      reddit: { visitors: 16983, signups: 272 },
      x: { visitors: 9183, signups: 202 },
      youtube: { visitors: 7547, signups: 234 },
    },
  },
  '60D': {
    range: 'Sep 22 – Nov 20',
    label: 'Last 60 days',
    subtitle: 'Visitors per 2 days',
    scale: 0.71,
    visitors: 208615,
    signups: 8726,
    paid: 1210,
    mrr: 66780,
    funnelRate: '14%',
    funnelValues: [8726, 7504, 5328, 1210],
    drops: ['-14%', '-29%', '-76%'],
    deltas: ['+28.4% vs prior 60 days', '+31.2% vs prior 60 days', '+44.1% vs prior 60 days', '+49.8% vs prior 60 days'],
    dates: ['Sep 24', 'Sep 28', 'Oct 2', 'Oct 6', 'Oct 10', 'Oct 14', 'Oct 18', 'Oct 22', 'Oct 26', 'Oct 30', 'Nov 3', 'Nov 7', 'Nov 11', 'Nov 15', 'Nov 20'],
  },
  '90D': {
    range: 'Aug 23 – Nov 20',
    label: 'Last 90 days',
    subtitle: 'Visitors per 3 days',
    scale: 1,
    visitors: 293824,
    signups: 12291,
    paid: 1704,
    mrr: 94056,
    funnelRate: '14%',
    funnelValues: [12291, 10447, 7252, 1704],
    drops: ['-15%', '-31%', '-77%'],
    deltas: ['+36.9% vs prior 90 days', '+35.6% vs prior 90 days', '+52.6% vs prior 90 days', '+59.5% vs prior 90 days'],
    dates: ['Aug 25', 'Aug 31', 'Sep 6', 'Sep 12', 'Sep 18', 'Sep 24', 'Sep 30', 'Oct 6', 'Oct 12', 'Oct 18', 'Oct 24', 'Oct 30', 'Nov 5', 'Nov 11', 'Nov 20'],
  },
};

const BASE_SOURCES: SourceRow[] = [
  {
    id: 'google',
    name: 'Google',
    color: 'color-mix(in srgb, #216ef4 72%, var(--card-bg))',
    visitors: 125431,
    signups: 4766,
    rate: 3.8,
    series: [3600, 3850, 4100, 3700, 4300, 4100, 3900, 4450, 4200, 4950, 4600, 4800, 4500, 6100, 5200],
  },
  {
    id: 'direct',
    name: 'Direct',
    color: 'color-mix(in srgb, var(--fg) 40%, var(--card-bg))',
    visitors: 65191,
    signups: 4172,
    rate: 6.4,
    series: [1950, 2100, 2000, 1900, 2650, 2150, 2100, 2300, 2200, 2400, 2350, 2450, 2600, 3250, 2800],
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    color: 'color-mix(in srgb, var(--fg) 28%, var(--card-bg))',
    visitors: 22141,
    signups: 1572,
    rate: 7.1,
    series: [580, 620, 680, 640, 820, 740, 790, 830, 860, 920, 950, 1020, 1180, 1480, 1340],
  },
  {
    id: 'reddit',
    name: 'Reddit',
    color: 'color-mix(in srgb, var(--fg) 19%, var(--card-bg))',
    visitors: 31344,
    signups: 502,
    rate: 1.6,
    series: [980, 1040, 1020, 990, 1360, 1060, 1080, 1120, 1050, 1140, 1100, 1150, 1280, 1740, 1420],
  },
  {
    id: 'x',
    name: 'X',
    color: 'color-mix(in srgb, var(--fg) 12%, var(--card-bg))',
    visitors: 29056,
    signups: 639,
    rate: 2.2,
    series: [910, 960, 940, 900, 1180, 980, 960, 1010, 980, 1040, 1020, 1080, 1190, 1590, 1290],
  },
  {
    id: 'youtube',
    name: 'YouTube',
    color: 'color-mix(in srgb, var(--fg) 8%, var(--card-bg))',
    visitors: 20661,
    signups: 640,
    rate: 3.1,
    series: [620, 680, 670, 640, 760, 710, 700, 740, 730, 790, 780, 830, 910, 1160, 940],
  },
];

const RACE_FRAMES: { date: string; pages: { id: string; label: string; value: number }[] }[] = [
  {
    date: 'Sep 6',
    pages: [
      { id: 'home', label: 'Home', value: 18420 },
      { id: 'templates', label: 'Templates', value: 12140 },
      { id: 'small-teams', label: 'Small teams', value: 10890 },
      { id: 'pricing', label: 'Pricing', value: 9320 },
      { id: 'docs', label: 'Docs', value: 7810 },
    ],
  },
  {
    date: 'Sep 24',
    pages: [
      { id: 'home', label: 'Home', value: 36110 },
      { id: 'templates', label: 'Templates', value: 23840 },
      { id: 'small-teams', label: 'Small teams', value: 21950 },
      { id: 'pricing', label: 'Pricing', value: 18420 },
      { id: 'docs', label: 'Docs', value: 14910 },
    ],
  },
  {
    date: 'Oct 12',
    pages: [
      { id: 'home', label: 'Home', value: 57280 },
      { id: 'small-teams', label: 'Small teams', value: 35640 },
      { id: 'templates', label: 'Templates', value: 35120 },
      { id: 'pricing', label: 'Pricing', value: 28490 },
      { id: 'docs', label: 'Docs', value: 22680 },
    ],
  },
  {
    date: 'Oct 30',
    pages: [
      { id: 'home', label: 'Home', value: 78450 },
      { id: 'small-teams', label: 'Small teams', value: 46820 },
      { id: 'templates', label: 'Templates', value: 45910 },
      { id: 'pricing', label: 'Pricing', value: 38120 },
      { id: 'docs', label: 'Docs', value: 29940 },
    ],
  },
  {
    date: 'Nov 20',
    pages: [
      { id: 'home', label: 'Home', value: 98177 },
      { id: 'small-teams', label: 'Small teams', value: 56338 },
      { id: 'templates', label: 'Templates', value: 55791 },
      { id: 'pricing', label: 'Pricing', value: 46581 },
      { id: 'docs', label: 'Docs', value: 36937 },
    ],
  },
];

function SourceMark({ id }: { id: string }) {
  switch (id) {
    case 'google':
      return <Globe size={13} style={{ color: '#4f8df9' }} />;
    case 'direct':
      return <Link2 size={13} style={{ color: 'var(--fg-muted)' }} />;
    case 'chatgpt':
      return <Sparkles size={13} style={{ color: 'var(--fg-muted)' }} />;
    case 'reddit':
      return <MessageSquare size={13} style={{ color: '#f97316' }} />;
    case 'x':
      return (
        <span style={{ fontSize: '11px', fontWeight: 700, width: '13px', textAlign: 'center', color: 'var(--fg)' }}>
          𝕏
        </span>
      );
    case 'youtube':
      return <Youtube size={13} style={{ color: '#ef4444' }} />;
    default:
      return null;
  }
}

function buildSmoothAreaPath(topPts: [number, number][], botPts: [number, number][]): string {
  if (topPts.length === 0) return '';
  let d = `M ${topPts[0][0].toFixed(1)} ${topPts[0][1].toFixed(1)}`;
  for (let i = 0; i < topPts.length - 1; i++) {
    const [x0, y0] = topPts[i];
    const [x1, y1] = topPts[i + 1];
    const cx = ((x0 + x1) / 2).toFixed(1);
    d += ` C ${cx} ${y0.toFixed(1)}, ${cx} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  const lastBot = botPts[botPts.length - 1];
  d += ` L ${lastBot[0].toFixed(1)} ${lastBot[1].toFixed(1)}`;
  for (let i = botPts.length - 1; i > 0; i--) {
    const [x1, y1] = botPts[i];
    const [x0, y0] = botPts[i - 1];
    const cx = ((x0 + x1) / 2).toFixed(1);
    d += ` C ${cx} ${y1.toFixed(1)}, ${cx} ${y0.toFixed(1)}, ${x0.toFixed(1)} ${y0.toFixed(1)}`;
  }
  return `${d} Z`;
}

export const GrowthAnalyticsDemo: React.FC = () => {
  const [period, setPeriod] = useState<PeriodKey>('30D');
  const [isolatedSource, setIsolatedSource] = useState<string | null>(null);
  const [sortCol, setSortCol] = useState<SortCol>('visitors');
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);
  const [hoveredLayerId, setHoveredLayerId] = useState<string>('google');
  const [activeFunnelIdx, setActiveFunnelIdx] = useState<number | null>(null);
  const [raceIdx, setRaceIdx] = useState<number>(0);
  const [playing, setPlaying] = useState(true);

  const headingRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const periodMeta = PERIOD_META[period];

  const scaledSources = useMemo(() => {
    const s = periodMeta.scale;
    return BASE_SOURCES.map((row) => {
      const ov = periodMeta.sourceOverrides?.[row.id];
      return {
        ...row,
        visitors: ov ? ov.visitors : Math.round(row.visitors * s),
        signups: ov ? ov.signups : Math.round(row.signups * s),
        series: row.series.slice(0, periodMeta.dates.length).map((v) => Math.round(v * s)),
      };
    });
  }, [periodMeta]);

  const sortedSources = useMemo(() => {
    if (!sortDir) return scaledSources;
    return [...scaledSources].sort((a, b) => {
      const mul = sortDir === 'desc' ? -1 : 1;
      if (sortCol === 'source') return mul * a.name.localeCompare(b.name);
      return mul * (a[sortCol] - b[sortCol]);
    });
  }, [scaledSources, sortCol, sortDir]);

  const totals = useMemo(() => {
    return {
      visitors: periodMeta.visitors,
      signups: periodMeta.signups,
      paid: periodMeta.paid,
      mrr: periodMeta.mrr,
      rate: ((periodMeta.signups / periodMeta.visitors) * 100).toFixed(1),
    };
  }, [periodMeta]);

  const funnelStages = useMemo(() => {
    const [signedUp, verified, activated, paid] = periodMeta.funnelValues;
    return [
      { label: 'Signed up', value: signedUp, drop: null },
      { label: 'Verified', value: verified, drop: periodMeta.drops[0] },
      { label: 'Activated', value: activated, drop: periodMeta.drops[1] },
      { label: 'Paid', value: paid, drop: periodMeta.drops[2] },
    ];
  }, [periodMeta]);

  // Stream graph geometry (720 x 210)
  const streamPaths = useMemo(() => {
    const W = 720;
    const H = 200;
    const N = periodMeta.dates.length;
    const colTotals = Array.from({ length: N }, (_, i) =>
      scaledSources.reduce((acc, r) => acc + r.series[i], 0)
    );
    const maxCol = Math.max(...colTotals, 1);

    // Centered stream baseline
    const layers = scaledSources.map((row) => ({
      id: row.id,
      color: row.color,
      topPts: [] as [number, number][],
      botPts: [] as [number, number][],
    }));

    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * W;
      const totalH = (colTotals[i] / maxCol) * (H * 0.82);
      let cursor = (H - totalH) / 2;
      scaledSources.forEach((row, idx) => {
        const segH = (row.series[i] / maxCol) * (H * 0.82);
        layers[idx].topPts.push([x, cursor]);
        layers[idx].botPts.push([x, cursor + segH]);
        cursor += segH;
      });
    }

    return layers.map((l) => ({
      id: l.id,
      color: l.color,
      topPts: l.topPts,
      botPts: l.botPts,
      d: buildSmoothAreaPath(l.topPts, l.botPts),
    }));
  }, [scaledSources, periodMeta.dates.length]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setRaceIdx((prev) => {
        if (prev >= RACE_FRAMES.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 900);
    return () => window.clearInterval(id);
  }, [playing]);

  const handlePeriodKeyDown = (e: React.KeyboardEvent) => {
    const keys: PeriodKey[] = ['30D', '60D', '90D'];
    const idx = keys.indexOf(period);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPeriod(keys[(idx + 1) % keys.length]);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPeriod(keys[(idx - 1 + keys.length) % keys.length]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPeriod('30D');
    } else if (e.key === 'End') {
      e.preventDefault();
      setPeriod('90D');
    }
  };

  const handleSort = (col: SortCol) => {
    if (sortCol !== col) {
      setSortCol(col);
      setSortDir('desc');
      return;
    }
    setSortDir((d) => (d === 'desc' ? 'asc' : d === 'asc' ? null : 'desc'));
  };

  const raceFrame = RACE_FRAMES[raceIdx];
  const maxRaceVal = Math.max(...raceFrame.pages.map((p) => p.value), 1);

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Top header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 650, letterSpacing: '-0.025em', color: 'var(--fg)' }}>
            Growth
          </h3>
          <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)', marginTop: '2px' }}>
            Stacks CRM · stackscrm.com · {periodMeta.range}
          </div>
        </div>

        <div
          className="felt-seg"
          role="group"
          aria-label="Reporting period"
          onKeyDown={handlePeriodKeyDown}
        >
          {(['30D', '60D', '90D'] as PeriodKey[]).map((p) => (
            <button
              key={p}
              type="button"
              className="felt-seg-btn"
              aria-pressed={period === p}
              onClick={() => setPeriod(p)}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Metric strip */}
      <div className="felt-card growth-metric-grid">
        {[
          { value: totals.visitors.toLocaleString(), label: 'Visitors', delta: periodMeta.deltas[0] },
          { value: totals.signups.toLocaleString(), label: 'Signups', delta: periodMeta.deltas[1] },
          { value: totals.paid.toLocaleString(), label: 'New paid accounts', delta: periodMeta.deltas[2] },
          { value: `$${totals.mrr.toLocaleString()}`, label: 'New MRR', delta: periodMeta.deltas[3] },
        ].map((m, idx) => (
          <div
            key={m.label}
            style={{
              padding: '24px',
              borderLeft: idx > 0 ? '1px solid var(--row-divider)' : 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div
              style={{
                fontSize: 'clamp(22px, 2.5vw, 30px)',
                fontWeight: 550,
                letterSpacing: '-0.03em',
                fontVariantNumeric: 'tabular-nums',
                color: 'var(--fg)',
              }}
            >
              {m.value}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)' }}>{m.label}</div>
            <div style={{ fontSize: '12px', color: 'var(--status-paid)', marginTop: '6px' }}>
              ↗ {m.delta}
            </div>
          </div>
        ))}
      </div>

      {/* Traffic by source: Stream graph + Sortable table */}
      <div className="felt-card growth-traffic-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div>
              <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--fg)' }}>Traffic by source</div>
              <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>{periodMeta.subtitle}</div>
            </div>
            {isolatedSource && (
              <button
                type="button"
                className="felt-btn felt-btn--secondary felt-btn--sm"
                onClick={() => setIsolatedSource(null)}
              >
                Show all
              </button>
            )}
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Traffic by source stream graph. Use Left and Right arrow keys to inspect dates, Escape to show all sources."
            onKeyDown={(e) => {
              const max = periodMeta.dates.length - 1;
              if (e.key === 'Escape' && isolatedSource) {
                e.preventDefault();
                setIsolatedSource(null);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setScrubIdx((i) => (i === null ? 0 : Math.min(max, i + 1)));
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setScrubIdx((i) => (i === null ? max : Math.max(0, i - 1)));
              } else if (e.key === 'Home') {
                e.preventDefault();
                setScrubIdx(0);
              } else if (e.key === 'End') {
                e.preventDefault();
                setScrubIdx(max);
              }
            }}
            onMouseLeave={() => setScrubIdx(null)}
            style={{ position: 'relative', outline: 'none' }}
          >
            <svg
              viewBox="0 0 720 200"
              style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                const idx = Math.round(relX * (periodMeta.dates.length - 1));
                setScrubIdx(idx);
                const relY = ((e.clientY - rect.top) / rect.height) * 200;
                const hit = streamPaths.find((l) => relY >= l.topPts[idx][1] && relY <= l.botPts[idx][1]);
                if (hit) setHoveredLayerId(hit.id);
              }}
            >
              {streamPaths.map((layer) => {
                const dimmed = isolatedSource !== null && isolatedSource !== layer.id;
                return (
                  <path
                    key={layer.id}
                    d={layer.d}
                    fill={layer.color}
                    fillOpacity={dimmed ? 0.16 : 1}
                    stroke="var(--card-bg)"
                    strokeWidth={1.1}
                    style={{ transition: 'fill-opacity 180ms var(--ease-out)' }}
                  />
                );
              })}

              {scrubIdx !== null && (() => {
                const activeId = isolatedSource ?? hoveredLayerId;
                const activeLayer = streamPaths.find((l) => l.id === activeId) ?? streamPaths[0];
                const pt = activeLayer?.botPts[scrubIdx];
                const x = (scrubIdx / (periodMeta.dates.length - 1)) * 720;
                return (
                  <g pointerEvents="none">
                    <line
                      x1={x}
                      x2={x}
                      y1={0}
                      y2={200}
                      stroke="var(--fg)"
                      strokeOpacity={0.28}
                      strokeWidth={1}
                    />
                    {pt && (
                      <circle
                        cx={pt[0]}
                        cy={pt[1]}
                        r={4}
                        fill="var(--card-bg)"
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    )}
                  </g>
                );
              })()}
            </svg>

            {scrubIdx !== null && (() => {
              const activeId = isolatedSource ?? hoveredLayerId;
              const activeSource = scaledSources.find((s) => s.id === activeId) ?? scaledSources[0];
              const val = activeSource.series[scrubIdx] ?? 0;
              const colTotal = scaledSources.reduce((acc, s) => acc + (s.series[scrubIdx] ?? 0), 0);
              const pctOfTotal = colTotal > 0 ? Math.round((val / colTotal) * 100) : 0;
              const xPct = (scrubIdx / (periodMeta.dates.length - 1)) * 100;
              const flipLeft = xPct > 62;
              return (
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    position: 'absolute',
                    top: '8px',
                    left: flipLeft ? `calc(${xPct}% - 168px)` : `calc(${xPct}% + 14px)`,
                    minWidth: '154px',
                    padding: '12px 14px',
                    borderRadius: '14px',
                    background: '#f5f5f7',
                    color: '#111113',
                    boxShadow: '0 10px 28px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(0, 0, 0, 0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    pointerEvents: 'none',
                    zIndex: 10,
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#5c5c66', fontWeight: 500 }}>
                    {periodMeta.dates[scrubIdx]}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', fontWeight: 500, color: '#111113' }}>
                    <span
                      style={{
                        width: '7px',
                        height: '7px',
                        borderRadius: '999px',
                        background: activeSource.id === 'google' ? '#3b82f6' : activeSource.color,
                        flexShrink: 0,
                      }}
                    />
                    <span>{activeSource.name}</span>
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 600, letterSpacing: '-0.025em', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15, marginTop: '2px' }}>
                    {val.toLocaleString()}
                  </div>
                  <div style={{ fontSize: '12px', color: '#5c5c66', fontVariantNumeric: 'tabular-nums' }}>
                    {pctOfTotal}% of {colTotal.toLocaleString()}
                  </div>
                </div>
              );
            })()}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: '6px',
                fontSize: '11px',
                color: 'var(--fg-faint)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {periodMeta.dates.filter((_, i) => i % 2 === 0 || i === periodMeta.dates.length - 1).map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Sortable sources table */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 64px 56px 46px',
              alignItems: 'center',
              padding: '4px 6px 8px',
              borderBottom: '1px solid var(--row-divider)',
              color: 'var(--fg-muted)',
              fontSize: '11.5px',
            }}
          >
            {(
              [
                { key: 'source', label: 'Source', align: 'left' },
                { key: 'visitors', label: 'Visitors', align: 'right' },
                { key: 'signups', label: 'Signups', align: 'right' },
                { key: 'rate', label: 'Rate', align: 'right' },
              ] as const
            ).map((col, colIdx) => {
              const active = sortCol === col.key && sortDir !== null;
              return (
                <button
                  key={col.key}
                  ref={(el) => {
                    headingRefs.current[colIdx] = el;
                  }}
                  type="button"
                  onClick={() => handleSort(col.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      headingRefs.current[(colIdx + 1) % 4]?.focus();
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      headingRefs.current[(colIdx + 3) % 4]?.focus();
                    }
                  }}
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: active ? 'var(--fg)' : 'var(--fg-muted)',
                    fontWeight: active ? 600 : 500,
                    fontSize: '11.5px',
                    padding: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: col.align === 'right' ? 'flex-end' : 'flex-start',
                    gap: '3px',
                    cursor: 'pointer',
                  }}
                >
                  <span>{col.label}</span>
                  {active ? (
                    sortDir === 'desc' ? <ArrowDown size={11} /> : <ArrowUp size={11} />
                  ) : (
                    <ArrowUpDown size={10} style={{ opacity: 0.4 }} />
                  )}
                </button>
              );
            })}
          </div>

          {sortedSources.map((row) => {
            const isSelected = isolatedSource === row.id;
            const dimmed = isolatedSource !== null && !isSelected;
            return (
              <button
                key={row.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setIsolatedSource((cur) => (cur === row.id ? null : row.id))}
                style={{
                  border: 0,
                  background: isSelected ? 'var(--soft-bg)' : 'transparent',
                  borderRadius: '8px',
                  padding: '6px 6px',
                  display: 'grid',
                  gridTemplateColumns: '1fr 64px 56px 46px',
                  alignItems: 'center',
                  cursor: 'pointer',
                  opacity: dimmed ? 0.45 : 1,
                  transition: 'opacity 150ms var(--ease-out), background-color 150ms var(--ease-out)',
                  fontVariantNumeric: 'tabular-nums',
                  textAlign: 'right',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textAlign: 'left', color: 'var(--fg)', fontWeight: 500 }}>
                  <span style={{ width: '3px', height: '14px', borderRadius: '999px', background: row.color }} />
                  <SourceMark id={row.id} />
                  <span>{row.name}</span>
                </span>
                <span style={{ color: 'var(--fg)' }}>{row.visitors.toLocaleString()}</span>
                <span style={{ color: 'var(--fg-muted)' }}>{row.signups.toLocaleString()}</span>
                <span style={{ color: 'var(--fg-muted)' }}>{row.rate.toFixed(1)}%</span>
              </button>
            );
          })}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 64px 56px 46px',
              alignItems: 'center',
              padding: '8px 6px 2px',
              borderTop: '1px solid var(--row-divider)',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              textAlign: 'right',
              color: 'var(--fg)',
            }}
          >
            <span style={{ textAlign: 'left' }}>All sources</span>
            <span>{totals.visitors.toLocaleString()}</span>
            <span>{totals.signups.toLocaleString()}</span>
            <span style={{ color: 'var(--fg-muted)' }}>{totals.rate}%</span>
          </div>
        </div>
      </div>

      {/* Bottom row: Signup funnel + Top landing pages race */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '14px',
        }}
      >
        {/* Signup funnel */}
        <div className="felt-card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--fg)' }}>Signup funnel</div>
              <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>{periodMeta.label}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '20px', fontWeight: 600, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: 'var(--fg)' }}>
                {periodMeta.funnelRate}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--fg-muted)' }}>signup to paid</div>
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: '12px',
              alignItems: 'end',
              height: '180px',
              paddingTop: '18px',
              borderBottom: '1px solid var(--row-divider)',
            }}
          >
            {/* Translucent SVG flow ribbons connecting stages */}
            <svg
              viewBox="0 0 400 160"
              preserveAspectRatio="none"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: '18px 0 0 0',
                width: '100%',
                height: 'calc(100% - 18px)',
                pointerEvents: 'none',
              }}
            >
              <defs>
                <linearGradient id="felt-funnel-flow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4c8dff" stopOpacity="0.14" />
                  <stop offset="100%" stopColor="#4c8dff" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              {funnelStages.slice(0, -1).map((st, i) => {
                const next = funnelStages[i + 1];
                const h1 = Math.max(12, Math.round((st.value / funnelStages[0].value) * 100)) * 1.48;
                const h2 = Math.max(12, Math.round((next.value / funnelStages[0].value) * 100)) * 1.48;
                const x1 = i * 100 + 78;
                const x2 = (i + 1) * 100 + 22;
                const cx = (x1 + x2) / 2;
                const y1 = 160 - h1;
                const y2 = 160 - h2;
                return (
                  <path
                    key={st.label}
                    d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2} L ${x2} 160 L ${x1} 160 Z`}
                    fill="url(#felt-funnel-flow)"
                  />
                );
              })}
            </svg>
            {funnelStages.map((st, idx) => {
              const hPct = Math.max(12, Math.round((st.value / funnelStages[0].value) * 100));
              const active = activeFunnelIdx === idx;
              return (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => setActiveFunnelIdx(active ? null : idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      setActiveFunnelIdx((idx + 1) % funnelStages.length);
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      setActiveFunnelIdx((idx + funnelStages.length - 1) % funnelStages.length);
                    }
                  }}
                  style={{
                    border: 0,
                    background: 'transparent',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '0 0 8px',
                    cursor: 'pointer',
                    position: 'relative',
                  }}
                >
                  {st.drop && (
                    <span
                      style={{
                        position: 'absolute',
                        left: '-22px',
                        top: '48%',
                        fontSize: '10.5px',
                        fontWeight: 550,
                        padding: '2px 6px',
                        borderRadius: '999px',
                        background: 'var(--inset-bg)',
                        border: '1px solid var(--stage-border)',
                        color: 'var(--fg-muted)',
                      }}
                    >
                      {st.drop}
                    </span>
                  )}
                  <span style={{ fontSize: '12px', fontWeight: 550, fontVariantNumeric: 'tabular-nums', color: 'var(--fg)' }}>
                    {st.value.toLocaleString()}
                  </span>
                  <div
                    style={{
                      width: '62%',
                      height: `${hPct}%`,
                      borderRadius: '4px 4px 0 0',
                      background: active ? '#4c8dff' : 'color-mix(in srgb, #216ef4 42%, var(--card-bg))',
                      transition: 'height 260ms var(--ease-out), background-color 150ms var(--ease-out)',
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', textAlign: 'center', fontSize: '12px', color: 'var(--fg-muted)' }}>
            {funnelStages.map((st) => (
              <span key={st.label}>{st.label}</span>
            ))}
          </div>
        </div>

        {/* Top landing pages bar race */}
        <div className="felt-card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--fg)' }}>Top landing pages</div>
              <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>First page of each visit, running total</div>
            </div>
            <div style={{ fontSize: '20px', fontWeight: 600, letterSpacing: '-0.02em', color: 'var(--fg)' }}>
              {raceFrame.date}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '11px' }}>
            {raceFrame.pages.map((page, idx) => {
              const pct = Math.max(12, Math.round((page.value / maxRaceVal) * 100));
              return (
                <div
                  key={page.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '92px minmax(0, 1fr)',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '12.5px',
                  }}
                >
                  <span style={{ color: 'var(--fg-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {page.label}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div
                      style={{
                        height: '20px',
                        width: `${pct * 0.82}%`,
                        borderRadius: '999px',
                        background: idx === 0 ? '#4f8df9' : 'var(--soft-bg)',
                        border: idx === 0 ? 'none' : '1px solid var(--stage-border)',
                        transition: 'width 320ms var(--ease-out), background-color 200ms var(--ease-out)',
                      }}
                    />
                    <span style={{ fontSize: '12px', fontVariantNumeric: 'tabular-nums', color: 'var(--fg-muted)' }}>
                      {page.value.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', paddingTop: '4px' }}>
            <button
              type="button"
              className="felt-btn felt-btn--primary"
              aria-label={playing ? 'Pause landing pages race' : 'Play landing pages race'}
              onClick={() => {
                if (raceIdx >= RACE_FRAMES.length - 1 && !playing) {
                  setRaceIdx(0);
                }
                setPlaying((p) => !p);
              }}
              style={{ width: '34px', height: '34px', padding: 0 }}
            >
              {playing ? (
                <Pause size={14} />
              ) : raceIdx >= RACE_FRAMES.length - 1 ? (
                <RotateCcw size={14} />
              ) : (
                <Play size={14} />
              )}
            </button>

            <span style={{ fontSize: '11.5px', color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>
              {RACE_FRAMES[0].date}
            </span>
            <input
              type="range"
              min={0}
              max={RACE_FRAMES.length - 1}
              value={raceIdx}
              aria-label="Landing pages race period"
              onChange={(e) => {
                setPlaying(false);
                setRaceIdx(Number(e.target.value));
              }}
              style={{ flex: 1, accentColor: '#4f8df9', cursor: 'pointer' }}
            />
            <span style={{ fontSize: '11.5px', color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>
              {RACE_FRAMES[RACE_FRAMES.length - 1].date}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
