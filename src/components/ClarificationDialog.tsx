import React, { useEffect } from 'react';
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
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onBackToQuestions();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onBackToQuestions]);

  if (!isOpen) return null;

  const providerMeta = getProviderById(session.provider.providerId || 'other');
  const providerDisplayName =
    session.provider.providerId === 'other' && session.provider.customName
      ? session.provider.customName
      : providerMeta.providerName || providerMeta.name || 'eSIM';

  const contradictionType = detectSignalContradiction(session);
  const mismatchNotice =
    contradictionType === 'no_signal_symptom_with_visible_bars'
      ? 'Your answers indicate a possible mismatch: you selected "eSIM installed but no signal", while also reporting that signal bars are visible.'
      : 'Your answers indicate a possible mismatch: you reported that the issue is internet connectivity, while also reporting No Service or SOS.';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#182635]/65"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="clarification-dialog-title"
        className="bg-white w-full max-w-xl rounded-xl p-6 sm:p-7 border border-[#DFE5E1] shadow-lg relative"
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">
              Clarification Required
            </span>
            <h2
              id="clarification-dialog-title"
              className="text-lg sm:text-xl font-extrabold text-[#182635]"
            >
              Answer Mismatch Detected
            </h2>
          </div>
        </div>

        {/* Mismatch Alert Notice */}
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg mb-5">
          <p className="text-sm font-medium text-amber-950 leading-relaxed">
            {mismatchNotice}
          </p>
        </div>

        {/* Clarification Question */}
        <div className="mb-6">
          <p className="text-sm sm:text-base font-bold text-[#182635] mb-3.5">
            Do you currently see signal bars/carrier name, or does the phone show No Service/SOS?
          </p>

          <div className="space-y-3">
            <button
              id="clarify-has-signal-btn"
              type="button"
              onClick={onSelectHasSignal}
              className="w-full text-left p-4 rounded-xl border border-slate-300 hover:border-[#087E78] hover:bg-[#E8F2EF] transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-[#E8F2EF] border border-[#C9DED8] text-[#087E78] flex items-center justify-center shrink-0">
                <Wifi className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#182635]">
                    I see signal bars / carrier name
                  </h3>
                  <ArrowRight className="w-4 h-4 text-[#788593] shrink-0" />
                </div>
                <p className="text-xs text-[#536273] mt-1 leading-relaxed">
                  The phone connects to the network tower ({providerDisplayName}), but mobile internet data is not loading.
                </p>
              </div>
            </button>

            <button
              id="clarify-no-service-btn"
              type="button"
              onClick={onSelectNoService}
              className="w-full text-left p-4 rounded-xl border border-slate-300 hover:border-amber-600 hover:bg-amber-50/70 transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                <SignalZero className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-[#182635]">
                    It shows No Service / SOS
                  </h3>
                  <ArrowRight className="w-4 h-4 text-[#788593] shrink-0" />
                </div>
                <p className="text-xs text-[#536273] mt-1 leading-relaxed">
                  There are zero signal bars or the status bar displays &ldquo;No Service&rdquo; or &ldquo;SOS Only&rdquo;.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Back / Review option */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#DFE5E1]">
          <button
            id="clarify-back-btn"
            type="button"
            onClick={onBackToQuestions}
            className="text-xs font-semibold text-[#536273] hover:text-[#182635] px-2.5 py-1.5 rounded-md hover:bg-[#EDF2EF] transition-colors cursor-pointer"
          >
            &larr; Return to Questions
          </button>
          <span className="text-[11px] text-[#788593]">
            Select one option to continue diagnosis (or press Esc)
          </span>
        </div>
      </div>
    </div>
  );
};
