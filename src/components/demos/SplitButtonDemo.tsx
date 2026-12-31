import React, { useState } from 'react';
import { ChevronDown, Send, Clock, Archive, Trash2 } from 'lucide-react';

export const SplitButtonDemo: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('Ready to send to 4 recipients');

  const items = [
    { label: 'Schedule send', shortcut: '⌘⇧S', Icon: Clock, danger: false },
    { label: 'Send and archive', shortcut: '⌘⇧↵', Icon: Archive, danger: false },
    { label: 'Discard draft', shortcut: '', Icon: Trash2, danger: true },
  ];

  return (
    <div className="felt-card" style={{ width: '100%', maxWidth: '370px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div>
        <div style={{ fontSize: '14px', fontWeight: 600 }}>Q4 Launch Update</div>
        <div style={{ fontSize: '12px', color: 'var(--fg-muted)', marginTop: '2px' }}>{status}</div>
      </div>

      <div style={{ position: 'relative', display: 'inline-flex', alignSelf: 'flex-end' }}>
        <div style={{ display: 'inline-flex', borderRadius: '999px', overflow: 'hidden', background: 'var(--ink-bg)', color: 'var(--ink-fg)' }}>
          <button
            type="button"
            onClick={() => {
              setStatus('Sent to 4 recipients');
              setOpen(false);
            }}
            style={{
              border: 0,
              background: 'transparent',
              color: 'inherit',
              height: '36px',
              padding: '0 14px',
              fontSize: '13px',
              fontWeight: 550,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              cursor: 'pointer',
            }}
          >
            <Send size={13} /> Send
          </button>
          <span style={{ width: '1px', background: 'rgba(128,128,128,0.3)' }} />
          <button
            type="button"
            aria-label="More send options"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            style={{
              border: 0,
              background: 'transparent',
              color: 'inherit',
              width: '34px',
              height: '36px',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <ChevronDown size={14} style={{ transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 180ms var(--ease-out)' }} />
          </button>
        </div>

        {open && (
          <div
            className="felt-card"
            style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              minWidth: '210px',
              padding: '5px',
              borderRadius: '12px',
              zIndex: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            {items.map(({ label, shortcut, Icon, danger }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setStatus(`${label} selected`);
                  setOpen(false);
                }}
                style={{
                  border: 0,
                  background: 'transparent',
                  color: danger ? 'var(--status-overdue)' : 'var(--fg)',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Icon size={13} /> {label}
                </span>
                {shortcut && <span style={{ fontSize: '11px', color: 'var(--fg-muted)', fontFamily: 'var(--font-mono)' }}>{shortcut}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
