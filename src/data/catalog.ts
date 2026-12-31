export type LookMode = 'studio' | 'standard' | 'glass';

export interface PropDef {
  name: string;
  type: string;
  defaultVal: string;
  description: string;
}

export interface ComponentItem {
  slug: string;
  name: string;
  category: string;
  description: string;
  badge?: 'New' | 'Live' | 'Pro';
  props: PropDef[];
  code: string;
  a11yNotes: string[];
}

export interface CategoryGroup {
  id: string;
  label: string;
  items: ComponentItem[];
}

const DEFAULT_PROPS: PropDef[] = [
  { name: 'look', type: '"studio" | "standard" | "glass"', defaultVal: '"standard"', description: 'Surface material and border/shadow tokens.' },
  { name: 'size', type: '"sm" | "md" | "lg"', defaultVal: '"md"', description: 'Compact 32px, default 36px, or roomy 40px height.' },
  { name: 'className', type: 'string', defaultVal: '—', description: 'Optional class merged onto the root element.' },
];

function makeItem(
  slug: string,
  name: string,
  category: string,
  description: string,
  badge?: 'New' | 'Live' | 'Pro',
  props?: PropDef[],
  code?: string,
  a11yNotes?: string[]
): ComponentItem {
  const pascal = name.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()).replace(/^./, (c) => c.toUpperCase());
  return {
    slug,
    name,
    category,
    description,
    badge,
    props: props ?? DEFAULT_PROPS,
    code:
      code ??
      `import { ${pascal} } from "@/components/feltui/${slug}";\n\nexport function Example() {\n  return (\n    <${pascal} look="standard">\n      ${name}\n    </${pascal}>\n  );\n}`,
    a11yNotes: a11yNotes ?? [
      'Keyboard navigable with visible :focus-visible outline.',
      'Respects prefers-reduced-motion with instant opacity fallback.',
      'Maintains WCAG AA contrast across Studio, Standard, and Glass.',
    ],
  };
}

