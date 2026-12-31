import React, { useEffect, useRef, useState } from 'react';
import { Check, Lock } from 'lucide-react';

export const HoldToConfirmDemo: React.FC = () => {
  const [phase, setPhase] = useState<'idle' | 'holding' | 'done'>('idle');
  const [progress, setProgress] = useState(0);
  const [armed, setArmed] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const resetTimerRef = useRef<number | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const DURATION = 1000;

  const stopLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const cancelHold = () => {
    stopLoop();
    setPhase((p) => {
      if (p === 'holding') {
        setProgress(0);
        return 'idle';
      }
      return p;
    });
  };

  const commit = () => {
    stopLoop();
    setProgress(1);
    setPhase('done');
    setArmed(false);
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    resetTimerRef.current = window.setTimeout(() => {
      setPhase('idle');
      setProgress(0);
    }, 1700);
  };

  const startHold = () => {
    if (phase !== 'idle') return;
    setPhase('holding');
    startRef.current = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(1, (now - startRef.current) / DURATION);
      setProgress(pct);
      if (pct >= 1) {
        commit();
      } else {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => () => {
    stopLoop();
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
  }, []);

  const clipPct = Math.max(0, 100 - progress * 100);

  return (
    <div className="felt-card" style={{ width: '100%', maxWidth: '370px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 600 }}>Supplier payout</div>
          <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)', marginTop: '2px' }}>Operating •• 4021</div>
        </div>
        <span style={{ fontSize: '12px', color: 'var(--fg-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Lock size={12} /> Verified
        </span>
      </div>

      <div className="felt-inset" style={{ padding: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '13.5px', fontWeight: 550 }}>AWS Cloud Services</div>
          <div style={{ fontSize: '12px', color: 'var(--fg-muted)', marginTop: '2px' }}>Due today · 5:00 PM ET</div>
        </div>
        <div style={{ fontSize: '16px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>$9,840.00</div>
      </div>

      <button
        ref={btnRef}
        type="button"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          startHold();
        }}
        onPointerMove={(e) => {
          if (phase !== 'holding') return;
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
            cancelHold();
          }
        }}
        onPointerUp={cancelHold}
        onPointerCancel={cancelHold}
        onBlur={cancelHold}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            startHold();
          } else if (e.key === 'Escape') {
            cancelHold();
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') cancelHold();
        }}
        onClick={(e) => {
          if (e.detail === 0 && phase === 'idle') {
            if (!armed) setArmed(true);
            else commit();
          }
        }}
        style={{
          position: 'relative',
          overflow: 'hidden',
          width: '100%',
          height: '42px',
          borderRadius: '999px',
          border: '1px solid var(--stage-border)',
          background: phase === 'done' ? 'var(--status-paid)' : 'var(--soft-bg)',
          color: phase === 'done' ? '#09140d' : 'var(--fg)',
          fontSize: '13.5px',
          fontWeight: 550,
          cursor: 'pointer',
          userSelect: 'none',
          transition: 'background-color 200ms var(--ease-out), scale 150ms var(--ease-out)',
        }}
      >
        {phase !== 'done' && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'var(--ink-bg)',
              clipPath: `inset(0 ${clipPct}% 0 0)`,
              transition: phase === 'idle' ? 'clip-path 180ms var(--ease-out)' : 'none',
            }}
          />
        )}

        <span
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            transform: phase === 'done' ? 'translateY(0)' : 'translateY(0)',
          }}
        >
          {phase === 'done' ? (
            <>
              <Check size={15} strokeWidth={2.3} /> Paid out
            </>
          ) : armed ? (
            'Press again to pay out'
          ) : (
            'Hold to pay out'
          )}
        </span>

        {phase !== 'done' && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 2,
              display: 'grid',
              placeItems: 'center',
              color: 'var(--ink-fg)',
              clipPath: `inset(0 ${clipPct}% 0 0)`,
              transition: phase === 'idle' ? 'clip-path 180ms var(--ease-out)' : 'none',
            }}
          >
            Hold to pay out
          </span>
        )}
      </button>

      <div style={{ fontSize: '11.5px', color: 'var(--fg-muted)', textAlign: 'center' }}>
        {phase === 'holding'
          ? 'Let go to cancel · funds leave today at 5:00 PM ET'
          : phase === 'done'
            ? 'Payout scheduled · Operating •• 4021'
            : 'Press and hold (or Space / Enter) for 1s'}
      </div>
    </div>
  );
};
