import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  BookOpen,
  CheckCircle2,
  Circle,
  RotateCcw,
  Wrench,
  Edit3,
  Wifi,
} from 'lucide-react';
import {
  TravelReadinessScenario,
  TravelReadinessState,
  TravelTripDetails,
  TravelTroubleshootingId,
} from '../../types';
import { getCountryName } from '../../data/countriesData';
import {
  DO_NOT_DELETE_ESIM_WARNING,
  getDisplayModelName,
  getPreDepartureChecklistItems,
} from '../../data/travelModeData';
import { ReadinessEvaluationResult } from '../../data/travelReadinessData';
import { TravelWarningBanner } from './TravelWarningBanner';
import { TravelReadinessCheck } from './TravelReadinessCheck';
import { TravelSetupGuide } from './TravelSetupGuide';

interface BeforeYouTravelStageProps {
  trip: TravelTripDetails;
  readiness: TravelReadinessState;
  readinessEval: ReadinessEvaluationResult;
  onUpdateReadiness: (updated: TravelReadinessState) => void;
  onResetReadiness: () => void;
  onApplyScenario: (scenario: TravelReadinessScenario) => void;
  activeScenarioId: string | null;
  onRestoreBeforeScenario: () => void;
  reviewedSteps: Record<string, boolean>;
  onToggleReviewed: (stepId: string) => void;
  preDepartureChecked: Record<string, boolean>;
  onTogglePreDepartureItem: (itemId: string) => void;
  onResetPreDepartureChecklist: () => void;
  arrivalDoneCount: number;
  arrivalTotalCount: number;
  onBackToTrip: () => void;
  onContinueToArrival: () => void;
  onOpenTroubleshooting: (issueId?: TravelTroubleshootingId) => void;
}

