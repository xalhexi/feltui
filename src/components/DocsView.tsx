import React from 'react';

export const DocsView: React.FC = () => {
  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', padding: '48px 20px 80px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '34px', fontWeight: 700, letterSpacing: '-0.03em' }}>Installation &amp; AI Setup</h1>
        <p style={{ margin: '10px 0 0', fontSize: '15.5px', color: 'var(--fg-muted)', lineHeight: 1.6 }}>
          FeltUI ships as copy-pasteable React 19 + CSS token primitives with Studio, Standard, and Glass surface looks built in.
        </p>
      </div>

      <div className="felt-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ fontSize: '15px', fontWeight: 600 }}>1. Add the shadcn registry</div>
        <pre style={{ margin: 0, padding: '14px', borderRadius: '10px', background: 'var(--inset-bg)', fontFamily: 'var(--font-mono)', fontSize: '12.5px', overflowX: 'auto' }}>
{`{
  "registries": {
    "@feltui": "https://feltui.dev/r/{name}.json"
  }
}`}
        </pre>
      </div>

      <div className="felt-card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ fontSize: '15px', fontWeight: 600 }}>2. Install any component or connect MCP</div>
        <pre style={{ margin: 0, padding: '14px', borderRadius: '10px', background: 'var(--inset-bg)', fontFamily: 'var(--font-mono)', fontSize: '12.5px', overflowX: 'auto' }}>
{`npx shadcn add @feltui/hold-to-confirm
npx shadcn add @feltui/speed-dial
claude mcp add --transport http feltui https://feltui.dev/mcp`}
        </pre>
      </div>
    </div>
  );
};
