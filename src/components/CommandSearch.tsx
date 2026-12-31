import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import { ALL_COMPONENTS, ComponentItem } from '../data/catalog';

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
  onSelect: (slug: string) => void;
}

export const CommandSearch: React.FC<CommandSearchProps> = ({ open, onClose, onSelect }) => {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo<ComponentItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ALL_COMPONENTS.slice(0, 10);
    return ALL_COMPONENTS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(0, 0, 0, 0.52)',
        backdropFilter: 'blur(6px)',
        display: 'grid',
        placeItems: 'start center',
        paddingTop: '12vh',
      }}
    >
      <div
        className="felt-card"
        style={{
          width: 'min(560px, calc(100vw - 32px))',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '12px 16px',
            borderBottom: '1px solid var(--row-divider)',
          }}
        >
          <Search size={16} style={{ color: 'var(--fg-muted)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIdx((i) => Math.min(i + 1, Math.max(0, results.length - 1)));
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIdx((i) => Math.max(i - 1, 0));
              }
              if (e.key === 'Enter' && results[activeIdx]) {
                onSelect(results[activeIdx].slug);
                onClose();
              }
            }}
            placeholder="Search 80+ FeltUI components..."
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--fg)',
              fontSize: '14px',
              width: '100%',
              outline: 'none',
            }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            style={{
              border: 0,
              background: 'transparent',
              color: 'var(--fg-muted)',
              cursor: 'pointer',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: '360px', overflowY: 'auto', padding: '6px' }}>
          {results.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--fg-muted)' }}>
              No components match "{query}".
            </div>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.slug}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  onSelect(item.slug);
                  onClose();
                }}
                style={{
                  width: '100%',
                  border: 0,
                  background: idx === activeIdx ? 'var(--soft-bg)' : 'transparent',
                  color: 'var(--fg)',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: '13.5px', fontWeight: 550 }}>{item.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--fg-muted)' }}>{item.category}</div>
                </div>
                <ArrowRight size={14} style={{ color: 'var(--fg-muted)' }} />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
