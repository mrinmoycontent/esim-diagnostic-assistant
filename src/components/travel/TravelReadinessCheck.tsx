import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  OctagonAlert,
  Circle,
  Copy,
  Check,
  ExternalLink,
  ArrowRight,
  RotateCcw,
  Wrench,
  BookOpen,
  FlaskConical,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  PurchaseRegionId,
  ReadinessStatus,
  TravelReadinessScenario,
  TravelReadinessState,
  TravelTripDetails,
  TravelTroubleshootingId,
} from '../../types';
import {
  PURCHASE_REGION_OPTIONS,
  READINESS_STATUS_LABELS,
  READINESS_TEST_SCENARIOS,
  REGIONAL_VARIANT_PRESETS,
  evaluateReadiness,
  getOfficialReferences,
} from '../../data/travelReadinessData';
import {
  getDisplayModelName,
  getOsMenuPaths,
  getTravelProviderInfo,
} from '../../data/travelModeData';
import { getCountryName } from '../../data/countriesData';
import { TravelWarningBanner } from './TravelWarningBanner';
import { DiagramTabId, TravelReadinessDiagrams } from './TravelReadinessDiagrams';

interface TravelReadinessCheckProps {
  trip: TravelTripDetails;
  readiness: TravelReadinessState;
  onUpdateReadiness: (updated: TravelReadinessState) => void;
  onResetReadiness: () => void;
  onApplyScenario: (scenario: TravelReadinessScenario) => void;
  activeScenarioId: string | null;
  onRestoreBeforeScenario: () => void;
  onEditTripDetails: () => void;
  onContinueToSetupGuide: () => void;
  onOpenTroubleshooting: (issueId: TravelTroubleshootingId) => void;
}

function renderStatusInline(status: ReadinessStatus) {
  switch (status) {
    case 'verified':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{READINESS_STATUS_LABELS.verified}</span>
        </span>
      );
    case 'incompatible':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
          <OctagonAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
          <span>{READINESS_STATUS_LABELS.incompatible}</span>
        </span>
      );
    case 'needs_verification':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>{READINESS_STATUS_LABELS.needs_verification}</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#788593]">
          <Circle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          <span>{READINESS_STATUS_LABELS.not_checked}</span>
        </span>
      );
  }
}

