import React, { useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Wrench,
  LifeBuoy,
  GitBranch,
} from 'lucide-react';
import { DiagnosticEvaluation, DiagnosticSession } from '../types';
import {
  buildDiagnosticDiagram,
  DiagnosticDiagramNode,
  DiagramNodeStatus,
} from '../data/diagnosticDiagramData';

interface DiagnosticFlowDiagramProps {
  session: DiagnosticSession;
  evaluation: DiagnosticEvaluation;
  /** Enables high-contrast, compact print-safe rendering for ReportView */
  printMode?: boolean;
}

const NODE_STYLE: Record<
  DiagramNodeStatus,
  {
    card: string;
    stage: string;
    badge: string;
    dotFill: string;
    dotStroke: string;
    Icon: React.FC<{ className?: string }>;
    iconClass: string;
  }
> = {
  confirmed: {
    card: 'bg-emerald-50/70 border-emerald-200',
    stage: 'text-emerald-800',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    dotFill: '#10b981',
    dotStroke: '#047857',
    Icon: CheckCircle2,
    iconClass: 'text-emerald-700',
  },
  attention: {
    card: 'bg-amber-50/80 border-amber-200',
    stage: 'text-amber-800',
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
    dotFill: '#f59e0b',
    dotStroke: '#b45309',
    Icon: AlertTriangle,
    iconClass: 'text-amber-700',
  },
  critical: {
    card: 'bg-rose-50/85 border-rose-300',
    stage: 'text-rose-800',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    dotFill: '#e11d48',
    dotStroke: '#9f1239',
    Icon: AlertOctagon,
    iconClass: 'text-rose-700',
  },
  action: {
    card: 'bg-blue-50/75 border-blue-200',
    stage: 'text-blue-800',
    badge: 'bg-blue-100 text-blue-900 border-blue-200',
    dotFill: '#2563eb',
    dotStroke: '#1d4ed8',
    Icon: Wrench,
    iconClass: 'text-blue-700',
  },
  escalation: {
    card: 'bg-slate-50 border-slate-300',
    stage: 'text-slate-700',
    badge: 'bg-slate-200/80 text-slate-800 border-slate-300',
    dotFill: '#475569',
    dotStroke: '#1e293b',
    Icon: LifeBuoy,
    iconClass: 'text-slate-700',
  },
};

const BRANCH_TONE_CLASS: Record<
  'critical' | 'caution' | 'info' | 'verified',
  string
> = {
  critical: 'bg-rose-50 text-rose-900 border-rose-200',
  caution: 'bg-amber-50 text-amber-900 border-amber-200',
  info: 'bg-blue-50 text-blue-900 border-blue-200',
  verified: 'bg-emerald-50 text-emerald-900 border-emerald-200',
};

/**
 * Renders the top SVG schematic progress rail showing directional flow across all nodes.
 * Uses crisp vector paths and real text labels that scale cleanly on mobile, desktop, and PDF print.
 */
