import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppStep } from '../types';

interface ProgressBarProps {
  currentStep: AppStep;
  onBack?: () => void;
  canGoBack?: boolean;
}

const STEP_DEFINITIONS: { step: AppStep; label: string; stepNumber: number }[] = [
  { step: 'brand', label: 'Device Brand', stepNumber: 1 },
  { step: 'model', label: 'Model', stepNumber: 2 },
  { step: 'provider', label: 'Country & Provider', stepNumber: 3 },
  { step: 'issue', label: 'Symptom', stepNumber: 4 },
  { step: 'questions', label: 'Questions', stepNumber: 5 },
  { step: 'result', label: 'Assessment', stepNumber: 6 },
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
    currentStep === 'plan_comparison' ||
    currentStep === 'about' ||
    currentStep === 'privacy' ||
    currentStep === 'disclaimer' ||
    currentStep === 'terms' ||
    currentStep === 'contact'
  ) {
    return null;
  }

  const currentIndex = STEP_DEFINITIONS.findIndex((s) => s.step === currentStep);
  const currentStepDef = STEP_DEFINITIONS[currentIndex] || STEP_DEFINITIONS[0];
  const percent = Math.round(((currentIndex + 1) / STEP_DEFINITIONS.length) * 100);

  return (
    <div className="w-full bg-[#F5F6F3] border-b border-[#DFE5E1] px-4 py-3 no-print">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
        {/* Back Button */}
        {canGoBack && onBack ? (
          <button
            id="wizard-back-btn"
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[#536273] hover:text-[#182635] bg-white hover:bg-[#EDF2EF] border border-[#DFE5E1] rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
        ) : (
          <div className="w-16" />
        )}

        {/* Stepper info & progress meter */}
        <div className="flex-1 max-w-md text-center">
          <div className="flex items-center justify-between text-xs font-medium text-[#536273] mb-1.5">
            <span className="font-semibold text-[#087E78]">
              Stage {currentStepDef.stepNumber} of {STEP_DEFINITIONS.length}: {currentStepDef.label}
            </span>
            <span className="text-[#788593] tabular-nums">{percent}%</span>
          </div>

          {/* Progress bar line */}
          <div className="w-full h-1.5 bg-[#DFE5E1] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#087E78] rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <div className="w-16 text-right">
          <span className="text-xs font-semibold text-[#788593] tabular-nums">
            {currentStepDef.stepNumber}/{STEP_DEFINITIONS.length}
          </span>
        </div>
      </div>
    </div>
  );
};
