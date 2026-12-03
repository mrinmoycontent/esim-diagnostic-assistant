import React, { useEffect, useMemo, useState } from 'react';
import {
  Plane,
  Wrench,
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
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

  // Preserve Travel Mode progress across all existing esim_travel_mode_* keys
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TRIP, JSON.stringify(trip));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [trip]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_READINESS, JSON.stringify(readiness));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [readiness]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_ARRIVAL, JSON.stringify(arrivalChecked));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [arrivalChecked]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_SETUP, JSON.stringify(setupReviewed));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [setupReviewed]);

  useEffect(() => {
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
    try {
      window.localStorage.setItem(STORAGE_KEY_RETURN, JSON.stringify(returnChecked));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [returnChecked]);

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
    setArrivalChecked((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const handleToggleSetupStep = (stepId: string) => {
    setSetupReviewed((prev) => ({
      ...prev,
      [stepId]: !prev[stepId],
    }));
  };

  const handleTogglePreDepartureItem = (itemId: string) => {
    setPreDepartureChecked((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

  const handleResetPreDepartureChecklist = () => {
    setPreDepartureChecked({});
  };

  const handleToggleReturnStep = (stepId: string) => {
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

  const handleApplyScenario = (scenario: TravelReadinessScenario) => {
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1.5">
            <button
              id="travel-back-home-btn"
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-slate-900 font-semibold">Travel eSIM Mode</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Plane className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight leading-tight">
                Travel Mode Guide
              </h1>
              <p id="travel-trip-summary-line" className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {homeName && destName ? (
                  <>
                    <span className="font-semibold text-slate-800">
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
        </div>

        {/* Clear Secondary Troubleshooting Entry Point */}
        {!isTroubleshootingView && (
          <button
            id="travel-open-troubleshoot-btn"
            type="button"
            onClick={() => handleOpenTroubleshootingIssue()}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-300 hover:border-blue-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Having a problem? Troubleshoot</span>
          </button>
        )}
      </div>

      {/* Visible 4-Stage Guided Progress Indicator (No horizontal scrolling on mobile!) */}
      {!isTroubleshootingView && (
        <div
          id="travel-journey-stepper"
          className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 mb-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span id="travel-progress-label" className="font-bold text-blue-700">
              Stage {currentStageMeta.stepNumber} of {JOURNEY_STAGES.length}:{' '}
              {currentStageMeta.title}
            </span>
            <span className="font-mono font-semibold text-slate-500 tabular-nums">
              {progressPercent}%
            </span>
          </div>

          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all duration-300"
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
                  className={`flex items-center gap-2 px-3 py-2 min-h-[42px] rounded-xl text-left text-xs font-semibold border transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-600 text-white border-blue-600'
                      : isCompleted
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] font-mono flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-600 border border-slate-300'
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
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-2xs"
      >
        {activeTab === 'details' && (
          <TravelDetailsForm
            trip={trip}
            onUpdateTrip={(updated) => {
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
            onUpdateReadiness={setReadiness}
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

      {/* Transparent Non-Automated Notice */}
      <div className="mt-5 px-4 py-3 rounded-xl bg-slate-100/80 border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
        <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          Travel Mode provides offline, rule-based guidance and saves checklist progress only on this device. Supported settings and roaming availability depend on your phone and provider.
        </p>
      </div>
    </div>
  );
};