const FlowSchematicSvgRail: React.FC<{
  nodes: DiagnosticDiagramNode[];
}> = ({ nodes }) => {
  const count = nodes.length;
  const viewWidth = 900;
  const viewHeight = 76;
  const padX = 68;
  const stepX = count > 1 ? (viewWidth - padX * 2) / (count - 1) : 0;
  const cy = 28;

  return (
    <div className="w-full overflow-x-auto pb-1">
      <svg
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        className="diagram-rail-svg w-full min-w-[540px] h-auto block"
        role="img"
        aria-label="Visual troubleshooting sequence diagram"
      >
        <defs>
          <marker
            id="diag-arrow-head"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
          </marker>
        </defs>

        {/* Directional arrows between stage nodes */}
        {nodes.map((node, idx) => {
          if (idx === count - 1) return null;
          const x1 = padX + idx * stepX + 18;
          const x2 = padX + (idx + 1) * stepX - 20;
          return (
            <line
              key={`edge-${node.id}`}
              x1={x1}
              y1={cy}
              x2={x2}
              y2={cy}
              stroke="#94a3b8"
              strokeWidth="2"
              strokeDasharray={idx === count - 2 ? '4 4' : undefined}
              markerEnd="url(#diag-arrow-head)"
            />
          );
        })}

        {/* Stage circles & concise stage captions */}
        {nodes.map((node, idx) => {
          const cx = padX + idx * stepX;
          const style = NODE_STYLE[node.status];
          const shortCaption = node.stageLabel.replace(/^\d+\.\s*/, '');
          const displayCaption =
            shortCaption.length > 22
              ? `${shortCaption.slice(0, 20)}…`
              : shortCaption;

          return (
            <g key={`rail-${node.id}`}>
              <circle
                cx={cx}
                cy={cy}
                r="15"
                fill={style.dotFill}
                stroke={style.dotStroke}
                strokeWidth="2"
              />
              <text
                x={cx}
                y={cy + 4}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="11"
                fontWeight="700"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
              >
                {idx + 1}
              </text>
              <text
                x={cx}
                y={cy + 34}
                textAnchor="middle"
                fill="#334155"
                fontSize="10.5"
                fontWeight="600"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
              >
                {displayCaption}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

export const DiagnosticFlowDiagram: React.FC<DiagnosticFlowDiagramProps> = ({
  session,
  evaluation,
  printMode = false,
}) => {
  const diagram = useMemo(
    () => buildDiagnosticDiagram(session, evaluation),
    [session, evaluation]
  );

  return (
    <section
      aria-label={diagram.flowTitle}
      className={`rounded-2xl border border-slate-200 print:border-slate-400 bg-white ${
        printMode ? 'p-4 sm:p-5' : 'p-5 sm:p-6 shadow-xs'
      }`}
    >
      {/* Header Row */}
      <div className="print-avoid-break flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            <GitBranch className="w-3.5 h-3.5 text-blue-600" />
            <span>Visual Troubleshooting Flow</span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-950 tracking-tight">
            {diagram.flowTitle}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">{diagram.flowSubtitle}</p>
        </div>

        <span
          className={`self-start text-[11px] font-bold px-2.5 py-1 rounded-lg border ${
            BRANCH_TONE_CLASS[diagram.branchTone]
          }`}
        >
          {diagram.branchBadge}
        </span>
      </div>

      {/* Active Branch Explanation */}
      <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 mb-4 leading-relaxed">
        <strong className="text-slate-900">Active Diagnostic Path:</strong>{' '}
        {diagram.branchExplanation}
      </p>

      {/* QR Flow Specific Visual Comparison: Already-Installed vs New eSIM Awaiting Installation */}
      {diagram.profileStateComparison && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
          <div
            className={`rounded-xl border p-3 text-xs ${
              diagram.profileStateComparison.activeState === 'already_installed'
                ? 'bg-blue-50/90 border-blue-400 ring-1 ring-blue-300'
                : 'bg-slate-50/70 border-slate-200 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-bold text-slate-900">
                Branch A: Profile Already Listed
              </span>
              {diagram.profileStateComparison.activeState === 'already_installed' && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-700 text-white">
                  Current Case
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-700 leading-relaxed">
              {diagram.profileStateComparison.alreadyInstalledLabel}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3 text-xs ${
              diagram.profileStateComparison.activeState === 'awaiting_installation'
                ? 'bg-blue-50/90 border-blue-400 ring-1 ring-blue-300'
                : 'bg-slate-50/70 border-slate-200 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-bold text-slate-900">
                Branch B: New eSIM Awaiting Installation
              </span>
              {diagram.profileStateComparison.activeState === 'awaiting_installation' && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-700 text-white">
                  Current Case
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-700 leading-relaxed">
              {diagram.profileStateComparison.awaitingInstallationLabel}
            </p>
          </div>
        </div>
      )}

      {/* Vector SVG Flow Schematic Rail */}
      <div className="print-avoid-break bg-slate-50/80 border border-slate-200/70 rounded-xl px-2 py-2.5 mb-4">
        <FlowSchematicSvgRail nodes={diagram.nodes} />
      </div>

      {/* Responsive Detailed Stage Nodes Grid */}
      <div
        className={`grid gap-2.5 ${
          printMode
            ? 'grid-cols-2 sm:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {diagram.nodes.map((node) => {
          const style = NODE_STYLE[node.status];
          const Icon = style.Icon;

          return (
            <div
              key={node.id}
              className={`print-avoid-break rounded-xl border p-3 flex flex-col justify-between ${style.card}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${style.stage}`}
                  >
                    {node.stageLabel}
                  </span>
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${style.iconClass}`} />
                </div>

                <h4 className="text-xs font-extrabold text-slate-950 leading-snug mb-1">
                  {node.title}
                </h4>

                <p className="text-[11px] text-slate-700 leading-relaxed">
                  {node.detail}
                </p>
              </div>

              {node.badge && (
                <div className="mt-2 pt-1.5 border-t border-black/5">
                  <span
                    className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${style.badge}`}
                  >
                    {node.badge}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Compact Legend */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] font-semibold text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
          Confirmed / Verified
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
          Needs Verification / Caution
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
          Critical Blocker
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
          Recommended Action
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-600 inline-block" />
          Provider Escalation
        </span>
      </div>
    </section>
  );
};
