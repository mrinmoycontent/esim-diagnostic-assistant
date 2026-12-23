import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  Copy,
  Check,
  ArrowRight,
  Wifi,
  PlaneLanding,
  CheckCircle2,
  Circle,
  RotateCcw,
} from 'lucide-react';
import { TravelGuideStep, TravelTripDetails } from '../../types';
import {
  ANDROID_MENU_VARIABILITY_NOTE,
  DO_NOT_DELETE_ESIM_WARNING,
  PHASE_B_NO_WIFI_NOTE,
  PHASE_B_WIFI_EXCEPTION_NOTE,
  generatePersonalizedSetupGuide,
  getDisplayModelName,
  getDurationLabel,
  getPreDepartureChecklistItems,
  getTravelProviderInfo,
} from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';
import { TravelWarningBanner } from './TravelWarningBanner';

interface TravelSetupGuideProps {
  trip: TravelTripDetails;
  reviewedSteps: Record<string, boolean>;
  onToggleReviewed: (stepId: string) => void;
  preDepartureChecked?: Record<string, boolean>;
  onTogglePreDepartureItem?: (itemId: string) => void;
  onResetPreDepartureChecklist?: () => void;
  arrivalDoneCount?: number;
  arrivalTotalCount?: number;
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
  preDepartureChecked: externalPreDepartureChecked,
  onTogglePreDepartureItem,
  onResetPreDepartureChecklist,
  arrivalDoneCount = 0,
  arrivalTotalCount = 6,
  onGoToArrivalChecklist,
  onGoToTroubleshooting,
  onEditDetails,
  onOpenReadinessCheck,
}) => {
  const [activePhase, setActivePhase] = useState<PhaseFilter>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [osPathMode, setOsPathMode] = useState<'active' | 'both'>('active');
  const [localPhaseAChecked, setLocalPhaseAChecked] = useState<Record<string, boolean>>({});

  const phaseAChecked = externalPreDepartureChecked ?? localPhaseAChecked;
  const handleTogglePhaseA = (itemId: string) => {
    if (onTogglePreDepartureItem) {
      onTogglePreDepartureItem(itemId);
    } else {
      setLocalPhaseAChecked((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
    }
  };
  const handleResetPhaseA = () => {
    if (onResetPreDepartureChecklist) {
      onResetPreDepartureChecklist();
    } else {
      setLocalPhaseAChecked({});
    }
  };

  const preDepartureItems = useMemo(
    () => getPreDepartureChecklistItems(trip),
    [trip]
  );
  const phaseADoneCount = preDepartureItems.filter((i) => phaseAChecked[i.id]).length;
  const phaseAPercent =
    preDepartureItems.length > 0
      ? Math.round((phaseADoneCount / preDepartureItems.length) * 100)
      : 0;
  const arrivalPercent =
    arrivalTotalCount > 0
      ? Math.round((arrivalDoneCount / arrivalTotalCount) * 100)
      : 0;

  const isCarrierRoaming = trip.connectionMethod === 'carrier_roaming';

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DFE5E1] pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#182635] tracking-tight">
            Personalized Travel Setup Guide
          </h2>
          <p className="text-sm text-[#536273] mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-[#182635]">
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
            <span className="tabular-nums font-medium text-[#087E78]">
              {reviewedCount}/{steps.length} steps reviewed
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenReadinessCheck && (
            <button
              type="button"
              onClick={onOpenReadinessCheck}
              className="px-3.5 py-2 text-xs font-semibold text-[#087E78] bg-[#E8F2EF] border border-[#C9DED8] hover:bg-[#C9DED8]/60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Readiness Check
            </button>
          )}
          <button
            type="button"
            onClick={onEditDetails}
            className="px-3.5 py-2 text-xs font-semibold text-[#536273] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Edit Trip Details
          </button>
        </div>
      </div>

      {/* Important Scope & Carrier Variability Note (BLUE) */}
      <TravelWarningBanner
        severity="info"
        title={
          isCarrierRoaming
            ? 'Existing Home-Carrier Roaming Guidance (Manual Only)'
            : 'Manual guidance only'
        }
        message={
          isCarrierRoaming
            ? `Your trip is set to Existing Carrier Roaming (${homeName}). Instructions below stay on your existing Home SIM—do not switch to a separate travel eSIM or turn off Home SIM roaming unless your carrier plan requires it. Verify charges, roaming eligibility, and coverage in ${destName} with your carrier.`
            : 'This assistant does not install, activate, or modify eSIM settings automatically. Exact menu labels, supported roaming networks, and activation timing depend on your specific device variant and travel eSIM provider.'
        }
        detail={trip.os === 'android' ? ANDROID_MENU_VARIABILITY_NOTE : undefined}
      />

      {/* =================================================================== */}
      {/* TWO-PHASE TRAVEL GUIDE OVERVIEW & PRE-DEPARTURE CHECKLIST           */}
      {/* =================================================================== */}
      <div className="space-y-5">
        {/* PHASE A: BEFORE LEAVING — ON HOME WI-FI */}
        <section
          id="travel-phase-a-checklist"
          aria-labelledby="phase-a-heading"
          className="rounded-2xl border-2 border-[#C9DED8] bg-[#E8F2EF] p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#C9DED8]/80 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#087E78] text-white">
                <Wifi className="w-3.5 h-3.5" />
                <span>Phase A · Home Wi-Fi</span>
              </div>
              <h3 id="phase-a-heading" className="text-lg font-extrabold text-[#182635]">
                PHASE A: BEFORE LEAVING — ON HOME WI-FI
              </h3>
              <p className="text-xs sm:text-sm text-[#536273]">
                {isCarrierRoaming
                  ? `Complete these pre-departure checks in ${homeName} over home Wi-Fi before using your existing carrier’s roaming in ${destName}.`
                  : `Complete these pre-departure checks over stable Wi-Fi in ${homeName} before heading to the airport.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="inline-flex p-0.5 bg-white border border-[#C9DED8] rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setOsPathMode('active')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    osPathMode === 'active'
                      ? 'bg-[#087E78] text-white'
                      : 'text-[#536273] hover:text-[#182635]'
                  }`}
                >
                  {osLabel} Paths
                </button>
                <button
                  type="button"
                  onClick={() => setOsPathMode('both')}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                    osPathMode === 'both'
                      ? 'bg-[#087E78] text-white'
                      : 'text-[#536273] hover:text-[#182635]'
                  }`}
                >
                  iOS + Android
                </button>
              </div>
              <button
                type="button"
                onClick={handleResetPhaseA}
                disabled={phaseADoneCount === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#536273] hover:text-[#182635] bg-white border border-[#DFE5E1] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Phase A Completion & Progress */}
          <div className="bg-white rounded-xl border border-[#C9DED8]/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#182635]">
                Phase A Progress: {phaseADoneCount} of {preDepartureItems.length} completed
              </span>
              <span className="font-mono font-bold text-[#087E78] tabular-nums">
                {phaseAPercent}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={phaseAPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Phase A pre-departure checklist completion"
              className="w-full h-2 bg-[#EDF2EF] rounded-full overflow-hidden"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  phaseAPercent === 100 ? 'bg-emerald-600' : 'bg-[#087E78]'
                }`}
                style={{ width: `${phaseAPercent}%` }}
              />
            </div>
          </div>

          {!isCarrierRoaming && (
            <TravelWarningBanner
              severity="caution"
              title="Installing before departure ≠ immediate plan activation"
              message={`Installing the eSIM profile on home Wi-Fi does not necessarily mean the data plan becomes active immediately. Some plans start counting validity upon installation while others start only after connecting in ${destName}—always follow ${providerInfo.possessiveName} validity instructions.`}
            />
          )}

          <div className="bg-white border border-[#C9DED8]/80 rounded-xl divide-y divide-slate-200 overflow-hidden">
            {preDepartureItems.map((item) => {
              const checked = Boolean(phaseAChecked[item.id]);
              return (
                <button
                  key={item.id}
                  id={`phase-a-item-${item.id}`}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => handleTogglePhaseA(item.id)}
                  className={`w-full text-left p-3.5 sm:p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                    checked ? 'bg-emerald-50/40' : 'hover:bg-[#F5F6F3]'
                  }`}
                >
                  <span className="mt-0.5 shrink-0">
                    {checked ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#087E78] font-bold tabular-nums">
                        {String(item.stepNumber).padStart(2, '0')}.
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          checked ? 'text-[#788593] line-through' : 'text-[#182635]'
                        }`}
                      >
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
                      {item.description}
                    </p>
                    {(item.iosPath || item.androidPath) && (
                      <div className="pt-1 flex flex-col gap-1 text-[11px] text-[#536273]">
                        {(osPathMode === 'both' || trip.os === 'ios') && item.iosPath && (
                          <div>
                            <span className="font-semibold text-[#536273] mr-1.5">iOS:</span>
                            <code className="font-mono text-[#182635] bg-[#EDF2EF] px-1.5 py-0.5 rounded">
                              {item.iosPath}
                            </code>
                          </div>
                        )}
                        {(osPathMode === 'both' || trip.os === 'android') && item.androidPath && (
                          <div>
                            <span className="font-semibold text-[#536273] mr-1.5">Android:</span>
                            <code className="font-mono text-[#182635] bg-[#EDF2EF] px-1.5 py-0.5 rounded">
                              {item.androidPath}
                            </code>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {(osPathMode === 'both' || trip.os === 'android') && (
            <p className="text-[11px] text-[#536273]">
              <strong>Android Note:</strong> {ANDROID_MENU_VARIABILITY_NOTE}
            </p>
          )}
        </section>

        {/* PHASE B: UPON LANDING — NO WI-FI NEEDED CARD */}
        <section
          id="travel-phase-b-summary"
          aria-labelledby="phase-b-heading"
          className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/35 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-emerald-200/80 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-700 text-white">
                <PlaneLanding className="w-3.5 h-3.5" />
                <span>Phase B · Arrival Checklist</span>
              </div>
              <h3 id="phase-b-heading" className="text-lg font-extrabold text-[#182635]">
                PHASE B: UPON LANDING — NO WI-FI NEEDED FOR NORMAL NETWORK REGISTRATION
              </h3>
              <p className="text-xs sm:text-sm text-[#536273]">
                {isCarrierRoaming
                  ? `Upon landing in ${destName}, confirm your Home SIM line, roaming settings per your carrier’s plan, and toggle Airplane Mode (~20s) to register.`
                  : PHASE_B_NO_WIFI_NOTE}
              </p>
            </div>

            <button
              type="button"
              onClick={onGoToArrivalChecklist}
              className="self-start inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs sm:text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer shrink-0"
            >
              <span>Open Phase B Checklist ({arrivalDoneCount}/{arrivalTotalCount})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-white rounded-xl border border-emerald-200/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#182635]">
                Phase B Arrival Progress: {arrivalDoneCount} of {arrivalTotalCount} completed
              </span>
              <span className="font-mono font-bold text-emerald-700 tabular-nums">
                {arrivalPercent}%
              </span>
            </div>
            <div className="w-full h-2 bg-emerald-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${arrivalPercent}%` }}
              />
            </div>
          </div>

          {!isCarrierRoaming && (
            <div className="space-y-2.5">
              <TravelWarningBanner
                severity="info"
                title="Wi-Fi activation exception"
                message={PHASE_B_WIFI_EXCEPTION_NOTE}
              />
              <TravelWarningBanner
                severity="caution"
                title={DO_NOT_DELETE_ESIM_WARNING.title}
                message={DO_NOT_DELETE_ESIM_WARNING.message}
              />
            </div>
          )}
        </section>
      </div>

      {/* Detailed 8-Step Walkthrough Header */}
      <div className="pt-2 border-t border-[#DFE5E1]">
        <h3 className="text-base sm:text-lg font-bold text-[#182635]">
          Detailed 8-Step Setup Walkthrough
        </h3>
        <p className="text-xs sm:text-sm text-[#536273] mt-0.5">
          Filter by phase or mark individual steps as reviewed.
        </p>
      </div>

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
                  : 'bg-[#EDF2EF] text-[#536273] hover:text-[#182635] hover:bg-slate-200/70'
              }`}
            >
              {phase}
            </button>
          );
        })}
      </div>

      {/* Step List */}
      <ol className="divide-y divide-slate-200 border border-[#DFE5E1] rounded-2xl bg-white overflow-hidden">
        {filteredSteps.map((step) => {
          const isReviewed = Boolean(reviewedSteps[step.id]);
          const isCostProtection = step.phase === 'Cost Protection';

          return (
            <li
              key={step.id}
              className={`p-5 sm:p-6 transition-colors ${
                isReviewed ? 'bg-[#F5F6F3]' : 'bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#788593]">
                    <span className="font-mono font-semibold text-[#087E78] tabular-nums">
                      Step 0{step.stepNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={isCostProtection ? 'font-semibold text-amber-700' : 'font-medium text-[#788593]'}>
                      {step.phase}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#182635]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#536273] leading-relaxed max-w-2xl">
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
                      : 'bg-white text-[#536273] border-[#DFE5E1] hover:bg-[#F5F6F3] hover:text-[#182635]'
                  }`}
                >
                  {isReviewed ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Square className="w-4 h-4 text-[#788593]" />
                  )}
                  <span className="hidden sm:inline">
                    {isReviewed ? 'Reviewed' : 'Mark done'}
                  </span>
                </button>
              </div>

              {/* Device Menu Path */}
              {step.devicePath && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80">
                  <div className="text-xs text-[#536273] min-w-0">
                    <span className="font-semibold text-[#788593] mr-2">
                      {osLabel} Path:
                    </span>
                    <code className="font-mono text-[#182635] break-words">
                      {step.devicePath}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPath(step.id, step.devicePath!)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#536273] hover:text-[#182635] hover:bg-white rounded-md border border-transparent hover:border-[#DFE5E1] transition-colors cursor-pointer shrink-0"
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
              <ul className="mt-4 space-y-2 text-sm text-[#536273] list-disc pl-5 marker:text-[#788593]">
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
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#536273] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-xl transition-colors cursor-pointer"
        >
          <span>Open Travel Troubleshooting</span>
        </button>

        <button
          id="travel-go-arrival-btn"
          type="button"
          onClick={onGoToArrivalChecklist}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#087E78] hover:bg-[#06665F] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Continue to Arrival Checklist</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
