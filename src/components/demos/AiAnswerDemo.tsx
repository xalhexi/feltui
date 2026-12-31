import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Globe,
  RotateCcw,
  Square,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';

export interface AnswerSource {
  title: string;
  name: string;
  href?: string;
  icon?: React.ReactNode;
  snippet?: string;
}

export interface AIAnswerProps {
  question?: string;
  sources: AnswerSource[];
  answer: string;
  streaming?: boolean;
  animate?: boolean;
  speed?: number;
  followUps?: string[];
  onFollowUp?: (question: string) => void;
  onRegenerate?: () => void;
  onStop?: () => void;
  onFeedback?: (value: 'up' | 'down', reason?: string) => void;
  feedbackReasons?: string[];
  onCopy?: (text: string) => void;
  framed?: boolean;
  className?: string;
}

const DEFAULT_SOURCES: AnswerSource[] = [
  {
    name: 'Notion',
    title: 'Offsite plan – shortlist and budget',
    href: 'https://notion.so/feltui/offsite-lisbon',
    snippet: '12-person budget cap: €3,200 for lodging. Alfama and Chiado shortlisted for quiet mornings and walkability.',
  },
  {
    name: 'Slack',
    title: '#team-offsite – who can make which dates',
    href: 'https://slack.com/archives/team-offsite',
    snippet: '14–16 May works for all 12 team members; Jonas lands late on May 14 and joins full-day on May 15.',
  },
  {
    name: 'Wikipedia',
    title: 'Alfama – the oldest district of Lisbon',
    href: 'https://en.wikipedia.org/wiki/Alfama',
    snippet: 'Historic hillside neighborhood known for narrow pedestrian alleys, morning calm, and river viewpoints.',
  },
  {
    name: 'Airbnb',
    title: 'Two linked Alfama townhouses (12 guests)',
    href: 'https://airbnb.com/rooms/alfama-linked',
    snippet: '€2,880 total for 3 nights (May 14–17) — ~20% under the hotel quote. Only one May weekend remains open.',
  },
  {
    name: 'Google Flights',
    title: 'BER & MUC → LIS non-stop morning arrivals',
    href: 'https://flights.google.com/lisbon-may',
    snippet: 'Direct flights from Berlin and Munich land in Lisbon before 10:30 AM local time.',
  },
  {
    name: 'Hotel Alma',
    title: 'Chiado group block quote (12 rooms)',
    href: 'https://hotelalma.example.com/quote',
    snippet: 'Quoted €3,620 for 3 nights excluding breakfast and meeting room.',
  },
];

const DEFAULT_ANSWER = `**Alfama** is the best fit for the 12-person offsite: walkable, quiet in the mornings and inside the budget you set [1,3].

- **Dates:** 14–16 May works for everyone, Jonas joins on day two [2].
- **Stay:** two linked houses in Alfama come to €2,880 for three nights, about 20% less than the hotel [4,6].
- **Flights:** direct flights from Berlin and Munich land before 10:30, so day one can start after lunch [5].

Book the houses this week – only one May weekend is still free [4].`;

const FOLLOW_UP_ANSWERS: Record<string, string> = {
  'Compare the houses with the hotel': `The **two linked Alfama houses** come to €2,880 for three nights (€240/person), compared to **€3,620** at Hotel Alma in Chiado [4,6].

- **Savings:** €740 (~20% lower) while keeping all 12 people together in shared kitchen/living space [4].
- **Trade-off:** Hotel Alma includes 24h front desk, whereas the Alfama houses require booking this week before the last May weekend sells out [4,6].`,
  'Draft a three-day agenda': `Here is a balanced **14–16 May** schedule around morning arrivals and quiet Alfama mornings [2,3]:

- **Day 1 (May 14):** Berlin & Munich flights land before 10:30; check-in, light lunch, and afternoon roadmap kickoff [5].
- **Day 2 (May 15):** Jonas joins for morning deep-dive workshops, afternoon walking tour in Alfama, and team dinner [2,3].
- **Day 3 (May 16):** Morning retro, Q3 commitments, and late-afternoon departures [1].`,
};

const DEFAULT_FOLLOW_UPS = Object.keys(FOLLOW_UP_ANSWERS);
const DEFAULT_REASONS = ['Not accurate', 'Wrong source', 'Too long', 'Out of date'];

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

function useIsNarrowContainer(ref: React.RefObject<HTMLDivElement | null>, breakpoint = 480) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? breakpoint + 1;
      setNarrow(w < breakpoint);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, breakpoint]);
  return narrow;
}

type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'cite'; ids: number[] };

type BlockNode =
  | { type: 'paragraph'; tokens: InlineToken[] }
  | { type: 'list'; items: InlineToken[][] };

function parseInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const regex = /(\*\*[^*]+\*\*|\[\d+(?:\s*,\s*\d+)*\])/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      tokens.push({ type: 'text', value: text.slice(last, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) });
    } else if (raw.startsWith('[') && raw.endsWith(']')) {
      const ids = raw
        .slice(1, -1)
        .split(',')
        .map((n) => parseInt(n.trim(), 10))
        .filter((n) => !Number.isNaN(n) && n > 0);
      if (ids.length > 0) tokens.push({ type: 'cite', ids });
    }
    last = regex.lastIndex;
  }
  if (last < text.length) {
    tokens.push({ type: 'text', value: text.slice(last) });
  }
  return tokens;
}

function parseMarkdownBlocks(text: string): BlockNode[] {
  const lines = text.split('\n');
  const blocks: BlockNode[] = [];
  let currentPara: string[] = [];
  let currentList: string[] = [];

  const flushPara = () => {
    if (currentPara.length > 0) {
      blocks.push({ type: 'paragraph', tokens: parseInline(currentPara.join(' ')) });
      currentPara = [];
    }
  };
  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push({ type: 'list', items: currentList.map((item) => parseInline(item)) });
      currentList = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line.trim() === '') {
      flushPara();
      flushList();
    } else if (line.trimStart().startsWith('- ')) {
      flushPara();
      currentList.push(line.trimStart().slice(2));
    } else {
      flushList();
      currentPara.push(line.trim());
    }
  }
  flushPara();
  flushList();
  return blocks;
}

function stripMarkupForCopy(answer: string, sources: AnswerSource[]): string {
  const clean = answer
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[(\d+(?:\s*,\s*\d+)*)\]/g, '[$1]')
    .trim();
  if (sources.length === 0) return clean;
  const list = sources
    .map((s, i) => `[${i + 1}] ${s.name} — ${s.title}${s.href ? ` (${s.href})` : ''}`)
    .join('\n');
  return `${clean}\n\nSources:\n${list}`;
}

