import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  GitBranch,
  RotateCcw,
  Sparkles,
  UserCheck,
} from 'lucide-react';

export type MigrationFileStatus = 'done' | 'running' | 'pending' | 'failed' | 'blocked' | 'manual';

export interface MigrationFile {
  id: string;
  path: string;
  row: number;
  deps?: string[];
  status: MigrationFileStatus;
  error?: string;
}

export interface CodebaseMigrationProps {
  title?: string;
  subtitle?: string;
  files: MigrationFile[];
  rowLabels?: string[];
  onRetry?: (fileId: string) => void;
  onTakeOver?: (fileId: string) => void;
  onReset?: () => void;
  className?: string;
}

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

const STATUS_LABEL: Record<MigrationFileStatus, string> = {
  done: 'Migrated',
  manual: 'Taken over',
  running: 'Migrating',
  pending: 'Queued',
  failed: 'Failed',
  blocked: 'Waiting on failed dependency',
};

/** Compute all transitive dependents (files that directly or indirectly import `rootId`). */
function getTransitiveDependents(rootId: string, files: MigrationFile[]): Set<string> {
  const rev = new Map<string, string[]>();
  for (const f of files) {
    for (const dep of f.deps ?? []) {
      const list = rev.get(dep) ?? [];
      list.push(f.id);
      rev.set(dep, list);
    }
  }
  const visited = new Set<string>();
  const queue = [...(rev.get(rootId) ?? [])];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const next of rev.get(cur) ?? []) {
      if (!visited.has(next)) queue.push(next);
    }
  }
  return visited;
}

