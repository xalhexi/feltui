import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, Database, MessageSquare, Sparkles, Webhook } from 'lucide-react';

export interface CacheSource {
  id: string;
  name: string;
  logo?: React.ReactNode;
  rate: number;
  hitRate: number;
}

export interface CacheModel {
  id?: string;
  name: string;
  share: number;
  errorRate?: number;
}

export interface CacheRange {
  id: string;
  label: string;
  long?: string;
}

export interface CacheFlowProps {
  sources: CacheSource[];
  models: CacheModel[];
  title?: string;
  subtitle?: string;
  agent?: string;
  previousHitRate?: number;
  ranges?: CacheRange[];
  range?: string;
  onRangeChange?: (id: string) => void;
  className?: string;
}

const DEFAULT_RANGES: CacheRange[] = [
  { id: '24h', label: '24h', long: 'last 24 hours' },
  { id: '7d', label: '7d', long: 'last 7 days' },
  { id: '30d', label: '30d', long: 'last 30 days' },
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

const PixelMark: React.FC<{ seed: string }> = ({ seed }) => {
  const cells = useMemo(() => {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const out: boolean[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 2; c++) {
        out.push(((h >> (r * 2 + c)) & 1) === 1);
      }
    }
    return out;
  }, [seed]);

  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="felt-cf-pixel">
      {cells.map((on, i) => {
        if (!on) return null;
        const r = Math.floor(i / 2);
        const c = i % 2;
        return (
          <React.Fragment key={i}>
            <rect x={c * 4} y={r * 4} width="3.2" height="3.2" rx="0.6" />
            <rect x={(3 - c) * 4} y={r * 4} width="3.2" height="3.2" rx="0.6" />
          </React.Fragment>
        );
      })}
    </svg>
  );
};

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const RollingNumber: React.FC<{
  value: string;
  srText: string;
  className?: string;
  reduced?: boolean;
}> = ({ value, srText, className = '', reduced = false }) => {
  const chars = value.split('');
  return (
    <span className={`felt-cf-roll-wrap ${className}`.trim()}>
      <span className="felt-cf-sr">{srText}</span>
      <span aria-hidden="true" className="felt-cf-roll-chars">
        {chars.map((ch, idx) => {
          const digit = Number(ch);
          if (ch >= '0' && ch <= '9' && !Number.isNaN(digit)) {
            return (
              <span key={idx} className="felt-cf-digit-col">
                <span
                  className="felt-cf-digit-strip"
                  style={{
                    transform: `translateY(${-digit * 10}%)`,
                    transition: reduced ? 'none' : 'transform 260ms var(--ease-out)',
                  }}
                >
                  {DIGITS.map((d) => (
                    <span key={d} className="felt-cf-digit-cell">
                      {d}
                    </span>
                  ))}
                </span>
              </span>
            );
          }
          return (
            <span key={idx} className="felt-cf-punct">
              {ch}
            </span>
          );
        })}
      </span>
    </span>
  );
};

interface NormalizedSource extends CacheSource {
  isGrouped?: boolean;
}

interface NormalizedModel extends CacheModel {
  id: string;
  errorRate: number;
  isGrouped?: boolean;
}

interface FlowPath {
  id: string;
  label: string;
  rate: number;
  kind: 'hit' | 'miss' | 'model-ok' | 'model-err';
  sourceId?: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  color: string;
  packetColor: string;
  speed: number;
  density: number;
}

function cubicPoint(
  t: number,
  x0: number,
  y0: number,
  cx0: number,
  cy0: number,
  cx1: number,
  cy1: number,
  x1: number,
  y1: number
) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const a = mt2 * mt;
  const b = 3 * mt2 * t;
  const c = 3 * mt * t2;
  const d = t2 * t;
  return {
    x: a * x0 + b * cx0 + c * cx1 + d * x1,
    y: a * y0 + b * cy0 + c * cy1 + d * y1,
  };
}

function distToSegmentSq(px: number, py: number, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return (px - x1) ** 2 + (py - y1) ** 2;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const nx = x1 + t * dx;
  const ny = y1 + t * dy;
  return (px - nx) ** 2 + (py - ny) ** 2;
}

