import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Code2, Cpu, Database, MessageSquare, Search, Sparkles } from 'lucide-react';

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
            <rect x={c * 4} y={r * 4} width="3" height="3" rx="0.6" />
            <rect x={(3 - c) * 4} y={r * 4} width="3" height="3" rx="0.6" />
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

interface NodeBar {
  id: string;
  x: number;
  yTop: number;
  yBot: number;
}

interface FlowRibbon {
  id: string;
  label: string;
  rate: number;
  kind: 'hit' | 'miss' | 'model-ok' | 'model-err';
  sourceId?: string;
  x0: number;
  y0Top: number;
  y0Bot: number;
  x1: number;
  y1Top: number;
  y1Bot: number;
  speed: number;
  density: number;
}

function cubicScalar(t: number, a: number, b: number, c: number, d: number) {
  const mt = 1 - t;
  return mt * mt * mt * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t * t * t * d;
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
  const [hoveredSourceId, setHoveredSourceId] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 580, h: 256 });
  const [hoveredPath, setHoveredPath] = useState<{
    id: string;
    label: string;
    rate: number;
    kind: FlowRibbon['kind'];
    sourceId?: string;
    modelId?: string;
    x: number;
    y: number;
  } | null>(null);
  const activeSourceId = hoveredSourceId ?? followedSourceId;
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
        setStageSize({ w: Math.round(rect.width), h: 256 });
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

  // Build proportional node bars and stacked ribbons
  const { bars, ribbons, errorsY, colXs } = useMemo(() => {
    const w = stageSize.w;
    const h = stageSize.h;
    const isNarrow = w < 460;
    const xCols = [
      isNarrow ? 34 : 92,
      Math.round(w * 0.34),
      Math.round(w * 0.66),
      w - (isNarrow ? 42 : 92),
    ];

    const totalAllRate = normSources.reduce((acc, s) => acc + s.rate, 0) || 1;
    const totalHitAll = normSources.reduce((acc, s) => acc + s.rate * s.hitRate, 0);
    const totalMissAll = Math.max(0, totalAllRate - totalHitAll);
    const weightedErr = normModels.reduce((acc, m) => acc + m.share * m.errorRate, 0);
    const totalOkAll = Math.max(0, totalAllRate - totalMissAll * weightedErr);

    const scaleH = 124; // total pixel height budget for 100% of traffic

    // Column 0: Source bars
    const srcHeights = normSources.map((s) => Math.max(14, (s.rate / totalAllRate) * scaleH));
    const srcGap = normSources.length > 1 ? Math.min(20, Math.max(10, (h - 70 - srcHeights.reduce((a, b) => a + b, 0)) / (normSources.length - 1))) : 0;
    const totalSrcSpan = srcHeights.reduce((a, b) => a + b, 0) + srcGap * Math.max(0, normSources.length - 1);
    let srcY = Math.round((h - totalSrcSpan) / 2) + 8;
    const sourceBars: NodeBar[] = normSources.map((s, i) => {
      const bh = srcHeights[i];
      const bar = { id: s.id, x: xCols[0], yTop: srcY, yBot: srcY + bh };
      srcY += bh + srcGap;
      return bar;
    });

    // Column 1: Cache hit & Miss bars
    const hitH = Math.max(16, (totalHitAll / totalAllRate) * scaleH);
    const missH = Math.max(14, (totalMissAll / totalAllRate) * scaleH);
    const hitTop = 44;
    const hitBar: NodeBar = { id: 'cache-hit', x: xCols[1], yTop: hitTop, yBot: hitTop + hitH };
    const missTop = Math.max(hitBar.yBot + 36, Math.round(h * 0.56));
    const missBar: NodeBar = { id: 'cache-miss', x: xCols[1], yTop: missTop, yBot: missTop + missH };

    // Column 2: Model bars
    const modelHeights = normModels.map((m) => Math.max(12, ((totalMissAll * m.share) / totalAllRate) * scaleH));
    const modelTopStart = Math.max(hitBar.yBot + 24, Math.round(h * 0.5));
    const modelGap = 28;
    let mY = modelTopStart;
    const modelBars: NodeBar[] = normModels.map((m, i) => {
      const mh = modelHeights[i];
      const bar = { id: m.id, x: xCols[2], yTop: mY, yBot: mY + mh };
      mY += mh + modelGap;
      return bar;
    });

    // Column 3: Answered bar & Errors anchor
    const ansH = Math.max(24, (totalOkAll / totalAllRate) * scaleH);
    const ansTop = Math.round((h - ansH) * 0.42);
    const answeredBar: NodeBar = { id: 'answered', x: xCols[3], yTop: ansTop, yBot: ansTop + ansH };
    const errY = Math.min(h - 24, Math.max(answeredBar.yBot + 32, Math.round(h * 0.84)));

    const outRibbons: FlowRibbon[] = [];

    // Track stacking cursors on target bars
    let hitInCursor = hitBar.yTop;
    let missInCursor = missBar.yTop;

    // 1. Sources -> Cache hit & Miss
    normSources.forEach((src, i) => {
      const sBar = sourceBars[i];
      const sH = sBar.yBot - sBar.yTop;
      const hitSliceH = sH * src.hitRate;
      const missSliceH = sH - hitSliceH;

      const hitR = src.rate * src.hitRate;
      const missR = src.rate * (1 - src.hitRate);

      if (hitR > 0 && hitSliceH > 0.5) {
        const targetSliceH = totalHitAll > 0 ? hitH * (hitR / totalHitAll) : 0;
        outRibbons.push({
          id: `src-hit-${src.id}`,
          label: `${src.name} → Cache hit`,
          rate: hitR,
          kind: 'hit',
          sourceId: src.id,
          x0: xCols[0],
          y0Top: sBar.yTop,
          y0Bot: sBar.yTop + hitSliceH,
          x1: xCols[1],
          y1Top: hitInCursor,
          y1Bot: hitInCursor + targetSliceH,
          speed: 0.22 + (hitR / totalAllRate) * 0.14,
          density: Math.max(2, Math.round((hitR / totalAllRate) * 7)),
        });
        hitInCursor += targetSliceH;
      }

      if (missR > 0 && missSliceH > 0.5) {
        const targetSliceH = totalMissAll > 0 ? missH * (missR / totalMissAll) : 0;
        outRibbons.push({
          id: `src-miss-${src.id}`,
          label: `${src.name} → Miss`,
          rate: missR,
          kind: 'miss',
          sourceId: src.id,
          x0: xCols[0],
          y0Top: sBar.yTop + hitSliceH,
          y0Bot: sBar.yBot,
          x1: xCols[1],
          y1Top: missInCursor,
          y1Bot: missInCursor + targetSliceH,
          speed: 0.2 + (missR / totalAllRate) * 0.12,
          density: Math.max(1, Math.round((missR / totalAllRate) * 6)),
        });
        missInCursor += targetSliceH;
      }
    });

    // 2. Cache hit -> Answered
    const ansHitSliceH = totalOkAll > 0 ? ansH * (totalHitAll / totalOkAll) : ansH;
    let ansCursor = answeredBar.yTop;
    if (totalHitAll > 0) {
      outRibbons.push({
        id: 'hit-answered',
        label: 'Cache hit → Answered',
        rate: totalHitAll,
        kind: 'hit',
        x0: xCols[1],
        y0Top: hitBar.yTop,
        y0Bot: hitBar.yBot,
        x1: xCols[3],
        y1Top: ansCursor,
        y1Bot: ansCursor + ansHitSliceH,
        speed: 0.24,
        density: Math.max(4, Math.round((totalHitAll / totalAllRate) * 9)),
      });
      ansCursor += ansHitSliceH;
    }

    // 3. Miss -> Models -> Answered & Errors
    let missOutCursor = missBar.yTop;
    normModels.forEach((m, i) => {
      const mBar = modelBars[i];
      const mRate = totalMissAll * m.share;
      if (mRate <= 0) return;

      const missOutSliceH = missH * m.share;
      outRibbons.push({
        id: `miss-model-${m.id}`,
        label: `Miss → ${m.name}`,
        rate: mRate,
        kind: 'miss',
        x0: xCols[1],
        y0Top: missOutCursor,
        y0Bot: missOutCursor + missOutSliceH,
        x1: xCols[2],
        y1Top: mBar.yTop,
        y1Bot: mBar.yBot,
        speed: 0.21,
        density: Math.max(2, Math.round((mRate / totalAllRate) * 7)),
      });
      missOutCursor += missOutSliceH;

      const errR = mRate * m.errorRate;
      const okR = mRate - errR;
      const ansModelSliceH = totalOkAll > 0 ? ansH * (okR / totalOkAll) : 0;

      if (okR > 0) {
        outRibbons.push({
          id: `model-ok-${m.id}`,
          label: `${m.name} → Answered`,
          rate: okR,
          kind: 'model-ok',
          x0: xCols[2],
          y0Top: mBar.yTop,
          y0Bot: mBar.yBot,
          x1: xCols[3],
          y1Top: ansCursor,
          y1Bot: ansCursor + ansModelSliceH,
          speed: 0.23,
          density: Math.max(2, Math.round((okR / totalAllRate) * 7)),
        });
        ansCursor += ansModelSliceH;
      }

      if (errR > 0.01) {
        outRibbons.push({
          id: `model-err-${m.id}`,
          label: `${m.name} → Errors`,
          rate: errR,
          kind: 'model-err',
          x0: xCols[2],
          y0Top: mBar.yBot - 2,
          y0Bot: mBar.yBot,
          x1: xCols[3],
          y1Top: errY - 1,
          y1Bot: errY + 1,
          speed: 0.18,
          density: 2,
        });
      }
    });

    return {
      bars: {
        sources: sourceBars,
        hit: hitBar,
        miss: missBar,
        models: modelBars,
        answered: answeredBar,
      },
      ribbons: outRibbons,
      errorsY: errY,
      colXs: xCols,
    };
  }, [stageSize, normSources, normModels]);

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  // Draw pixel-block matrix ribbons + gliding glowing packets + dashed red error lines
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = stageSize.w * dpr;
    canvas.height = stageSize.h * dpr;

    const rootStyle =
      typeof window !== 'undefined' && rootRef.current
        ? getComputedStyle(rootRef.current)
        : null;
    const fg = rootStyle?.getPropertyValue('--fg').trim() || 'currentColor';
    const fgFaint = rootStyle?.getPropertyValue('--fg-faint').trim() || fg;
    const accentBlue = rootStyle?.getPropertyValue('--accent-blue').trim() || fg;
    const statusOverdue = rootStyle?.getPropertyValue('--status-overdue').trim() || fg;
    const isDark =
      document.documentElement.classList.contains('dark') ||
      document.documentElement.getAttribute('data-theme') === 'dark';

    const packetBright = accentBlue;
    const packetCore = isDark ? fg : accentBlue;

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
      ctx.clearRect(0, 0, stageSize.w, stageSize.h);

      const stepX = 4;
      const stepY = 4;
      const block = 2.5;

      for (const rib of ribbons) {
        const isPathDimmed = hoveredPath !== null && hoveredPath.id !== rib.id;
        const isSourceDimmed =
          hoveredPath === null &&
          activeSourceId !== null &&
          (rib.sourceId !== undefined ? rib.sourceId !== activeSourceId : true);
        const isDimmed = isPathDimmed || isSourceDimmed;
        const isDownstreamSoft =
          hoveredPath === null &&
          activeSourceId !== null &&
          rib.sourceId === undefined;

        if (rib.kind === 'model-err') {
          const dx = rib.x1 - rib.x0;
          const y0 = (rib.y0Top + rib.y0Bot) / 2;
          const y1 = (rib.y1Top + rib.y1Bot) / 2;
          const cx0 = rib.x0 + dx * 0.45;
          const cx1 = rib.x1 - dx * 0.45;

          ctx.save();
          ctx.strokeStyle = statusOverdue;
          ctx.globalAlpha = isDimmed ? (isDownstreamSoft ? 0.24 : 0.1) : 0.52;
          ctx.lineWidth = 1.25;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(rib.x0 + 3, y0);
          ctx.bezierCurveTo(cx0, y0, cx1, y1, rib.x1 - 3, y1);
          ctx.stroke();

          // Small gliding red pulse along the dashed error line
          ctx.setLineDash([]);
          ctx.fillStyle = statusOverdue;
          ctx.globalAlpha = isDimmed ? (isDownstreamSoft ? 0.35 : 0.12) : 0.95;
          for (let p = 0; p < rib.density; p++) {
            const t = ((elapsedSec * rib.speed + p / rib.density) % 1 + 1) % 1;
            if (t < 0.04 || t > 0.96) continue;
            const px = cubicScalar(t, rib.x0 + 3, cx0, cx1, rib.x1 - 3);
            const py = cubicScalar(t, y0, y0, y1, y1);
            ctx.fillRect(px - 1.5, py - 1.5, 3, 3);
          }
          ctx.restore();
          continue;
        }

        const xStart = rib.x0 + 5;
        const xEnd = rib.x1 - 5;
        const spanX = xEnd - xStart;
        if (spanX <= 0) continue;

        const baseAlpha = isDimmed
          ? isDownstreamSoft
            ? 0.08
            : 0.035
          : isDark
            ? 0.2
            : 0.16;
        const cols = Math.floor(spanX / stepX);

        // 1. Quiet pixel-grid blocks across the ribbon
        ctx.fillStyle = fgFaint;
        ctx.globalAlpha = baseAlpha;
        for (let c = 0; c <= cols; c++) {
          const x = xStart + c * stepX;
          const t = (x - rib.x0) / (rib.x1 - rib.x0);
          const yTop = cubicScalar(t, rib.y0Top, rib.y0Top, rib.y1Top, rib.y1Top);
          const yBot = cubicScalar(t, rib.y0Bot, rib.y0Bot, rib.y1Bot, rib.y1Bot);

          const gTop = Math.ceil(yTop / stepY) * stepY;
          const gBot = Math.floor(yBot / stepY) * stepY;
          for (let y = gTop; y <= gBot; y += stepY) {
            ctx.fillRect(x, y, block, block);
          }
        }

        // 2. Gliding bright packets along rows of the ribbon
        const packetCount = rib.density;
        for (let p = 0; p < packetCount; p++) {
          const headT = ((elapsedSec * rib.speed + p / packetCount) % 1 + 1) % 1;
          const laneFrac = ((p * 0.6180339887) % 1);
          for (let trail = 0; trail < 5; trail++) {
            const t = headT - trail * 0.016;
            if (t <= 0.03 || t >= 0.97) continue;
            const rawX = rib.x0 + t * (rib.x1 - rib.x0);
            const snappedX = xStart + Math.round((rawX - xStart) / stepX) * stepX;
            if (snappedX < xStart || snappedX > xEnd) continue;

            const yTop = cubicScalar(t, rib.y0Top, rib.y0Top, rib.y1Top, rib.y1Top);
            const yBot = cubicScalar(t, rib.y0Bot, rib.y0Bot, rib.y1Bot, rib.y1Bot);
            const yCenter = yTop + laneFrac * Math.max(0, yBot - yTop - stepY);
            const snappedY = Math.round(yCenter / stepY) * stepY;

            ctx.fillStyle = trail < 2 ? packetCore : packetBright;
            ctx.globalAlpha = (isDimmed ? (isDownstreamSoft ? 0.35 : 0.08) : 0.92) * (1 - trail * 0.18);
            ctx.fillRect(snappedX, snappedY, block, block);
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
  }, [stageSize, ribbons, activeSourceId, hoveredPath, reduced, isVisible, isTabActive, themeTick]);

  // Pointer hit-testing for path hover card
  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    let best: { rib: FlowRibbon; distSq: number } | null = null;
    for (const rib of ribbons) {
      const y0 = (rib.y0Top + rib.y0Bot) / 2;
      const y1 = (rib.y1Top + rib.y1Bot) / 2;
      const bandHalf = Math.max(10, ((rib.y0Bot - rib.y0Top) + (rib.y1Bot - rib.y1Top)) / 4);
      let prev = { x: rib.x0, y: y0 };
      for (let s = 1; s <= 10; s++) {
        const t = s / 10;
        const pt = {
          x: rib.x0 + t * (rib.x1 - rib.x0),
          y: cubicScalar(t, y0, y0, y1, y1),
        };
        const dSq = distToSegmentSq(px, py, prev.x, prev.y, pt.x, pt.y);
        if (dSq <= bandHalf * bandHalf && (!best || dSq < best.distSq)) {
          best = { rib, distSq: dSq };
        }
        prev = pt;
      }
    }

    if (best) {
      const modelMatch = best.rib.id.match(/^(?:miss-model|model-ok|model-err)-(.+)$/);
      setHoveredPath({
        id: best.rib.id,
        label: best.rib.label,
        rate: best.rib.rate,
        kind: best.rib.kind,
        sourceId: best.rib.sourceId,
        modelId: modelMatch?.[1],
        x: Math.max(76, Math.min(stageSize.w - 76, px)),
        y: Math.max(26, py - 14),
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
    const nextId = ranges[nextIdx].id;
    selectRange(nextId);
    document.getElementById(`${radioId}-${nextId}`)?.focus();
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
        <div className="felt-cf-title-row">
          <PixelMark seed={agent} />
          <h3 className="felt-cf-title">{title}</h3>
          {subtitle && (
            <>
              <span className="felt-cf-title-sep" aria-hidden="true">|</span>
              <span className="felt-cf-subtitle">{subtitle}</span>
            </>
          )}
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
              {deltaPts >= 0 ? '↗' : '↘'} {Math.abs(deltaPts).toFixed(1)} pts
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

        {/* Vertical blue node bars */}
        {bars.sources.map((b) => {
          const dimmed = hoveredPath
            ? hoveredPath.sourceId !== b.id
            : activeSourceId !== null && activeSourceId !== b.id;
          return (
            <span
              key={`bar-${b.id}`}
              aria-hidden="true"
              className="felt-cf-bar"
              data-dimmed={dimmed ? 'true' : 'false'}
              style={{ left: `${b.x}px`, top: `${b.yTop}px`, height: `${b.yBot - b.yTop}px` }}
            />
          );
        })}
        <span
          aria-hidden="true"
          className="felt-cf-bar"
          data-dimmed={
            hoveredPath &&
            hoveredPath.id !== 'hit-answered' &&
            !hoveredPath.id.startsWith('src-hit-')
              ? 'true'
              : 'false'
          }
          style={{ left: `${bars.hit.x}px`, top: `${bars.hit.yTop}px`, height: `${bars.hit.yBot - bars.hit.yTop}px` }}
        />
        <span
          aria-hidden="true"
          className="felt-cf-bar"
          data-dimmed={
            hoveredPath &&
            !hoveredPath.id.startsWith('src-miss-') &&
            !hoveredPath.id.startsWith('miss-model-')
              ? 'true'
              : 'false'
          }
          style={{ left: `${bars.miss.x}px`, top: `${bars.miss.yTop}px`, height: `${bars.miss.yBot - bars.miss.yTop}px` }}
        />
        {bars.models.map((b) => (
          <span
            key={`bar-${b.id}`}
            aria-hidden="true"
            className="felt-cf-bar"
            data-dimmed={hoveredPath && hoveredPath.modelId !== b.id ? 'true' : 'false'}
            style={{ left: `${b.x}px`, top: `${b.yTop}px`, height: `${bars.models.find((m) => m.id === b.id) ? b.yBot - b.yTop : 0}px` }}
          />
        ))}
        <span
          aria-hidden="true"
          className="felt-cf-bar"
          data-dimmed={
            hoveredPath &&
            hoveredPath.id !== 'hit-answered' &&
            !hoveredPath.id.startsWith('model-ok-')
              ? 'true'
              : 'false'
          }
          style={{ left: `${bars.answered.x}px`, top: `${bars.answered.yTop}px`, height: `${bars.answered.yBot - bars.answered.yTop}px` }}
        />

        {/* Column 0: Source tags (left of bar) */}
        {normSources.map((src, i) => {
          const bar = bars.sources[i];
          const midY = (bar.yTop + bar.yBot) / 2;
          const dimmed = hoveredPath
            ? hoveredPath.sourceId !== src.id
            : activeSourceId !== null && activeSourceId !== src.id;
          return (
            <div
              key={src.id}
              className="felt-cf-tag felt-cf-tag--left"
              title={src.name}
              data-dimmed={dimmed ? 'true' : 'false'}
              style={{ left: `${bar.x - 8}px`, top: `${midY}px` }}
            >
              {src.logo && <span className="felt-cf-tag-ico">{src.logo}</span>}
              <span className="felt-cf-tag-text">{src.name}</span>
            </div>
          );
        })}

        {/* Column 1: Cache hit & Miss tags (above bar) */}
        <div
          className="felt-cf-tag felt-cf-tag--above"
          data-dimmed={
            hoveredPath &&
            hoveredPath.id !== 'hit-answered' &&
            !hoveredPath.id.startsWith('src-hit-')
              ? 'true'
              : 'false'
          }
          style={{ left: `${bars.hit.x}px`, top: `${bars.hit.yTop - 6}px` }}
        >
          <Database size={11} aria-hidden="true" className="felt-cf-tag-ico" />
          <span className="felt-cf-tag-text felt-cf-tag-text--keep">Cache hit</span>
        </div>
        <div
          className="felt-cf-tag felt-cf-tag--above"
          data-dimmed={
            hoveredPath &&
            !hoveredPath.id.startsWith('src-miss-') &&
            !hoveredPath.id.startsWith('miss-model-')
              ? 'true'
              : 'false'
          }
          style={{ left: `${bars.miss.x}px`, top: `${bars.miss.yTop - 6}px` }}
        >
          <Search size={11} aria-hidden="true" className="felt-cf-tag-ico" />
          <span className="felt-cf-tag-text felt-cf-tag-text--keep">Miss</span>
        </div>

        {/* Column 2: Model tags (above bar) */}
        {normModels.map((m, i) => {
          const bar = bars.models[i];
          return (
            <div
              key={m.id}
              className="felt-cf-tag felt-cf-tag--above"
              title={m.name}
              data-dimmed={hoveredPath && hoveredPath.modelId !== m.id ? 'true' : 'false'}
              style={{ left: `${bar.x}px`, top: `${bar.yTop - 6}px` }}
            >
              <Cpu size={11} aria-hidden="true" className="felt-cf-tag-ico" />
              <span className="felt-cf-tag-text">{m.name}</span>
            </div>
          );
        })}

        {/* Column 3: Answered & Errors tags (right of bar) */}
        <div
          className="felt-cf-tag felt-cf-tag--right"
          data-dimmed={
            hoveredPath &&
            hoveredPath.id !== 'hit-answered' &&
            !hoveredPath.id.startsWith('model-ok-')
              ? 'true'
              : 'false'
          }
          style={{
            left: `${bars.answered.x + 8}px`,
            top: `${(bars.answered.yTop + bars.answered.yBot) / 2}px`,
          }}
        >
          <CheckCircle2 size={11} aria-hidden="true" style={{ color: 'var(--status-paid)', flexShrink: 0 }} />
          <span className="felt-cf-tag-text felt-cf-tag-text--keep">Answered</span>
        </div>
        <div
          className="felt-cf-tag felt-cf-tag--right felt-cf-tag--error"
          data-dimmed={hoveredPath && !hoveredPath.id.startsWith('model-err-') ? 'true' : 'false'}
          style={{ left: `${colXs[3] + 8}px`, top: `${errorsY}px` }}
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
      <div
        className="felt-cf-chips"
        role="group"
        aria-label="Filter by source"
        onPointerLeave={() => setHoveredSourceId(null)}
      >
        {normSources.map((src) => {
          const pressed = followedSourceId === src.id;
          const dimmed = hoveredPath
            ? hoveredPath.sourceId !== src.id
            : activeSourceId !== null && activeSourceId !== src.id;
          return (
            <button
              key={src.id}
              type="button"
              className="felt-cf-chip"
              title={src.name}
              aria-pressed={pressed}
              data-pressed={pressed ? 'true' : 'false'}
              data-dimmed={dimmed ? 'true' : 'false'}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') setHoveredSourceId(src.id);
              }}
              onFocus={() => setHoveredSourceId(src.id)}
              onBlur={() => setHoveredSourceId((cur) => (cur === src.id ? null : cur))}
              onClick={() => setFollowedSourceId(pressed ? null : src.id)}
            >
              {src.logo && <span className="felt-cf-chip-ico">{src.logo}</span>}
              <span className="felt-cf-chip-name">{src.name}</span>
            </button>
          );
        })}
      </div>
      <div role="status" aria-live="polite" className="felt-cf-sr">
        {followedSourceId
          ? `Filtering flow by ${normSources.find((s) => s.id === followedSourceId)?.name ?? followedSourceId}`
          : ''}
      </div>

      {/* Bottom 3 metric cards */}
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
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .felt-cf-title-row {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }
        .felt-cf-pixel {
          fill: var(--accent-blue);
          flex-shrink: 0;
        }
        .felt-cf-title {
          margin: 0;
          font-size: 0.875rem;
          font-weight: 600;
          letter-spacing: -0.015em;
          line-height: 1.3;
          white-space: nowrap;
        }
        .felt-cf-title-sep {
          color: var(--fg-faint);
          font-size: 0.8125rem;
          user-select: none;
          flex-shrink: 0;
        }
        .felt-cf-subtitle {
          font-size: 0.8125rem;
          color: var(--fg-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .felt-cf-radiogroup {
          display: inline-flex;
          align-items: center;
          gap: 2px;
          flex-shrink: 0;
        }
        .felt-cf-radio {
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
          transition: color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 150ms var(--ease-out);
        }
        .felt-cf-radio[aria-checked="true"] {
          background: var(--soft-bg);
          color: var(--fg);
        }
        .felt-cf-radio:not(:disabled):active {
          transform: scale(0.96);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-cf-radio[aria-checked="false"]:hover {
            color: var(--fg);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .felt-cf-radio:not(:disabled):active {
            transform: none;
          }
        }
        .felt-cf-radio:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-cf-hero {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .felt-cf-hero-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .felt-cf-hero-num {
          font-size: 1.75rem;
          font-weight: 600;
          letter-spacing: -0.03em;
          line-height: 1.1;
        }
        .felt-cf-delta {
          font-size: 0.75rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          padding: 2px 7px;
          border-radius: 6px;
          line-height: 1.4;
        }
        .felt-cf-delta[data-positive="true"] {
          color: var(--status-paid);
          background: color-mix(in srgb, var(--status-paid) 14%, transparent);
        }
        .felt-cf-delta[data-positive="false"] {
          color: var(--status-overdue);
          background: color-mix(in srgb, var(--status-overdue) 14%, transparent);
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
          height: 256px;
          overflow: hidden;
        }
        .felt-cf-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
        }

        .felt-cf-bar {
          position: absolute;
          width: 3px;
          margin-left: -1.5px;
          border-radius: 2px;
          background: var(--accent-blue);
          pointer-events: none;
          transition: opacity 180ms var(--ease-out);
        }
        .felt-cf-bar[data-dimmed="true"] {
          opacity: 0.2;
        }

        .felt-cf-tag {
          position: absolute;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          max-width: 104px;
          padding: 3px 8px;
          border-radius: 7px;
          background: var(--inset-bg);
          border: 1px solid var(--inset-border);
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--fg);
          pointer-events: none;
          white-space: nowrap;
          transition: opacity 180ms var(--ease-out);
        }
        .felt-cf-tag--left {
          transform: translate(-100%, -50%);
        }
        .felt-cf-tag--above {
          transform: translate(-50%, -100%);
        }
        .felt-cf-tag--right {
          transform: translate(0, -50%);
        }
        .felt-cf-tag[data-dimmed="true"] {
          opacity: 0.28;
        }
        .felt-cf-tag--error {
          color: var(--status-overdue);
          background: color-mix(in srgb, var(--status-overdue) 10%, var(--card-bg));
          border-color: color-mix(in srgb, var(--status-overdue) 32%, transparent);
        }
        .felt-cf-tag-ico {
          display: inline-flex;
          align-items: center;
          color: var(--fg-muted);
          flex-shrink: 0;
        }
        .felt-cf-tag-text {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .felt-cf-hover-card {
          position: absolute;
          transform: translate(-50%, -100%) scale(1);
          transform-origin: bottom center;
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
          opacity: 1;
          transition: opacity 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        @starting-style {
          .felt-cf-hover-card {
            opacity: 0;
            transform: translate(-50%, calc(-100% + 4px)) scale(0.96);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          @starting-style {
            .felt-cf-hover-card {
              opacity: 0;
              transform: translate(-50%, -100%) scale(1);
            }
          }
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
          gap: 6px;
          max-width: 150px;
          min-height: 28px;
          padding: 5px 10px;
          border-radius: 7px;
          border: 1px solid var(--inset-border);
          background: var(--inset-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), opacity 180ms var(--ease-out), transform 150ms var(--ease-out);
        }
        .felt-cf-chip[data-dimmed="true"] {
          opacity: 0.45;
        }
        .felt-cf-chip[data-pressed="true"] {
          color: var(--fg);
          border-color: var(--accent-blue);
          background: color-mix(in srgb, var(--accent-blue) 12%, transparent);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-cf-chip[data-pressed="false"]:hover {
            color: var(--fg);
            border-color: var(--card-border);
          }
        }
        .felt-cf-chip:not(:disabled):active {
          transform: scale(0.96);
        }
        @media (prefers-reduced-motion: reduce) {
          .felt-cf-chip:not(:disabled):active {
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
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .felt-cf-metrics {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        .felt-cf-metric {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding: 11px 13px;
          border-radius: 10px;
          background: var(--inset-bg);
          border: 1px solid var(--inset-border);
        }
        .felt-cf-metric-label {
          font-size: 0.75rem;
          color: var(--fg-muted);
        }
        .felt-cf-metric-val {
          font-size: 1.0625rem;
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
          .felt-cf-tag--left .felt-cf-tag-text,
          .felt-cf-tag--above .felt-cf-tag-text:not(.felt-cf-tag-text--keep),
          .felt-cf-tag--right .felt-cf-tag-text:not(.felt-cf-tag-text--keep) {
            display: none;
          }
          .felt-cf-tag {
            padding: 4px 5px;
          }
        }

        @container (max-width: 420px) {
          .felt-cf-title-sep,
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
      { id: 'intercom', name: 'Intercom', logo: <MessageSquare size={11} style={{ color: 'var(--accent-blue)' }} />, rate: 218, hitRate: 0.68 },
      { id: 'slack', name: 'Slack', logo: <Sparkles size={11} style={{ color: 'var(--fg-muted)' }} />, rate: 132, hitRate: 0.61 },
      { id: 'api', name: 'API', logo: <Code2 size={11} />, rate: 102, hitRate: 0.54 },
    ],
    models: [
      { id: 'fast', name: 'Fast model', share: 0.72, errorRate: 0.004 },
      { id: 'large', name: 'Large model', share: 0.28, errorRate: 0.015 },
    ],
  },
  '7d': {
    previousHitRate: 0.606,
    sources: [
      { id: 'intercom', name: 'Intercom', logo: <MessageSquare size={11} style={{ color: 'var(--accent-blue)' }} />, rate: 204, hitRate: 0.67 },
      { id: 'slack', name: 'Slack', logo: <Sparkles size={11} style={{ color: 'var(--fg-muted)' }} />, rate: 129, hitRate: 0.62 },
      { id: 'api', name: 'API', logo: <Code2 size={11} />, rate: 104, hitRate: 0.52 },
    ],
    models: [
      { id: 'fast', name: 'Fast model', share: 0.69, errorRate: 0.006 },
      { id: 'large', name: 'Large model', share: 0.31, errorRate: 0.02 },
    ],
  },
  '30d': {
    previousHitRate: 0.562,
    sources: [
      { id: 'intercom', name: 'Intercom', logo: <MessageSquare size={11} style={{ color: 'var(--accent-blue)' }} />, rate: 186, hitRate: 0.64 },
      { id: 'slack', name: 'Slack', logo: <Sparkles size={11} style={{ color: 'var(--fg-muted)' }} />, rate: 118, hitRate: 0.58 },
      { id: 'api', name: 'API', logo: <Code2 size={11} />, rate: 98, hitRate: 0.49 },
      { id: 'docs', name: 'Docs bot', logo: <Database size={11} style={{ color: 'var(--status-paid)' }} />, rate: 44, hitRate: 0.74 },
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
