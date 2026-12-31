import React, { useState } from 'react';
import { Copy, Check, Star, Bell, Download, Share2 } from 'lucide-react';

export const IconButtonDemo: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [starred, setStarred] = useState(false);
  const [unread, setUnread] = useState(true);

  return (
    <div className="felt-card" style={{ padding: '14px 18px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
      <button
        type="button"
        aria-label="Copy link"
        onClick={() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1400);
        }}
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '999px',
          border: 0,
          background: copied ? 'var(--soft-bg)' : 'transparent',
          color: copied ? 'var(--status-paid)' : 'var(--fg)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
      </button>

      <button
        type="button"
        aria-label="Star"
        aria-pressed={starred}
        onClick={() => setStarred((s) => !s)}
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '999px',
          border: 0,
          background: 'transparent',
          color: starred ? '#f59e0b' : 'var(--fg)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <Star size={16} fill={starred ? 'currentColor' : 'none'} />
      </button>

      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setUnread((u) => !u)}
        style={{
          position: 'relative',
          width: '36px',
          height: '36px',
          borderRadius: '999px',
          border: 0,
          background: 'transparent',
          color: 'var(--fg)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <Bell size={16} />
        <span
          style={{
            position: 'absolute',
            top: '7px',
            right: '8px',
            width: '7px',
            height: '7px',
            borderRadius: '999px',
            background: '#ef4444',
            transform: unread ? 'scale(1)' : 'scale(0)',
            transition: 'transform 160ms var(--ease-spring)',
          }}
        />
      </button>

      <button
        type="button"
        aria-label="Download"
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '999px',
          border: 0,
          background: 'transparent',
          color: 'var(--fg-muted)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <Download size={16} />
      </button>

      <button
        type="button"
        aria-label="Share"
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '999px',
          border: 0,
          background: 'transparent',
          color: 'var(--fg-muted)',
          display: 'grid',
          placeItems: 'center',
          cursor: 'pointer',
        }}
      >
        <Share2 size={16} />
      </button>
    </div>
  );
};
