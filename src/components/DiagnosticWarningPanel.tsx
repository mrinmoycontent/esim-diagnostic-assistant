import React from 'react';
import { AlertOctagon, AlertTriangle, Info } from 'lucide-react';
import { DiagnosticWarningItem, WarningSeverity } from '../types';

interface DiagnosticWarningPanelProps {
  severity: WarningSeverity;
  title: string;
  message: string;
  detail?: string;
  compact?: boolean;
  className?: string;
}

const SEVERITY_STYLES: Record<
  WarningSeverity,
  {
    container: string;
    iconBox: string;
    badge: string;
    label: string;
    titleText: string;
    bodyText: string;
    detailText: string;
    Icon: React.FC<{ className?: string }>;
  }
> = {
  critical: {
    container: 'bg-rose-50/90 border-rose-300 border-l-4 border-l-rose-700 print:border-slate-900 print:border-l-slate-950 print:bg-white',
    iconBox: 'bg-rose-100 text-rose-700 border-rose-200 print:bg-white print:text-[#182635] print:border-slate-800',
    badge: 'bg-rose-700 text-white border border-rose-800 print:bg-white print:text-[#182635] print:border-slate-900',
    label: 'CRITICAL',
    titleText: 'text-rose-950 print:text-[#182635]',
    bodyText: 'text-rose-900 print:text-[#182635]',
    detailText: 'text-rose-800 print:text-[#182635]',
    Icon: AlertOctagon,
  },
  caution: {
    container: 'bg-amber-50/90 border-amber-300 border-l-4 border-l-amber-600 print:border-slate-700 print:border-l-slate-800 print:bg-white',
    iconBox: 'bg-amber-100 text-amber-800 border-amber-200 print:bg-white print:text-[#182635] print:border-slate-700',
    badge: 'bg-amber-700 text-white border border-amber-800 print:bg-white print:text-[#182635] print:border-slate-800',
    label: 'CAUTION',
    titleText: 'text-amber-950 print:text-[#182635]',
    bodyText: 'text-amber-900 print:text-[#182635]',
    detailText: 'text-amber-800 print:text-[#182635]',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-[#E8F2EF] border-[#C9DED8] border-l-4 border-l-[#087E78] print:border-slate-500 print:border-l-slate-700 print:bg-white',
    iconBox: 'bg-white text-[#087E78] border-[#C9DED8] print:bg-white print:text-[#182635] print:border-slate-600',
    badge: 'bg-[#087E78] text-white border border-[#06665F] print:bg-white print:text-[#182635] print:border-slate-700',
    label: 'INFORMATION',
    titleText: 'text-[#05524C] print:text-[#182635]',
    bodyText: 'text-[#182635] print:text-[#182635]',
    detailText: 'text-[#536273] print:text-[#182635]',
    Icon: Info,
  },
};

export const DiagnosticWarningPanel: React.FC<DiagnosticWarningPanelProps> = ({
  severity,
  title,
  message,
  detail,
  compact = false,
  className = '',
}) => {
  const style = SEVERITY_STYLES[severity];
  const Icon = style.Icon;

  return (
    <div
      role={severity === 'critical' ? 'alert' : 'note'}
      className={`rounded-xl border ${style.container} ${
        compact ? 'p-3' : 'p-4'
      } print-avoid-break ${className}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${style.iconBox}`}
        >
          <Icon className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span
              className={`text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded ${style.badge}`}
            >
              {style.label}
            </span>
            <h4 className={`text-xs sm:text-sm font-bold ${style.titleText}`}>
              {title}
            </h4>
          </div>
          <p className={`text-xs leading-relaxed font-medium ${style.bodyText}`}>
            {message}
          </p>
          {detail && (
            <p className={`text-[11px] leading-relaxed mt-1.5 ${style.detailText}`}>
              {detail}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

interface DiagnosticWarningListProps {
  warnings: DiagnosticWarningItem[];
  compact?: boolean;
  className?: string;
}

export const DiagnosticWarningList: React.FC<DiagnosticWarningListProps> = ({
  warnings,
  compact = false,
  className = '',
}) => {
  if (!warnings || warnings.length === 0) return null;

  // Always order critical -> caution -> info for clarity
  const order: Record<WarningSeverity, number> = {
    critical: 0,
    caution: 1,
    info: 2,
  };
  const sorted = [...warnings].sort(
    (a, b) => order[a.severity] - order[b.severity]
  );

  return (
    <div className={`space-y-2.5 ${className}`}>
      {sorted.map((w) => (
        <DiagnosticWarningPanel
          key={w.id}
          severity={w.severity}
          title={w.title}
          message={w.message}
          detail={w.detail}
          compact={compact}
        />
      ))}
    </div>
  );
};
