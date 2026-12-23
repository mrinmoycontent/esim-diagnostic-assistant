import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plane,
  Wrench,
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import {
  clearTravelModeStorage,
  getSavedTravelModeKeyCount,
} from '../../utils/privacyStorage';
import {
  TravelReadinessScenario,
  TravelReadinessState,
  TravelSectionTab,
  TravelTripDetails,
  TravelTroubleshootingId,
} from '../../types';
import { getCountryName } from '../../data/countriesData';
import {
  EMPTY_TRAVEL_TRIP_DETAILS,
  getArrivalChecklistItems,
  getDisplayModelName,
  getDurationLabel,
  getTravelProviderInfo,
} from '../../data/travelModeData';
import {
  DEFAULT_READINESS_STATE,
  evaluateReadiness,
} from '../../data/travelReadinessData';
import { TravelDetailsForm } from './TravelDetailsForm';
import { BeforeYouTravelStage } from './BeforeYouTravelStage';
import { ArrivalChecklist } from './ArrivalChecklist';
import { ReturningHomeGuide } from './ReturningHomeGuide';
import { TravelTroubleshooting } from './TravelTroubleshooting';
import { TravelReadinessIllustration } from '../illustrations/TravelReadinessIllustration';

const STORAGE_KEY_TRIP = 'esim_travel_mode_trip_v1';
const STORAGE_KEY_READINESS = 'esim_travel_mode_readiness_v1';
const STORAGE_KEY_ARRIVAL = 'esim_travel_mode_arrival_checklist_v1';
const STORAGE_KEY_SETUP = 'esim_travel_mode_setup_reviewed_v1';
const STORAGE_KEY_PHASE_A = 'esim_travel_mode_phase_a_v1';
const STORAGE_KEY_RETURN = 'esim_travel_mode_return_steps_v1';

type JourneyStageId = 'details' | 'before_travel' | 'arrival' | 'return_home';