export const CodebaseMigration: React.FC<CodebaseMigrationProps> = ({
  title = 'Codebase migration',
  subtitle = 'React 19 + TypeScript strict',
  files,
  rowLabels,
  onRetry,
  onTakeOver,
  onReset,
  className = '',
}) => {
  const reduced = usePrefersReducedMotion();
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    return files.find((f) => f.status === 'failed')?.id ?? null;
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  // Keep selection valid if files prop resets or changes
  useEffect(() => {
    if (selectedId && files.some((f) => f.id === selectedId)) return;
    const firstFailed = files.find((f) => f.status === 'failed');
    setSelectedId(firstFailed?.id ?? files[0]?.id ?? null);
  }, [files, selectedId]);

  const activeId = hoveredId ?? selectedId;
  const activeFile = useMemo(
    () => files.find((f) => f.id === activeId) ?? files.find((f) => f.status === 'failed') ?? null,
    [files, activeId]
  );

  // If the active (or any failed) file is failed, compute the chain of files waiting on it
  const failedFiles = useMemo(() => files.filter((f) => f.status === 'failed'), [files]);

  const highlightedChain = useMemo(() => {
    const focusFailed =
      activeFile?.status === 'failed'
        ? activeFile
        : hoveredId === null && failedFiles.length > 0
          ? failedFiles[0]
          : null;

    if (focusFailed) {
      return {
        rootId: focusFailed.id,
        dependents: getTransitiveDependents(focusFailed.id, files),
        mode: 'failure' as const,
      };
    }

    if (hoveredId && activeFile) {
      return {
        rootId: activeFile.id,
        dependents: getTransitiveDependents(activeFile.id, files),
        mode: 'inspect' as const,
      };
    }

    return null;
  }, [activeFile, failedFiles, files, hoveredId]);

  // Group files by row, ordered top-to-bottom (highest row at top, row 0 at bottom)
  const rows = useMemo(() => {
    const maxRow = files.reduce((m, f) => Math.max(m, f.row), 0);
    const grouped: { row: number; label: string; items: MigrationFile[] }[] = [];
    for (let r = maxRow; r >= 0; r--) {
      const items = files.filter((f) => f.row === r);
      if (items.length === 0) continue;
      grouped.push({
        row: r,
        label: rowLabels?.[r] ?? `L${r}`,
        items,
      });
    }
    return grouped;
  }, [files, rowLabels]);

  const stats = useMemo(() => {
    let done = 0;
    let failed = 0;
    let blocked = 0;
    let running = 0;
    for (const f of files) {
      if (f.status === 'done' || f.status === 'manual') done++;
      else if (f.status === 'failed') failed++;
      else if (f.status === 'blocked') blocked++;
      else if (f.status === 'running') running++;
    }
    const pct = files.length > 0 ? Math.round((done / files.length) * 100) : 0;
    return { total: files.length, done, failed, blocked, running, pct };
  }, [files]);

  const prevDoneRef = useRef(stats.done);
  useEffect(() => {
    if (stats.total > 0 && stats.done === stats.total && prevDoneRef.current < stats.total) {
      setAnnouncement(`Migration complete: all ${stats.total} files migrated.`);
    }
    prevDoneRef.current = stats.done;
  }, [stats.done, stats.total]);

  const handleRetryClick = (file: MigrationFile) => {
    setAnnouncement(`Retrying ${file.path} with agent.`);
    onRetry?.(file.id);
  };

  const handleTakeOverClick = (file: MigrationFile) => {
    setAnnouncement(`Took over ${file.path}. Unblocking dependent files.`);
    onTakeOver?.(file.id);
  };

  return (
    <section
      className={`felt-cm-root ${className}`.trim()}
      aria-label={title}
      data-reduced={reduced ? 'true' : 'false'}
    >
      <header className="felt-cm-header">
        <div className="felt-cm-title-wrap">
          <div className="felt-cm-title-row">
            <GitBranch size={14} aria-hidden="true" className="felt-cm-title-ico" />
            <h3 className="felt-cm-title">{title}</h3>
            {subtitle && (
              <>
                <span className="felt-cm-sep" aria-hidden="true">|</span>
                <span className="felt-cm-subtitle">{subtitle}</span>
              </>
            )}
          </div>
        </div>

        <div className="felt-cm-summary">
          <span className="felt-cm-count">
            <strong>{stats.done}</strong>/{stats.total}
          </span>
          <span className="felt-cm-pct">{stats.pct}%</span>
          {onReset && (
            <button
              type="button"
              className="felt-cm-icon-btn"
              onClick={onReset}
              aria-label="Reset migration demo"
              title="Reset demo"
            >
              <RotateCcw size={13} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Progress bar */}
      <div
        className="felt-cm-progress-track"
        role="progressbar"
        aria-valuenow={stats.pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Migration progress"
      >
        <div
          className="felt-cm-progress-fill"
          data-has-failure={stats.failed > 0 ? 'true' : 'false'}
          style={{ width: `${stats.pct}%` }}
        />
      </div>

      {/* Dependency rows (bottom row = foundation, top row = entrypoints) */}
      <div
        className="felt-cm-grid"
        role="group"
        aria-label="Files grouped by import layer from bottom to top"
        onPointerLeave={() => setHoveredId(null)}
      >
        {rows.map((r) => (
          <div key={r.row} className="felt-cm-row">
            <span className="felt-cm-row-label" aria-hidden="true">
              {r.label}
            </span>
            <div className="felt-cm-squares">
              {r.items.map((file) => {
                const isSelected = selectedId === file.id;
                const isRoot = highlightedChain?.rootId === file.id;
                const isDependent = highlightedChain?.dependents.has(file.id) ?? false;
                const isLit = isRoot || isDependent;
                const isDimmed = highlightedChain !== null && !isLit;

                return (
                  <button
                    key={file.id}
                    type="button"
                    className="felt-cm-sq"
                    data-status={file.status}
                    data-selected={isSelected ? 'true' : 'false'}
                    data-lit={isLit ? highlightedChain?.mode : 'none'}
                    data-dimmed={isDimmed ? 'true' : 'false'}
                    aria-pressed={isSelected}
                    aria-label={`${file.path}: ${STATUS_LABEL[file.status]}`}
                    title={`${file.path} · ${STATUS_LABEL[file.status]}`}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setHoveredId(file.id);
                    }}
                    onFocus={() => setHoveredId(file.id)}
                    onBlur={() => setHoveredId((cur) => (cur === file.id ? null : cur))}
                    onClick={() => setSelectedId(file.id)}
                  >
                    {file.status === 'failed' && (
                      <span className="felt-cm-sq-dot" aria-hidden="true" />
                    )}
                    {file.status === 'manual' && (
                      <Check size={11} strokeWidth={2.5} aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Direction legend */}
      <div className="felt-cm-legend">
        <span className="felt-cm-legend-dir">↑ Migrating bottom-up</span>
        <div className="felt-cm-legend-keys">
          <span className="felt-cm-key">
            <span className="felt-cm-key-swatch" data-status="done" /> Done
          </span>
          <span className="felt-cm-key">
            <span className="felt-cm-key-swatch" data-status="running" /> Active
          </span>
          <span className="felt-cm-key">
            <span className="felt-cm-key-swatch" data-status="failed" /> Failed
          </span>
          <span className="felt-cm-key">
            <span className="felt-cm-key-swatch" data-status="blocked" /> Held back
          </span>
        </div>
      </div>

      {/* Inspector / action bar for selected or hovered file */}
      {activeFile && (
        <div className="felt-cm-inspector" data-status={activeFile.status}>
          <div className="felt-cm-insp-top">
            <div className="felt-cm-insp-meta">
              <code className="felt-cm-insp-path">{activeFile.path}</code>
              <span className="felt-cm-insp-badge" data-status={activeFile.status}>
                {activeFile.status === 'failed' && (
                  <AlertCircle size={11} aria-hidden="true" />
                )}
                {STATUS_LABEL[activeFile.status]}
              </span>
            </div>

            {activeFile.status === 'failed' && (
              <div className="felt-cm-actions">
                {onRetry && (
                  <button
                    type="button"
                    className="felt-cm-btn felt-cm-btn--secondary"
                    onClick={() => handleRetryClick(activeFile)}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                )}
                {onTakeOver && (
                  <button
                    type="button"
                    className="felt-cm-btn felt-cm-btn--primary"
                    onClick={() => handleTakeOverClick(activeFile)}
                  >
                    <UserCheck size={12} aria-hidden="true" />
                    <span>Take over</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <p className="felt-cm-insp-desc">
            {activeFile.status === 'failed' && activeFile.error
              ? activeFile.error
              : activeFile.status === 'blocked'
                ? `Waiting on ${activeFile.deps?.join(', ') || 'an upstream file'} before migrating.`
                : activeFile.deps && activeFile.deps.length > 0
                  ? `Imports ${activeFile.deps.length} upstream ${activeFile.deps.length === 1 ? 'file' : 'files'}.`
                  : 'Foundation module (no internal imports).'}
          </p>
        </div>
      )}

      <div role="status" aria-live="polite" className="felt-cm-sr">
        {announcement}
      </div>

      <style>{`
        .felt-cm-root {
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

        .felt-cm-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .felt-cm-title-wrap {
          min-width: 0;
        }
        .felt-cm-title-row {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-width: 0;
          max-width: 100%;
        }
        .felt-cm-title-ico {
          color: var(--accent-blue);
          flex-shrink: 0;
        }
        .felt-cm-title {
          margin: 0;
          font-size: 0.875rem;
          font-weight: 600;
          letter-spacing: -0.015em;
          white-space: nowrap;
        }
        .felt-cm-sep {
          color: var(--fg-faint);
          font-size: 0.8125rem;
          flex-shrink: 0;
          user-select: none;
        }
        .felt-cm-subtitle {
          font-size: 0.8125rem;
          color: var(--fg-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          min-width: 0;
        }

        .felt-cm-summary {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
          font-variant-numeric: tabular-nums;
        }
        .felt-cm-count {
          font-size: 0.75rem;
          color: var(--fg-muted);
        }
        .felt-cm-count strong {
          color: var(--fg);
          font-weight: 600;
        }
        .felt-cm-pct {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--fg);
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--soft-bg);
        }
        .felt-cm-icon-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 26px;
          border-radius: 6px;
          border: 1px solid var(--inset-border);
          background: var(--inset-bg);
          color: var(--fg-muted);
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-cm-icon-btn:hover {
            color: var(--fg);
            border-color: var(--card-border);
          }
        }
        .felt-cm-icon-btn:active {
          transform: scale(0.94);
        }
        .felt-cm-icon-btn:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-cm-progress-track {
          width: 100%;
          height: 4px;
          border-radius: 999px;
          background: var(--inset-bg);
          overflow: hidden;
        }
        .felt-cm-progress-fill {
          height: 100%;
          border-radius: 999px;
          background: var(--status-paid);
          transition: width 260ms var(--ease-out), background-color 200ms var(--ease-out);
        }
        .felt-cm-progress-fill[data-has-failure="true"] {
          background: var(--accent-blue);
        }

        .felt-cm-grid {
          display: flex;
          flex-direction: column;
          gap: 7px;
          padding: 12px;
          border-radius: 10px;
          background: var(--inset-bg);
          border: 1px solid var(--inset-border);
        }
        .felt-cm-row {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .felt-cm-row-label {
          width: 58px;
          flex-shrink: 0;
          font-size: 0.6875rem;
          font-weight: 500;
          color: var(--fg-muted);
          text-align: right;
          font-variant-numeric: tabular-nums;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .felt-cm-squares {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          min-width: 0;
        }

        .felt-cm-sq {
          position: relative;
          width: 24px;
          height: 24px;
          padding: 0;
          border-radius: 5px;
          border: 1px solid var(--inset-border);
          background: var(--card-bg);
          color: var(--fg);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition:
            opacity 180ms var(--ease-out),
            transform 140ms var(--ease-out),
            border-color 160ms var(--ease-out),
            background-color 180ms var(--ease-out),
            box-shadow 180ms var(--ease-out);
        }
        .felt-cm-sq[data-status="done"] {
          background: color-mix(in srgb, var(--status-paid) 22%, var(--card-bg));
          border-color: color-mix(in srgb, var(--status-paid) 45%, transparent);
        }
        .felt-cm-sq[data-status="manual"] {
          background: color-mix(in srgb, var(--status-paid) 28%, var(--card-bg));
          border-color: var(--status-paid);
          color: var(--status-paid);
        }
        .felt-cm-sq[data-status="running"] {
          background: color-mix(in srgb, var(--accent-blue) 26%, var(--card-bg));
          border-color: var(--accent-blue);
          animation: felt-cm-pulse 1.2s ease-in-out infinite;
        }
        .felt-cm-sq[data-status="pending"] {
          background: var(--card-bg);
          border-color: var(--inset-border);
        }
        .felt-cm-sq[data-status="blocked"] {
          background: var(--card-bg);
          border-color: var(--card-border);
          border-style: dashed;
        }
        .felt-cm-sq[data-status="failed"] {
          background: var(--status-overdue);
          border-color: var(--status-overdue);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--status-overdue) 20%, transparent);
        }
        .felt-cm-sq-dot {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          background: var(--ink-fg);
        }

        /* Lit chain when a failed or hovered file holds back dependents */
        .felt-cm-sq[data-lit="failure"]:not([data-status="failed"]) {
          border-style: solid;
          border-color: var(--status-overdue);
          background: color-mix(in srgb, var(--status-overdue) 16%, var(--card-bg));
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--status-overdue) 16%, transparent);
        }
        .felt-cm-sq[data-lit="inspect"][data-selected="false"] {
          border-color: var(--accent-blue);
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-blue) 18%, transparent);
        }
        .felt-cm-sq[data-selected="true"]:not([data-status="failed"]) {
          border-color: var(--fg);
        }
        .felt-cm-sq[data-dimmed="true"] {
          opacity: 0.24;
        }

        @media (hover: hover) and (pointer: fine) {
          .felt-cm-sq:hover {
            transform: translateY(-1px);
          }
        }
        .felt-cm-sq:active {
          transform: scale(0.92);
        }
        .felt-cm-sq:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        @keyframes felt-cm-pulse {
          0%, 100% {
            box-shadow: 0 0 0 0 color-mix(in srgb, var(--accent-blue) 35%, transparent);
          }
          50% {
            box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent-blue) 0%, transparent);
          }
        }

        .felt-cm-legend {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
          font-size: 0.6875rem;
          color: var(--fg-muted);
        }
        .felt-cm-legend-dir {
          font-weight: 500;
        }
        .felt-cm-legend-keys {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .felt-cm-key {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .felt-cm-key-swatch {
          width: 9px;
          height: 9px;
          border-radius: 2.5px;
          border: 1px solid var(--inset-border);
          background: var(--card-bg);
        }
        .felt-cm-key-swatch[data-status="done"] {
          background: color-mix(in srgb, var(--status-paid) 28%, var(--card-bg));
          border-color: var(--status-paid);
        }
        .felt-cm-key-swatch[data-status="running"] {
          background: color-mix(in srgb, var(--accent-blue) 30%, var(--card-bg));
          border-color: var(--accent-blue);
        }
        .felt-cm-key-swatch[data-status="failed"] {
          background: var(--status-overdue);
          border-color: var(--status-overdue);
        }
        .felt-cm-key-swatch[data-status="blocked"] {
          border-style: dashed;
          border-color: var(--status-overdue);
          background: color-mix(in srgb, var(--status-overdue) 14%, var(--card-bg));
        }

        .felt-cm-inspector {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 11px 13px;
          border-radius: 10px;
          background: var(--inset-bg);
          border: 1px solid var(--inset-border);
        }
        .felt-cm-inspector[data-status="failed"] {
          border-color: color-mix(in srgb, var(--status-overdue) 35%, transparent);
          background: color-mix(in srgb, var(--status-overdue) 6%, var(--inset-bg));
        }
        .felt-cm-insp-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: wrap;
        }
        .felt-cm-insp-meta {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          flex-wrap: wrap;
        }
        .felt-cm-insp-path {
          font-family: var(--font-mono);
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--fg);
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .felt-cm-insp-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.6875rem;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 6px;
          background: var(--soft-bg);
          color: var(--fg-muted);
        }
        .felt-cm-insp-badge[data-status="failed"] {
          color: var(--status-overdue);
          background: color-mix(in srgb, var(--status-overdue) 14%, transparent);
        }
        .felt-cm-insp-badge[data-status="done"],
        .felt-cm-insp-badge[data-status="manual"] {
          color: var(--status-paid);
          background: color-mix(in srgb, var(--status-paid) 14%, transparent);
        }
        .felt-cm-insp-badge[data-status="running"] {
          color: var(--accent-blue);
          background: color-mix(in srgb, var(--accent-blue) 14%, transparent);
        }
        .felt-cm-insp-desc {
          margin: 0;
          font-size: 0.75rem;
          color: var(--fg-muted);
          line-height: 1.45;
        }

        .felt-cm-actions {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .felt-cm-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-height: 28px;
          padding: 4px 10px;
          border-radius: 7px;
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: transform 140ms var(--ease-out), opacity 140ms var(--ease-out), border-color 140ms var(--ease-out);
        }
        .felt-cm-btn--secondary {
          background: var(--card-bg);
          color: var(--fg);
          border: 1px solid var(--card-border);
        }
        .felt-cm-btn--primary {
          background: var(--ink-bg);
          color: var(--ink-fg);
          border: 1px solid transparent;
        }
        .felt-cm-btn:active {
          transform: scale(0.96);
        }
        .felt-cm-btn:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-cm-sr {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
        }

        @media (prefers-reduced-motion: reduce) {
          .felt-cm-sq[data-status="running"] {
            animation: none;
          }
          .felt-cm-sq:hover,
          .felt-cm-sq:active,
          .felt-cm-btn:active,
          .felt-cm-icon-btn:active {
            transform: none;
          }
          .felt-cm-progress-fill {
            transition: none;
          }
        }

        @container (max-width: 420px) {
          .felt-cm-sep,
          .felt-cm-subtitle {
            display: none;
          }
          .felt-cm-row-label {
            width: 44px;
          }
        }
      `}</style>
    </section>
  );
};

const INITIAL_FILES: MigrationFile[] = [
  // Row 0 — Foundation
  { id: 'env', path: 'lib/env.ts', row: 0, status: 'done' },
  { id: 'tokens', path: 'lib/tokens.ts', row: 0, status: 'done' },
  { id: 'cn', path: 'lib/cn.ts', row: 0, status: 'done' },
  { id: 'date', path: 'lib/date.ts', row: 0, status: 'done' },
  { id: 'errors', path: 'lib/errors.ts', row: 0, status: 'done' },
  { id: 'crypto', path: 'lib/crypto.ts', row: 0, status: 'done' },
  { id: 'logger', path: 'lib/logger.ts', row: 0, status: 'done' },

  // Row 1 — Core
  { id: 'useMedia', path: 'hooks/useMedia.ts', row: 1, deps: ['env'], status: 'done' },
  { id: 'client', path: 'api/client.ts', row: 1, deps: ['env', 'errors'], status: 'done' },
  {
    id: 'auth',
    path: 'api/auth.ts',
    row: 1,
    deps: ['client', 'crypto'],
    status: 'failed',
    error: 'TypeError: legacy-jwt signature mismatch in strict mode (line 42).',
  },
  { id: 'cache', path: 'api/cache.ts', row: 1, deps: ['client'], status: 'done' },
  { id: 'prefs', path: 'store/prefs.ts', row: 1, deps: ['tokens'], status: 'done' },
  { id: 'telemetry', path: 'lib/telemetry.ts', row: 1, deps: ['logger'], status: 'done' },

  // Row 2 — Primitives & Services
  { id: 'btn', path: 'ui/Button.tsx', row: 2, deps: ['cn', 'tokens'], status: 'done' },
  { id: 'dialog', path: 'ui/Dialog.tsx', row: 2, deps: ['btn', 'useMedia'], status: 'done' },
  { id: 'billingSvc', path: 'services/billing.ts', row: 2, deps: ['client', 'date'], status: 'done' },
  { id: 'usersSvc', path: 'services/users.ts', row: 2, deps: ['auth', 'cache'], status: 'blocked' },
  { id: 'orgSvc', path: 'services/orgs.ts', row: 2, deps: ['auth'], status: 'blocked' },
  { id: 'auditSvc', path: 'services/audit.ts', row: 2, deps: ['telemetry', 'date'], status: 'running' },

  // Row 3 — Features
  { id: 'authGate', path: 'features/AuthGate.tsx', row: 3, deps: ['usersSvc', 'dialog'], status: 'blocked' },
  { id: 'billingForm', path: 'features/BillingForm.tsx', row: 3, deps: ['billingSvc', 'btn'], status: 'done' },
  { id: 'teamList', path: 'features/TeamList.tsx', row: 3, deps: ['usersSvc', 'orgSvc'], status: 'blocked' },
  { id: 'prefsPanel', path: 'features/PrefsPanel.tsx', row: 3, deps: ['prefs', 'btn'], status: 'pending' },
  { id: 'auditLog', path: 'features/AuditLog.tsx', row: 3, deps: ['auditSvc'], status: 'pending' },

  // Row 4 — App Routes
  { id: 'layout', path: 'app/layout.tsx', row: 4, deps: ['authGate', 'prefsPanel'], status: 'blocked' },
  { id: 'dashPage', path: 'app/page.tsx', row: 4, deps: ['layout', 'auditLog'], status: 'blocked' },
  { id: 'billPage', path: 'app/billing/page.tsx', row: 4, deps: ['billingForm'], status: 'pending' },
  { id: 'teamPage', path: 'app/team/page.tsx', row: 4, deps: ['teamList'], status: 'blocked' },
];

const ROW_LABELS = ['Core lib', 'Hooks/API', 'Services', 'Features', 'App'];

export const CodebaseMigrationDemo: React.FC = () => {
  const [files, setFiles] = useState<MigrationFile[]>(INITIAL_FILES);

  // Advance bottom-up whenever there are runnable pending/running files
  useEffect(() => {
    const timer = window.setInterval(() => {
      setFiles((prev) => {
        const byId = new Map(prev.map((f) => [f.id, f]));
        const next = prev.map((f) => ({ ...f }));
        let changed = false;

        // Complete any currently running file
        for (const f of next) {
          if (f.status === 'running') {
            f.status = 'done';
            changed = true;
          }
        }

        // Unblock any blocked file whose deps are all done/manual
        for (const f of next) {
          if (f.status === 'blocked') {
            const deps = f.deps ?? [];
            const hasFailedDep = deps.some((d) => {
              const depFile = byId.get(d);
              return depFile?.status === 'failed' || depFile?.status === 'blocked';
            });
            if (!hasFailedDep) {
              f.status = 'pending';
              changed = true;
            }
          }
        }

        // Start up to 2 lowest-row pending files whose deps are all done/manual
        const ready = next
          .filter((f) => {
            if (f.status !== 'pending') return false;
            return (f.deps ?? []).every((d) => {
              const dep = next.find((x) => x.id === d);
              return dep?.status === 'done' || dep?.status === 'manual';
            });
          })
          .sort((a, b) => a.row - b.row);

        for (const f of ready.slice(0, 2)) {
          f.status = 'running';
          changed = true;
        }

        return changed ? next : prev;
      });
    }, 650);

    return () => window.clearInterval(timer);
  }, []);

  const handleRetry = (fileId: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, status: 'running', error: undefined } : f))
    );
  };

  const handleTakeOver = (fileId: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, status: 'manual', error: undefined } : f))
    );
  };

  const handleReset = () => {
    setFiles(INITIAL_FILES.map((f) => ({ ...f })));
  };

  return (
    <CodebaseMigration
      files={files}
      rowLabels={ROW_LABELS}
      onRetry={handleRetry}
      onTakeOver={handleTakeOver}
      onReset={handleReset}
    />
  );
};
