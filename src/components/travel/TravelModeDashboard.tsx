import React, { useEffect, useMemo, useState } from 'react';
import {
  Plane,
  SlidersHorizontal,
  BookOpen,
  ClipboardCheck,
  Home,
  Wrench,
  ArrowLeft,
  Info,
  ShieldCheck,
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
import { TravelReadinessCheck } from './TravelReadinessCheck';
import { TravelSetupGuide } from './TravelSetupGuide';
import { ArrivalChecklist } from './ArrivalChecklist';
import { ReturningHomeGuide } from './ReturningHomeGuide';
import { TravelTroubleshooting } from './TravelTroubleshooting';

const STORAGE_KEY_TRIP = 'esim_travel_mode_trip_v1';
const STORAGE_KEY_READINESS = 'esim_travel_mode_readiness_v1';
const STORAGE_KEY_ARRIVAL = 'esim_travel_mode_arrival_checklist_v1';
const STORAGE_KEY_SETUP = 'esim_travel_mode_setup_reviewed_v1';
const STORAGE_KEY_PHASE_A = 'esim_travel_mode_phase_a_v1';
const STORAGE_KEY_RETURN = 'esim_travel_mode_return_steps_v1';

const DEFAULT_TRIP_DETAILS: TravelTripDetails = {
  homeCountryCode: 'AU',
  destinationCountryCode: 'JP',
  deviceBrand: 'apple',
  deviceModel: 'iPhone 15 Pro / 15 Pro Max',
  customModel: '',
  os: 'ios',
  duration: '1-2_weeks',
  customDurationDays: '',
  hasTravelEsim: 'yes',
  travelProviderId: 'not_decided',
  customProviderName: '',
  connectionMethod: 'travel_esim',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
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
  const [trip, setTrip] = useState<TravelTripDetails>(() => ({
    ...DEFAULT_TRIP_DETAILS,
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

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_TRIP, JSON.stringify(trip));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [trip]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_READINESS,
        JSON.stringify(readiness)
      );
    } catch {
      // Ignore storage quota errors safely
    }
  }, [readiness]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_ARRIVAL,
        JSON.stringify(arrivalChecked)
      );
    } catch {
      // Ignore storage quota errors safely
    }
  }, [arrivalChecked]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_SETUP,
        JSON.stringify(setupReviewed)
      );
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
      window.localStorage.setItem(
        STORAGE_KEY_RETURN,
        JSON.stringify(returnChecked)
      );
    } catch {
      // Ignore storage quota errors safely
    }
  }, [returnChecked]);

  const checklistItems = useMemo(
    () => getArrivalChecklistItems(trip.os, trip.deviceBrand, trip),
    [trip]
  );
  const arrivalDoneCount = checklistItems.filter((i) => arrivalChecked[i.id]).length;
  const arrivalPercent = Math.round((arrivalDoneCount / checklistItems.length) * 100);

  const homeName = getCountryName(trip.homeCountryCode) || 'Not set';
  const destName = getCountryName(trip.destinationCountryCode) || 'Not set';
  const modelName = getDisplayModelName(trip);
  const durationLabel = getDurationLabel(trip.duration, trip.customDurationDays);
  const providerInfo = getTravelProviderInfo(trip);

  const readinessEval = useMemo(
    () => evaluateReadiness(trip, readiness),
    [trip, readiness]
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
    setTrip(DEFAULT_TRIP_DETAILS);
    setSetupReviewed({});
    setActiveScenarioId(null);
    setBackupBeforeScenario(null);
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

  const handleOpenTroubleshootingIssue = (issueId: TravelTroubleshootingId) => {
    setSelectedTroubleshootId(issueId);
    setActiveTab('troubleshooting');
  };

  const navItems: {
    id: TravelSectionTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    meta?: string;
  }[] = [
    {
      id: 'details',
      label: 'Travel Details',
      shortLabel: 'Details',
      icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'readiness',
      label: 'Readiness Check',
      shortLabel: 'Readiness',
      icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
      meta:
        readinessEval.overallStatus === 'incompatible'
          ? 'Issue'
          : `${readinessEval.verifiedCount}/4`,
    },
    {
      id: 'setup',
      label: 'Setup Guide',
      shortLabel: 'Setup Guide',
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
      meta: '8 steps',
    },
    {
      id: 'arrival',
      label: 'Arrival Checklist',
      shortLabel: 'Checklist',
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
      meta: `${arrivalDoneCount}/${checklistItems.length}`,
    },
    {
      id: 'return_home',
      label: 'Returning Home',
      shortLabel: 'Return Home',
      icon: <Home className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'troubleshooting',
      label: 'Travel Troubleshooting',
      shortLabel: 'Troubleshoot',
      icon: <Wrench className="w-4 h-4 shrink-0" />,
      meta: '6 guides',
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-8">
      {/* Top Dashboard Breadcrumb / Context Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200">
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
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight leading-tight">
                Travel eSIM Mode
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-semibold text-slate-800">
                  {homeName} &rarr; {destName}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{modelName} ({trip.os === 'ios' ? 'iOS' : 'Android'})</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{durationLabel}</span>
                {providerInfo.isNamed && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>{providerInfo.displayName}</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Arrival Progress Quick Readout */}
        <div className="flex items-center gap-4 bg-white border border-slate-200 rounded-xl px-4 py-2.5 self-start md:self-auto">
          <div>
            <span className="text-xs text-slate-500 block">Arrival Checklist</span>
            <span className="text-sm font-bold text-slate-950 font-mono tabular-nums">
              {arrivalDoneCount}/{checklistItems.length} ({arrivalPercent}%)
            </span>
          </div>
          <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                arrivalPercent === 100 ? 'bg-emerald-600' : 'bg-blue-600'
              }`}
              style={{ width: `${arrivalPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Section Tab Bar */}
      <nav
        aria-label="Travel eSIM Mode sections"
        className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-3 mb-5 -mx-1 px-1"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`travel-mobile-tab-${item.id}`}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
              {item.meta && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {item.meta}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Responsive Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 space-y-5">
          <nav
            aria-label="Travel eSIM Mode sidebar navigation"
            className="bg-white border border-slate-200 rounded-2xl p-2 space-y-1"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`travel-nav-${item.id}`}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.meta && (
                    <span
                      className={`text-xs font-mono tabular-nums shrink-0 ${
                        isActive ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {item.meta}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Trip Context Summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-xs">
            <div className="font-bold text-slate-900">Active Trip Summary</div>
            <dl className="space-y-2 text-slate-600">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">From</dt>
                <dd className="font-semibold text-slate-800 truncate">{homeName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">To</dt>
                <dd className="font-semibold text-slate-800 truncate">{destName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Device</dt>
                <dd className="font-semibold text-slate-800 truncate">{modelName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">OS</dt>
                <dd className="font-semibold text-slate-800">
                  {trip.os === 'ios' ? 'iOS' : 'Android'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Duration</dt>
                <dd className="font-semibold text-slate-800">{durationLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Travel eSIM</dt>
                <dd className="font-semibold text-slate-800">
                  {trip.hasTravelEsim === 'yes'
                    ? 'Already have one'
                    : trip.hasTravelEsim === 'no'
                    ? 'Not yet purchased'
                    : 'Not sure'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Method</dt>
                <dd className="font-semibold text-slate-800 truncate">
                  {trip.connectionMethod === 'carrier_roaming'
                    ? 'Carrier Roaming'
                    : 'Travel eSIM'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-slate-400">Provider</dt>
                <dd className="font-semibold text-slate-800 truncate">
                  {providerInfo.displayName}
                </dd>
              </div>
            </dl>
          </div>

          {/* Transparent Non-Automated Guidance Disclaimer */}
          <div className="px-4 py-3.5 rounded-2xl bg-slate-100/80 border border-slate-200 text-xs text-slate-600 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Important Notice</span>
            </div>
            <p className="leading-relaxed">
              Travel eSIM Mode provides offline, rule-based guidance. It does not automatically install, activate, or configure an eSIM. Supported settings and roaming availability depend on your device and travel eSIM provider.
            </p>
          </div>
        </aside>

        {/* Active Panel Content */}
        <section
          aria-label="Travel eSIM Mode workspace"
          className="lg:col-span-9 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8"
        >
          {activeTab === 'details' && (
            <TravelDetailsForm
              trip={trip}
              onUpdateTrip={setTrip}
              onContinueToGuide={() => setActiveTab('readiness')}
              onResetTrip={handleResetTrip}
            />
          )}

          {activeTab === 'readiness' && (
            <TravelReadinessCheck
              trip={trip}
              readiness={readiness}
              onUpdateReadiness={setReadiness}
              onResetReadiness={() => {
                setReadiness(DEFAULT_READINESS_STATE);
                setActiveScenarioId(null);
              }}
              onApplyScenario={handleApplyScenario}
              activeScenarioId={activeScenarioId}
              onRestoreBeforeScenario={handleRestoreBeforeScenario}
              onEditTripDetails={() => setActiveTab('details')}
              onContinueToSetupGuide={() => setActiveTab('setup')}
              onOpenTroubleshooting={handleOpenTroubleshootingIssue}
            />
          )}

          {activeTab === 'setup' && (
            <TravelSetupGuide
              trip={trip}
              reviewedSteps={setupReviewed}
              onToggleReviewed={handleToggleSetupStep}
              preDepartureChecked={preDepartureChecked}
              onTogglePreDepartureItem={handleTogglePreDepartureItem}
              onResetPreDepartureChecklist={handleResetPreDepartureChecklist}
              arrivalDoneCount={arrivalDoneCount}
              arrivalTotalCount={checklistItems.length}
              onGoToArrivalChecklist={() => setActiveTab('arrival')}
              onGoToTroubleshooting={() => setActiveTab('troubleshooting')}
              onEditDetails={() => setActiveTab('details')}
              onOpenReadinessCheck={() => setActiveTab('readiness')}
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
            />
          )}

          {activeTab === 'return_home' && (
            <ReturningHomeGuide
              trip={trip}
              completedSteps={returnChecked}
              onToggleStep={handleToggleReturnStep}
              onResetSteps={() => setReturnChecked({})}
            />
          )}

          {activeTab === 'troubleshooting' && (
            <TravelTroubleshooting
              trip={trip}
              selectedIssueId={selectedTroubleshootId}
              onSelectIssue={setSelectedTroubleshootId}
              onLaunchFullDiagnostics={onStartDiagnostics}
            />
          )}
        </section>
      </div>

      {/* Mobile Disclaimer Footer */}
      <div className="lg:hidden mt-6 px-4 py-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          Travel eSIM Mode provides local, rule-based guidance only and does not automatically install, activate, or configure eSIMs. Supported settings and roaming availability depend on your smartphone and travel eSIM provider.
        </p>
      </div>
    </div>
  );
};