const JOURNEY_STAGES: {
  id: JourneyStageId;
  stepNumber: number;
  title: string;
  shortTitle: string;
}[] = [
  { id: 'details', stepNumber: 1, title: 'Your Trip', shortTitle: 'Your Trip' },
  {
    id: 'before_travel',
    stepNumber: 2,
    title: 'Before You Travel',
    shortTitle: 'Before Travel',
  },
  { id: 'arrival', stepNumber: 3, title: 'After Landing', shortTitle: 'After Landing' },
  { id: 'return_home', stepNumber: 4, title: 'Returning Home', shortTitle: 'Return Home' },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function isTravelTripReady(trip: TravelTripDetails): boolean {
  return Boolean(
    trip.homeCountryCode &&
      trip.destinationCountryCode &&
      trip.homeCountryCode !== trip.destinationCountryCode &&
      trip.os &&
      trip.deviceBrand &&
      trip.deviceModel &&
      trip.connectionMethod
  );
}

interface TravelModeDashboardProps {
  onBackToHome: () => void;
  onStartDiagnostics: () => void;
}

export const TravelModeDashboard: React.FC<TravelModeDashboardProps> = ({
  onBackToHome,
  onStartDiagnostics,
}) => {
  const [activeTab, setActiveTab] = useState<TravelSectionTab>('details');
  const [lastStageBeforeTroubleshoot, setLastStageBeforeTroubleshoot] =
    useState<JourneyStageId>('details');
  const [stageGateNotice, setStageGateNotice] = useState<string | null>(null);

  const [trip, setTrip] = useState<TravelTripDetails>(() => ({
    ...EMPTY_TRAVEL_TRIP_DETAILS,
    ...readStorage<Partial<TravelTripDetails>>(STORAGE_KEY_TRIP, {}),
  }));
  const [readiness, setReadiness] = useState<TravelReadinessState>(() => ({
    ...DEFAULT_READINESS_STATE,
    ...readStorage<Partial<TravelReadinessState>>(STORAGE_KEY_READINESS, {}),
  }));
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [backupBeforeScenario, setBackupBeforeScenario] = useState<{
    trip: TravelTripDetails;
    readiness: TravelReadinessState;
  } | null>(null);
  const [arrivalChecked, setArrivalChecked] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEY_ARRIVAL, {})
  );
  const [setupReviewed, setSetupReviewed] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEY_SETUP, {})
  );
  const [preDepartureChecked, setPreDepartureChecked] = useState<
    Record<string, boolean>
  >(() => readStorage<Record<string, boolean>>(STORAGE_KEY_PHASE_A, {}));
  const [returnChecked, setReturnChecked] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEY_RETURN, {})
  );
  const [selectedTroubleshootId, setSelectedTroubleshootId] =
    useState<TravelTroubleshootingId>('no_network_after_arrival');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearFeedback, setClearFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Prevent persistence effects from recreating deleted keys on mount or after Clear Travel Mode Data
  const canPersistRef = useRef<boolean>(getSavedTravelModeKeyCount() > 0);
  const hasMountedRef = useRef<boolean>(false);

  // Preserve Travel Mode progress across all existing esim_travel_mode_* keys once user edits
  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (!canPersistRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_TRIP, JSON.stringify(trip));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [trip]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (!canPersistRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_READINESS, JSON.stringify(readiness));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [readiness]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (!canPersistRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_ARRIVAL, JSON.stringify(arrivalChecked));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [arrivalChecked]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (!canPersistRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_SETUP, JSON.stringify(setupReviewed));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [setupReviewed]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (!canPersistRef.current) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY_PHASE_A,
        JSON.stringify(preDepartureChecked)
      );
    } catch {
      // Ignore storage quota errors safely
    }
  }, [preDepartureChecked]);

  useEffect(() => {
    if (!hasMountedRef.current) return;
    if (!canPersistRef.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY_RETURN, JSON.stringify(returnChecked));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [returnChecked]);

  useEffect(() => {
    hasMountedRef.current = true;
  }, []);

  const checklistItems = useMemo(
    () => getArrivalChecklistItems(trip.os, trip.deviceBrand, trip),
    [trip]
  );
  const arrivalDoneCount = checklistItems.filter((i) => arrivalChecked[i.id]).length;

  const homeName = getCountryName(trip.homeCountryCode) || '';
  const destName = getCountryName(trip.destinationCountryCode) || '';
  const modelName = getDisplayModelName(trip);
  const durationLabel = getDurationLabel(trip.duration, trip.customDurationDays);
  const providerInfo = getTravelProviderInfo(trip);
  const tripReady = isTravelTripReady(trip);

  const readinessEval = useMemo(
    () => evaluateReadiness(trip, readiness),
    [trip, readiness]
  );

  // Normalize legacy 'readiness' / 'setup' tab states onto Stage 2 ('before_travel')
  const normalizedStage: JourneyStageId =
    activeTab === 'before_travel' || activeTab === 'readiness' || activeTab === 'setup'
      ? 'before_travel'
      : activeTab === 'arrival'
      ? 'arrival'
      : activeTab === 'return_home'
      ? 'return_home'
      : activeTab === 'troubleshooting'
      ? lastStageBeforeTroubleshoot
      : 'details';

  const currentStageMeta =
    JOURNEY_STAGES.find((s) => s.id === normalizedStage) || JOURNEY_STAGES[0];
  const progressPercent = Math.round(
    (currentStageMeta.stepNumber / JOURNEY_STAGES.length) * 100
  );

  const handleToggleArrivalItem = (itemId: string) => {
    canPersistRef.current = true;
    setClearFeedback(null);
    setArrivalChecked((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const handleToggleSetupStep = (stepId: string) => {
    canPersistRef.current = true;
    setClearFeedback(null);
    setSetupReviewed((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  const handleTogglePreDepartureItem = (itemId: string) => {
    canPersistRef.current = true;
    setClearFeedback(null);
    setPreDepartureChecked((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const handleResetPreDepartureChecklist = () => {
    setPreDepartureChecked({});
  };

  const handleToggleReturnStep = (stepId: string) => {
    canPersistRef.current = true;
    setClearFeedback(null);
    setReturnChecked((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  const handleResetTrip = () => {
    setTrip(EMPTY_TRAVEL_TRIP_DETAILS);
    setSetupReviewed({});
    setActiveScenarioId(null);
    setBackupBeforeScenario(null);
    setStageGateNotice(null);
  };

  const handleConfirmClearAllTravelData = () => {
    const result = clearTravelModeStorage();
    setConfirmClearOpen(false);
    if (result.success) {
      canPersistRef.current = false;
      setTrip(EMPTY_TRAVEL_TRIP_DETAILS);
      setReadiness(DEFAULT_READINESS_STATE);
      setArrivalChecked({});
      setSetupReviewed({});
      setPreDepartureChecked({});
      setReturnChecked({});
      setActiveScenarioId(null);
      setBackupBeforeScenario(null);
      setStageGateNotice(null);
      setActiveTab('details');
      setClearFeedback({
        type: 'success',
        message:
          result.removedKeys.length > 0
            ? `Cleared ${result.removedKeys.length} saved Travel Mode storage ${
                result.removedKeys.length === 1 ? 'item' : 'items'
              } and reset Travel Mode. Other browser storage was preserved.`
            : 'Saved Travel Mode data was already empty; visible Travel Mode state has been reset.',
      });
    } else {
      setClearFeedback({
        type: 'error',
        message:
          result.error || 'Could not clear saved Travel Mode items in this browser.',
      });
    }
  };

  const handleApplyScenario = (scenario: TravelReadinessScenario) => {
    canPersistRef.current = true;
    setClearFeedback(null);
    if (!backupBeforeScenario) {
      setBackupBeforeScenario({ trip, readiness });
    }
    setTrip((prev) => ({
      ...prev,
      ...scenario.tripPatch,
    }));
    setReadiness({
      ...DEFAULT_READINESS_STATE,
      ...scenario.readinessPatch,
    });
    setActiveScenarioId(scenario.id);
  };

  const handleRestoreBeforeScenario = () => {
    if (backupBeforeScenario) {
      setTrip(backupBeforeScenario.trip);
      setReadiness(backupBeforeScenario.readiness);
    }
    setActiveScenarioId(null);
    setBackupBeforeScenario(null);
  };

  const handleOpenTroubleshootingIssue = (issueId?: TravelTroubleshootingId) => {
    setLastStageBeforeTroubleshoot(normalizedStage);
    if (issueId) {
      setSelectedTroubleshootId(issueId);
    }
    setStageGateNotice(null);
    setActiveTab('troubleshooting');
  };

  const handleSelectStage = (stageId: JourneyStageId) => {
    if (stageId !== 'details' && !tripReady) {
      setStageGateNotice(
        'Please complete Step 1 (home country, destination, phone, and connection method) before moving to the next stage.'
      );
      setActiveTab('details');
      return;
    }
    setStageGateNotice(null);
    setActiveTab(stageId);
  };

  const isTroubleshootingView = activeTab === 'troubleshooting';

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      {/* Compact Context Header */}
      <div className="bg-white border border-[#DFE5E1] rounded-xl p-4 sm:p-6 mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DFE5E1]">
          <div className="flex items-center gap-2 text-xs font-medium text-[#788593]">
            <button
              id="travel-back-home-btn"
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1 text-[#536273] hover:text-[#182635] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-[#182635] font-semibold">Travel eSIM Mode</span>
          </div>

          {/* Clear Secondary Troubleshooting Entry Point */}
          {!isTroubleshootingView && (
            <button
              id="travel-open-troubleshoot-btn"
              type="button"
              onClick={() => handleOpenTroubleshootingIssue()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] bg-white hover:bg-[#E8F2EF] text-[#536273] hover:text-[#087E78] border border-slate-300 hover:border-[#087E78] rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Having a problem? Troubleshoot</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center pt-4">
          <div className="md:col-span-8 flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#087E78] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Plane className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#182635] tracking-tight leading-tight">
                Travel Mode Guide
              </h1>
              <p id="travel-trip-summary-line" className="text-xs sm:text-sm text-[#536273] mt-1 leading-relaxed">
                {homeName && destName ? (
                  <>
                    <span className="font-semibold text-[#182635]">
                      {homeName} &rarr; {destName}
                    </span>
                    {trip.os && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span>
                          {modelName} ({trip.os === 'ios' ? 'iOS' : 'Android'})
                        </span>
                      </>
                    )}
                    {trip.connectionMethod && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span>
                          {trip.connectionMethod === 'carrier_roaming'
                            ? 'Home-Carrier Roaming'
                            : 'Separate Travel eSIM'}
                        </span>
                      </>
                    )}
                    {trip.duration && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span>{durationLabel}</span>
                      </>
                    )}
                    {providerInfo.isNamed && (
                      <>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                        <span>{providerInfo.displayName}</span>
                      </>
                    )}
                  </>
                ) : (
                  <span>
                    Select your route, phone, and connection method below to build your trip guide.
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="md:col-span-4">
            <div className="bg-[#F5F6F3] rounded-xl border border-[#DFE5E1] p-2.5 sm:p-3 max-w-[260px] md:max-w-none mx-auto">
              <TravelReadinessIllustration className="max-h-[145px] sm:max-h-[155px]" />
            </div>
          </div>
        </div>
      </div>

      {/* Visible 4-Stage Guided Progress Indicator (No horizontal scrolling on mobile!) */}
      {!isTroubleshootingView && (
        <div
          id="travel-journey-stepper"
          className="bg-white border border-[#DFE5E1] rounded-xl p-3.5 sm:p-4 mb-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span id="travel-progress-label" className="font-bold text-[#087E78]">
              Stage {currentStageMeta.stepNumber} of {JOURNEY_STAGES.length}:{' '}
              {currentStageMeta.title}
            </span>
            <span className="font-mono font-semibold text-[#788593] tabular-nums">
              {progressPercent}%
            </span>
          </div>

          <div className="w-full h-1.5 bg-[#EDF2EF] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#087E78] rounded-full transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <nav
            aria-label="Travel journey stages"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {JOURNEY_STAGES.map((stage) => {
              const isCurrent = normalizedStage === stage.id;
              const isCompleted =
                stage.stepNumber < currentStageMeta.stepNumber && tripReady;
              return (
                <button
                  key={stage.id}
                  id={`travel-stage-tab-${stage.id}`}
                  type="button"
                  onClick={() => handleSelectStage(stage.id)}
                  className={`flex items-center gap-2 px-3 py-2 min-h-[42px] rounded-lg text-left text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-[#087E78] text-white border-[#087E78]'
                      : isCompleted
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
                      : 'bg-[#F5F6F3] text-[#536273] border-[#DFE5E1] hover:bg-[#EDF2EF]'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] font-mono flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-[#536273] border border-slate-300'
                      }`}
                    >
                      {stage.stepNumber}
                    </span>
                  )}
                  <span className="truncate">{stage.shortTitle}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {stageGateNotice && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{stageGateNotice}</span>
        </div>
      )}

      {/* Main Stage Card */}
      <section
        aria-label="Travel eSIM Mode workspace"
        className="bg-white border border-[#DFE5E1] rounded-xl p-5 sm:p-8"
      >
        {activeTab === 'details' && (
          <TravelDetailsForm
            trip={trip}
            onUpdateTrip={(updated) => {
              canPersistRef.current = true;
              setClearFeedback(null);
              setTrip(updated);
              setStageGateNotice(null);
            }}
            onContinueToGuide={() => {
              setStageGateNotice(null);
              setActiveTab('before_travel');
            }}
            onResetTrip={handleResetTrip}
          />
        )}

        {(activeTab === 'before_travel' ||
          activeTab === 'readiness' ||
          activeTab === 'setup') && (
          <BeforeYouTravelStage
            trip={trip}
            readiness={readiness}
            readinessEval={readinessEval}
            onUpdateReadiness={(updatedReadiness) => {
              canPersistRef.current = true;
              setClearFeedback(null);
              setReadiness(updatedReadiness);
            }}
            onResetReadiness={() => {
              setReadiness(DEFAULT_READINESS_STATE);
              setActiveScenarioId(null);
            }}
            onApplyScenario={handleApplyScenario}
            activeScenarioId={activeScenarioId}
            onRestoreBeforeScenario={handleRestoreBeforeScenario}
            reviewedSteps={setupReviewed}
            onToggleReviewed={handleToggleSetupStep}
            preDepartureChecked={preDepartureChecked}
            onTogglePreDepartureItem={handleTogglePreDepartureItem}
            onResetPreDepartureChecklist={handleResetPreDepartureChecklist}
            arrivalDoneCount={arrivalDoneCount}
            arrivalTotalCount={checklistItems.length}
            onBackToTrip={() => setActiveTab('details')}
            onContinueToArrival={() => setActiveTab('arrival')}
            onOpenTroubleshooting={(issueId) => handleOpenTroubleshootingIssue(issueId)}
          />
        )}

        {activeTab === 'arrival' && (
          <ArrivalChecklist
            trip={trip}
            checkedItems={arrivalChecked}
            onToggleItem={handleToggleArrivalItem}
            onResetChecklist={() => setArrivalChecked({})}
            onOpenTroubleshootingIssue={handleOpenTroubleshootingIssue}
            onGoToReturnHome={() => setActiveTab('return_home')}
            onBack={() => setActiveTab('before_travel')}
            onEditDetails={() => setActiveTab('details')}
          />
        )}

        {activeTab === 'return_home' && (
          <ReturningHomeGuide
            trip={trip}
            completedSteps={returnChecked}
            onToggleStep={handleToggleReturnStep}
            onResetSteps={() => setReturnChecked({})}
            onBack={() => setActiveTab('arrival')}
            onEditDetails={() => setActiveTab('details')}
            onOpenTroubleshooting={() => handleOpenTroubleshootingIssue()}
          />
        )}

        {activeTab === 'troubleshooting' && (
          <TravelTroubleshooting
            trip={trip}
            selectedIssueId={selectedTroubleshootId}
            onSelectIssue={setSelectedTroubleshootId}
            onLaunchFullDiagnostics={onStartDiagnostics}
            onBackToJourney={() => setActiveTab(lastStageBeforeTroubleshoot)}
            backLabel={`Back to ${
              JOURNEY_STAGES.find((s) => s.id === lastStageBeforeTroubleshoot)?.title ||
              'Travel Guide'
            }`}
          />
        )}
      </section>

      {/* Transparent Destination-Eligibility & Local Storage Control Footer */}
      <div className="mt-5 p-4 rounded-xl bg-[#EDF2EF] border border-[#DFE5E1] text-xs text-[#536273] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-[#087E78] mt-0.5 shrink-0" />
            <div className="space-y-1 leading-relaxed">
              <p>
                Destination choices reflect country guidance covered in this app, not a guarantee that every carrier or travel eSIM plan supports that destination. Always confirm coverage and roaming rates with your specific provider.
              </p>
              <p>
                Travel Mode saves your trip details and checklist progress in local browser storage (<code className="font-mono text-[11px]">esim_travel_mode_*</code>) on this device until you clear it.
              </p>
            </div>
          </div>

          {!confirmClearOpen && (
            <button
              id="travel-request-clear-data-btn"
              type="button"
              onClick={() => {
                setClearFeedback(null);
                setConfirmClearOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[36px] bg-white hover:bg-rose-50 text-rose-800 border border-rose-300 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 self-start"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Saved Travel Data</span>
            </button>
          )}
        </div>

        {confirmClearOpen && (
          <div
            id="travel-confirm-clear-panel"
            role="alertdialog"
            aria-labelledby="travel-confirm-clear-title"
            className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2"
          >
            <div
              id="travel-confirm-clear-title"
              className="text-xs font-bold text-amber-950 flex items-center gap-1.5"
            >
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Delete saved Travel Mode trip details and checklist progress?
              </span>
            </div>
            <p className="text-xs text-amber-900">
              Only the six <code className="font-mono">esim_travel_mode_*</code> keys will be deleted. Unrelated browser storage and sessionStorage will remain unchanged.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                id="travel-confirm-clear-btn"
                type="button"
                onClick={handleConfirmClearAllTravelData}
                className="px-3.5 py-1.5 bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                Yes, Delete Travel Mode Data
              </button>
              <button
                id="travel-cancel-clear-btn"
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-3.5 py-1.5 bg-white hover:bg-[#EDF2EF] text-[#536273] border border-slate-300 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {clearFeedback && (
          <div
            id="travel-clear-feedback"
            role="status"
            className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
              clearFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{clearFeedback.message}</span>
          </div>
        )}
      </div>
    </div>
  );
};
