import React, { useMemo, useState } from 'react';
import {
  Search,
  ChevronRight,
  AlertCircle,
  Info,
  Compass,
  X,
  ArrowLeft,
} from 'lucide-react';
import {
  TravelTripDetails,
  TravelTroubleshootingId,
} from '../../types';
import {
  ANDROID_MENU_VARIABILITY_NOTE,
  DO_NOT_DELETE_ESIM_WARNING,
  getTravelTroubleshootingScenarios,
  getDisplayModelName,
} from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';
import { TravelWarningBanner } from './TravelWarningBanner';

const POST_INSTALL_ESIM_ISSUES: TravelTroubleshootingId[] = [
  'no_network_after_arrival',
  'travel_esim_no_service',
  'mobile_data_not_working',
  'unable_to_activate',
  'roaming_not_working',
];

interface TravelTroubleshootingProps {
  trip: TravelTripDetails;
  selectedIssueId: TravelTroubleshootingId;
  onSelectIssue: (issueId: TravelTroubleshootingId) => void;
  onLaunchFullDiagnostics: () => void;
  onBackToJourney?: () => void;
  backLabel?: string;
}

export const TravelTroubleshooting: React.FC<TravelTroubleshootingProps> = ({
  trip,
  selectedIssueId,
  onSelectIssue,
  onLaunchFullDiagnostics,
  onBackToJourney,
  backLabel = 'Back to Travel Guide',
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const scenarios = useMemo(
    () => getTravelTroubleshootingScenarios(trip),
    [trip]
  );

  const filteredScenarios = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return scenarios;
    return scenarios.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q) ||
        s.likelyCauses.some((c) => c.toLowerCase().includes(q))
    );
  }, [scenarios, searchQuery]);

  const activeScenario =
    scenarios.find((s) => s.id === selectedIssueId) || scenarios[0];

  const osLabel = trip.os === 'ios' ? 'iOS' : 'Android';
  const modelName = getDisplayModelName(trip);
  const isCarrierRoaming = trip.connectionMethod === 'carrier_roaming';
  const homeName = getCountryName(trip.homeCountryCode) || 'your home country';
  const destName = getCountryName(trip.destinationCountryCode) || 'your destination';
  const showDoNotDeleteBanner =
    !isCarrierRoaming && POST_INSTALL_ESIM_ISSUES.includes(activeScenario.id);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          {onBackToJourney && (
            <button
              id="travel-troubleshoot-back-btn"
              type="button"
              onClick={onBackToJourney}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
          <h2 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
            Travel Troubleshooting
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Rule-based solutions tailored for{' '}
            <span className="font-semibold text-slate-800">
              {modelName} ({osLabel})
            </span>
            . Select the symptom you are experiencing below.
          </p>
        </div>

        <button
          id="travel-launch-full-diagnostics-btn"
          type="button"
          onClick={onLaunchFullDiagnostics}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Run Full eSIM Diagnostic Wizard</span>
        </button>
      </div>

      {/* Filter Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="travel-troubleshoot-search"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter travel issues (e.g. roaming, No Service, APN)..."
          className="w-full min-h-[42px] pl-10 pr-9 py-2 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear filter"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Split Layout: Scenario List + Active Solution Detail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Scenario Selector List */}
        <div className="xl:col-span-5 border border-slate-200 rounded-2xl bg-white divide-y divide-slate-200 overflow-hidden">
          {filteredScenarios.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-500">
              No travel troubleshooting topics match &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredScenarios.map((scenario) => {
              const isSelected = scenario.id === activeScenario.id;
              return (
                <button
                  key={scenario.id}
                  id={`troubleshoot-topic-${scenario.id}`}
                  type="button"
                  onClick={() => onSelectIssue(scenario.id)}
                  className={`w-full text-left p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/80 text-blue-950'
                      : 'bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                      <span
                        className={
                          scenario.severity === 'High'
                            ? 'font-semibold text-amber-700'
                            : 'font-medium text-slate-500'
                        }
                      >
                        {scenario.severity} priority
                      </span>
                    </div>
                    <h3
                      className={`text-sm font-bold ${
                        isSelected ? 'text-blue-900' : 'text-slate-900'
                      }`}
                    >
                      {scenario.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {scenario.shortDescription}
                    </p>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-blue-600' : 'text-slate-300'
                    }`}
                  />
                </button>
              );
            })
          )}
        </div>

        {/* Active Troubleshooting Solution Panel */}
        <div
          id="travel-troubleshoot-detail"
          className="xl:col-span-7 border border-slate-200 rounded-2xl bg-white p-5 sm:p-6 space-y-6"
        >
          {/* Active Issue Header */}
          <div className="border-b border-slate-200 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
              <span className="font-semibold text-blue-700">{osLabel} Guidance</span>
              <span aria-hidden="true">·</span>
              <span>{modelName}</span>
              <span aria-hidden="true">·</span>
              <span>{activeScenario.severity} priority</span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-950">
              {activeScenario.title}
            </h3>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              {activeScenario.shortDescription}
            </p>
          </div>

          {showDoNotDeleteBanner && (
            <TravelWarningBanner
              severity="critical"
              title={DO_NOT_DELETE_ESIM_WARNING.title}
              message={DO_NOT_DELETE_ESIM_WARNING.message}
            />
          )}

          {isCarrierRoaming && (
            <TravelWarningBanner
              severity="info"
              title="Existing Home-Carrier International Roaming"
              message={`These steps follow your ${homeName} carrier’s international roaming plan for ${destName}. Do not switch to a separate travel eSIM—verify charges, roaming eligibility, and coverage directly with your home carrier.`}
            />
          )}

          {/* Likely Causes */}
          <div>
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              <span>Common Causes</span>
            </h4>
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5 marker:text-slate-400">
              {activeScenario.likelyCauses.map((cause, idx) => (
                <li key={idx} className="leading-relaxed">
                  {cause}
                </li>
              ))}
            </ul>
          </div>

          <hr className="border-slate-200/80" />

          {/* Recommended Steps */}
          <div>
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              Step-by-Step Checks
            </h4>
            <ol className="space-y-4">
              {activeScenario.steps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="space-y-1 min-w-0 flex-1">
                    <h5 className="text-sm font-bold text-slate-900">
                      {step.title}
                    </h5>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {step.detail}
                    </p>
                    {step.devicePath && (
                      <p className="text-xs text-slate-600 pt-1">
                        <span className="font-semibold text-slate-500 mr-1.5">
                          {osLabel}:
                        </span>
                        <code className="font-mono text-slate-800 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/80 break-words">
                          {step.devicePath}
                        </code>
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Provider / Variability Note */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="leading-relaxed">{activeScenario.providerCheckNote}</p>
              <p className="text-xs text-slate-500">
                Supported settings and roaming behavior depend on your smartphone model and provider.
                {trip.os === 'android' ? ` ${ANDROID_MENU_VARIABILITY_NOTE}` : ''}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