export const CATALOG: CategoryGroup[] = [
  {
    id: 'actions',
    label: 'Actions',
    items: [
      makeItem(
        'hold-to-confirm',
        'Hold to confirm',
        'Actions',
        'Asymmetric linear sweep across the pill in 1000ms with edge-locked label color flip, 180ms drain on early release, and 12px commit rise.',
        'Live',
        [
          { name: 'children', type: 'ReactNode', defaultVal: '—', description: 'Prompt label at rest (e.g. Hold to pay out).' },
          { name: 'duration', type: 'number', defaultVal: '1000', description: 'Hold duration in milliseconds before commit.' },
          { name: 'tone', type: '"ink" | "danger"', defaultVal: '"ink"', description: 'Default ink pill or destructive red pill.' },
          { name: 'onConfirm', type: '() => void', defaultVal: '—', description: 'Fires once when hold reaches 100%.' },
        ],
        `import { HoldToConfirm } from "@/components/feltui/hold-to-confirm";\n\nexport function PayoutAction() {\n  return (\n    <HoldToConfirm\n      duration={1000}\n      doneLabel="Paid out"\n      onConfirm={() => console.log("Committed")}\n    >\n      Hold to pay out\n    </HoldToConfirm>\n  );\n}`,
        [
          'Pointer, Space, or Enter holds to 100%; Esc, blur, or pointer slide-off drains back in 180ms.',
          'Screen-reader synthetic clicks (detail === 0) arm on first press and confirm on second press.',
          'Live status region announces armed, cancelled, and confirmed states.',
        ]
      ),
      makeItem(
        'speed-dial',
        'Speed dial',
        'Actions',
        'Floating + that expands two or three create actions in place—each a label chip and 40px circle in a 44px pressable row, rising 30ms apart on a spring.',
        'Live',
        [
          { name: 'actions', type: 'SpeedDialAction[]', defaultVal: '—', description: 'Array of { id, label, icon, onSelect }.' },
          { name: 'direction', type: '"up" | "left"', defaultVal: '"up"', description: 'Upward mobile stack or leftward canvas toolbar.' },
          { name: 'open', type: 'boolean', defaultVal: 'false', description: 'Controlled open state.' },
        ],
        `import { SpeedDial } from "@/components/feltui/speed-dial";\n\nexport function InvoicesFab() {\n  return (\n    <SpeedDial\n      direction="up"\n      actions={[\n        { id: "invoice", label: "New invoice", onSelect: () => {} },\n        { id: "client", label: "New client", onSelect: () => {} },\n        { id: "receipt", label: "Scan receipt", onSelect: () => {} },\n      ]}\n    />\n  );\n}`,
        [
          'Opening moves focus to the nearest action; Arrow keys and Home/End walk the stack.',
          'Esc, outside pointerdown, or picking an action closes the dial and restores focus.',
        ]
      ),
      makeItem(
        'morph-button',
        'Morph button',
        'Actions',
        'Native button that measures every step in the DOM so width springs cleanly between idle, working, done, and error states.',
        'Live',
        [
          { name: 'action', type: '() => Promise<unknown>', defaultVal: '—', description: 'Async handler driving working, done, and error states.' },
          { name: 'variant', type: '"primary" | "secondary"', defaultVal: '"primary"', description: 'Primary ink pill or quieter secondary pill.' },
          { name: 'resetAfter', type: 'number | null', defaultVal: '1600', description: 'ms after done before returning to idle.' },
        ]
      ),
      makeItem(
        'split-button',
        'Split button',
        'Actions',
        'Primary action paired with a chevron menu that flips upward when room below is tight and rotates 180deg on open.',
        'Live'
      ),
      makeItem(
        'icon-button',
        'Icon button',
        'Actions',
        'Circular 32/36/40px button with ::before press tint, contextual icon crossfade, and Studio-clean hover.',
        'Live'
      ),
      makeItem('button', 'Button', 'Actions', 'Solid, soft, outline, and ghost pill buttons with 0.96 press scale.'),
      makeItem('bell-button', 'Bell button', 'Actions', 'Notification bell that tips and scales its corner badge from top-right.', 'New'),
      makeItem('copy-button', 'Copy button', 'Actions', 'One-click clipboard button with 300ms icon crossfade to a checkmark.'),
    ],
  },
  {
    id: 'ai-agents',
    label: 'AI Agents',
    items: [
      makeItem(
        'approval-request',
        'Approval request',
        'AI Agents',
        'Human-in-the-loop gate before risky tool calls—shows risk tier, expiry, payees, and Allow once / Always allow / Deny.',
        'Live',
        [
          { name: 'agentName', type: 'string', defaultVal: '"Ledger agent"', description: 'Name of the requesting agent.' },
          { name: 'risk', type: '"low" | "medium" | "high"', defaultVal: '"low"', description: 'Risk badge tone.' },
          { name: 'onDecision', type: '(d: "once" | "always" | "deny") => void', defaultVal: '—', description: 'Callback when user approves or denies.' },
        ]
      ),
      makeItem(
        'plan-card',
        'Plan card',
        'AI Agents',
        'Numbered agent plan with app glyphs, source stack, time/credit estimate, inline step editing, and live run highlight.',
        'New',
        [
          { name: 'title', type: 'string', defaultVal: '"Prep the Figma renewal brief"', description: 'Plan title next to the dot-matrix icon.' },
          { name: 'steps', type: 'PlanStep[]', defaultVal: '5 steps', description: 'Numbered steps with app glyph, detail, minutes, and credits.' },
          { name: 'defaultStatus', type: '"drafting" | "ready" | "running" | "done"', defaultVal: '"drafting"', description: 'Initial plan lifecycle state.' },
        ]
      ),
      makeItem(
        'thinking-state',
        'Thinking state',
        'AI Agents',
        'Cardless AI working panel with live timer, twinkling 3×3 pixel mark, growing timeline, and staggered source chips.',
        'New',
        [
          { name: 'steps', type: 'ThinkingStep[]', defaultVal: '—', description: 'Searches and thinking steps, revealed in order. Sources link out and hide extras behind +N more.' },
          { name: 'doneLabel', type: 'string', defaultVal: '"Finished thinking"', description: 'Label of the final row.' },
          { name: 'stepMs', type: 'number', defaultVal: '1300', description: 'Pause between two steps, in ms.' },
          { name: 'loop', type: 'boolean', defaultVal: 'false', description: 'Starts over a few seconds after finishing.' },
          { name: 'collapseOnDone', type: 'boolean', defaultVal: 'false', description: 'Folds the steps away once finished while keeping the header.' },
          { name: 'onDone', type: '(seconds: number) => void', defaultVal: '—', description: 'Called once all steps are done.' },
          { name: 'className', type: 'string', defaultVal: '—', description: 'Extra class on the root.' },
        ],
        `import { ThinkingState } from "@/components/feltui/thinking-state";\n\nexport function AgentThinking() {\n  return (\n    <ThinkingState\n      steps={[\n        { title: "Searching account usage", sources: [{ label: "Stacks CRM", href: "https://crm.feltui.dev" }] },\n        { title: "Cross-checking contract terms" },\n      ]}\n      onDone={(s) => console.log("Worked for", s)}\n    />\n  );\n}`,
        [
          'Header row is a button with aria-expanded; only the steps fold away.',
          'New steps are announced politely through an aria-live="polite" list.',
          'Respects prefers-reduced-motion by revealing everything without animation.',
        ]
      ),
      makeItem('agent-run-card', 'Agent run card', 'AI Agents', 'Live run timeline with step checkmarks, elapsed timers, and streaming tool output.', 'New'),
      makeItem(
        'model-usage',
        'Model usage',
        'AI Agents',
        "How much each AI company's models were used – one stacked bar per company with a segment per model, switch between tokens, cost and requests, and see what it all went into.",
        'New',
        [
          { name: 'providers', type: 'ModelProviderUsage[]', defaultVal: '—', description: 'Each { id, name, models: { id, name, tokens, cost, requests, tone? }[] }.' },
          { name: 'breakdown', type: 'UsageCategory[]', defaultVal: '[]', description: 'Optional workload categories { id, label, tokens, cost, requests }.' },
          { name: 'metric / onMetricChange', type: '"tokens" | "cost" | "requests"', defaultVal: '"tokens"', description: 'Controlled metric and change handler.' },
          { name: 'title / subtitle', type: 'string', defaultVal: '"Model usage"', description: 'Card title and period subtitle.' },
          { name: 'className', type: 'string', defaultVal: '—', description: 'Optional extra class on the root.' },
        ],
        `import { ModelUsage } from "@/components/feltui/model-usage";\n\nexport function TeamModelUsage() {\n  return (\n    <ModelUsage\n      providers={[\n        { id: "anthropic", name: "Anthropic", models: [{ id: "sonnet", name: "Claude 3.7 Sonnet", tokens: 58400000, cost: 742, requests: 920000 }] },\n        { id: "openai", name: "OpenAI", models: [{ id: "gpt4o", name: "GPT-4o", tokens: 34800000, cost: 512, requests: 410000 }] },\n      ]}\n      breakdown={[\n        { id: "coding", label: "Code generation", tokens: 64200000, cost: 890, requests: 840000 },\n      ]}\n    />\n  );\n}`,
        [
          'Metric switch is a WAI-ARIA radiogroup with roving tabindex and Arrow-key focus movement.',
          'Hovering or focusing a model segment dims all other providers and segments while updating the summary readout.',
        ]
      ),
      makeItem(
        'codebase-migration',
        'Codebase migration',
        'AI Agents',
        'Shows how far an agent has come with a whole codebase. Every file is a small square, in rows that follow the imports, and the work goes from the bottom row up. A file that fails turns red and lights up everything that waits for it. Let the agent try it again or take it over yourself, and the files it held back can go on.',
        'New',
        [
          { name: 'files', type: 'MigrationFile[]', defaultVal: '—', description: 'Each { id, path, row, deps?, status, error? }; rows render bottom-up from row 0.' },
          { name: 'rowLabels', type: 'string[]', defaultVal: '["L0", ...]', description: 'Optional layer names indexed by row number.' },
          { name: 'title / subtitle', type: 'string', defaultVal: '"Codebase migration"', description: 'Card title and migration target subtitle.' },
          { name: 'onRetry', type: '(fileId: string) => void', defaultVal: '—', description: 'Called when the user asks the agent to retry a failed file.' },
          { name: 'onTakeOver', type: '(fileId: string) => void', defaultVal: '—', description: 'Called when the user takes over a failed file to unblock dependents.' },
          { name: 'onReset', type: '() => void', defaultVal: '—', description: 'Optional reset callback shown in the header.' },
          { name: 'className', type: 'string', defaultVal: '—', description: 'Optional extra class on the root.' },
        ],
        `import { CodebaseMigration } from "@/components/feltui/codebase-migration";\n\nexport function StrictTsMigration() {\n  return (\n    <CodebaseMigration\n      subtitle="TypeScript strict"\n      rowLabels={["Core", "API", "Features", "App"]}\n      files={[\n        { id: "env", path: "lib/env.ts", row: 0, status: "done" },\n        { id: "auth", path: "api/auth.ts", row: 1, deps: ["env"], status: "failed", error: "Type mismatch" },\n        { id: "gate", path: "features/AuthGate.tsx", row: 2, deps: ["auth"], status: "blocked" },\n      ]}\n      onRetry={(id) => retryFile(id)}\n      onTakeOver={(id) => takeOverFile(id)}\n    />\n  );\n}`,
        [
          'Every file square is a native button with aria-label, aria-pressed, and :focus-visible ring.',
          'Failed files highlight all transitive dependents and dim unrelated squares.',
          'Status changes announce politely via a persistent role="status" live region; respects prefers-reduced-motion.',
        ]
      ),
      makeItem(
        'cache-flow',
        'Cache flow',
        'AI Agents',
        "Where an assistant's requests go – from each source through a semantic cache, straight to an answer or on to a model – with the hit rate and what every path carries.",
        'New',
        [
          { name: 'sources', type: 'CacheSource[]', defaultVal: '—', description: 'Each { id, name, logo?, rate, hitRate } – band width follows rate; past 6 sources, smallest group into "N others".' },
          { name: 'models', type: 'CacheModel[]', defaultVal: '—', description: 'Each { id?, name, share, errorRate? } – shares are normalized to sum to 1; past 4 models group into "N others".' },
          { name: 'title / subtitle', type: 'string', defaultVal: '"Semantic cache"', description: 'Card title and assistant subtitle (subtitle hides below 420px).' },
          { name: 'agent', type: 'string', defaultVal: '—', description: 'Assistant id; renders a deterministic pixel mark beside the title.' },
          { name: 'previousHitRate', type: 'number', defaultVal: '—', description: 'Prior period hit rate (0–1) for the delta badge next to the main percentage.' },
          { name: 'ranges', type: 'CacheRange[]', defaultVal: '24h, 7d, 30d', description: 'Period radio options, each { id, label, long? }.' },
          { name: 'range / onRangeChange', type: 'string / (id: string) => void', defaultVal: 'uncontrolled', description: 'Controlled period id and change handler.' },
          { name: 'className', type: 'string', defaultVal: '—', description: 'Optional extra class on the root.' },
        ],
        `import { CacheFlow } from "@/components/feltui/cache-flow";\n\nexport function SupportCacheFlow() {\n  return (\n    <CacheFlow\n      title="Semantic cache"\n      subtitle="Support assistant"\n      agent="support-assistant"\n      previousHitRate={0.606}\n      sources={[\n        { id: "intercom", name: "Intercom", rate: 186, hitRate: 0.64 },\n        { id: "slack", name: "Slack", rate: 118, hitRate: 0.58 },\n        { id: "api", name: "API", rate: 98, hitRate: 0.49 },\n      ]}\n      models={[\n        { id: "fast", name: "Fast model", share: 0.66, errorRate: 0.004 },\n        { id: "large", name: "Large model", share: 0.34, errorRate: 0.014 },\n      ]}\n    />\n  );\n}`,
        [
          'Period switch is a WAI-ARIA radiogroup (roving tabindex + Arrow keys); source chips are toggle buttons with aria-pressed.',
          'Rolling digits are aria-hidden="true" while screen readers receive the plain-text values and a single summary sentence for the flow diagram.',
          'Pauses packet motion when off-screen (IntersectionObserver), when the tab is hidden, or under prefers-reduced-motion.',
        ]
      ),
      makeItem('tool-call-stream', 'Tool call stream', 'AI Agents', 'Collapsible JSON argument and result viewer for MCP and function calls.'),
      makeItem('context-meter', 'Context meter', 'AI Agents', 'Token budget pill with smooth spring fill and compaction threshold marker.'),
      makeItem('reasoning-trace', 'Reasoning trace', 'AI Agents', 'Quiet expandable thinking block with live duration counter.', 'Pro'),
      makeItem('handoff-banner', 'Handoff banner', 'AI Agents', 'Takeover prompt for human CAPTCHA, 2FA, or sign-in verification.', 'Pro'),
    ],
  },
  {
    id: 'ai-chat',
    label: 'AI Chat',
    items: [
      makeItem(
        'ai-answer',
        'AI answer',
        'AI Chat',
        'Streamed answer with source cards, citation chips that preview their source, copy, regenerate, feedback, and follow-ups.',
        'New',
        [
          { name: 'question', type: 'string', defaultVal: '—', description: 'Shown as the title above the sources.' },
          { name: 'sources', type: 'AnswerSource[]', defaultVal: '—', description: 'Each { title, name, href?, icon?, snippet? }; name is the short label on the citation chip.' },
          { name: 'answer', type: 'string', defaultVal: '—', description: 'Blank lines make paragraphs, "- " a list, **bold**, [1] or [1,3] cite sources.' },
          { name: 'streaming', type: 'boolean', defaultVal: 'false', description: 'Keeps the pulsing cursor going once caught up.' },
          { name: 'animate', type: 'boolean', defaultVal: 'true', description: 'Stream the text in; false shows it at once.' },
          { name: 'speed', type: 'number', defaultVal: '38', description: 'Words per second while streaming in.' },
          { name: 'followUps', type: 'string[]', defaultVal: '[]', description: 'Related questions shown below the finished answer.' },
          { name: 'feedbackReasons', type: 'string[]', defaultVal: '["Not accurate", ...]', description: 'Reasons offered after a thumbs down.' },
          { name: 'framed', type: 'boolean', defaultVal: 'false', description: 'Puts the answer on its own card surface.' },
        ],
        `import { AiAnswer } from "@/components/feltui/ai-answer";\n\nexport function RenewalAnswer() {\n  return (\n    <AiAnswer\n      answer="Active seats grew 18.3% since July [1]."\n      sources={[{ id: "1", title: "Stacks CRM", domain: "crm.feltui.dev", href: "https://crm.feltui.dev", snippet: "142 -> 168 seats." }]}\n      followUps={["Draft renewal email"]}\n    />\n  );\n}`,
        [
          'Citation chips open an origin-aware source preview popover on click and close on Esc or outside pointerdown.',
          'Stop button completes the stream immediately; Copy crossfades to a checkmark.',
          'Respects prefers-reduced-motion by rendering the full answer immediately.',
        ]
      ),
      makeItem('frost-chatbox', 'Frost chatbox', 'AI Chat', 'Frosted composer with model selector, voice dictation line, and attachment chips.', 'New'),
      makeItem('generation-progress', 'Generation progress', 'AI Chat', 'Multi-stage streaming indicator with cancel control and token rate.'),
      makeItem('source-citations', 'Source citations', 'AI Chat', 'Inline numbered pills that open a hover preview of the cited page.'),
      makeItem('prompt-suggestions', 'Prompt suggestions', 'AI Chat', 'Staggered starter chips that populate the composer on click.'),
    ],
  },
  {
    id: 'text-entry',
    label: 'Text Entry',
    items: [
      makeItem('input', 'Input', 'Text Entry', 'Clean single-line field with leading/trailing slots and error shake.'),
      makeItem('expanding-search', 'Expanding search', 'Text Entry', 'Icon button that expands smoothly into a filterable search input.', 'New'),
      makeItem('textarea', 'Textarea', 'Text Entry', 'Auto-growing multiline input with character counter.'),
      makeItem('chip-input', 'Chip input', 'Text Entry', 'Tag and email recipient input with Backspace removal.'),
      makeItem('currency-input', 'Currency input', 'Text Entry', 'Locale-aware tabular-nums amount field with currency prefix.'),
      makeItem('password-input', 'Password input', 'Text Entry', 'Reveal toggle with crossfading eye icon and strength meter.'),
      makeItem('otp-input', 'OTP input', 'Text Entry', '6-digit verification cells with paste support and auto-advance.'),
      makeItem('inline-edit', 'Inline edit', 'Text Entry', 'Click-to-edit heading that commits on Enter and reverts on Esc.'),
      makeItem('number-input', 'Number input', 'Text Entry', 'Scrubbable numeric input with keyboard arrow increments.'),
      makeItem('search-input', 'Search input', 'Text Entry', 'Command-style search bar with / shortcut badge and clear button.'),
      makeItem('phone-input', 'Phone input', 'Text Entry', 'Country code picker paired with auto-formatted national number.'),
      makeItem('time-input', 'Time input', 'Text Entry', 'Segmented hour/minute/meridiem field with arrow key stepping.'),
      makeItem('copy-field', 'Copy field', 'Text Entry', 'Read-only API key or URL field with integrated copy button.'),
    ],
  },
  {
    id: 'choice',
    label: 'Choice',
    items: [
      makeItem('segmented-control', 'Segmented control', 'Choice', 'Sliding active pill for Studio / Standard / Glass and mode switches.', 'Live'),
      makeItem('switch', 'Switch', 'Choice', 'Tactile toggle with subtle thumb stretch on press.'),
      makeItem('checkbox', 'Checkbox', 'Choice', 'Animated stroke-dashoffset checkmark with indeterminate state.'),
      makeItem('radio-group', 'Radio group', 'Choice', 'Card and list radio items with keyboard arrow navigation.'),
      makeItem('combobox', 'Combobox', 'Choice', 'Searchable select popover with type-ahead and empty state.'),
      makeItem('quantity-stepper', 'Quantity stepper', 'Choice', 'Plus/minus pill with rolling numeric transition.'),
      makeItem('rating', 'Rating', 'Choice', 'Interactive star rating with half-star hover preview.'),
      makeItem('filter-chips', 'Filter chips', 'Choice', 'Multi-select pill bar with spring-animated clear badge.'),
      makeItem('theme-toggle', 'Theme toggle', 'Choice', 'Sun/moon crossfade button that suppresses frame smearing on switch.'),
    ],
  },
  {
    id: 'navigation',
    label: 'Navigation',
    items: [
      makeItem('tabs', 'Tabs', 'Navigation', 'Underline and pill tabs with shared layout indicator.'),
      makeItem('accordion', 'Accordion', 'Navigation', 'Smooth height disclosure with rotating chevron.'),
      makeItem('pagination', 'Pagination', 'Navigation', 'Compact page bar with ellipsis jump menu.'),
      makeItem('breadcrumbs', 'Breadcrumbs', 'Navigation', 'Responsive path trail with collapsed middle dropdown.'),
      makeItem('tree-view', 'Tree view', 'Navigation', 'File explorer hierarchy with keyboard arrow expand/collapse.'),
    ],
  },
  {
    id: 'overlays',
    label: 'Overlays',
    items: [
      makeItem('popover', 'Popover', 'Overlays', 'Corner-anchored Glass/Standard surface with 220ms enter and 150ms exit.'),
      makeItem('tooltip', 'Tooltip', 'Overlays', 'Warm-up/cool-down instant-switch tooltip group.'),
      makeItem('command-palette', 'Command palette', 'Overlays', 'Cmd+K modal with fuzzy filtering and keyboard shortcuts.'),
      makeItem('bottom-sheet', 'Bottom sheet', 'Overlays', '1:1 finger-tracking drawer with rubber-banding and snap points.', 'Pro'),
    ],
  },
  {
    id: 'feedback',
    label: 'Feedback',
    items: [
      makeItem('toast', 'Toast', 'Feedback', 'Stacked notifications with swipe-to-dismiss and loading-to-done morph.'),
      makeItem('badge', 'Badge', 'Feedback', 'Neutral, success, warning, and danger status pills.'),
      makeItem('progress', 'Progress', 'Feedback', 'Linear and indeterminate progress bars with tabular percentage.'),
      makeItem('skeleton', 'Skeleton', 'Feedback', 'Quiet shimmer placeholder matched to card radii.'),
      makeItem('empty-state', 'Empty state', 'Feedback', 'Centered icon, concise copy, and primary recovery CTA.'),
      makeItem('alert-banner', 'Alert banner', 'Feedback', 'Dismissible inline callout for billing, auth, or system status.'),
      makeItem('priority-icon', 'Priority icon', 'Feedback', '4-tier signal bars for Urgent, High, Medium, and Low.'),
      makeItem('status-icon', 'Status icon', 'Feedback', 'Backlog, In Progress, Done, and Cancelled vector states.'),
    ],
  },
  {
    id: 'data-display',
    label: 'Data Display',
    items: [
      makeItem('stat-card', 'Stat card', 'Data Display', 'Metric block with tabular-nums value, delta pill, and sparkline.'),
      makeItem('leaderboard', 'Leaderboard', 'Data Display', 'Ranked rows that reorder smoothly when switching timeframes.'),
      makeItem('rolling-number', 'Rolling number', 'Data Display', 'Digit-by-digit odometer transition for live counters.'),
      makeItem('kbd', 'Kbd', 'Data Display', 'Tactile keycap badge for keyboard shortcuts.'),
      makeItem('avatar', 'Avatar', 'Data Display', 'Image with initials fallback and online indicator dot.'),
      makeItem('avatar-stack', 'Avatar stack', 'Data Display', 'Overlapping collaborator rings with +N overflow tooltip.'),
      makeItem('code-block', 'Code block', 'Data Display', 'Syntax-styled snippet with line numbers and copy button.'),
      makeItem('timeline', 'Timeline', 'Data Display', 'Vertical activity stream with actor avatars and timestamps.'),
      makeItem('sortable-list', 'Sortable list', 'Data Display', 'Drag-and-keyboard reorderable list with spring settle.'),
      makeItem('audio-player', 'Audio player', 'Data Display', 'Compact waveform scrubber with 1x/1.5x/2x speed toggle.'),
      makeItem('brand-mark', 'Brand mark', 'Data Display', 'Crisp vector marks for Linear, Calendly, Notion, Stripe, and Spotify.'),
    ],
  },
  {
    id: 'charts',
    label: 'Charts',
    items: [
      makeItem('ring-stats', 'Ring stats', 'Charts', 'Concentric goal rings that animate toward targets with live counters.'),
      makeItem('grouped-bar', 'Grouped bar', 'Charts', 'Multi-series bar chart with hover crosshair and tooltip.'),
      makeItem('compare-bars', 'Compare bars', 'Charts', 'Horizontal period-over-period comparison bars.'),
      makeItem('donut-chart', 'Donut chart', 'Charts', 'Segmented ring with interactive slice focus and center readout.'),
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    items: [
      makeItem('announcement-pill', 'Announcement pill', 'Marketing', 'Top-of-hero release badge with arrow micro-nudge.'),
      makeItem('copy-prompt-box', 'Copy-prompt box', 'Marketing', 'One-click agent prompt card for Claude, Cursor, and Codex.'),
      makeItem('stats-band', 'Stats band', 'Marketing', '4-column metric strip that counts up on scroll into view.'),
      makeItem('feature-tabs', 'Feature tabs', 'Marketing', 'Interactive product showcase tabs paired with live preview.'),
      makeItem('testimonial-wall', 'Testimonial wall', 'Marketing', 'Masonry grid of developer quotes and avatars.'),
      makeItem('cta-banner', 'CTA banner', 'Marketing', 'High-contrast conversion card with primary and secondary pills.'),
      makeItem('changelog-entry', 'Changelog entry', 'Marketing', 'Dated release note block with version tag and media slot.'),
      makeItem('metric-strip', 'Metric strip', 'Marketing', 'Compact inline KPI bar for landing headers.'),
      makeItem('newsletter-signup', 'Newsletter signup', 'Marketing', 'Inline email pill with Morph button submit feedback.'),
      makeItem('sticky-signup', 'Sticky signup', 'Marketing', 'Floating bottom-bar capture card that dismisses cleanly.'),
      makeItem('waitlist-form', 'Waitlist form', 'Marketing', 'Queue position confirmation with referral copy link.'),
    ],
  },
  {
    id: 'effects',
    label: 'Effects',
    items: [
      makeItem('confetti', 'Confetti', 'Effects', 'Zero-dependency canvas paper burst for paid invoices and milestones.'),
      makeItem('content-resolve', 'Content resolve', 'Effects', 'Staggered blur-to-sharp entrance for newly generated blocks.'),
    ],
  },
  {
    id: 'blocks',
    label: 'Blocks',
    items: [
      makeItem(
        'growth-analytics',
        'Growth analytics',
        'Blocks',
        'Headline numbers, traffic by source stream graph with sortable table, signup funnel, and top landing pages bar race.',
        'New'
      ),
    ],
  },
];

export const ALL_COMPONENTS: ComponentItem[] = CATALOG.flatMap((g) => g.items);

export function findComponent(slug: string): ComponentItem {
  return ALL_COMPONENTS.find((c) => c.slug === slug) ?? ALL_COMPONENTS[0];
}
