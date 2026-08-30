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
        return <DownloadCloud className="w-5 h-5 text-indigo-600" />;
      case 'QrCode':
        return <QrCode className="w-5 h-5 text-purple-600" />;
      case 'Loader':
        return <Loader className="w-5 h-5 text-amber-600 animate-spin" />;
      case 'SignalZero':
        return <SignalZero className="w-5 h-5 text-rose-600" />;
      case 'WifiOff':
        return <WifiOff className="w-5 h-5 text-red-600" />;
      case 'Gauge':
        return <Gauge className="w-5 h-5 text-amber-600" />;
      case 'PhoneOff':
        return <PhoneOff className="w-5 h-5 text-orange-600" />;
      case 'MessageSquareOff':
        return <MessageSquareOff className="w-5 h-5 text-sky-600" />;
      case 'HelpCircle':
      default:
        return <HelpCircle className="w-5 h-5 text-slate-600" />;
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-8 sm:py-10">
      <div className="text-center mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600 mb-1.5 block">
          Symptom Identification
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          What problem are you facing?
        </h2>
        <p className="text-sm text-slate-500 mt-2">
          Select the primary issue that best matches what you see on your phone.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {ESIM_ISSUES.map((issue) => {
          const isSelected = selectedIssue === issue.id;
          return (
            <button
              key={issue.id}
              id={`issue-select-${issue.id}`}
              onClick={() => onSelectIssue(issue.id)}
              className={`p-4 sm:p-5 rounded-2xl border text-left transition-all duration-150 flex items-start justify-between group cursor-pointer ${
                isSelected
                  ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/30'
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:shadow-xs'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected ? 'bg-white shadow-xs' : 'bg-slate-50 border border-slate-100'
                  }`}
                >
                  {getIcon(issue.iconName)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      {issue.title}
                    </h3>
                    {issue.badge && (
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          issue.badge === 'Most Common'
                            ? 'bg-amber-100 text-amber-800 border border-amber-200/60'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {issue.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {issue.description}
                  </p>
                </div>
              </div>

              <ChevronRight
                className={`w-5 h-5 shrink-0 ml-2 mt-1 transition-transform group-hover:translate-x-1 ${
                  isSelected ? 'text-blue-600' : 'text-slate-300'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
