import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  Copy,
  Check,
  ArrowRight,
} from 'lucide-react';
import { TravelGuideStep, TravelTripDetails } from '../../types';
import {
  generatePersonalizedSetupGuide,
  getDisplayModelName,
  getDurationLabel,
  getTravelProviderInfo,
} from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';
import { TravelWarningBanner } from './TravelWarningBanner';

interface TravelSetupGuideProps {
  trip: TravelTripDetails;
  reviewedSteps: Record<string, boolean>;
  onToggleReviewed: (stepId: string) => void;
  onGoToArrivalChecklist: () => void;
  onGoToTroubleshooting: () => void;
  onEditDetails: () => void;
  onOpenReadinessCheck?: () => void;
}

type PhaseFilter = 'All' | TravelGuideStep['phase'];

const PHASE_FILTERS: PhaseFilter[] = [
  'All',
  'Before Departure',
  'Device Configuration',
  'Cost Protection',
  'After Landing',
];

export const TravelSetupGuide: React.FC<TravelSetupGuideProps> = ({
  trip,
  reviewedSteps,
  onToggleReviewed,
  onGoToArrivalChecklist,
  onGoToTroubleshooting,
  onEditDetails,
  onOpenReadinessCheck,
}) => {
  const [activePhase, setActivePhase] = useState<PhaseFilter>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const steps = useMemo(() => generatePersonalizedSetupGuide(trip), [trip]);
  const filteredSteps = useMemo(() => {
    if (activePhase === 'All') return steps;
    return steps.filter((s) => s.phase === activePhase);
  }, [steps, activePhase]);

  const reviewedCount = steps.filter((s) => reviewedSteps[s.id]).length;
  const homeName = getCountryName(trip.homeCountryCode) || 'Home Country';
  const destName = getCountryName(trip.destinationCountryCode) || 'Destination';
  const modelName = getDisplayModelName(trip);
  const durationLabel = getDurationLabel(trip.duration, trip.customDurationDays);
  const osLabel = trip.os === 'ios' ? 'iOS' : 'Android';
  const providerInfo = getTravelProviderInfo(trip);

  const handleCopyPath = async (stepId: string, pathText: string) => {
    try {
      await navigator.clipboard.writeText(pathText);
      setCopiedId(stepId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored safely in restricted contexts
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
            Personalized Travel Setup Guide
          </h2>
          <p className="text-sm text-slate-600 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-slate-800">
              {homeName} &rarr; {destName}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{modelName} ({osLabel})</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{durationLabel}</span>
            {providerInfo.isNamed && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{providerInfo.displayName}</span>
              </>
            )}
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="tabular-nums font-medium text-blue-700">
              {reviewedCount}/{steps.length} steps reviewed
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenReadinessCheck && (
            <button
              type="button"
              onClick={onOpenReadinessCheck}
              className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Readiness Check
            </button>
          )}
          <button
            type="button"
            onClick={onEditDetails}
            className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Edit Trip Details
          </button>
        </div>
      </div>

      {/* Important Scope & Carrier Variability Note (BLUE) */}
      <TravelWarningBanner
        severity="info"
        title="Manual guidance only"
        message="This assistant does not install, activate, or modify eSIM settings automatically. Exact menu labels, supported roaming networks, and activation timing depend on your specific device variant and travel eSIM provider."
      />

      {/* Phase Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {PHASE_FILTERS.map((phase) => {
          const isActive = activePhase === phase;
          return (
            <button
              key={phase}
              type="button"
              onClick={() => setActivePhase(phase)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
              }`}
            >
              {phase}
            </button>
          );
        })}
      </div>

      {/* Step List */}
      <ol className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
        {filteredSteps.map((step) => {
          const isReviewed = Boolean(reviewedSteps[step.id]);
          const isCostProtection = step.phase === 'Cost Protection';

          return (
            <li
              key={step.id}
              className={`p-5 sm:p-6 transition-colors ${
                isReviewed ? 'bg-slate-50/70' : 'bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-blue-700 tabular-nums">
                      Step 0{step.stepNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={isCostProtection ? 'font-semibold text-amber-700' : 'font-medium text-slate-500'}>
                      {step.phase}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                    {step.summary}
                  </p>
                </div>

                <button
                  id={`review-step-${step.id}`}
                  type="button"
                  onClick={() => onToggleReviewed(step.id)}
                  aria-pressed={isReviewed}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                    isReviewed
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {isReviewed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400" />
                  )}
                  <span className="hidden sm:inline">
                    {isReviewed ? 'Reviewed' : 'Mark done'}
                  </span>
                </button>
              </div>

              {/* Device Menu Path */}
              {step.devicePath && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-xs text-slate-700 min-w-0">
                    <span className="font-semibold text-slate-500 mr-2">
                      {osLabel} Path:
                    </span>
                    <code className="font-mono text-slate-900 break-words">
                      {step.devicePath}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPath(step.id, step.devicePath!)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white rounded-md border border-transparent hover:border-slate-200 transition-colors cursor-pointer shrink-0"
                  >
                    {copiedId === step.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy path</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Action Items */}
              <ul className="mt-4 space-y-2 text-sm text-slate-700 list-disc pl-5 marker:text-slate-400">
                {step.actionItems.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {item}
                  </li>
                ))}
              </ul>

              {/* Step Important Note */}
              {step.importantNote && (
                <div className="mt-4">
                  <TravelWarningBanner
                    severity="caution"
                    title={
                      step.phase === 'Cost Protection'
                        ? 'Roaming & SIM Warning'
                        : 'Important Caution'
                    }
                    message={step.importantNote}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {/* Bottom Next Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onGoToTroubleshooting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
        >
          <span>Open Travel Troubleshooting</span>
        </button>

        <button
          id="travel-go-arrival-btn"
          type="button"
          onClick={onGoToArrivalChecklist}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Continue to Arrival Checklist</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
