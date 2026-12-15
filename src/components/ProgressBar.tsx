import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppStep } from '../types';

interface ProgressBarProps {
  currentStep: AppStep;
  onBack?: () => void;
  canGoBack?: boolean;
}

const STEP_DEFINITIONS: { step: AppStep; label: string; stepNumber: number }[] = [
  { step: 'brand', label: 'Brand', stepNumber: 1 },
  { step: 'model', label: 'Model', stepNumber: 2 },
  { step: 'provider', label: 'Provider', stepNumber: 3 },
  { step: 'issue', label: 'Issue', stepNumber: 4 },
  { step: 'questions', label: 'Diagnostic Qs', stepNumber: 5 },
  { step: 'result', label: 'Solution', stepNumber: 6 },
];

export const ProgressBar: React.FC<ProgressBarProps> = ({
  currentStep,
  onBack,
  canGoBack = true,
}) => {
  if (
    currentStep === 'home' ||
    currentStep === 'report' ||
    currentStep === 'travel' ||
    currentStep === 'connectivity_test' ||
    currentStep === 'help_centre' ||
    currentStep === 'plan_comparison'
  ) {
    return null;
  }

  const currentIndex = STEP_DEFINITIONS.findIndex((s) => s.step === currentStep);
  const currentStepDef = STEP_DEFINITIONS[currentIndex] || STEP_DEFINITIONS[0];
  const percent = Math.round(((currentIndex + 1) / STEP_DEFINITIONS.length) * 100);

  return (
    <div className="w-full bg-white border-b border-slate-200/80 px-4 py-3 no-print">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
        {/* Back Button */}
        {canGoBack && onBack ? (
          <button
            id="wizard-back-btn"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
        ) : (
          <div className="w-12" />
        )}

        {/* Stepper info & progress meter */}
        <div className="flex-1 max-w-md text-center">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-1.5">
            <span className="font-semibold text-blue-700">
              Step {currentStepDef.stepNumber} of 6: {currentStepDef.label}
            </span>
            <span className="text-slate-400">{percent}% Complete</span>
          </div>

          {/* Progress bar line */}
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <div className="w-12 text-right">
          <span className="text-xs font-semibold text-slate-400">
            {currentStepDef.stepNumber}/6
          </span>
        </div>
      </div>
    </div>
  );
};