export const TravelReadinessCheck: React.FC<TravelReadinessCheckProps> = ({
  trip,
  readiness,
  onUpdateReadiness,
  onResetReadiness,
  onApplyScenario,
  activeScenarioId,
  onRestoreBeforeScenario,
  onEditTripDetails,
  onContinueToSetupGuide,
  onOpenTroubleshooting,
}) => {
  const [activeDiagram, setActiveDiagram] = useState<DiagramTabId>('compatibility');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [scenariosExpanded, setScenariosExpanded] = useState(false);

  const evaluation = useMemo(
    () => evaluateReadiness(trip, readiness),
    [trip, readiness]
  );

  const officialRefs = useMemo(() => getOfficialReferences(trip), [trip]);
  const paths = useMemo(
    () => getOsMenuPaths(trip.os, trip.deviceBrand),
    [trip.os, trip.deviceBrand]
  );

  const isIos = trip.os === 'ios';
  const osLabel = isIos ? 'iOS' : 'Android';
  const modelName = getDisplayModelName(trip);
  const homeName = getCountryName(trip.homeCountryCode) || 'Home Country';
  const destName = getCountryName(trip.destinationCountryCode) || 'Destination';
  const providerInfo = getTravelProviderInfo(trip);
  const providerRef = providerInfo.isNamed
    ? providerInfo.displayName
    : 'your travel eSIM provider';

  const selectedRegionMeta = PURCHASE_REGION_OPTIONS.find(
    (r) => r.id === readiness.purchaseRegion
  );

  const matchingVariantPresets = useMemo(
    () => REGIONAL_VARIANT_PRESETS.filter((v) => v.os === trip.os),
    [trip.os]
  );

  const activeScenario = READINESS_TEST_SCENARIOS.find(
    (s) => s.id === activeScenarioId
  );

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const scrollToElement = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleScenarioClick = (scenario: TravelReadinessScenario) => {
    onApplyScenario(scenario);
    setActiveDiagram(scenario.focusDiagram);
    setTimeout(() => {
      if (scenario.focusDiagram === 'connection') {
        scrollToElement('travel-readiness-diagrams');
      } else {
        scrollToElement(`readiness-check-${scenario.focusCheck}`);
      }
    }, 60);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DFE5E1] pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#182635] tracking-tight">
            Travel eSIM Readiness Check
          </h2>
          <p className="text-sm text-[#536273] mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-[#182635]">
              {homeName} &rarr; {destName}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              {modelName} ({osLabel})
            </span>
            {providerInfo.isNamed && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{providerInfo.displayName}</span>
              </>
            )}
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums font-semibold text-[#087E78]">
              {evaluation.verifiedCount}/4 checks verified
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToElement('travel-readiness-diagrams')}
            className="px-3.5 py-2 text-xs font-semibold text-[#536273] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Jump to Diagrams
          </button>
          <button
            id="readiness-reset-btn"
            type="button"
            onClick={onResetReadiness}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#536273] hover:text-[#182635] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Checks</span>
          </button>
        </div>
      </div>

      {/* Connection Method Context Notice if Existing Carrier Roaming */}
      {trip.connectionMethod === 'carrier_roaming' && (
        <TravelWarningBanner
          severity="info"
          title="Connection method set to Existing Carrier Roaming"
          message={`You selected your existing ${homeName} carrier’s roaming option in Trip Details. You can still review these four checks if you are considering switching to a separate travel eSIM, or edit Trip Details to switch back.`}
        />
      )}

      {/* Honest Browser Limitation Notice (BLUE) */}
      <TravelWarningBanner
        severity="info"
        title="Manual Self-Verification Tool (No Direct Hardware Inspection)"
        message="This browser-based check cannot directly inspect your smartphone’s hardware, EID, carrier lock, or SIM profiles. Each status reflects what you verify on your actual device alongside official manufacturer and provider records."
      />

      {/* Active Scenario Preview Banner */}
      {activeScenario && (
        <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#C9DED8]">
              Real-World Scenario Preview · {activeScenario.category}
            </div>
            <div className="text-sm font-bold">{activeScenario.title}</div>
            {activeScenario.regionalWarning && (
              <div
                className={`inline-flex items-start gap-2 px-2.5 py-1.5 rounded-lg text-xs border ${
                  activeScenario.regionalWarning.severity === 'critical'
                    ? 'bg-red-950/80 border-red-400/50 text-red-100'
                    : 'bg-amber-950/70 border-amber-400/50 text-amber-100'
                }`}
              >
                {activeScenario.regionalWarning.severity === 'critical' ? (
                  <OctagonAlert className="w-3.5 h-3.5 text-red-300 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                )}
                <span>
                  <strong className="font-bold">{activeScenario.regionalWarning.label}:</strong>{' '}
                  {activeScenario.regionalWarning.detail}
                </span>
              </div>
            )}
            <p className="text-xs text-slate-300 leading-relaxed">
              {activeScenario.takeaway}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {activeScenario.recommendedTroubleshootingId && (
              <button
                type="button"
                onClick={() =>
                  onOpenTroubleshooting(activeScenario.recommendedTroubleshootingId!)
                }
                className="px-3 py-2 text-xs font-semibold bg-[#087E78] hover:bg-[#06665F] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Troubleshooting
              </button>
            )}
            <button
              id="restore-before-scenario-btn"
              type="button"
              onClick={onRestoreBeforeScenario}
              className="px-3 py-2 text-xs font-semibold bg-white/15 hover:bg-white/25 text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Restore My Trip
            </button>
          </div>
        </div>
      )}

      {/* Overall 4-Check Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {(
          [
            {
              id: 'A' as const,
              label: 'A. Device Compatibility',
              status: evaluation.checkAStatus,
            },
            {
              id: 'B' as const,
              label: 'B. Internet Readiness',
              status: evaluation.checkBStatus,
            },
            {
              id: 'C' as const,
              label: 'C. Installation Readiness',
              status: evaluation.checkCStatus,
            },
            {
              id: 'D' as const,
              label: 'D. Activation Readiness',
              status: evaluation.checkDStatus,
            },
          ] as const
        ).map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => scrollToElement(`readiness-check-${card.id}`)}
            className="text-left p-3.5 rounded-xl border border-[#DFE5E1] bg-[#F5F6F3] hover:bg-[#EDF2EF]/70 transition-colors cursor-pointer space-y-1.5"
          >
            <div className="text-xs font-bold text-[#182635] truncate">
              {card.label}
            </div>
            <div>{renderStatusInline(card.status)}</div>
          </button>
        ))}
      </div>

      {/* Real-World Travel Scenarios Explorer */}
      <div className="border border-[#DFE5E1] rounded-2xl bg-[#F5F6F3] overflow-hidden">
        <button
          id="toggle-readiness-scenarios-btn"
          type="button"
          aria-expanded={scenariosExpanded}
          onClick={() => setScenariosExpanded((prev) => !prev)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#EDF2EF]/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <FlaskConical className="w-4 h-4 text-[#087E78] shrink-0" />
            <div className="min-w-0">
              <span className="text-sm font-bold text-[#182635] block">
                Explore Real-World Travel Scenarios (7 Cases)
              </span>
              <span className="text-xs text-[#536273] block">
                Test regional iPhone/Android hardware differences, airport Wi-Fi failures, missing QR profiles, and SIM selection errors.
              </span>
            </div>
          </div>
          {scenariosExpanded ? (
            <ChevronUp className="w-4 h-4 text-[#788593] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#788593] shrink-0" />
          )}
        </button>

        {scenariosExpanded && (
          <div className="p-4 pt-1 grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-[#DFE5E1] bg-white">
            {READINESS_TEST_SCENARIOS.map((scenario) => {
              const isSelected = activeScenarioId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  id={`load-readiness-${scenario.id}`}
                  type="button"
                  onClick={() => handleScenarioClick(scenario)}
                  className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                    isSelected
                      ? 'border-[#087E78] bg-[#E8F2EF]'
                      : 'border-[#DFE5E1] hover:border-slate-300 hover:bg-[#F5F6F3]'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-[#087E78]">
                    {scenario.category} · Check {scenario.focusCheck}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#182635]">
                    {scenario.title}
                  </div>
                  <p className="text-xs text-[#536273] leading-relaxed">
                    {scenario.summary}
                  </p>
                  {scenario.regionalWarning && (
                    <div
                      className={`mt-1 p-2 rounded-lg border text-[11px] leading-snug flex items-start gap-1.5 ${
                        scenario.regionalWarning.severity === 'critical'
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : 'bg-amber-50 border-amber-200 text-amber-950'
                      }`}
                    >
                      {scenario.regionalWarning.severity === 'critical' ? (
                        <OctagonAlert className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-bold block">
                          {scenario.regionalWarning.label}
                        </span>
                        <span className="text-[11px] opacity-90">
                          {scenario.regionalWarning.detail}
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* CHECK A: DEVICE COMPATIBILITY                                         */}
      {/* ===================================================================== */}
      <section
        id="readiness-check-A"
        className="border border-[#DFE5E1] rounded-2xl bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#DFE5E1] pb-4">
          <div>
            <div className="text-xs font-mono font-semibold text-[#087E78]">
              Check A
            </div>
            <h3 className="text-lg font-bold text-[#182635]">
              Device Compatibility &amp; Regional Variant Verification
            </h3>
            <p className="text-sm text-[#536273] mt-0.5">
              Active device:{' '}
              <strong className="font-semibold text-[#182635]">
                {modelName} ({osLabel})
              </strong>{' '}
              ·{' '}
              <button
                type="button"
                onClick={onEditTripDetails}
                className="text-[#087E78] hover:text-[#05524C] font-semibold underline underline-offset-2 cursor-pointer"
              >
                Change model
              </button>
            </p>
          </div>
          <div className="shrink-0">{renderStatusInline(evaluation.checkAStatus)}</div>
        </div>

        {/* Prominent Regional Device Compatibility Warnings (Visible Immediately in Check A) */}
        {evaluation.checkAWarnings.length > 0 && (
          <div id="readiness-regional-warnings" className="space-y-3">
            {evaluation.checkAWarnings.map((w) => (
              <TravelWarningBanner
                key={w.id}
                severity={w.severity}
                title={w.title}
                message={w.message}
                detail={w.detail}
              />
            ))}
          </div>
        )}

        {/* Purchase Region & Exact Variant */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="readiness-purchase-region"
              className="block text-sm font-semibold text-[#182635] mb-1.5"
            >
              Country or region where the phone was purchased
            </label>
            <select
              id="readiness-purchase-region"
              value={readiness.purchaseRegion}
              onChange={(e) =>
                onUpdateReadiness({
                  ...readiness,
                  purchaseRegion: e.target.value as PurchaseRegionId,
                })
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#182635] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20"
            >
              <option value="">Select purchase region...</option>
              {PURCHASE_REGION_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            {selectedRegionMeta && (
              <p className="mt-2 text-xs text-[#536273] leading-relaxed">
                {isIos
                  ? selectedRegionMeta.iosHardwareNote
                  : selectedRegionMeta.androidHardwareNote}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="readiness-regional-variant"
              className="block text-sm font-semibold text-[#182635] mb-1.5"
            >
              Exact model number / regional variant (optional)
            </label>
            <input
              id="readiness-regional-variant"
              type="text"
              list="regional-variant-suggestions"
              value={readiness.regionalVariant}
              onChange={(e) =>
                onUpdateReadiness({
                  ...readiness,
                  regionalVariant: e.target.value,
                })
              }
              placeholder={
                isIos
                  ? 'e.g. A3102 (Global), A2848 (US), A3104 (Mainland China)'
                  : 'e.g. SM-S918B (Global), SM-S9180 (HK/China)'
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#182635] placeholder:text-[#788593] focus:outline-none focus:border-[#087E78] focus:ring-2 focus:ring-[#087E78]/20"
            />
            <datalist id="regional-variant-suggestions">
              {matchingVariantPresets.map((preset) => (
                <option key={preset.id} value={preset.label} />
              ))}
            </datalist>
            <p className="mt-2 text-xs text-[#788593]">
              Find on device: <code className="font-mono text-[#536273]">{paths.modelCheck}</code>
            </p>
          </div>
        </div>

        {/* Visible Regional Model Variant Reference Selector */}
        {matchingVariantPresets.length > 0 && (
          <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#182635]">
                Known {osLabel} Regional Model Variant Examples (Click to Apply &amp; Compare)
              </span>
              {!isIos && (
                <span className="text-[11px] text-[#788593]">
                  Android hardware &amp; menus vary by manufacturer and version.
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {matchingVariantPresets.map((preset) => {
                const isSelectedPreset = readiness.regionalVariant === preset.label;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      onUpdateReadiness({
                        ...readiness,
                        purchaseRegion: preset.region,
                        regionalVariant: preset.label,
                      })
                    }
                    className={`text-left p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                      isSelectedPreset
                        ? preset.knownNoEsimHardware
                          ? 'bg-red-50 border-red-300 text-red-950'
                          : 'bg-[#E8F2EF] border-[#087E78] text-[#182635]'
                        : 'bg-white border-[#DFE5E1] hover:border-slate-300 text-[#182635]'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between gap-2">
                      <span>{preset.label}</span>
                      {preset.knownNoEsimHardware && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-800 shrink-0">
                          No eSIM HW
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#536273] mt-0.5 leading-snug">
                      {preset.note}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Manual Hardware Verification Controls */}
        <div className="space-y-4 pt-1">
          {/* EID Check */}
          <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#182635]">
                  1. EID Verification (Dial *#06#)
                </div>
                <p className="text-xs text-[#536273] mt-0.5">
                  Open the Phone dialer and enter <code className="font-mono font-semibold text-[#182635]">*#06#</code>. Does a 32-digit EID number appear?
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('eid-code', '*#06#')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#536273] hover:text-[#182635] bg-white border border-[#DFE5E1] rounded-lg cursor-pointer"
              >
                {copiedKey === 'eid-code' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy *#06#</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="EID verification result">
              {(
                [
                  { id: 'visible', label: '32-digit EID visible' },
                  { id: 'not_visible', label: 'No EID shown' },
                  { id: 'not_checked', label: 'Not checked yet' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`readiness-eid-${opt.id}`}
                  type="button"
                  role="radio"
                  aria-checked={readiness.eidCheck === opt.id}
                  onClick={() =>
                    onUpdateReadiness({ ...readiness, eidCheck: opt.id })
                  }
                  className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    readiness.eidCheck === opt.id
                      ? opt.id === 'not_visible'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-[#087E78] text-white border-[#087E78]'
                      : 'bg-white text-[#536273] border-slate-300 hover:bg-[#EDF2EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Add eSIM Availability */}
          <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#182635]">
                  2. &ldquo;Add eSIM&rdquo; Menu Availability
                </div>
                <p className="text-xs text-[#536273] mt-0.5">
                  Check <code className="font-mono text-[#182635]">{paths.addEsim}</code>. Is the option to add/download an eSIM visible?
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('add-esim-path', paths.addEsim)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#536273] hover:text-[#182635] bg-white border border-[#DFE5E1] rounded-lg cursor-pointer"
              >
                {copiedKey === 'add-esim-path' ? (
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

            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Add eSIM availability">
              {(
                [
                  { id: 'available', label: 'Add eSIM available' },
                  { id: 'missing', label: 'Option missing' },
                  { id: 'not_checked', label: 'Not checked yet' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`readiness-addesim-${opt.id}`}
                  type="button"
                  role="radio"
                  aria-checked={readiness.addEsimCheck === opt.id}
                  onClick={() =>
                    onUpdateReadiness({ ...readiness, addEsimCheck: opt.id })
                  }
                  className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    readiness.addEsimCheck === opt.id
                      ? opt.id === 'missing'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-[#087E78] text-white border-[#087E78]'
                      : 'bg-white text-[#536273] border-slate-300 hover:bg-[#EDF2EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Carrier-Lock Verification */}
          <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-[#182635]">
                  3. Carrier-Lock Verification
                </div>
                <p className="text-xs text-[#536273] mt-0.5">
                  {isIos
                    ? `Check ${paths.carrierLockCheck} and verify it says "No SIM restrictions".`
                    : `Check ${paths.carrierLockCheck} or confirm directly with your home carrier in ${homeName}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('lock-path', paths.carrierLockCheck)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#536273] hover:text-[#182635] bg-white border border-[#DFE5E1] rounded-lg cursor-pointer"
              >
                {copiedKey === 'lock-path' ? (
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

            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Carrier lock status">
              {(
                [
                  { id: 'unlocked', label: isIos ? 'No SIM restrictions (Unlocked)' : 'Carrier-unlocked' },
                  { id: 'locked', label: 'SIM locked to carrier' },
                  { id: 'unsure', label: 'Not sure' },
                  { id: 'not_checked', label: 'Not checked yet' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`readiness-lock-${opt.id}`}
                  type="button"
                  role="radio"
                  aria-checked={readiness.carrierLockCheck === opt.id}
                  onClick={() =>
                    onUpdateReadiness({ ...readiness, carrierLockCheck: opt.id })
                  }
                  className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    readiness.carrierLockCheck === opt.id
                      ? opt.id === 'locked'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-[#087E78] text-white border-[#087E78]'
                      : 'bg-white text-[#536273] border-slate-300 hover:bg-[#EDF2EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Official Manufacturer & Provider Compatibility References */}
        <div className="pt-2 border-t border-[#DFE5E1] space-y-2.5">
          <div className="text-xs font-bold text-[#536273]">
            Official Manufacturer &amp; Provider Compatibility References
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {officialRefs.map((ref) => (
              <a
                key={ref.url}
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 rounded-xl border border-[#DFE5E1] hover:border-[#C9DED8] hover:bg-[#E8F2EF]/60 transition-colors flex items-start justify-between gap-2 group"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#087E78] group-hover:text-[#05524C]">
                    {ref.label}
                  </div>
                  <p className="text-[11px] text-[#536273] mt-0.5 leading-relaxed">
                    {ref.description}
                  </p>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#788593] group-hover:text-[#087E78] shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* CHECK B: INTERNET READINESS                                           */}
      {/* ===================================================================== */}
      <section
        id="readiness-check-B"
        className="border border-[#DFE5E1] rounded-2xl bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#DFE5E1] pb-4">
          <div>
            <div className="text-xs font-mono font-semibold text-[#087E78]">
              Check B
            </div>
            <h3 className="text-lg font-bold text-[#182635]">
              Internet Readiness for eSIM Download
            </h3>
            <p className="text-sm text-[#536273] mt-0.5">
              Downloading an eSIM profile requires an active, stable internet connection to communicate with your provider’s SM-DP+ provisioning server.
            </p>
          </div>
          <div className="shrink-0">{renderStatusInline(evaluation.checkBStatus)}</div>
        </div>

        <div className="space-y-3">
          <span className="block text-sm font-semibold text-[#182635]">
            What internet connection will you use to install the travel eSIM?
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Internet connection status">
            {(
              [
                {
                  id: 'stable_wifi',
                  title: 'Stable home or office Wi-Fi',
                  sub: 'Recommended before leaving for the airport',
                },
                {
                  id: 'reliable_other',
                  title: 'Reliable personal hotspot / cellular data',
                  sub: 'Steady connection without captive portal login',
                },
                {
                  id: 'airport_or_weak',
                  title: 'Airport / public Wi-Fi (or weak signal)',
                  sub: 'High risk of captive portal or mid-download timeout',
                },
                {
                  id: 'no_internet',
                  title: 'No internet connection right now',
                  sub: 'Cannot download an eSIM profile offline',
                },
              ] as const
            ).map((opt) => {
              const selected = readiness.internetStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`readiness-internet-${opt.id}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() =>
                    onUpdateReadiness({ ...readiness, internetStatus: opt.id })
                  }
                  className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? opt.id === 'no_internet'
                        ? 'bg-red-50 border-red-400 text-red-950'
                        : opt.id === 'airport_or_weak'
                        ? 'bg-amber-50 border-amber-400 text-amber-950'
                        : 'bg-[#E8F2EF] border-[#087E78] text-[#182635]'
                      : 'bg-white border-[#DFE5E1] hover:border-slate-300 hover:bg-[#F5F6F3]'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-bold">{opt.title}</div>
                  <div className="text-xs text-[#536273] mt-0.5">{opt.sub}</div>
                </button>
              );
            })}
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 cursor-pointer">
            <input
              id="readiness-internet-understand"
              type="checkbox"
              checked={readiness.understandsInternetNeed}
              onChange={(e) =>
                onUpdateReadiness({
                  ...readiness,
                  understandsInternetNeed: e.target.checked,
                })
              }
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#087E78] focus:ring-[#087E78]"
            />
            <span className="text-xs sm:text-sm text-[#536273] leading-relaxed">
              I understand an active internet connection is required to download an eSIM, and I will not wait until reaching the airport or {destName} without reliable Wi-Fi.
            </span>
          </label>
        </div>

        {evaluation.checkBWarnings.length > 0 && (
          <div className="space-y-3">
            {evaluation.checkBWarnings.map((w) => (
              <TravelWarningBanner
                key={w.id}
                severity={w.severity}
                title={w.title}
                message={w.message}
                detail={w.detail}
              />
            ))}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* CHECK C: INSTALLATION READINESS                                       */}
      {/* ===================================================================== */}
      <section
        id="readiness-check-C"
        className="border border-[#DFE5E1] rounded-2xl bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#DFE5E1] pb-4">
          <div>
            <div className="text-xs font-mono font-semibold text-[#087E78]">
              Check C
            </div>
            <h3 className="text-lg font-bold text-[#182635]">
              Installation Readiness &amp; Profile Verification
            </h3>
            <p className="text-sm text-[#536273] mt-0.5">
              Choose how {providerRef} delivers your eSIM and verify whether the downloaded profile appears in{' '}
              <code className="font-mono text-xs text-[#182635]">{paths.esimMenu}</code>.
            </p>
          </div>
          <div className="shrink-0">{renderStatusInline(evaluation.checkCStatus)}</div>
        </div>

        {/* Installation Methods Comparison */}
        <div className="space-y-2.5">
          <span className="block text-sm font-semibold text-[#182635]">
            Select your installation method
          </span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3" role="radiogroup" aria-label="eSIM installation method">
            {(
              [
                {
                  id: 'qr_code',
                  title: 'QR Code Scan',
                  desc: `Display the QR code on another screen or printout, then scan via ${paths.addEsim}.`,
                },
                {
                  id: 'direct_app',
                  title: 'Direct App Install',
                  desc: `Use ${providerInfo.possessiveName} mobile app install prompt (when supported on ${osLabel}).`,
                },
                {
                  id: 'manual_smdp',
                  title: 'Manual SM-DP+ Code',
                  desc: 'Copy-paste the SM-DP+ Address and Activation Code manually when a second screen is unavailable.',
                },
              ] as const
            ).map((method) => {
              const selected = readiness.installMethod === method.id;
              return (
                <button
                  key={method.id}
                  id={`readiness-method-${method.id}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() =>
                    onUpdateReadiness({ ...readiness, installMethod: method.id })
                  }
                  className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer space-y-1 ${
                    selected
                      ? 'bg-[#E8F2EF] border-[#087E78] text-[#182635]'
                      : 'bg-white border-[#DFE5E1] hover:border-slate-300 hover:bg-[#F5F6F3]'
                  }`}
                >
                  <div className="text-sm font-bold">{method.title}</div>
                  <p className="text-xs text-[#536273] leading-relaxed">
                    {method.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Profile Appears in Settings Question */}
        <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-3">
          <div className="text-sm font-bold text-[#182635]">
            Does the travel eSIM profile appear in {paths.esimMenu}?
          </div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="eSIM profile presence in settings">
            {(
              [
                { id: 'appears', label: 'Yes, profile appears in Settings' },
                { id: 'missing', label: 'No, scanned QR / installed but profile is missing' },
                { id: 'error', label: 'Installation failed with an error' },
                { id: 'not_checked', label: 'Not installed / checked yet' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                id={`readiness-profile-${opt.id}`}
                type="button"
                role="radio"
                aria-checked={readiness.profileInSettings === opt.id}
                onClick={() =>
                  onUpdateReadiness({ ...readiness, profileInSettings: opt.id })
                }
                className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  readiness.profileInSettings === opt.id
                    ? opt.id === 'missing' || opt.id === 'error'
                      ? 'bg-red-600 text-white border-red-600'
                      : 'bg-[#087E78] text-white border-[#087E78]'
                    : 'bg-white text-[#536273] border-slate-300 hover:bg-[#EDF2EF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(readiness.profileInSettings === 'missing' ||
            readiness.profileInSettings === 'error') && (
            <div className="pt-2 space-y-2 text-xs text-[#536273]">
              <div className="font-bold text-[#182635]">
                Common installation failure causes:
              </div>
              <ul className="list-disc pl-5 space-y-1">
                <li>Dropped Wi-Fi, captive portal login, or active VPN blocking SM-DP+ download.</li>
                <li>Device is carrier-locked or has reached its maximum stored eSIM slots.</li>
                <li>QR code was already scanned once on this or another phone.</li>
                <li>Device needs a restart to refresh the SIM list after installation.</li>
              </ul>
              <button
                type="button"
                onClick={() => onOpenTroubleshooting('unable_to_activate')}
                className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#087E78] hover:text-[#05524C] underline underline-offset-2 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Open &ldquo;Unable to activate travel eSIM&rdquo; guide</span>
              </button>
            </div>
          )}
        </div>

        {/* Do Not Delete / Single-Use QR Acknowledgment */}
        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 cursor-pointer">
          <input
            id="readiness-ack-no-delete"
            type="checkbox"
            checked={readiness.acknowledgedProfileWarning}
            onChange={(e) =>
              onUpdateReadiness({
                ...readiness,
                acknowledgedProfileWarning: e.target.checked,
              })
            }
            className="mt-0.5 w-4 h-4 rounded border-amber-400 text-[#087E78] focus:ring-[#087E78]"
          />
          <span className="text-xs sm:text-sm text-amber-950 leading-relaxed">
            I understand I should <strong>never delete an installed eSIM profile</strong> to retry setup, and should not assume a QR code can be reused without contacting {providerRef}.
          </span>
        </label>

        {evaluation.checkCWarnings.length > 0 && (
          <div className="space-y-3">
            {evaluation.checkCWarnings.map((w) => (
              <TravelWarningBanner
                key={w.id}
                severity={w.severity}
                title={w.title}
                message={w.message}
                detail={w.detail}
              />
            ))}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* CHECK D: ACTIVATION READINESS                                         */}
      {/* ===================================================================== */}
      <section
        id="readiness-check-D"
        className="border border-[#DFE5E1] rounded-2xl bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#DFE5E1] pb-4">
          <div>
            <div className="text-xs font-mono font-semibold text-[#087E78]">
              Check D
            </div>
            <h3 className="text-lg font-bold text-[#182635]">
              Activation Timing &amp; Destination Coverage Readiness
            </h3>
            <p className="text-sm text-[#536273] mt-0.5">
              Installing an eSIM downloads the profile onto your phone; activation starts your plan validity and cellular service according to {providerInfo.possessiveName} rules.
            </p>
          </div>
          <div className="shrink-0">{renderStatusInline(evaluation.checkDStatus)}</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Reviewed provider instructions */}
          <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-2.5">
            <div className="text-xs font-bold text-[#182635]">
              1. Reviewed {providerInfo.possessiveName} activation guide?
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'yes', label: 'Yes' },
                  { id: 'no', label: 'Not yet' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`readiness-guide-${opt.id}`}
                  type="button"
                  onClick={() =>
                    onUpdateReadiness({
                      ...readiness,
                      reviewedProviderGuide: opt.id,
                    })
                  }
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border cursor-pointer ${
                    readiness.reviewedProviderGuide === opt.id
                      ? 'bg-[#087E78] text-white border-[#087E78]'
                      : 'bg-white text-[#536273] border-slate-300 hover:bg-[#EDF2EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Validity & timing */}
          <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-2.5">
            <div className="text-xs font-bold text-[#182635]">
              2. Confirmed when plan validity starts?
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'yes', label: 'Confirmed' },
                  { id: 'unsure', label: 'Not sure' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`readiness-validity-${opt.id}`}
                  type="button"
                  onClick={() =>
                    onUpdateReadiness({
                      ...readiness,
                      confirmedValidityTiming: opt.id,
                    })
                  }
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border cursor-pointer ${
                    readiness.confirmedValidityTiming === opt.id
                      ? 'bg-[#087E78] text-white border-[#087E78]'
                      : 'bg-white text-[#536273] border-slate-300 hover:bg-[#EDF2EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Destination coverage */}
          <div className="p-4 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 space-y-2.5">
            <div className="text-xs font-bold text-[#182635]">
              3. Confirmed {destName} is covered by this plan?
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'yes', label: 'Covered' },
                  { id: 'unsure', label: 'Unsure' },
                  { id: 'not_covered', label: 'Not covered' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  id={`readiness-coverage-${opt.id}`}
                  type="button"
                  onClick={() =>
                    onUpdateReadiness({
                      ...readiness,
                      confirmedDestinationCoverage: opt.id,
                    })
                  }
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border cursor-pointer ${
                    readiness.confirmedDestinationCoverage === opt.id
                      ? opt.id === 'not_covered'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-[#087E78] text-white border-[#087E78]'
                      : 'bg-white text-[#536273] border-slate-300 hover:bg-[#EDF2EF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F5F6F3] border border-[#DFE5E1]/80 cursor-pointer">
          <input
            id="readiness-understand-install-vs-activate"
            type="checkbox"
            checked={readiness.understandsInstallVsActivation}
            onChange={(e) =>
              onUpdateReadiness({
                ...readiness,
                understandsInstallVsActivation: e.target.checked,
              })
            }
            className="mt-0.5 w-4 h-4 rounded border-slate-300 text-[#087E78] focus:ring-[#087E78]"
          />
          <span className="text-xs sm:text-sm text-[#536273] leading-relaxed">
            I understand that <strong>installing</strong> an eSIM before departure and <strong>activating</strong> it (or switching mobile data) are different steps, and I will follow {providerInfo.possessiveName} exact activation timing.
          </span>
        </label>

        {evaluation.checkDWarnings.length > 0 && (
          <div className="space-y-3">
            {evaluation.checkDWarnings.map((w) => (
              <TravelWarningBanner
                key={w.id}
                severity={w.severity}
                title={w.title}
                message={w.message}
                detail={w.detail}
              />
            ))}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* THREE INTERACTIVE VISUAL FLOW DIAGRAMS                                */}
      {/* ===================================================================== */}
      <TravelReadinessDiagrams
        trip={trip}
        readiness={readiness}
        evaluation={evaluation}
        activeDiagram={activeDiagram}
        onChangeDiagram={setActiveDiagram}
        onJumpToCheck={(checkId) => scrollToElement(`readiness-check-${checkId}`)}
        onOpenTroubleshooting={onOpenTroubleshooting}
      />

      {/* Footer Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => onOpenTroubleshooting('unable_to_activate')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-[#536273] bg-white border border-slate-300 hover:bg-[#F5F6F3] rounded-xl transition-colors cursor-pointer"
        >
          <Wrench className="w-4 h-4" />
          <span>Open Travel Troubleshooting</span>
        </button>

        <button
          id="readiness-continue-setup-btn"
          type="button"
          onClick={onContinueToSetupGuide}
          className="inline-flex items-center justify-center gap-2 px-6 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#087E78] hover:bg-[#06665F] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4" />
          <span>Continue to 8-Step Setup Guide</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
