import React, { useState } from 'react';
import { ComponentItem } from '../../data/catalog';
import { HoldToConfirmDemo } from './HoldToConfirmDemo';
import { SpeedDialDemo } from './SpeedDialDemo';
import { MorphButtonDemo } from './MorphButtonDemo';
import { SplitButtonDemo } from './SplitButtonDemo';
import { IconButtonDemo } from './IconButtonDemo';
import { AgentApprovalDemo } from './AgentApprovalDemo';
import { PlanCardDemo } from './PlanCardDemo';
import { ThinkingStateDemo } from './ThinkingStateDemo';
import { AiAnswerDemo } from './AiAnswerDemo';
import { CacheFlowDemo } from './CacheFlowDemo';
import { CodebaseMigrationDemo } from './CodebaseMigrationDemo';
import { ModelUsageDemo } from './ModelUsageDemo';
import { GrowthAnalyticsDemo } from './GrowthAnalyticsDemo';

export const ComponentPreview: React.FC<{ item: ComponentItem }> = ({ item }) => {
  const [toggle, setToggle] = useState(true);
  const [val, setVal] = useState('feltui-prod-key');

  switch (item.slug) {
    case 'hold-to-confirm':
      return <HoldToConfirmDemo />;
    case 'speed-dial':
      return <SpeedDialDemo />;
    case 'morph-button':
      return <MorphButtonDemo />;
    case 'split-button':
      return <SplitButtonDemo />;
    case 'icon-button':
      return <IconButtonDemo />;
    case 'approval-request':
      return <AgentApprovalDemo />;
    case 'plan-card':
      return <PlanCardDemo />;
    case 'thinking-state':
      return <ThinkingStateDemo />;
    case 'ai-answer':
      return <AiAnswerDemo />;
    case 'cache-flow':
      return <CacheFlowDemo />;
    case 'codebase-migration':
      return <CodebaseMigrationDemo />;
    case 'model-usage':
      return <ModelUsageDemo />;
    case 'growth-analytics':
      return <GrowthAnalyticsDemo />;
    default:
      return (
        <div className="felt-card" style={{ width: '100%', maxWidth: '380px', padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '14.5px', fontWeight: 600 }}>{item.name}</div>
              <div style={{ fontSize: '12px', color: 'var(--fg-muted)', marginTop: '2px' }}>{item.category} · Interactive preview</div>
            </div>
            <button
              type="button"
              onClick={() => setToggle((t) => !t)}
              aria-pressed={toggle}
              style={{
                width: '40px',
                height: '22px',
                borderRadius: '999px',
                border: '1px solid var(--stage-border)',
                background: toggle ? 'var(--status-paid)' : 'var(--soft-bg)',
                padding: '2px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: toggle ? 'flex-end' : 'flex-start',
                transition: 'background-color 180ms var(--ease-out)',
              }}
            >
              <span style={{ width: '16px', height: '16px', borderRadius: '999px', background: '#fff' }} />
            </button>
          </div>

          <div className="felt-inset" style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '11.5px', color: 'var(--fg-muted)' }}>Live state</label>
            <input
              value={val}
              onChange={(e) => setVal(e.target.value)}
              style={{
                border: '1px solid var(--stage-border)',
                background: 'var(--card-bg)',
                color: 'var(--fg)',
                borderRadius: '8px',
                padding: '7px 10px',
                fontSize: '13px',
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <button type="button" className="felt-btn felt-btn--secondary felt-btn--sm" onClick={() => setVal('feltui-prod-key')}>
              Reset
            </button>
            <button type="button" className="felt-btn felt-btn--primary felt-btn--sm">
              Apply {item.name}
            </button>
          </div>
        </div>
      );
  }
};