export const BeforeYouTravelStage: React.FC<BeforeYouTravelStageProps> = ({
  trip,
  readiness,
  readinessEval,
  onUpdateReadiness,
  onResetReadiness,
  onApplyScenario,
  activeScenarioId,
  onRestoreBeforeScenario,
  reviewedSteps,
  onToggleReviewed,
  preDepartureChecked,
  onTogglePreDepartureItem,
  onResetPreDepartureChecklist,
  arrivalDoneCount,
  arrivalTotalCount,
  onBackToTrip,
  onContinueToArrival,
  onOpenTroubleshooting,
}) => {
  const [readinessExpanded, setReadinessExpanded] = useState(false);
  const [fullGuideExpanded, setFullGuideExpanded] = useState(false);

  const homeName = getCountryName(trip.homeCountryCode) || 'your home country';
  const destName = getCountryName(trip.destinationCountryCode) || 'your destination';
  const modelName = getDisplayModelName(trip);
  const osLabel = trip.os === 'ios' ? 'iOS' : trip.os === 'android' ? 'Android' : 'Phone';
  const isCarrierRoaming = trip.connectionMethod === 'carrier_roaming';

  const preDepartureItems = useMemo(
    () => getPreDepartureChecklistItems(trip),
    [trip]
  );
  const phaseADoneCount = preDepartureItems.filter((i) => preDepartureChecked[i.id]).length;
  const phaseATotal = preDepartureItems.length;

  return (
    <div className="space-y-6">
      {/* Stage Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DFE5E1] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-900 text-white mb-2">
            <Wifi className="w-3.5 h-3.5" />
            <span>Step 2 of 4 · Phase A: Before Leaving (Use Wi-Fi)</span>
          </span>
          <h2 className="text-xl sm:text-2xl font-bold text-[#182635] tracking-tight">
            Before You Travel ({homeName} &rarr; {destName})
          </h2>
          <p className="text-sm text-[#536273] mt-1">
            Confirm phone readiness and complete key pre-departure steps for your{' '}
            <span className="font-semibold text-[#182635]">
              {modelName} ({osLabel})
            </span>{' '}
            while still connected to reliable Wi-Fi.
          </p>
        </div>

        <button
          id="travel-before-edit-trip-btn"
          type="button"
          onClick={onBackToTrip}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-[#536273] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Edit Trip Details</span>
        </button>
      </div>

      {/* Key Context Safety Reminder */}
      {isCarrierRoaming ? (
        <TravelWarningBanner
          severity="info"
          title="Using Existing Home-Carrier Roaming"
          message={`Your trip uses your existing ${homeName} carrier’s international roaming plan. Confirm destination coverage in ${destName}, opt in to any required daily pass before departure, and avoid turning off roaming protections blindly until you check carrier rates.`}
        />
      ) : (
        <TravelWarningBanner
          severity="critical"
          title={DO_NOT_DELETE_ESIM_WARNING.title}
          message={DO_NOT_DELETE_ESIM_WARNING.message}
        />
      )}

      {/* Pre-Departure Essentials Checklist (Phase A) */}
      <div className="rounded-2xl border border-[#DFE5E1] bg-[#F5F6F3] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#182635]">
              Pre-Departure Essentials Checklist
            </h3>
            <p className="text-xs text-[#536273]">
              Complete these items before heading to the airport ({phaseADoneCount}/{phaseATotal} checked).
            </p>
          </div>

          <button
            type="button"
            onClick={onResetPreDepartureChecklist}
            disabled={phaseADoneCount === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#536273] hover:text-[#182635] bg-white border border-[#DFE5E1] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-[#DFE5E1] bg-white overflow-hidden">
          {preDepartureItems.map((item) => {
            const done = Boolean(preDepartureChecked[item.id]);
            const devicePath = trip.os === 'ios' ? item.iosPath : item.androidPath;
            return (
              <button
                key={item.id}
                id={`phase-a-item-${item.id}`}
                type="button"
                onClick={() => onTogglePreDepartureItem(item.id)}
                aria-pressed={done}
                className={`w-full p-4 flex items-start gap-3 text-left transition-colors cursor-pointer ${
                  done ? 'bg-[#F5F6F3]' : 'bg-white hover:bg-[#F5F6F3]'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-300 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 space-y-1">
                  <div
                    className={`text-sm font-bold ${
                      done ? 'text-[#788593] line-through' : 'text-[#182635]'
                    }`}
                  >
                    {item.stepNumber}. {item.title}
                  </div>
                  <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
                    {item.description}
                  </p>
                  {devicePath && (
                    <p className="text-xs text-[#788593] font-mono break-words pt-0.5">
                      {devicePath}
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Section A: Compatibility & Readiness Check */}
      <div className="rounded-2xl border border-[#DFE5E1] bg-white overflow-hidden">
        <button
          id="travel-expand-readiness-btn"
          type="button"
          aria-expanded={readinessExpanded}
          onClick={() => setReadinessExpanded((prev) => !prev)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F6F3] transition-colors cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#E8F2EF] text-[#087E78] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-[#182635]">
                  Device Compatibility &amp; Readiness Check
                </h3>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    readinessEval.overallStatus === 'incompatible'
                      ? 'bg-red-100 text-red-800'
                      : readinessEval.verifiedCount === 4
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-[#EDF2EF] text-[#536273]'
                  }`}
                >
                  {readinessEval.overallStatus === 'incompatible'
                    ? 'Attention Needed'
                    : `${readinessEval.verifiedCount}/4 Verified`}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#536273] mt-0.5">
                Verify regional phone compatibility, EID support, carrier unlock status, and interactive readiness scenarios.
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-[#788593] shrink-0 transition-transform ${
              readinessExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {readinessExpanded && (
          <div className="p-4 sm:p-6 border-t border-[#DFE5E1] bg-[#F5F6F3]/40">
            <TravelReadinessCheck
              trip={trip}
              readiness={readiness}
              onUpdateReadiness={onUpdateReadiness}
              onResetReadiness={onResetReadiness}
              onApplyScenario={onApplyScenario}
              activeScenarioId={activeScenarioId}
              onRestoreBeforeScenario={onRestoreBeforeScenario}
              onEditTripDetails={onBackToTrip}
              onContinueToSetupGuide={() => {
                setReadinessExpanded(false);
                setFullGuideExpanded(true);
              }}
              onOpenTroubleshooting={onOpenTroubleshooting}
            />
          </div>
        )}
      </div>

      {/* Expandable Section B: Full 8-Step Installation & Setup Guide */}
      <div className="rounded-2xl border border-[#DFE5E1] bg-white overflow-hidden">
        <button
          id="travel-expand-setup-guide-btn"
          type="button"
          aria-expanded={fullGuideExpanded}
          onClick={() => setFullGuideExpanded((prev) => !prev)}
          className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F6F3] transition-colors cursor-pointer"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#E8F2EF] border border-[#C9DED8] text-[#087E78] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-bold text-[#182635]">
                  Full 8-Step Installation &amp; Setup Guide
                </h3>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[#EDF2EF] text-[#536273]">
                  8 Detailed Steps
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#536273] mt-0.5">
                Expand for exact device menu paths, QR installation steps, cost-protection toggles, and step tracking.
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-5 h-5 text-[#788593] shrink-0 transition-transform ${
              fullGuideExpanded ? 'rotate-180' : ''
            }`}
          />
        </button>

        {fullGuideExpanded && (
          <div className="p-4 sm:p-6 border-t border-[#DFE5E1] bg-[#F5F6F3]/40">
            <TravelSetupGuide
              trip={trip}
              reviewedSteps={reviewedSteps}
              onToggleReviewed={onToggleReviewed}
              preDepartureChecked={preDepartureChecked}
              onTogglePreDepartureItem={onTogglePreDepartureItem}
              onResetPreDepartureChecklist={onResetPreDepartureChecklist}
              arrivalDoneCount={arrivalDoneCount}
              arrivalTotalCount={arrivalTotalCount}
              onGoToArrivalChecklist={onContinueToArrival}
              onGoToTroubleshooting={() => onOpenTroubleshooting()}
              onEditDetails={onBackToTrip}
              onOpenReadinessCheck={() => setReadinessExpanded(true)}
            />
          </div>
        )}
      </div>

      {/* Stage 2 Footer Navigation */}
      <div className="pt-4 border-t border-[#DFE5E1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="travel-stage-back-btn"
            type="button"
            onClick={onBackToTrip}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#536273] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back: Your Trip</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTroubleshooting()}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-[#536273] hover:text-[#087E78] hover:bg-[#E8F2EF] border border-[#DFE5E1] rounded-xl transition-colors cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Having a problem? Troubleshoot</span>
          </button>
        </div>

        <button
          id="travel-stage-next-btn"
          type="button"
          onClick={onContinueToArrival}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] text-sm font-bold text-white bg-[#087E78] hover:bg-[#06665F] rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Next: After Landing</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