export const AIAnswer: React.FC<AIAnswerProps> = ({
  question,
  sources,
  answer,
  streaming = false,
  animate = true,
  speed = 38,
  followUps = [],
  onFollowUp,
  onRegenerate,
  onStop,
  onFeedback,
  feedbackReasons = DEFAULT_REASONS,
  onCopy,
  framed = false,
  className = '',
}) => {
  const reduced = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const isNarrow = useIsNarrowContainer(rootRef, 480);
  const shouldAnimate = animate && !reduced;

  const words = useMemo(() => answer.match(/\S+\s*/g) ?? [], [answer]);
  const [revealedWords, setRevealedWords] = useState<number>(() =>
    shouldAnimate ? 0 : words.length
  );
  const [stoppedByUser, setStoppedByUser] = useState(false);
  const [sourcesExpanded, setSourcesExpanded] = useState(false);
  const [hoveredIds, setHoveredIds] = useState<number[]>([]);
  const [openCite, setOpenCite] = useState<{ key: string; ids: number[] } | null>(null);
  const [copied, setCopied] = useState(false);
  const [regenSpin, setRegenSpin] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [elapsedSec, setElapsedSec] = useState<number | null>(() =>
    shouldAnimate ? null : Math.max(0.8, Number((words.length / Math.max(1, speed)).toFixed(1)))
  );

  const startTimeRef = useRef<number>(Date.now());
  const prevAnswerRef = useRef<string>(answer);
  const popoverId = useId();

  useEffect(() => {
    const prev = prevAnswerRef.current;
    prevAnswerRef.current = answer;
    const isGrowing = answer.startsWith(prev) && prev.length > 0;

    if (!shouldAnimate) {
      setRevealedWords(words.length);
      setElapsedSec(Math.max(0.8, Number((words.length / Math.max(1, speed)).toFixed(1))));
      return;
    }

    if (!isGrowing) {
      startTimeRef.current = Date.now();
      setRevealedWords(0);
      setStoppedByUser(false);
      setOpenCite(null);
      setCopied(false);
      setFeedback(null);
      setSelectedReason(null);
      setElapsedSec(null);
    }
  }, [answer, shouldAnimate, words.length, speed]);

  useEffect(() => {
    if (!shouldAnimate || stoppedByUser) return;
    if (revealedWords >= words.length) {
      if (!streaming && elapsedSec === null) {
        const secs = Math.max(0.6, Number(((Date.now() - startTimeRef.current) / 1000).toFixed(1)));
        setElapsedSec(secs);
      }
      return;
    }
    const currentWord = words[revealedWords - 1] ?? '';
    const baseDelay = Math.max(14, Math.round(1000 / Math.max(1, speed)));
    let delay = baseDelay;
    if (/[.!?]\s+$/.test(currentWord) || currentWord.includes('\n')) {
      delay = Math.round(baseDelay * 2.2);
    } else if (/[,;:\u2014–-]\s+$/.test(currentWord)) {
      delay = Math.round(baseDelay * 1.45);
    }
    const t = window.setTimeout(() => {
      setRevealedWords((c) => Math.min(words.length, c + 1));
    }, delay);
    return () => window.clearTimeout(t);
  }, [shouldAnimate, stoppedByUser, revealedWords, words.length, speed, streaming, elapsedSec]);

  useEffect(() => {
    if (!openCite) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenCite(null);
    };
    const onPointer = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenCite(null);
      }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
    };
  }, [openCite]);

  const isWriting = !stoppedByUser && (streaming || (shouldAnimate && revealedWords < words.length));
  const visibleAnswer = shouldAnimate && !stoppedByUser
    ? words.slice(0, revealedWords).join('')
    : answer;

  const blocks = useMemo(() => parseMarkdownBlocks(visibleAnswer), [visibleAnswer]);

  const maxVisibleCards = isNarrow ? 2 : 3;
  const hasOverflowSources = !sourcesExpanded && sources.length > maxVisibleCards;
  const visibleSources = hasOverflowSources ? sources.slice(0, maxVisibleCards) : sources;
  const overflowCount = Math.max(0, sources.length - maxVisibleCards);
  const overflowIds = useMemo(
    () => sources.slice(maxVisibleCards).map((_, idx) => maxVisibleCards + idx + 1),
    [sources, maxVisibleCards]
  );

  const activeHighlightIds = openCite?.ids ?? hoveredIds;
  const overflowTileHighlighted =
    hasOverflowSources && activeHighlightIds.some((id) => overflowIds.includes(id));

  const handleStop = () => {
    setStoppedByUser(true);
    setRevealedWords(words.length);
    const secs = Math.max(0.4, Number(((Date.now() - startTimeRef.current) / 1000).toFixed(1)));
    setElapsedSec(secs);
    setLiveAnnouncement('Generation stopped.');
    onStop?.();
  };

  const handleCopy = async () => {
    const formatted = stripMarkupForCopy(answer, sources);
    try {
      await navigator.clipboard?.writeText(formatted);
    } catch {
      // Clipboard may be blocked in restricted frames
    }
    setCopied(true);
    setLiveAnnouncement('Answer copied to clipboard.');
    onCopy?.(formatted);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleThumb = (val: 'up' | 'down') => {
    setFeedback(val);
    if (val === 'up') {
      setSelectedReason(null);
      setLiveAnnouncement('Marked helpful.');
      onFeedback?.('up');
    } else {
      setLiveAnnouncement('Marked not helpful. Choose an optional reason.');
      onFeedback?.('down');
    }
  };

  const handlePickReason = (reason: string) => {
    setSelectedReason(reason);
    setLiveAnnouncement(`Feedback reason selected: ${reason}.`);
    onFeedback?.('down', reason);
  };

  const renderAnimatedText = (value: string, keyPrefix: string) => {
    if (!shouldAnimate || stoppedByUser) return value;
    const chunks = value.match(/\S+\s*/g);
    if (!chunks) return value;
    return chunks.map((chunk, wIdx) => (
      <span key={`${keyPrefix}-w-${wIdx}`} className="felt-aia-word">
        {chunk}
      </span>
    ));
  };

  const renderInlineTokens = (tokens: InlineToken[], keyPrefix: string) =>
    tokens.map((tok, i) => {
      if (tok.type === 'text') {
        return (
          <React.Fragment key={`${keyPrefix}-t-${i}`}>
            {renderAnimatedText(tok.value, `${keyPrefix}-t-${i}`)}
          </React.Fragment>
        );
      }
      if (tok.type === 'bold') {
        return (
          <strong key={`${keyPrefix}-b-${i}`}>
            {renderAnimatedText(tok.value, `${keyPrefix}-b-${i}`)}
          </strong>
        );
      }

      const citeKey = `${keyPrefix}-c-${i}`;
      const primarySrc = sources[tok.ids[0] - 1];
      const extraCount = tok.ids.length - 1;
      const chipLabel = primarySrc
        ? extraCount > 0
          ? `${primarySrc.name} +${extraCount}`
          : primarySrc.name
        : tok.ids.join(',');
      const isHighlighted = tok.ids.some((id) => activeHighlightIds.includes(id));
      const isOpen = openCite?.key === citeKey;

      return (
        <span key={citeKey} className="felt-aia-cite-wrap">
          <button
            type="button"
            className={shouldAnimate ? 'felt-aia-cite felt-aia-cite--pop' : 'felt-aia-cite'}
            aria-label={`Source: ${tok.ids.map((id) => sources[id - 1]?.name ?? id).join(', ')}`}
            aria-expanded={isOpen}
            aria-describedby={isOpen ? popoverId : undefined}
            data-highlighted={isHighlighted || isOpen ? 'true' : 'false'}
            onMouseEnter={() => setHoveredIds(tok.ids)}
            onMouseLeave={() => setHoveredIds([])}
            onClick={() => setOpenCite(isOpen ? null : { key: citeKey, ids: tok.ids })}
          >
            {chipLabel}
          </button>

          {isOpen && (
            <div id={popoverId} role="tooltip" className="felt-aia-popover">
              {tok.ids.map((id) => {
                const s = sources[id - 1];
                if (!s) return null;
                return (
                  <div key={id} className="felt-aia-popover-item">
                    <div className="felt-aia-popover-head">
                      <span className="felt-aia-badge">{id}</span>
                      <span className="felt-aia-popover-name">{s.name}</span>
                    </div>
                    <div className="felt-aia-popover-title">{s.title}</div>
                    {s.snippet && <p className="felt-aia-popover-snippet">{s.snippet}</p>}
                    {s.href && (
                      <a href={s.href} target="_blank" rel="noreferrer" className="felt-aia-popover-link">
                        Open source
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </span>
      );
    });

  return (
    <article
      ref={rootRef}
      className={`felt-aia-root ${framed ? 'felt-aia-root--framed' : ''} ${className}`.trim()}
    >
      {question && <h3 className="felt-aia-question">{question}</h3>}

      {sources.length > 0 && (
        <section aria-label="Sources" className="felt-aia-sources-section">
          <div className="felt-aia-section-label">
            {isWriting ? `Reading ${sources.length} sources` : 'Sources'}
          </div>
          <div className="felt-aia-sources-grid">
            {visibleSources.map((src, idx) => {
              const sourceNum = idx + 1;
              const isLit = activeHighlightIds.includes(sourceNum);
              const CardTag = src.href ? 'a' : 'div';
              return (
                <CardTag
                  key={`${src.name}-${sourceNum}`}
                  {...(src.href ? { href: src.href, target: '_blank', rel: 'noreferrer' } : {})}
                  title={src.title}
                  data-highlighted={isLit ? 'true' : 'false'}
                  className={shouldAnimate ? 'felt-aia-source-card felt-aia-source-card--pop' : 'felt-aia-source-card'}
                  style={
                    shouldAnimate
                      ? {
                          animationDelay: `${Math.min(
                            (sourcesExpanded && idx >= maxVisibleCards ? idx - maxVisibleCards : idx) * 55,
                            240
                          )}ms`,
                        }
                      : undefined
                  }
                  onMouseEnter={() => setHoveredIds([sourceNum])}
                  onMouseLeave={() => setHoveredIds([])}
                >
                  <div className="felt-aia-source-top">
                    <span className="felt-aia-source-brand">
                      {src.icon ?? <Globe size={11} aria-hidden="true" style={{ color: 'var(--fg-muted)' }} />}
                      <span>{src.name}</span>
                    </span>
                    <span className="felt-aia-badge">{sourceNum}</span>
                  </div>
                  <div className="felt-aia-source-title">{src.title}</div>
                </CardTag>
              );
            })}

            {hasOverflowSources && (
              <button
                type="button"
                className={shouldAnimate ? 'felt-aia-more-tile felt-aia-source-card--pop' : 'felt-aia-more-tile'}
                data-highlighted={overflowTileHighlighted ? 'true' : 'false'}
                onMouseEnter={() => setHoveredIds(overflowIds)}
                onMouseLeave={() => setHoveredIds([])}
                onClick={() => setSourcesExpanded(true)}
              >
                <span className="felt-aia-more-num">+{overflowCount}</span>
                <span className="felt-aia-more-label">more</span>
              </button>
            )}
          </div>
        </section>
      )}

      <section className="felt-aia-answer-section" aria-busy={isWriting}>
        <div className="felt-aia-section-label">Answer</div>
        <div className="felt-aia-prose">
          {blocks.map((block, bIdx) => {
            const isLastBlock = bIdx === blocks.length - 1;
            if (block.type === 'list') {
              return (
                <ul key={bIdx} className={shouldAnimate ? 'felt-aia-list felt-aia-block-in' : 'felt-aia-list'}>
                  {block.items.map((itemTokens, lIdx) => {
                    const isLastItem = isLastBlock && lIdx === block.items.length - 1;
                    return (
                      <li key={lIdx} className={shouldAnimate ? 'felt-aia-block-in' : undefined}>
                        {renderInlineTokens(itemTokens, `b${bIdx}-l${lIdx}`)}
                        {isWriting && isLastItem && <span className="felt-aia-pulse-dot" aria-hidden="true" />}
                      </li>
                    );
                  })}
                </ul>
              );
            }
            return (
              <p key={bIdx} className={shouldAnimate ? 'felt-aia-para felt-aia-block-in' : 'felt-aia-para'}>
                {renderInlineTokens(block.tokens, `b${bIdx}`)}
                {isWriting && isLastBlock && <span className="felt-aia-pulse-dot" aria-hidden="true" />}
              </p>
            );
          })}
          {blocks.length === 0 && isWriting && <span className="felt-aia-pulse-dot" aria-hidden="true" />}
        </div>
      </section>

      {!isWriting && followUps.length > 0 && (
        <section className="felt-aia-followups-section" aria-label="Related">
          <div className="felt-aia-section-label">Related</div>
          <div className="felt-aia-followups">
            {followUps.map((q, idx) => (
              <button
                key={q}
                type="button"
                className={shouldAnimate ? 'felt-aia-followup felt-aia-followup--pop' : 'felt-aia-followup'}
                style={shouldAnimate ? { animationDelay: `${Math.min(idx * 75, 225)}ms` } : undefined}
                onClick={() => onFollowUp?.(q)}
              >
                <span>{q}</span>
                <ArrowUpRight size={12} aria-hidden="true" className="felt-aia-followup-ico" />
              </button>
            ))}
          </div>
        </section>
      )}

      <footer className="felt-aia-footer">
        {isWriting ? (
          <button
            type="button"
            className="felt-btn felt-btn--secondary felt-btn--sm"
            onClick={handleStop}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
          >
            <Square size={11} aria-hidden="true" />
            Stop
          </button>
        ) : (
          <div className="felt-aia-footer-done">
            <div className="felt-aia-action-row">
              <button
                type="button"
                className="felt-aia-action-btn"
                onClick={handleCopy}
                aria-label={copied ? 'Copied answer' : 'Copy answer'}
                title={copied ? 'Copied' : 'Copy'}
              >
                <span className="felt-aia-ico-swap" aria-hidden="true">
                  <Copy size={13} className={copied ? 'felt-aia-ico--out' : 'felt-aia-ico--in'} />
                  <Check size={13} className={copied ? 'felt-aia-ico--in' : 'felt-aia-ico--out'} style={{ color: 'var(--status-paid)' }} />
                </span>
                <span className="felt-aia-copy-label">
                  <span className={copied ? 'felt-aia-label--out' : 'felt-aia-label--in'}>Copy</span>
                  <span className={copied ? 'felt-aia-label--in' : 'felt-aia-label--out'} aria-hidden="true">Copied</span>
                </span>
              </button>

              {onRegenerate && (
                <button
                  type="button"
                  className="felt-aia-action-btn"
                  data-spinning={regenSpin ? 'true' : 'false'}
                  onClick={() => {
                    setRegenSpin(true);
                    window.setTimeout(() => setRegenSpin(false), 320);
                    onRegenerate();
                  }}
                  aria-label="Regenerate answer"
                >
                  <RotateCcw size={13} aria-hidden="true" className="felt-aia-regen-ico" />
                  <span>Regenerate</span>
                </button>
              )}

              <div className="felt-aia-thumbs" role="group" aria-label="Answer feedback">
                <button
                  type="button"
                  className="felt-aia-thumb"
                  aria-label="Helpful"
                  aria-pressed={feedback === 'up'}
                  data-tone={feedback === 'up' ? 'up' : undefined}
                  onClick={() => handleThumb('up')}
                >
                  <ThumbsUp size={13} aria-hidden="true" className="felt-aia-thumb-ico" />
                </button>
                <button
                  type="button"
                  className="felt-aia-thumb"
                  aria-label="Not helpful"
                  aria-pressed={feedback === 'down'}
                  data-tone={feedback === 'down' ? 'down' : undefined}
                  onClick={() => handleThumb('down')}
                >
                  <ThumbsDown size={13} aria-hidden="true" className="felt-aia-thumb-ico" />
                </button>
              </div>
            </div>

            {elapsedSec !== null && (
              <span className="felt-aia-elapsed">Answered in {elapsedSec}s</span>
            )}
          </div>
        )}
      </footer>

      {!isWriting && feedback === 'down' && feedbackReasons.length > 0 && (
        <div className="felt-aia-reasons" role="group" aria-label="Feedback reasons">
          {feedbackReasons.map((reason, idx) => {
            const active = selectedReason === reason;
            return (
              <button
                key={reason}
                type="button"
                className={shouldAnimate ? 'felt-aia-reason felt-aia-reason--pop' : 'felt-aia-reason'}
                style={shouldAnimate ? { animationDelay: `${Math.min(idx * 45, 180)}ms` } : undefined}
                aria-pressed={active}
                data-active={active ? 'true' : 'false'}
                onClick={() => handlePickReason(reason)}
              >
                {reason}
              </button>
            );
          })}
        </div>
      )}

      <div className="felt-aia-sr" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      <style>{`
        .felt-aia-root {
          width: 100%;
          max-width: 640px;
          min-width: 280px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          color: var(--fg);
          font-family: var(--font-sans);
          container-type: inline-size;
        }
        .felt-aia-root--framed {
          padding: 20px;
          border-radius: 14px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          backdrop-filter: var(--card-blur);
        }

        .felt-aia-question {
          margin: 0;
          font-size: 1.0625rem;
          font-weight: 600;
          line-height: 1.35;
          letter-spacing: -0.015em;
          color: var(--fg);
        }

        .felt-aia-section-label {
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--fg-muted);
          margin-bottom: 8px;
          font-variant-numeric: tabular-nums;
        }

        .felt-aia-sources-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(136px, 1fr));
          gap: 8px;
        }
        .felt-aia-source-card,
        .felt-aia-more-tile {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 6px;
          min-width: 0;
          padding: 9px 11px;
          border-radius: 10px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          color: var(--fg);
          text-decoration: none;
          text-align: start;
          font-family: inherit;
          cursor: pointer;
          transition: border-color 150ms var(--ease-out), transform 150ms var(--ease-out), box-shadow 150ms var(--ease-out);
        }
        .felt-aia-source-card--pop {
          animation: felt-aia-pop 280ms var(--ease-spring) both;
        }
        .felt-aia-source-card[data-highlighted="true"],
        .felt-aia-more-tile[data-highlighted="true"] {
          border-color: var(--accent-blue);
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-blue) 20%, transparent);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aia-source-card:hover,
          .felt-aia-more-tile:hover {
            transform: translateY(-1px);
            border-color: var(--fg-faint);
          }
        }
        .felt-aia-source-card:active,
        .felt-aia-more-tile:active {
          transform: scale(0.98);
        }
        .felt-aia-source-card:focus-visible,
        .felt-aia-more-tile:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }
        .felt-aia-source-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          min-width: 0;
        }
        .felt-aia-source-brand {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          min-width: 0;
          font-size: 0.75rem;
          color: var(--fg-muted);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .felt-aia-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 17px;
          height: 17px;
          padding: 0 5px;
          border-radius: 999px;
          background: var(--soft-bg);
          color: var(--fg-muted);
          font-size: 0.75rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
        }
        .felt-aia-source-title {
          font-size: 0.75rem;
          font-weight: 500;
          line-height: 1.35;
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
          overflow: hidden;
        }
        .felt-aia-more-tile {
          align-items: center;
          justify-content: center;
          gap: 2px;
          background: var(--inset-bg);
          border-style: dashed;
          border-color: var(--inset-border);
          box-shadow: none;
        }
        .felt-aia-more-num {
          font-size: 0.875rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }
        .felt-aia-more-label {
          font-size: 0.75rem;
          color: var(--fg-muted);
        }

        .felt-aia-prose {
          display: flex;
          flex-direction: column;
          gap: 10px;
          font-size: 0.875rem;
          line-height: 1.6;
          color: var(--fg);
          overflow-wrap: anywhere;
        }
        .felt-aia-para {
          margin: 0;
        }
        .felt-aia-block-in {
          animation: felt-aia-block 240ms var(--ease-out) both;
        }
        .felt-aia-word {
          display: inline;
          animation: felt-aia-word-in 190ms var(--ease-out) both;
        }
        .felt-aia-list {
          margin: 0;
          padding-inline-start: 18px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .felt-aia-cite-wrap {
          position: relative;
          display: inline-block;
          margin-inline: 2px;
          vertical-align: baseline;
        }
        .felt-aia-cite {
          display: inline-flex;
          align-items: center;
          padding: 1px 7px;
          border-radius: 999px;
          border: 1px solid var(--inset-border);
          background: var(--soft-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          line-height: 1.35;
          cursor: pointer;
          transition: background-color 140ms var(--ease-out), color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-aia-cite--pop {
          animation: felt-aia-pop 240ms var(--ease-spring) both;
        }
        .felt-aia-cite[data-highlighted="true"] {
          background: color-mix(in srgb, var(--accent-blue) 14%, transparent);
          border-color: var(--accent-blue);
          color: var(--accent-blue);
        }
        .felt-aia-cite:active {
          transform: scale(0.95);
        }
        .felt-aia-cite:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-aia-popover {
          position: absolute;
          inset-inline-start: 0;
          bottom: calc(100% + 8px);
          z-index: 30;
          width: min(300px, calc(100vw - 48px));
          padding: 10px 12px;
          border-radius: 11px;
          background: var(--card-bg);
          border: 1px solid var(--card-border);
          box-shadow: var(--card-shadow);
          display: flex;
          flex-direction: column;
          gap: 10px;
          transform-origin: bottom left;
          animation: felt-aia-tip 180ms var(--ease-out) both;
        }
        [dir="rtl"] .felt-aia-popover {
          transform-origin: bottom right;
        }
        .felt-aia-popover-item + .felt-aia-popover-item {
          padding-top: 8px;
          border-top: 1px solid var(--row-divider);
        }
        .felt-aia-popover-head {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 4px;
        }
        .felt-aia-popover-name {
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--fg-muted);
        }
        .felt-aia-popover-title {
          font-size: 0.8125rem;
          font-weight: 600;
          line-height: 1.35;
          margin-bottom: 3px;
        }
        .felt-aia-popover-snippet {
          margin: 0 0 6px;
          font-size: 0.75rem;
          line-height: 1.45;
          color: var(--fg-muted);
        }
        .felt-aia-popover-link {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 0.75rem;
          font-weight: 500;
          color: var(--accent-blue);
          text-decoration: none;
        }

        .felt-aia-pulse-dot {
          display: inline-block;
          width: 7px;
          height: 7px;
          margin-inline-start: 4px;
          border-radius: 999px;
          background: var(--accent-blue);
          vertical-align: middle;
          animation: felt-aia-pulse 1000ms ease-in-out infinite;
        }

        .felt-aia-followups {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .felt-aia-followup {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 10px;
          border-radius: 999px;
          border: 1px solid var(--card-border);
          background: var(--card-bg);
          color: var(--fg);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-aia-followup--pop {
          animation: felt-aia-pop 280ms var(--ease-out) both;
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aia-followup:hover {
            border-color: var(--fg-faint);
            transform: translateY(-1px);
          }
          .felt-aia-followup:hover .felt-aia-followup-ico {
            transform: translate(2px, -2px);
            color: var(--fg);
          }
        }
        .felt-aia-followup-ico {
          color: var(--fg-muted);
          flex-shrink: 0;
          transition: transform 160ms var(--ease-out), color 160ms var(--ease-out);
        }
        .felt-aia-followup:active {
          transform: scale(0.97);
        }
        .felt-aia-followup:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-aia-footer {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px 14px;
          padding-top: 10px;
          border-top: 1px solid var(--row-divider);
        }
        .felt-aia-footer-done {
          width: 100%;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px 14px;
          animation: felt-aia-settle 220ms var(--ease-out) both;
        }
        .felt-aia-action-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }
        .felt-aia-action-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 5px 9px;
          border-radius: 8px;
          border: 1px solid var(--inset-border);
          background: var(--inset-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aia-action-btn:hover {
            color: var(--fg);
            border-color: var(--card-border);
          }
        }
        .felt-aia-action-btn:active {
          transform: scale(0.96);
        }
        .felt-aia-action-btn:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-aia-ico-swap {
          position: relative;
          display: inline-flex;
          width: 13px;
          height: 13px;
        }
        .felt-aia-ico--in,
        .felt-aia-ico--out {
          position: absolute;
          inset: 0;
          transition: opacity 200ms var(--ease-out), transform 240ms var(--ease-spring), filter 200ms var(--ease-out);
        }
        .felt-aia-ico--in { opacity: 1; transform: scale(1) rotate(0deg); filter: blur(0); }
        .felt-aia-ico--out { opacity: 0; transform: scale(0.55) rotate(-12deg); filter: blur(2px); }

        .felt-aia-copy-label {
          position: relative;
          display: inline-grid;
          min-width: 42px;
          text-align: start;
        }
        .felt-aia-copy-label > span {
          grid-area: 1 / 1;
          transition: opacity 180ms var(--ease-out), transform 200ms var(--ease-out), filter 180ms var(--ease-out);
        }
        .felt-aia-label--in { opacity: 1; transform: translateY(0); filter: blur(0); }
        .felt-aia-label--out { opacity: 0; transform: translateY(3px); filter: blur(2px); pointer-events: none; }

        .felt-aia-regen-ico {
          transition: transform 280ms var(--ease-spring);
        }
        @media (hover: hover) and (pointer: fine) {
          .felt-aia-action-btn:hover .felt-aia-regen-ico {
            transform: rotate(-35deg);
          }
        }
        .felt-aia-action-btn[data-spinning="true"] .felt-aia-regen-ico {
          transform: rotate(-360deg);
        }

        .felt-aia-thumbs {
          display: inline-flex;
          align-items: center;
          gap: 4px;
        }
        .felt-aia-thumb {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          padding: 0;
          border-radius: 8px;
          border: 1px solid var(--inset-border);
          background: var(--inset-bg);
          color: var(--fg-muted);
          cursor: pointer;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-aia-thumb-ico {
          transition: transform 240ms var(--ease-spring);
        }
        .felt-aia-thumb[data-tone="up"] {
          color: var(--accent-blue);
          border-color: var(--accent-blue);
          background: color-mix(in srgb, var(--accent-blue) 10%, transparent);
        }
        .felt-aia-thumb[data-tone="up"] .felt-aia-thumb-ico {
          animation: felt-aia-thumb-up 320ms var(--ease-spring);
        }
        .felt-aia-thumb[data-tone="down"] {
          color: var(--status-overdue);
          border-color: var(--status-overdue);
          background: color-mix(in srgb, var(--status-overdue) 10%, transparent);
        }
        .felt-aia-thumb[data-tone="down"] .felt-aia-thumb-ico {
          animation: felt-aia-thumb-down 320ms var(--ease-spring);
        }
        .felt-aia-thumb:active {
          transform: scale(0.95);
        }
        .felt-aia-thumb:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }

        .felt-aia-elapsed {
          font-size: 0.75rem;
          color: var(--fg-muted);
          font-variant-numeric: tabular-nums;
        }

        .felt-aia-reasons {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .felt-aia-reason {
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid var(--inset-border);
          background: var(--soft-bg);
          color: var(--fg-muted);
          font-family: inherit;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: color 140ms var(--ease-out), border-color 140ms var(--ease-out), background-color 140ms var(--ease-out), transform 140ms var(--ease-out);
        }
        .felt-aia-reason--pop {
          animation: felt-aia-pop 220ms var(--ease-spring) both;
        }
        .felt-aia-reason[data-active="true"] {
          color: var(--fg);
          border-color: var(--accent-blue);
          background: color-mix(in srgb, var(--accent-blue) 12%, transparent);
        }
        .felt-aia-reason:active {
          transform: scale(0.96);
        }

        .felt-aia-sr {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip: rect(0 0 0 0);
          white-space: nowrap;
        }

        @media (prefers-reduced-motion: reduce) {
          .felt-aia-source-card--pop,
          .felt-aia-cite--pop,
          .felt-aia-popover,
          .felt-aia-followup--pop,
          .felt-aia-pulse-dot,
          .felt-aia-block-in,
          .felt-aia-word,
          .felt-aia-footer-done,
          .felt-aia-reason--pop,
          .felt-aia-thumb[data-tone="up"] .felt-aia-thumb-ico,
          .felt-aia-thumb[data-tone="down"] .felt-aia-thumb-ico {
            animation: none !important;
          }
          .felt-aia-ico--in,
          .felt-aia-ico--out,
          .felt-aia-copy-label > span,
          .felt-aia-regen-ico {
            transition: opacity 120ms linear !important;
            transform: none !important;
            filter: none !important;
          }
        }

        @keyframes felt-aia-pop {
          from { opacity: 0; filter: blur(3px); transform: scale(0.94); }
          to { opacity: 1; filter: blur(0); transform: scale(1); }
        }
        @keyframes felt-aia-block {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes felt-aia-word-in {
          from { opacity: 0; filter: blur(3px); }
          to { opacity: 1; filter: blur(0); }
        }
        @keyframes felt-aia-settle {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes felt-aia-thumb-up {
          0% { transform: scale(1) rotate(0deg); }
          45% { transform: scale(1.2) rotate(-10deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        @keyframes felt-aia-thumb-down {
          0% { transform: scale(1) rotate(0deg); }
          45% { transform: scale(1.2) rotate(10deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        @keyframes felt-aia-tip {
          from { opacity: 0; filter: blur(3px); transform: translateY(4px) scale(0.95); }
          to { opacity: 1; filter: blur(0); transform: translateY(0) scale(1); }
        }
        @keyframes felt-aia-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.25); opacity: 0.55; }
        }
      `}</style>
    </article>
  );
};

export const AiAnswerDemo: React.FC = () => {
  const [question, setQuestion] = useState('Where should we hold the team offsite in Lisbon?');
  const [answer, setAnswer] = useState(DEFAULT_ANSWER);
  const [framed, setFramed] = useState(false);
  const [nonce, setNonce] = useState(0);

  const handleFollowUp = (q: string) => {
    const next = FOLLOW_UP_ANSWERS[q];
    if (next) {
      setQuestion(q);
      setAnswer(next);
      setNonce((n) => n + 1);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <AIAnswer
        key={nonce}
        question={question}
        sources={DEFAULT_SOURCES}
        answer={answer}
        followUps={DEFAULT_FOLLOW_UPS}
        framed={framed}
        onRegenerate={() => setNonce((n) => n + 1)}
        onFollowUp={handleFollowUp}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px', fontSize: '0.75rem', color: 'var(--fg-muted)' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
          <input type="checkbox" checked={framed} onChange={(e) => setFramed(e.target.checked)} />
          Framed card
        </label>
        <button
          type="button"
          className="felt-btn felt-btn--secondary felt-btn--sm"
          onClick={() => {
            setQuestion('Where should we hold the team offsite in Lisbon?');
            setAnswer(DEFAULT_ANSWER);
            setNonce((n) => n + 1);
          }}
        >
          Reset demo
        </button>
      </div>
    </div>
  );
};
