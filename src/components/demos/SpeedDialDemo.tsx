import React, { useEffect, useRef, useState } from 'react';
import { Plus, FileText, User, Receipt, CheckCircle2 } from 'lucide-react';

export const SpeedDialDemo: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [dir, setDir] = useState<'up' | 'left'>('up');
  const [toast, setToast] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (open && wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const actions = [
    { id: 'invoice', label: 'New invoice', result: 'Draft INV-2062 started', Icon: FileText, delay: '0ms' },
    { id: 'client', label: 'New client', result: 'New client draft opened', Icon: User, delay: '30ms' },
    { id: 'receipt', label: 'Scan receipt', result: 'Receipt scanner ready', Icon: Receipt, delay: '60ms' },
  ];

  const pick = (res: string) => {
    setToast(res);
    setOpen(false);
    window.setTimeout(() => setToast(null), 2600);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', width: '100%' }}>
      <div
        className="felt-card"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '370px',
          minHeight: '420px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ fontSize: '15px', fontWeight: 600 }}>Invoices</div>
          <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>Stacks Books · October 2026</div>
        </div>
        <div>
          <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>Outstanding</div>
          <div style={{ fontSize: '28px', fontWeight: 500, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>$18,240.00</div>
          <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>7 open · 2 overdue</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {[
            { name: 'Calendly', meta: 'INV-2051 · Due Oct 31', amt: '$3,180.00', status: 'Due in 7 days', tone: 'var(--fg-muted)' },
            { name: 'Notion', meta: 'INV-2049 · Due Oct 20', amt: '$2,150.00', status: 'Overdue', tone: 'var(--status-overdue)' },
            { name: 'Spotify', meta: 'INV-2046 · Paid Oct 22', amt: '$960.00', status: 'Paid', tone: 'var(--status-paid)' },
          ].map((row, idx) => (
            <div
              key={row.name}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom: idx < 2 ? '1px solid var(--row-divider)' : 'none',
              }}
            >
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: 550 }}>{row.name}</div>
                <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>{row.meta}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '13.5px', fontWeight: 550, fontVariantNumeric: 'tabular-nums' }}>{row.amt}</div>
                <div style={{ fontSize: '12px', color: row.tone }}>{row.status}</div>
              </div>
            </div>
          ))}
        </div>

        {toast && (
          <div
            role="status"
            style={{
              position: 'absolute',
              left: '18px',
              bottom: '24px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '6px 12px',
              borderRadius: '999px',
              background: 'var(--soft-bg)',
              border: '1px solid var(--stage-border)',
              fontSize: '12px',
              fontWeight: 500,
            }}
          >
            <CheckCircle2 size={14} style={{ color: 'var(--status-paid)' }} />
            <span>{toast}</span>
          </div>
        )}

        <div ref={wrapRef} style={{ position: 'absolute', right: '18px', bottom: '18px' }}>
          <div
            style={{
              position: 'absolute',
              ...(dir === 'up'
                ? { bottom: '58px', right: '4px', flexDirection: 'column-reverse', alignItems: 'flex-end', gap: '8px' }
                : { bottom: '4px', right: '58px', flexDirection: 'row-reverse', alignItems: 'flex-end', gap: '10px' }),
              display: 'flex',
              pointerEvents: open ? 'auto' : 'none',
            }}
          >
            {actions.map(({ id, label, result, Icon, delay }) => (
              <button
                key={id}
                type="button"
                onClick={() => pick(result)}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  minHeight: '44px',
                  display: 'inline-flex',
                  flexDirection: dir === 'left' ? 'column' : 'row',
                  alignItems: 'center',
                  gap: dir === 'left' ? '5px' : '10px',
                  cursor: 'pointer',
                  opacity: open ? 1 : 0,
                  transform: open ? 'translate3d(0,0,0) scale(1)' : dir === 'up' ? 'translateY(12px) scale(0.92)' : 'translateX(12px) scale(0.92)',
                  transition: `opacity 240ms var(--ease-out) ${open ? delay : '0ms'}, transform 280ms var(--ease-spring) ${open ? delay : '0ms'}`,
                }}
              >
                <span
                  style={{
                    background: 'var(--card-bg)',
                    border: '1px solid var(--card-border)',
                    boxShadow: 'var(--card-shadow)',
                    color: 'var(--fg)',
                    borderRadius: '999px',
                    padding: dir === 'left' ? '4px 9px' : '6px 12px',
                    fontSize: dir === 'left' ? '11.5px' : '12.5px',
                    fontWeight: 550,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {label}
                </span>
                <span
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '999px',
                    background: 'var(--card-bg)',
                    border: '1px solid var(--card-border)',
                    boxShadow: 'var(--card-shadow)',
                    color: 'var(--fg)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Icon size={16} />
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label={open ? 'Close create actions' : 'Create action'}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '999px',
              border: '1px solid var(--stage-border)',
              background: 'var(--ink-bg)',
              color: 'var(--ink-fg)',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
            }}
          >
            <Plus
              size={20}
              style={{
                transform: open ? 'rotate(45deg)' : 'rotate(0deg)',
                transition: 'transform 240ms var(--ease-spring)',
              }}
            />
          </button>
        </div>
      </div>

      <div className="felt-seg" role="group" aria-label="Direction">
        <button type="button" className="felt-seg-btn" aria-pressed={dir === 'up'} onClick={() => { setOpen(false); setDir('up'); }}>
          Up
        </button>
        <button type="button" className="felt-seg-btn" aria-pressed={dir === 'left'} onClick={() => { setOpen(false); setDir('left'); }}>
          Left
        </button>
      </div>
    </div>
  );
};
