import React from 'react';
import {
  DownloadCloud,
  QrCode,
  Loader,
  SignalZero,
  WifiOff,
  Gauge,
  PhoneOff,
  MessageSquareOff,
  HelpCircle,
  ChevronRight,
} from 'lucide-react';
import { IssueType } from '../types';
import { ESIM_ISSUES } from '../data/issuesData';

interface IssueScreenProps {
  selectedIssue?: IssueType | null;
  onSelectIssue: (issueId: IssueType) => void;
}

export const IssueScreen: React.FC<IssueScreenProps> = ({
  selectedIssue = null,
  onSelectIssue,
}) => {
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'DownloadCloud':
        return <DownloadCloud className="w-5 h-5 text-[#087E78]" />;
      case 'QrCode':
        return <QrCode className="w-5 h-5 text-[#087E78]" />;
      case 'Loader':
        return <Loader className="w-5 h-5 text-amber-700" />;
      case 'SignalZero':
        return <SignalZero className="w-5 h-5 text-rose-700" />;
      case 'WifiOff':
        return <WifiOff className="w-5 h-5 text-rose-700" />;
      case 'Gauge':
        return <Gauge className="w-5 h-5 text-amber-700" />;
      case 'PhoneOff':
        return <PhoneOff className="w-5 h-5 text-amber-800" />;
      case 'MessageSquareOff':
        return <MessageSquareOff className="w-5 h-5 text-[#087E78]" />;
      case 'HelpCircle':
      default:
        return <HelpCircle className="w-5 h-5 text-[#536273]" />;
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-6 sm:py-8">
      <div className="mb-6 pb-4 border-b border-[#DFE5E1]">
        <span className="text-xs font-bold uppercase tracking-wider text-[#087E78] mb-1 block">
          Stage 4 · Required Symptom Selection
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#182635] tracking-tight">
          What problem are you facing?
        </h1>
        <p className="text-sm text-[#536273] mt-1.5 leading-relaxed">
          Select the symptom that best matches what appears on your device. Next, we ask only the diagnostic questions needed for this specific symptom.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {ESIM_ISSUES.map((issue) => {
          const isSelected = selectedIssue === issue.id;
          return (
            <button
              key={issue.id}
              id={`issue-select-${issue.id}`}
              type="button"
              onClick={() => onSelectIssue(issue.id)}
              aria-pressed={isSelected}
              className={`p-4 sm:p-5 rounded-xl border text-left transition-colors flex items-start justify-between cursor-pointer ${
                isSelected
                  ? 'border-[#087E78] bg-[#E8F2EF] ring-1 ring-[#087E78]'
                  : 'bg-white border-[#DFE5E1] hover:border-slate-300 hover:bg-[#F5F6F3]'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                    isSelected
                      ? 'bg-white border-[#C9DED8]'
                      : 'bg-[#EDF2EF] border-[#DFE5E1]'
                  }`}
                >
                  {getIcon(issue.iconName)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-[#182635] text-sm sm:text-base">
                      {issue.title}
                    </h2>
                    {issue.badge && (
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${
                          issue.badge === 'Most Common'
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : 'bg-[#EDF2EF] text-[#536273] border-[#DFE5E1]'
                        }`}
                      >
                        {issue.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#536273] mt-1 line-clamp-2 leading-relaxed">
                    {issue.description}
                  </p>
                </div>
              </div>

              <ChevronRight
                className={`w-5 h-5 shrink-0 ml-2 mt-1 ${
                  isSelected ? 'text-[#087E78]' : 'text-[#788593]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
