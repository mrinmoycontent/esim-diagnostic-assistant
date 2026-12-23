import React from 'react';
import { OctagonAlert, AlertTriangle, Info } from 'lucide-react';
import { WarningSeverity } from '../../types';

interface TravelWarningBannerProps {
  severity: WarningSeverity;
  title: string;
  message: string;
  detail?: string;
  className?: string;
}

const SEVERITY_CONFIG: Record<
  WarningSeverity,
  {
    container: string;
    iconColor: string;
    labelText: string;
    labelColor: string;
    titleColor: string;
    bodyColor: string;
    role: 'alert' | 'status';
  }
> = {
  critical: {
    container: 'bg-red-50/90 border-red-200',
    iconColor: 'text-red-700',
    labelText: 'Critical',
    labelColor: 'text-red-700',
    titleColor: 'text-red-950',
    bodyColor: 'text-red-900',
    role: 'alert',
  },
  caution: {
    container: 'bg-amber-50/90 border-amber-200',
    iconColor: 'text-amber-700',
    labelText: 'Caution',
    labelColor: 'text-amber-800',
    titleColor: 'text-amber-950',
    bodyColor: 'text-amber-900',
    role: 'status',
  },
  info: {
    container: 'bg-[#E8F2EF] border-[#C9DED8]',
    iconColor: 'text-[#087E78]',
    labelText: 'Information',
    labelColor: 'text-[#087E78]',
    titleColor: 'text-[#182635]',
    bodyColor: 'text-[#536273]',
    role: 'status',
  },
};

export const TravelWarningBanner: React.FC<TravelWarningBannerProps> = ({
  severity,
  title,
  message,
  detail,
  className = '',
}) => {
  const cfg = SEVERITY_CONFIG[severity];

  return (
    <div
      role={cfg.role}
      className={`p-4 rounded-xl border ${cfg.container} flex items-start gap-3 ${className}`}
    >
      <span className={`mt-0.5 shrink-0 ${cfg.iconColor}`} aria-hidden="true">
        {severity === 'critical' ? (
          <OctagonAlert className="w-4 h-4" />
        ) : severity === 'caution' ? (
          <AlertTriangle className="w-4 h-4" />
        ) : (
          <Info className="w-4 h-4" />
        )}
      </span>

      <div className="min-w-0 space-y-1 text-xs sm:text-sm">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className={`font-bold text-xs ${cfg.labelColor}`}>
            {cfg.labelText}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className={`font-bold ${cfg.titleColor}`}>{title}</span>
        </div>
        <p className={`leading-relaxed ${cfg.bodyColor}`}>{message}</p>
        {detail && (
          <p className="text-xs text-[#536273] leading-relaxed pt-0.5">
            {detail}
          </p>
        )}
      </div>
    </div>
  );
};
