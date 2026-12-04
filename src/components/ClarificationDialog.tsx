import React from 'react';
import { AlertTriangle, Wifi, SignalZero, ArrowRight } from 'lucide-react';
import { DiagnosticSession } from '../types';
import { getProviderById } from '../data/providerData';
import { detectSignalContradiction } from '../data/diagnosticRules';

interface ClarificationDialogProps {
  isOpen: boolean;
  session: DiagnosticSession;
  onSelectHasSignal: () => void;
  onSelectNoService: () => void;
  onBackToQuestions: () => void;
}

export const ClarificationDialog: React.FC<ClarificationDialogProps> = ({
  isOpen,
  session,
  onSelectHasSignal,
  onSelectNoService,
  onBackToQuestions,
}) => {
  if (!isOpen) return null;

  const providerMeta = getProviderById(session.provider.providerId || 'other');
  const providerDisplayName =
    session.provider.providerId === 'other' && session.provider.customName
      ? session.provider.customName
      : providerMeta.providerName || providerMeta.name || 'eSIM';

  const contradictionType = detectSignalContradiction(session);
  const mismatchNotice =
    contradictionType === 'no_signal_symptom_with_visible_bars'
      ? 'Your answers indicate a possible mismatch: you selected "eSIM installed but no signal", but also reported that signal bars are visible.'
      : 'Your answers indicate a possible mismatch: you reported that the issue is internet connectivity, but also reported No Service/SOS.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl relative">
        {/* Warning Icon Badge */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">
              Clarification Needed
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Answer Mismatch Detected
            </h2>
          </div>
        </div>

        {/* Mismatch Alert Notice */}
        <div className="p-4 bg-amber-50/80 border border-amber-200/90 rounded-2xl mb-6">
          <p className="text-sm font-semibold text-amber-950 leading-relaxed">
            {mismatchNotice}
          </p>
        </div>

        {/* Clarification Question */}
        <div className="mb-6">
          <p className="text-sm sm:text-base font-bold text-slate-900 mb-4">
            Do you currently see signal bars/carrier name, or does the phone show No Service/SOS?
          </p>

          {/* Two Selectable Choices */}
          <div className="space-y-3">
            {/* Choice 1: Signal Bars Visible */}
            <button
              id="clarify-has-signal-btn"
              onClick={onSelectHasSignal}
              className="w-full text-left p-4 sm:p-5 rounded-2xl border-2 border-slate-200 hover:border-blue-500 hover:bg-blue-50/50 transition-all flex items-start gap-4 cursor-pointer group shadow-2xs hover:shadow-md"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Wifi className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-blue-900">
                    I see signal bars/carrier name
                  </h3>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  The phone connects to the network tower ({providerDisplayName}), but mobile internet/data packets are not loading.
                </p>
              </div>
            </button>

            {/* Choice 2: No Service / SOS */}
            <button
              id="clarify-no-service-btn"
              onClick={onSelectNoService}
              className="w-full text-left p-4 sm:p-5 rounded-2xl border-2 border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 transition-all flex items-start gap-4 cursor-pointer group shadow-2xs hover:shadow-md"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <SignalZero className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-amber-900">
                    It shows No Service/SOS
                  </h3>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-colors" />
                </div>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  There are zero signal bars or the status bar explicitly displays "No Service" or "SOS Only".
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Back / Review option */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <button
            id="clarify-back-btn"
            onClick={onBackToQuestions}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            ← Return to Questions
          </button>
          <span className="text-[11px] text-slate-400">
            Select one option to continue diagnosis
          </span>
        </div>
      </div>
    </div>
  );
};
