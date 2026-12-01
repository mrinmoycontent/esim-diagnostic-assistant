import React, { useMemo } from 'react';
import {
  CheckSquare,
  Square,
  AlertTriangle,
  RotateCcw,
  CheckCheck,
} from 'lucide-react';
import { TravelTripDetails } from '../../types';
import {
  generateReturningHomeGuide,
  getDisplayModelName,
} from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';

interface ReturningHomeGuideProps {
  trip: TravelTripDetails;
  completedSteps: Record<string, boolean>;
  onToggleStep: (stepId: string) => void;
  onResetSteps: () => void;
}

export const ReturningHomeGuide: React.FC<ReturningHomeGuideProps> = ({
  trip,
  completedSteps,
  onToggleStep,
  onResetSteps,
}) => {
  const steps = useMemo(() => generateReturningHomeGuide(trip), [trip]);
  const homeName = getCountryName(trip.homeCountryCode) || 'your home country';
  const modelName = getDisplayModelName(trip);
  const osLabel = trip.os === 'ios' ? 'iOS' : 'Android';
  const completedCount = steps.filter((s) => completedSteps[s.id]).length;
  const allDone = completedCount === steps.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
            Returning Home Guide
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Follow these steps when returning to{' '}
            <span className="font-semibold text-slate-800">{homeName}</span> on your{' '}
            {modelName} ({osLabel}) to restore your primary SIM cleanly.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetSteps}
          disabled={completedCount === 0}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Progress</span>
        </button>
      </div>

      {/* Completion status line */}
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm">
        <div className="flex items-center gap-2 text-slate-700">
          {allDone ? (
            <>
              <CheckCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold text-emerald-800">
                All return-home steps completed for {homeName}.
              </span>
            </>
          ) : (
            <span>
              Check off each step once you land back in {homeName}.
            </span>
          )}
        </div>
        <span className="font-mono font-semibold text-slate-700 tabular-nums shrink-0">
          {completedCount}/{steps.length}
        </span>
      </div>

      {/* Steps List */}
      <ol className="border border-slate-200 rounded-2xl bg-white divide-y divide-slate-200 overflow-hidden">
        {steps.map((step) => {
          const isDone = Boolean(completedSteps[step.id]);
          return (
            <li
              key={step.id}
              className={`p-5 sm:p-6 transition-colors ${
                isDone ? 'bg-slate-50/75' : 'bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-xs font-mono font-semibold text-blue-700 tabular-nums block">
                    Step 0{step.stepNumber}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                    {step.description}
                  </p>
                </div>

                <button
                  id={`return-step-${step.id}`}
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  aria-pressed={isDone}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                    isDone
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {isDone ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                  <span className="hidden sm:inline">
                    {isDone ? 'Done' : 'Mark done'}
                  </span>
                </button>
              </div>

              {step.devicePath && (
                <div className="mt-4 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700">
                  <span className="font-semibold text-slate-500 mr-2">
                    {osLabel} Path:
                  </span>
                  <code className="font-mono text-slate-900 break-words">
                    {step.devicePath}
                  </code>
                </div>
              )}

              <ul className="mt-4 space-y-2 text-sm text-slate-700 list-disc pl-5 marker:text-slate-400">
                {step.bulletPoints.map((point, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {point}
                  </li>
                ))}
              </ul>

              {step.caution && (
                <div className="mt-4 flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-amber-50/80 border border-amber-200/80 text-xs sm:text-sm text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                  <p className="leading-relaxed">{step.caution}</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};
