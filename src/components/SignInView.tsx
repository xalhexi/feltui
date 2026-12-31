import React, { useState } from 'react';
import { Mail, Check } from 'lucide-react';

export const SignInView: React.FC = () => {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  };

  return (
    <main
      style={{
        minHeight: 'calc(100vh - 140px)',
        display: 'grid',
        placeItems: 'center',
        padding: '48px 20px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '372px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
        }}
      >
        {/* Brand mark */}
        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '9px',
            background: 'var(--ink-bg)',
            color: 'var(--ink-fg)',
            display: 'grid',
            placeItems: 'center',
            fontSize: '15px',
            fontWeight: 700,
            marginBottom: '18px',
          }}
        >
          F
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: '26px',
            fontWeight: 650,
            letterSpacing: '-0.03em',
            color: 'var(--fg)',
          }}
        >
          Sign in to FeltUI
        </h1>

        <p
          style={{
            margin: '10px 0 26px',
            fontSize: '13.5px',
            lineHeight: 1.5,
            color: 'var(--fg-muted)',
            maxWidth: '320px',
          }}
        >
          One account for your library, your license and your prompts. Nothing to remember.
        </p>

        {/* OAuth pills */}
        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            type="button"
            className="felt-btn felt-btn--secondary felt-btn--lg"
            style={{ width: '100%' }}
            onClick={() => setSent(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <span>Continue with GitHub</span>
          </button>

          <button
            type="button"
            className="felt-btn felt-btn--secondary felt-btn--lg"
            style={{ width: '100%' }}
            onClick={() => setSent(true)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.05 21.2 7.24 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5 14.01c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.15H1.01C.37 7.43 0 8.87 0 11.65s.37 4.22 1.01 5.5l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.79 0 3.4.62 4.67 1.82l3.5-3.5C18.07 1.19 15.3 0 12 0 7.24 0 3.05 2.8 1.01 6.85l3.99 3.14c.98-2.96 3.74-5.24 7-5.24z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Divider */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            margin: '20px 0 16px',
            fontSize: '12px',
            color: 'var(--fg-faint)',
          }}
        >
          <span style={{ flex: 1, height: '1px', background: 'var(--row-divider)' }} />
          <span>or</span>
          <span style={{ flex: 1, height: '1px', background: 'var(--row-divider)' }} />
        </div>

        {/* Magic link form */}
        <form onSubmit={handleSubmit} style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px', textAlign: 'left' }}>
          <label
            htmlFor="signin-email"
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--fg)',
              paddingLeft: '2px',
            }}
          >
            Email
          </label>
          <input
            id="signin-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (sent) setSent(false);
            }}
            placeholder="you@work.com"
            required
            style={{
              width: '100%',
              height: '42px',
              padding: '0 16px',
              borderRadius: '999px',
              border: '1px solid var(--stage-border)',
              background: 'var(--inset-bg)',
              color: 'var(--fg)',
              fontSize: '13.5px',
              fontFamily: 'inherit',
            }}
          />
          <button
            type="submit"
            className="felt-btn felt-btn--primary felt-btn--lg"
            style={{ width: '100%', marginTop: '2px' }}
          >
            {sent ? <Check size={15} /> : <Mail size={15} />}
            <span>{sent ? 'Magic link sent — check your inbox' : 'Email me a link'}</span>
          </button>
        </form>

        <p
          style={{
            margin: '20px 0 0',
            fontSize: '11.5px',
            color: 'var(--fg-faint)',
          }}
        >
          By signing in you agree to the{' '}
          <a href="#terms" style={{ textDecoration: 'underline', textUnderlineOffset: '3px', color: 'var(--fg-muted)' }}>
            Terms
          </a>{' '}
          and the{' '}
          <a href="#privacy" style={{ textDecoration: 'underline', textUnderlineOffset: '3px', color: 'var(--fg-muted)' }}>
            Privacy policy
          </a>
          .
        </p>
      </div>
    </main>
  );
};