export const CacheFlow: React.FC<CacheFlowProps> = ({
  sources,
  models,
  title = 'Semantic cache',
  subtitle,
  agent = 'support-assistant',
  previousHitRate,
  ranges = DEFAULT_RANGES,
  range: controlledRange,
  onRangeChange,
  className = '',
}) => {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const radioId = useId();

  const [uncontrolledRange, setUncontrolledRange] = useState<string>(ranges[1]?.id ?? ranges[0]?.id ?? '7d');
  const activeRangeId = controlledRange ?? uncontrolledRange;
  const activeRange = ranges.find((r) => r.id === activeRangeId) ?? ranges[0];

  const [followedSourceId, setFollowedSourceId] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 560, h: 224 });
  const [hoveredPath, setHoveredPath] = useState<{
    label: string;
    rate: number;
    kind: FlowPath['kind'];
    x: number;
    y: number;
  } | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(
    () => (typeof document === 'undefined' ? true : !document.hidden)
  );
  const [themeTick, setThemeTick] = useState(0);

  // Group past 6 sources into "N others"
  const normSources = useMemo<NormalizedSource[]>(() => {
    const clean = sources.filter((s) => s.rate > 0);
    if (clean.length <= 6) return clean;
    const sorted = [...clean].sort((a, b) => b.rate - a.rate);
    const top = sorted.slice(0, 5);
    const rest = sorted.slice(5);
    const restRate = rest.reduce((acc, s) => acc + s.rate, 0);
    const restHits = rest.reduce((acc, s) => acc + s.rate * s.hitRate, 0);
    return [
      ...top,
      {
        id: '__others_sources__',
        name: `${rest.length} others`,
        rate: restRate,
        hitRate: restRate > 0 ? restHits / restRate : 0,
        isGrouped: true,
      },
    ];
  }, [sources]);

  // Group past 4 models into "N others" and normalize shares to sum to 1
  const normModels = useMemo<NormalizedModel[]>(() => {
    const clean = models.filter((m) => m.share > 0);
    if (clean.length === 0) return [];
    let grouped: NormalizedModel[];
    if (clean.length <= 4) {
      grouped = clean.map((m, i) => ({
        ...m,
        id: m.id ?? `model-${i}`,
        errorRate: Math.max(0, Math.min(1, m.errorRate ?? 0)),
      }));
    } else {
      const sorted = [...clean].sort((a, b) => b.share - a.share);
      const top = sorted.slice(0, 3).map((m, i) => ({
        ...m,
        id: m.id ?? `model-${i}`,
        errorRate: Math.max(0, Math.min(1, m.errorRate ?? 0)),
      }));
      const rest = sorted.slice(3);
      const restShare = rest.reduce((acc, m) => acc + m.share, 0);
      const restErr = rest.reduce((acc, m) => acc + m.share * (m.errorRate ?? 0), 0);
      grouped = [
        ...top,
        {
          id: '__others_models__',
          name: `${rest.length} others`,
          share: restShare,
          errorRate: restShare > 0 ? restErr / restShare : 0,
          isGrouped: true,
        },
      ];
    }
    const totalShare = grouped.reduce((acc, m) => acc + m.share, 0) || 1;
    return grouped.map((m) => ({ ...m, share: m.share / totalShare }));
  }, [models]);

  // Effective metrics (either all sources or followed source)
  const scopedSources = useMemo(() => {
    if (!followedSourceId) return normSources;
    const found = normSources.find((s) => s.id === followedSourceId);
    return found ? [found] : normSources;
  }, [normSources, followedSourceId]);

  const metrics = useMemo(() => {
    const totalRate = scopedSources.reduce((acc, s) => acc + s.rate, 0);
    const totalHits = scopedSources.reduce((acc, s) => acc + s.rate * s.hitRate, 0);
    const toModelRate = Math.max(0, totalRate - totalHits);
    const hitRate = totalRate > 0 ? totalHits / totalRate : 0;
    const weightedErrorRate = normModels.reduce((acc, m) => acc + m.share * m.errorRate, 0);
    const errorRatePct = totalRate > 0 ? (toModelRate * weightedErrorRate) / totalRate : 0;
    return {
      totalRate,
      totalHits,
      toModelRate,
      hitRate,
      errorRatePct,
      weightedErrorRate,
    };
  }, [scopedSources, normModels]);

  const deltaPts = useMemo(() => {
    if (previousHitRate === undefined) return null;
    const diff = (metrics.hitRate - previousHitRate) * 100;
    return Number(diff.toFixed(1));
  }, [metrics.hitRate, previousHitRate]);

  // Observe stage size
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0) {
        setStageSize({ w: Math.round(rect.width), h: 224 });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Pause animation when off-screen or tab hidden
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => setIsVisible(entries[0]?.isIntersecting ?? true),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabActive(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Re-read CSS tokens when dark/light class or data-theme changes
  useEffect(() => {
    if (typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => setThemeTick((t) => t + 1));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => obs.disconnect();
  }, []);

  // Layout geometry for columns
  const layout = useMemo(() => {
    const w = stageSize.w;
    const h = stageSize.h;
    const isNarrowStage = w < 460;
    const xCols = [
      isNarrowStage ? 44 : 96,
      Math.round(w * 0.37),
      Math.round(w * 0.66),
      w - (isNarrowStage ? 78 : 96),
    ];

    const distributeY = (count: number, topPad = 28, botPad = 28) => {
      if (count <= 1) return [h / 2];
      const span = h - topPad - botPad;
      return Array.from({ length: count }, (_, i) => topPad + (span * i) / (count - 1));
    };

    const sourceYs = distributeY(normSources.length, 30, 30);
    const cacheHitY = Math.round(h * 0.3);
    const cacheMissY = Math.round(h * 0.68);
    const modelYs = distributeY(normModels.length, 46, 36);
    const answeredY = Math.round(h * 0.34);
    const errorsY = Math.round(h * 0.78);

    return { w, h, xCols, sourceYs, cacheHitY, cacheMissY, modelYs, answeredY, errorsY };
  }, [stageSize, normSources.length, normModels.length]);

  // Build flow paths
  const paths = useMemo<FlowPath[]>(() => {
    const rootStyle =
      typeof window !== 'undefined' && rootRef.current
        ? getComputedStyle(rootRef.current)
        : null;
    const fgMuted = rootStyle?.getPropertyValue('--fg-muted').trim() || '#71717a';
    const accentBlue = rootStyle?.getPropertyValue('--accent-blue').trim() || '#2563eb';
    const statusPaid = rootStyle?.getPropertyValue('--status-paid').trim() || '#16a34a';
    const statusOverdue = rootStyle?.getPropertyValue('--status-overdue').trim() || '#dc2626';

    const totalAllRate = normSources.reduce((acc, s) => acc + s.rate, 0) || 1;
    const totalMissAll = normSources.reduce((acc, s) => acc + s.rate * (1 - s.hitRate), 0);
    const totalHitAll = normSources.reduce((acc, s) => acc + s.rate * s.hitRate, 0);

    const out: FlowPath[] = [];
    const { xCols, sourceYs, cacheHitY, cacheMissY, modelYs, answeredY, errorsY } = layout;

    const bandWidth = (rate: number) => Math.max(4, Math.min(20, 4 + (rate / totalAllRate) * 20));

    // 1. Sources -> Cache hit & Miss
    normSources.forEach((src, i) => {
      const y0 = sourceYs[i];
      const hitR = src.rate * src.hitRate;
      const missR = src.rate * (1 - src.hitRate);
      if (hitR > 0) {
        out.push({
          id: `src-hit-${src.id}`,
          label: `${src.name} → Cache hit`,
          rate: hitR,
          kind: 'hit',
          sourceId: src.id,
          x0: xCols[0],
          y0,
          x1: xCols[1],
          y1: cacheHitY,
          width: bandWidth(hitR),
          color: fgMuted,
          packetColor: statusPaid,
          speed: 0.22 + (hitR / totalAllRate) * 0.14,
          density: Math.max(1, Math.round((hitR / totalAllRate) * 6)),
        });
      }
      if (missR > 0) {
        out.push({
          id: `src-miss-${src.id}`,
          label: `${src.name} → Miss`,
          rate: missR,
          kind: 'miss',
          sourceId: src.id,
          x0: xCols[0],
          y0,
          x1: xCols[1],
          y1: cacheMissY,
          width: bandWidth(missR),
          color: fgMuted,
          packetColor: accentBlue,
          speed: 0.2 + (missR / totalAllRate) * 0.14,
          density: Math.max(1, Math.round((missR / totalAllRate) * 5)),
        });
      }
    });

    // 2. Cache hit -> Answered
    if (totalHitAll > 0) {
      out.push({
        id: 'hit-answered',
        label: 'Cache hit → Answered',
        rate: totalHitAll,
        kind: 'hit',
        x0: xCols[1],
        y0: cacheHitY,
        x1: xCols[3],
        y1: answeredY,
        width: bandWidth(totalHitAll),
        color: fgMuted,
        packetColor: statusPaid,
        speed: 0.26,
        density: Math.max(2, Math.round((totalHitAll / totalAllRate) * 7)),
      });
    }

    // 3. Miss -> Models -> Answered / Errors
    normModels.forEach((m, i) => {
      const mY = modelYs[i];
      const mRate = totalMissAll * m.share;
      if (mRate <= 0) return;

      out.push({
        id: `miss-model-${m.id}`,
        label: `Miss → ${m.name}`,
        rate: mRate,
        kind: 'miss',
        x0: xCols[1],
        y0: cacheMissY,
        x1: xCols[2],
        y1: mY,
        width: bandWidth(mRate),
        color: fgMuted,
        packetColor: accentBlue,
        speed: 0.21,
        density: Math.max(1, Math.round((mRate / totalAllRate) * 6)),
      });

      const errR = mRate * m.errorRate;
      const okR = mRate - errR;
      if (okR > 0) {
        out.push({
          id: `model-ok-${m.id}`,
          label: `${m.name} → Answered`,
          rate: okR,
          kind: 'model-ok',
          x0: xCols[2],
          y0: mY,
          x1: xCols[3],
          y1: answeredY,
          width: bandWidth(okR),
          color: fgMuted,
          packetColor: statusPaid,
          speed: 0.24,
          density: Math.max(1, Math.round((okR / totalAllRate) * 6)),
        });
      }
      if (errR > 0.01) {
        out.push({
          id: `model-err-${m.id}`,
          label: `${m.name} → Errors`,
          rate: errR,
          kind: 'model-err',
          x0: xCols[2],
          y0: mY,
          x1: xCols[3],
          y1: errorsY,
          width: Math.max(4, bandWidth(errR)),
          color: statusOverdue,
          packetColor: statusOverdue,
          speed: 0.19,
          density: Math.max(1, Math.round((errR / totalAllRate) * 4)),
        });
      }
    });

    return out;
  }, [layout, normSources, normModels, themeTick]);

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  // Draw quiet block bands + gliding packets on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = layout.w * dpr;
    canvas.height = layout.h * dpr;

    let rafId = 0;
    lastFrameRef.current = performance.now();

    const drawFrame = (now: number) => {
      if (!reduced && isVisible && isTabActive && lastFrameRef.current !== null) {
        elapsedRef.current += (now - lastFrameRef.current) / 1000;
      }
      lastFrameRef.current = now;
      const elapsedSec = elapsedRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, layout.w, layout.h);

      for (const path of paths) {
        const isDimmed =
          followedSourceId !== null &&
          path.sourceId !== undefined &&
          path.sourceId !== followedSourceId;
        const baseAlpha = isDimmed ? 0.1 : 0.22;
        const packetAlpha = isDimmed ? 0.16 : 0.92;

        const dx = path.x1 - path.x0;
        const cx0 = path.x0 + dx * 0.48;
        const cy0 = path.y0;
        const cx1 = path.x1 - dx * 0.48;
        const cy1 = path.y1;

        const rows = Math.max(1, Math.round(path.width / 4.5));
        const steps = Math.max(14, Math.round(Math.hypot(dx, path.y1 - path.y0) / 7));
        const blockSize = 3;

        // Quiet blocks along the band
        ctx.fillStyle = path.color;
        ctx.globalAlpha = baseAlpha;
        for (let s = 1; s < steps; s++) {
          const t = s / steps;
          const pt = cubicPoint(t, path.x0, path.y0, cx0, cy0, cx1, cy1, path.x1, path.y1);
          for (let r = 0; r < rows; r++) {
            const offset = (r - (rows - 1) / 2) * 4.2;
            ctx.fillRect(
              Math.round(pt.x - blockSize / 2),
              Math.round(pt.y + offset - blockSize / 2),
              blockSize,
              blockSize
            );
          }
        }

        // Gliding packets of brighter blocks
        ctx.fillStyle = path.packetColor;
        const packetCount = path.density;
        for (let p = 0; p < packetCount; p++) {
          const baseT = ((elapsedSec * path.speed + p / packetCount) % 1 + 1) % 1;
          for (let trail = 0; trail < 3; trail++) {
            const t = baseT - trail * 0.018;
            if (t <= 0.02 || t >= 0.98) continue;
            const pt = cubicPoint(t, path.x0, path.y0, cx0, cy0, cx1, cy1, path.x1, path.y1);
            ctx.globalAlpha = packetAlpha * (1 - trail * 0.28);
            for (let r = 0; r < rows; r++) {
              if ((r + p) % 2 === 1 && rows > 2) continue;
              const offset = (r - (rows - 1) / 2) * 4.2;
              ctx.fillRect(
                Math.round(pt.x - blockSize / 2),
                Math.round(pt.y + offset - blockSize / 2),
                blockSize,
                blockSize
              );
            }
          }
        }
      }

      ctx.restore();
      if (!reduced && isVisible && isTabActive) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(performance.now());
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [layout, paths, followedSourceId, reduced, isVisible, isTabActive]);

  // Pointer hit-testing for path hover card
  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    let best: { path: FlowPath; distSq: number } | null = null;
    for (const path of paths) {
      const dx = path.x1 - path.x0;
      const cx0 = path.x0 + dx * 0.48;
      const cx1 = path.x1 - dx * 0.48;
      let prev = { x: path.x0, y: path.y0 };
      for (let s = 1; s <= 12; s++) {
        const pt = cubicPoint(s / 12, path.x0, path.y0, cx0, path.y0, cx1, path.y1, path.x1, path.y1);
        const dSq = distToSegmentSq(px, py, prev.x, prev.y, pt.x, pt.y);
        const hitRadius = Math.max(10, path.width * 0.75);
        if (dSq <= hitRadius * hitRadius && (!best || dSq < best.distSq)) {
          best = { path, distSq: dSq };
        }
        prev = pt;
      }
    }

    if (best) {
      setHoveredPath({
        label: best.path.label,
        rate: best.path.rate,
        kind: best.path.kind,
        x: Math.max(70, Math.min(layout.w - 70, px)),
        y: Math.max(24, py - 14),
      });
    } else {
      setHoveredPath(null);
    }
  };

  const selectRange = (id: string) => {
    if (controlledRange === undefined) setUncontrolledRange(id);
    onRangeChange?.(id);
  };

  const handleRadioKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const dir = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + dir + ranges.length) % ranges.length;
    selectRange(ranges[nextIdx].id);
  };

  const hitPctStr = `${(metrics.hitRate * 100).toFixed(1)}%`;
  const reqRateStr = `${Math.round(metrics.totalRate)} /s`;
  const modelRateStr = `${Math.round(metrics.toModelRate)} /s`;
  const errPctStr = `${(metrics.errorRatePct * 100).toFixed(2)}%`;

  const diagramAriaLabel = useMemo(() => {
    const srcSummary = normSources.map((s) => `${s.name}: ${Math.round(s.rate)}/s`).join(', ');
    return `Semantic cache flow: ${hitPctStr} answered from cache. Sources: ${srcSummary}. ${Math.round(metrics.toModelRate)} requests per second routed to models; ${errPctStr} errors.`;
  }, [normSources, hitPctStr, metrics.toModelRate, errPctStr]);

  return (
    <section ref={rootRef} className={`felt-cf-root ${className}`.trim()}>
      <header className="felt-cf-header">
        <div className="felt-cf-title-group">
          <div className="felt-cf-title-row">
            <PixelMark seed={agent} />
            <h3 className="felt-cf-title">{title}</h3>
          </div>
          {subtitle && <p className="felt-cf-subtitle">{subtitle}</p>}
        </div>

        <div className="felt-cf-radiogroup" role="radiogroup" aria-label="Time period">
          {ranges.map((r, idx) => {
            const checked = r.id === activeRangeId;
            return (
              <button
                key={r.id}
                id={`${radioId}-${r.id}`}
                type="button"
                role="radio"
                aria-checked={checked}
                tabIndex={checked ? 0 : -1}
                className="felt-cf-radio"
                onClick={() => selectRange(r.id)}
                onKeyDown={(e) => handleRadioKeyDown(e, idx)}
              >
                {r.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="felt-cf-hero">
        <div className="felt-cf-hero-row">
          <RollingNumber
            value={hitPctStr}
            srText={`${hitPctStr} cache hit rate`}
            className="felt-cf-hero-num"
            reduced={reduced}
          />
          {deltaPts !== null && (
            <span
              className="felt-cf-delta"
              data-positive={deltaPts >= 0 ? 'true' : 'false'}
            >
              {deltaPts >= 0 ? '▲' : '▼'} {Math.abs(deltaPts).toFixed(1)} pts
            </span>
          )}
        </div>
        <div className="felt-cf-hero-sub">
          Answered from cache{activeRange?.long ? `, ${activeRange.long}` : ''}
        </div>
      </div>

      {/* Flow drawing: always flows left-to-right */}
      <div
        ref={stageRef}
        dir="ltr"
        role="img"
        aria-label={diagramAriaLabel}
        className="felt-cf-stage"
        onPointerMove={handleStagePointerMove}
        onPointerLeave={() => setHoveredPath(null)}
      >
        <canvas ref={canvasRef} className="felt-cf-canvas" />

        {/* Column 1: Source tags */}
        {normSources.map((src, i) => {
          const dimmed = followedSourceId !== null && followedSourceId !== src.id;
          return (
            <div
              key={src.id}
              className="felt-cf-tag felt-cf-tag--source"
              title={src.name}
              data-dimmed={dimmed ? 'true' : 'false'}
              style={{ left: `${layout.xCols[0]}px`, top: `${layout.sourceYs[i]}px` }}
            >
              {src.logo && <span className="felt-cf-tag-ico">{src.logo}</span>}
              <span className="felt-cf-tag-text">{src.name}</span>
            </div>
          );
        })}

        {/* Column 2: Cache hit / Miss */}
        <div
          className="felt-cf-tag felt-cf-tag--center"
          style={{ left: `${layout.xCols[1]}px`, top: `${layout.cacheHitY}px` }}
        >
          <span className="felt-cf-dot felt-cf-dot--hit" aria-hidden="true" />
          <span className="felt-cf-tag-text felt-cf-tag-text--keep">Cache hit</span>
        </div>
        <div
          className="felt-cf-tag felt-cf-tag--center"
          style={{ left: `${layout.xCols[1]}px`, top: `${layout.cacheMissY}px` }}
        >
          <span className="felt-cf-dot felt-cf-dot--miss" aria-hidden="true" />
          <span className="felt-cf-tag-text felt-cf-tag-text--keep">Miss</span>
        </div>

        {/* Column 3: Models */}
        {normModels.map((m, i) => (
          <div
            key={m.id}
            className="felt-cf-tag felt-cf-tag--center"
            title={m.name}
            style={{ left: `${layout.xCols[2]}px`, top: `${layout.modelYs[i]}px` }}
          >
            <Cpu size={11} aria-hidden="true" style={{ color: 'var(--fg-muted)', flexShrink: 0 }} />
            <span className="felt-cf-tag-text">{m.name}</span>
          </div>
        ))}

        {/* Column 4: Answered & Errors */}
        <div
          className="felt-cf-tag felt-cf-tag--end"
          style={{ left: `${layout.xCols[3]}px`, top: `${layout.answeredY}px` }}
        >
          <CheckCircle2 size={11} aria-hidden="true" style={{ color: 'var(--status-paid)', flexShrink: 0 }} />
          <span className="felt-cf-tag-text felt-cf-tag-text--keep">Answered</span>
        </div>
        <div
          className="felt-cf-tag felt-cf-tag--end felt-cf-tag--error"
          style={{ left: `${layout.xCols[3]}px`, top: `${layout.errorsY}px` }}
        >
          <AlertTriangle size={11} aria-hidden="true" style={{ color: 'var(--status-overdue)', flexShrink: 0 }} />
          <span className="felt-cf-tag-text felt-cf-tag-text--keep">Errors</span>
        </div>

        {hoveredPath && (
          <div
            className="felt-cf-hover-card"
            style={{ left: `${hoveredPath.x}px`, top: `${hoveredPath.y}px` }}
          >
            <span className="felt-cf-hover-label">{hoveredPath.label}</span>
            <span className="felt-cf-hover-rate">{hoveredPath.rate.toFixed(1)} /s</span>
          </div>
        )}
      </div>

      {/* Source filter chips */}
      <div className="felt-cf-chips" role="group" aria-label="Filter by source">
        {normSources.map((src) => {
          const pressed = followedSourceId === src.id;
          return (
            <button
              key={src.id}
              type="button"
              className="felt-cf-chip"
              title={src.name}
              aria-pressed={pressed}
              data-pressed={pressed ? 'true' : 'false'}
              onClick={() => setFollowedSourceId(pressed ? null : src.id)}
            >
              {src.logo && <span className="felt-cf-chip-ico">{src.logo}</span>}
              <span className="felt-cf-chip-name">{src.name}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom metrics */}
      <div className="felt-cf-metrics">
        <div className="felt-cf-metric">
          <span className="felt-cf-metric-label">Requests</span>
          <RollingNumber
            value={reqRateStr}
            srText={`${Math.round(metrics.totalRate)} a second`}
            className="felt-cf-metric-val"
            reduced={reduced}
          />
        </div>
        <div className="felt-cf-metric">
          <span className="felt-cf-metric-label">To a model</span>
          <RollingNumber
            value={modelRateStr}
            srText={`${Math.round(metrics.toModelRate)} a second`}
            className="felt-cf-metric-val"
            reduced={reduced}
          />
        </div>
        <div className="felt-cf-metric">
          <span className="felt-cf-metric-label">Errors</span>
          <RollingNumber
            value={errPctStr}
            srText={`${errPctStr} errors`}
            className="felt-cf-metric-val"
            reduced={reduced}
          />
        </div>
      </div>

      <style>{`
        .felt-cf-root {
          width: 100%;
          max-width: 640px;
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

        .felt-cf-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }
        .felt-cf-title-group {
          display: flex;
          flex-direction: column;
          gap: 2px;
          min-width: 0;
        }
        .felt-cf-title-row {
          display: inline-flex;
          align-items: center;
          gap: 7px;
        }
        .felt-cf-pixel {
          fill: var(--accent-blue);
          flex-shrink: 0;
        }
        .felt-cf-title {
          margin: 0;
          font-size: 0.9375rem;
          font-weight: 600;
          letter-spacing: -0.015em;
          line-height: 1.3;
        }
        .felt-cf-subtitle {
          margin: 0;
          font-size: 0.75rem;
          color: var(--fg-muted);
          padding-inline-start: 21px;
        }

        .felt-cf-radiogroup {
          display: inline-flex;
          padding: 2px;
          border-radius: 9px;
          background: var(--inset-bg);
          border: 1px solid var(--inset-border);
          flex-shrink: 0;
        }
        .felt-cf-radio {
          padding: 4px 9px;
          border: none;
          border-radius: 7px;
          background: transparent;
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: color 140ms var(--ease-out), background-color 140ms var(--ease-out);
        }
        .felt-cf-radio[aria-checked="true"] {
          background: var(--card-bg);
          color: var(--fg);
          box-shadow: var(--card-shadow);
        }
        .felt-cf-radio:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-cf-hero {
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .felt-cf-hero-row {
          display: flex;
          align-items: baseline;
          gap: 10px;
          flex-wrap: wrap;
        }
        .felt-cf-hero-num {
          font-size: 2rem;
          font-weight: 700;
          letter-spacing: -0.03em;
          line-height: 1.1;
        }
        .felt-cf-delta {
          font-size: 0.75rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          padding: 2px 7px;
          border-radius: 999px;
        }
        .felt-cf-delta[data-positive="true"] {
          color: var(--status-paid);
          background: color-mix(in srgb, var(--status-paid) 12%, transparent);
        }
        .felt-cf-delta[data-positive="false"] {
          color: var(--status-overdue);
          background: color-mix(in srgb, var(--status-overdue) 12%, transparent);
        }
        .felt-cf-hero-sub {
          font-size: 0.75rem;
          color: var(--fg-muted);
        }

        .felt-cf-roll-wrap {
          display: inline-flex;
          align-items: baseline;
          font-variant-numeric: tabular-nums;
        }
        .felt-cf-roll-chars {
          display: inline-flex;
          align-items: baseline;
        }
        .felt-cf-digit-col {
          display: inline-block;
          height: 1.1em;
          overflow: hidden;
          vertical-align: bottom;
        }
        .felt-cf-digit-strip {
          display: flex;
          flex-direction: column;
          height: 1000%;
        }
        .felt-cf-digit-cell {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 10%;
          line-height: 1.1;
        }
        .felt-cf-punct {
          display: inline-block;
          line-height: 1.1;
        }

        .felt-cf-stage {
          position: relative;
          width: 100%;
          height: 224px;
          border-radius: 10px;
          background: var(--inset-bg);
          border: 1px solid var(--inset-border);
          overflow: hidden;
        }
        .felt-cf-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
        }

        .felt-cf-tag {
          position: absolute;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          max-width: 92px;
          padding: 3px 7px;
          border-radius: 7px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--fg);
          pointer-events: none;
          transition: opacity 180ms var(--ease-out);
        }
        .felt-cf-tag--source {
          transform: translate(-100%, -50%);
        }
        .felt-cf-tag--center {
          transform: translate(-50%, -50%);
        }
        .felt-cf-tag--end {
          transform: translate(0, -50%);
        }
        .felt-cf-tag[data-dimmed="true"] {
          opacity: 0.35;
        }
        .felt-cf-tag--error {
          border-color: color-mix(in srgb, var(--status-overdue) 35%, var(--card-border));
        }
        .felt-cf-tag-ico {
          display: inline-flex;
          align-items: center;
          color: var(--fg-muted);
          flex-shrink: 0;
        }
        .felt-cf-tag-text {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .felt-cf-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          flex-shrink: 0;
        }
        .felt-cf-dot--hit {
          background: var(--status-paid);
        }
        .felt-cf-dot--miss {
          background: var(--accent-blue);
        }

        .felt-cf-hover-card {
          position: absolute;
          transform: translate(-50%, -100%);
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 5px 9px;
          border-radius: 8px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          font-size: 0.75rem;
          white-space: nowrap;
          pointer-events: none;
          z-index: 10;
        }
        .felt-cf-hover-label {
          color: var(--fg);
          font-weight: 500;
          max-width: 150px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .felt-cf-hover-rate {
          color: var(--fg-muted);
          font-variant-numeric: tabular-nums;
          font-weight: 600;
        }

        .felt-cf-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .felt-cf-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          max-width: 150px;
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid var(--inset-border);
          background: var(--soft-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-cf-chip[data-pressed="true"] {
          color: var(--fg);
          border-color: var(--accent-blue);
          background: color-mix(in srgb, var(--accent-blue) 12%, transparent);
        }
        .felt-cf-chip:active {
          transform: scale(0.96);
        }
        @media (prefers-reduced-motion: reduce) {
          .felt-cf-chip:active {
            transform: none;
          }
        }
        .felt-cf-chip:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }
        .felt-cf-chip-ico {
          display: inline-flex;
          align-items: center;
          flex-shrink: 0;
        }
        .felt-cf-chip-name {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .felt-cf-metrics {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
          padding-top: 12px;
          border-top: 1px solid var(--row-divider);
        }
        .felt-cf-metric {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .felt-cf-metric-label {
          font-size: 0.75rem;
          color: var(--fg-muted);
        }
        .felt-cf-metric-val {
          font-size: 1rem;
          font-weight: 600;
          color: var(--fg);
        }

        .felt-cf-sr {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
        }

        @container (max-width: 460px) {
          .felt-cf-tag--source .felt-cf-tag-text,
          .felt-cf-tag--center .felt-cf-tag-text:not(.felt-cf-tag-text--keep),
          .felt-cf-tag--end .felt-cf-tag-text:not(.felt-cf-tag-text--keep) {
            display: none;
          }
          .felt-cf-tag {
            padding: 4px 5px;
          }
        }

        @container (max-width: 420px) {
          .felt-cf-subtitle {
            display: none;
          }
          .felt-cf-metrics {
            grid-template-columns: 1fr;
            gap: 8px;
          }
          .felt-cf-metric {
            flex-direction: row;
            align-items: baseline;
            justify-content: space-between;
          }
        }
      `}</style>
    </section>
  );
};

interface PeriodSnapshot {
  sources: CacheSource[];
  models: CacheModel[];
  previousHitRate: number;
}

const DEMO_PERIODS: Record<string, PeriodSnapshot> = {
  '24h': {
    previousHitRate: 0.634,
    sources: [
      { id: 'intercom', name: 'Intercom', logo: <MessageSquare size={11} />, rate: 218, hitRate: 0.68 },
      { id: 'slack', name: 'Slack', logo: <Sparkles size={11} />, rate: 132, hitRate: 0.61 },
      { id: 'api', name: 'API', logo: <Webhook size={11} />, rate: 102, hitRate: 0.54 },
    ],
    models: [
      { id: 'fast', name: 'Fast model', share: 0.72, errorRate: 0.004 },
      { id: 'large', name: 'Large model', share: 0.28, errorRate: 0.015 },
    ],
  },
  '7d': {
    previousHitRate: 0.606,
    sources: [
      { id: 'intercom', name: 'Intercom', logo: <MessageSquare size={11} />, rate: 204, hitRate: 0.67 },
      { id: 'slack', name: 'Slack', logo: <Sparkles size={11} />, rate: 129, hitRate: 0.62 },
      { id: 'api', name: 'API', logo: <Webhook size={11} />, rate: 104, hitRate: 0.52 },
    ],
    models: [
      { id: 'fast', name: 'Fast model', share: 0.69, errorRate: 0.006 },
      { id: 'large', name: 'Large model', share: 0.31, errorRate: 0.02 },
    ],
  },
  '30d': {
    previousHitRate: 0.562,
    sources: [
      { id: 'intercom', name: 'Intercom', logo: <MessageSquare size={11} />, rate: 186, hitRate: 0.64 },
      { id: 'slack', name: 'Slack', logo: <Sparkles size={11} />, rate: 118, hitRate: 0.58 },
      { id: 'api', name: 'API', logo: <Webhook size={11} />, rate: 98, hitRate: 0.49 },
      { id: 'docs', name: 'Docs bot', logo: <Database size={11} />, rate: 44, hitRate: 0.74 },
    ],
    models: [
      { id: 'fast', name: 'Fast model', share: 0.66, errorRate: 0.005 },
      { id: 'large', name: 'Large model', share: 0.34, errorRate: 0.018 },
    ],
  },
};

export const CacheFlowDemo: React.FC = () => {
  const [range, setRange] = useState('7d');
  const snap = DEMO_PERIODS[range] ?? DEMO_PERIODS['7d'];

  return (
    <CacheFlow
      title="Semantic cache"
      subtitle="Support assistant"
      agent="support-assistant"
      sources={snap.sources}
      models={snap.models}
      previousHitRate={snap.previousHitRate}
      range={range}
      onRangeChange={setRange}
    />
  );
};
