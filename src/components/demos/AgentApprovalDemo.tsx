import React, { useState } from 'react';
import { ShieldCheck, Check, X } from 'lucide-react';

export const AgentApprovalDemo: React.FC = () => {
  const [decision, setDecision] = useState<'pending' | 'once' | 'always' | 'deny'>('pending');

  return (
    <div className="felt-card" style={{ width: '100%', maxWidth: '370px', padding: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ShieldCheck size={16} style={{ color: 'var(--status-paid)' }} />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>Ledger agent</span>
        </div>
        <span
          style={{
            fontSize: '11px',
            fontWeight: 550,
            padding: '2px 8px',
            borderRadius: '999px',
            background: 'rgba(74, 222, 128, 0.14)',
            color: 'var(--status-paid)',
          }}
        >
          Low risk
        </span>
      </div>

      <div>
        <div style={{ fontSize: '15px', fontWeight: 600 }}>Pay 3 invoices</div>
        <div style={{ fontSize: '12.5px', color: 'var(--fg-muted)', marginTop: '3px' }}>
          Sends $4,860.00 to three verified vendors via Operating •• 4021.
        </div>
      </div>

      {decision === 'pending' ? (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="felt-btn felt-btn--primary felt-btn--sm" onClick={() => setDecision('once')}>
            Allow once
          </button>
          <button type="button" className="felt-btn felt-btn--secondary felt-btn--sm" onClick={() => setDecision('always')}>
            Always allow
          </button>
          <button
            type="button"
            className="felt-btn felt-btn--secondary felt-btn--sm"
            style={{ color: 'var(--status-overdue)' }}
            onClick={() => setDecision('deny')}
          >
            Deny
          </button>
        </div>
      ) : (
        <div
          className="felt-inset"
          style={{
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12.5px',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: decision === 'deny' ? 'var(--status-overdue)' : 'var(--status-paid)', fontWeight: 550 }}>
            {decision === 'deny' ? <X size={14} /> : <Check size={14} />}
            {decision === 'once' ? 'Allowed once' : decision === 'always' ? 'Always allowed' : 'Denied'}
          </span>
          <button
            type="button"
            onClick={() => setDecision('pending')}
            style={{ border: 0, background: 'transparent', color: 'var(--fg-muted)', fontSize: '12px', cursor: 'pointer' }}
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
};
