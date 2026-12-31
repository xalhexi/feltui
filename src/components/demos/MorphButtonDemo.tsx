import React, { useState } from 'react';
import { Check, Loader2, Send, AlertCircle } from 'lucide-react';

export const MorphButtonDemo: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'error'>('idle');
  const [shouldFail, setShouldFail] = useState(false);

  const run = () => {
    if (status === 'working' || status === 'done') return;
    setStatus('working');
    window.setTimeout(() => {
      if (shouldFail) {
        setStatus('error');
        setShouldFail(false);
      } else {
        setStatus('done');
        window.setTimeout(() => setStatus('idle'), 1600);
      }
    }, 1100);
  };

  return (
    <div className="felt-card" style={{ width: '100%', maxWidth: '360px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: '#5e6ad2',
              display: 'grid',
              placeItems: 'center',
              color: '#fff',
              fontSize: '13px',
              fontWeight: 700,
            }}
          >
            L
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600 }}>Linear · INV-209</div>
            <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>Pro workspace · 12 seats</div>
          </div>
        </div>
        <div style={{ fontSize: '14px', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>$192.00</div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <label style={{ fontSize: '12px', color: 'var(--fg-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input type="checkbox" checked={shouldFail} onChange={(e) => setShouldFail(e.target.checked)} />
          Simulate error
        </label>

        <button
          type="button"
          onClick={run}
          aria-busy={status === 'working'}
          style={{
            height: '36px',
            padding: '0 16px',
            borderRadius: '999px',
            border: '1px solid transparent',
            background:
              status === 'done'
                ? 'var(--status-paid)'
                : status === 'error'
                  ? 'rgba(239,68,68,0.16)'
                  : 'var(--ink-bg)',
            color:
              status === 'done'
                ? '#09140d'
                : status === 'error'
                  ? 'var(--status-overdue)'
                  : 'var(--ink-fg)',
            fontSize: '13px',
            fontWeight: 550,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            cursor: status === 'working' ? 'wait' : 'pointer',
            transition: 'all 260ms var(--ease-swift)',
          }}
        >
          {status === 'idle' && (
            <>
              <Send size={14} /> Send invoice
            </>
          )}
          {status === 'working' && (
            <>
              <Loader2 size={14} className="spin" style={{ animation: 'spin 0.9s linear infinite' }} /> Sending
            </>
          )}
          {status === 'done' && (
            <>
              <Check size={15} strokeWidth={2.3} /> Sent
            </>
          )}
          {status === 'error' && (
            <>
              <AlertCircle size={14} /> Try again
            </>
          )}
        </button>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};
