import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  FileText,
  RotateCcw,
  SlidersHorizontal,
  ShieldCheck,
  ArrowRight,
  Info,
  MapPin,
  MessageSquare,
  AlertTriangle,
  AlertOctagon,
  HelpCircle,
  Activity,
} from 'lucide-react';
import {
  DiagnosticEvaluation,
  DiagnosticSession,
  WarningSeverity,
} from '../types';
import { DEVICE_BRANDS } from '../data/deviceData';
import { getProviderById } from '../data/providerData';
import { ESIM_ISSUES } from '../data/issuesData';
import { SAFE_DEFAULT_DELETE_WARNING } from '../data/activationPolicies';
import { DiagnosticFlowDiagram } from './DiagnosticFlowDiagram';
import { DiagnosticWarningPanel } from './DiagnosticWarningPanel';
import { ProviderSupportDirectory } from './ProviderSupportDirectory';

interface ResultScreenProps {
  session: DiagnosticSession;
  evaluation: DiagnosticEvaluation;
  onTryAgain: () => void;
  onEditAnswers: () => void;
  onOpenReport: () => void;
  onOpenConnectivityTest?: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({
  session,
  evaluation,
  onTryAgain,
  onEditAnswers,
  onOpenReport,
  onOpenConnectivityTest,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});

  const brand = session.device.brand;
  const model = session.device.model;
  const brandMeta = DEVICE_BRANDS.find((b) => b.id === brand) || DEVICE_BRANDS[0];
  const providerMeta = getProviderById(session.provider.providerId || 'other');
  const providerDisplayName =
    session.provider.providerId === 'other' && session.provider.customName
      ? session.provider.customName
      : providerMeta.providerName || providerMeta.name;
  const providerCountryLabel =
    session.provider.countryName ||
    providerMeta.countryOrRegion ||
    providerMeta.countryRegion ||
    'Global';
  const hasVerifiedApn =
    providerMeta.apnStatus === 'verified' && Boolean(providerMeta.defaultApn);
  const hasPartiallyVerifiedApn =
    providerMeta.apnStatus === 'partially_verified' &&
    Boolean(providerMeta.defaultApn);
  const isTravelProvider =
    providerMeta.regionCategory === 'travel' ||
    providerMeta.providerType === 'travel_esim';
  const isAbroadSession =
    session.location === 'international' ||
    session.answers?.is_traveling_abroad === 'international' ||
    session.answers?.is_traveling_abroad === 'traveling';
  const isManualProvider =
    providerMeta.id === 'other' || providerMeta.id === 'unknown';
  const issueMeta =
    ESIM_ISSUES.find((i) => i.id === session.problem) || ESIM_ISSUES[0];

  const rawPlanSteps =
    evaluation.troubleshootingPlan && evaluation.troubleshootingPlan.length > 0
      ? evaluation.troubleshootingPlan
      : evaluation.solutionSteps.map((s) => ({
          stepNumber: s.stepNumber,
          title: s.title,
          whatToCheck: s.instruction,
          devicePath: s.pathBadge,
          expectedResult: 'Setting is properly verified or updated.',
          ifItWorks: 'Connection restored. Test functionality.',
          ifItDoesNotWork: 'Continue to the next step.',
          copyableValue: s.copyableValue,
          copyableLabel: s.copyableLabel,
        }));

  const planSteps = rawPlanSteps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const toggleStepDone = (stepNumber: number) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [stepNumber]: !prev[stepNumber],
    }));
  };

  const getEvidenceStrengthBadge = () => {
    const strength = evaluation.evidenceStrength || 'High';
    switch (strength) {
      case 'High':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200/80';
      case 'Medium':
        return 'bg-blue-50 text-blue-800 border-blue-200/80';
      default:
        return 'bg-amber-50 text-amber-800 border-amber-200/80';
    }
  };

  const getSeverityBadge = (severity?: WarningSeverity) => {
    switch (severity) {
      case 'critical':
        return {
          classes: 'bg-rose-50 text-rose-800 border-rose-200',
          label: 'Critical Priority',
          Icon: AlertOctagon,
        };
      case 'caution':
        return {
          classes: 'bg-amber-50 text-amber-800 border-amber-200',
          label: 'Caution Required',
          Icon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          classes: 'bg-blue-50 text-blue-800 border-blue-200',
          label: 'Informational',
          Icon: Info,
        };
    }
  };

  const severityMeta = evaluation.severity ? getSeverityBadge(evaluation.severity) : null;

  const shouldShowDoNotDeleteWarning =
    evaluation.id !== 'device_incompatible_esim' &&
    (session.answers?.esim_installed === 'yes' ||
      evaluation.id === 'qr_profile_already_installed_check_activation' ||
      evaluation.id === 'qr_profile_listed_identity_unconfirmed' ||
      evaluation.id === 'esim_not_installed_in_settings' ||
      evaluation.id === 'carrier_activation_pending' ||
      evaluation.id === 'qr_activation_pending' ||
      (session.answers?.esim_installed !== 'no' &&
        (session.problem === 'wont_activate' ||
          session.problem === 'installed_no_signal' ||
          session.problem === 'signal_no_internet' ||
          session.problem === 'slow_internet' ||
          session.problem === 'qr_code_error')));

  const sortedContextualWarnings = React.useMemo(() => {
    const items = evaluation.contextualWarnings || [];
    const seen = new Set<string>();
    const deduped = items.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
    const order: Record<WarningSeverity, number> = {
      critical: 0,
      caution: 1,
      info: 2,
    };
    return [...deduped].sort((a, b) => order[a.severity] - order[b.severity]);
  }, [evaluation.contextualWarnings]);

  const confirmedFacts = evaluation.confirmedFacts || [];
  const providerVerifiedFacts = evaluation.providerVerifiedFacts || [];
  const possibleCauses = evaluation.possibleCauses || [];

  const getLocationLabel = () => {
    if (session.location === 'home_country' || session.answers.is_traveling_abroad === 'home_country' || session.answers.is_traveling_abroad === 'domestic') {
      return 'In Provider Home Country';
    }
    if (session.location === 'international' || session.answers.is_traveling_abroad === 'international' || session.answers.is_traveling_abroad === 'traveling') {
      return 'Traveling Internationally Abroad';
    }
    return 'Location Context Unspecified';
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Network coverage problem':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Device compatibility problem':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Activation problem':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'APN/configuration problem':
        return 'bg-cyan-100 text-cyan-800 border-cyan-200';
      case 'Roaming problem':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Mobile data configuration problem':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Carrier/network registration problem':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'Possible provider outage':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8 sm:py-10">
      {/* Overview Context Header Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <span className="text-xs font-semibold px-3 py-1.5 bg-white border border-slate-200 rounded-full text-slate-700 shadow-2xs">
          Device: <strong className="text-slate-900">{model || brandMeta.name}</strong>
        </span>
        <span className="text-xs font-semibold px-3 py-1.5 bg-white border border-slate-200 rounded-full text-slate-700 shadow-2xs">
          Carrier: <strong className="text-slate-900">{providerDisplayName}</strong> ({providerCountryLabel})
        </span>
        <span className="text-xs font-semibold px-3 py-1.5 bg-white border border-slate-200 rounded-full text-slate-700 shadow-2xs">
          Symptom: <strong className="text-slate-900">{issueMeta.title}</strong>
        </span>
        <span className="text-xs font-semibold px-3 py-1.5 bg-white border border-slate-200 rounded-full text-slate-700 shadow-2xs flex items-center gap-1">
          <MapPin className="w-3 h-3 text-blue-600" />
          <span>Location: <strong className="text-slate-900">{getLocationLabel()}</strong></span>
        </span>
      </div>

      {/* Main Diagnostic Header Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-md mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full border ${getCategoryColor(
                  evaluation.category
                )}`}
              >
                {evaluation.category}
              </span>
              <span
                className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${getEvidenceStrengthBadge()}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{evaluation.evidenceStrength || 'High'} Evidence Diagnosis</span>
              </span>
              {severityMeta && (
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${severityMeta.classes}`}
                >
                  <severityMeta.Icon className="w-3.5 h-3.5" />
                  <span>{severityMeta.label}</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
              {evaluation.title}
            </h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-6 font-normal">
          {evaluation.summaryReason}
        </p>

        {/* Why Identified Box */}
        <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-100 mb-6">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-2.5">
            Why This Was Diagnosed:
          </h3>
          <ul className="space-y-2">
            {evaluation.whyIdentified.map((reason, idx) => (
              <li
                key={idx}
                className="text-xs sm:text-sm text-slate-700 flex items-start gap-2.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0 mt-2" />
                <span className="leading-normal">{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Confirmed Facts vs. Possible Causes (Unverified Factors Kept Separate) */}
        {(confirmedFacts.length > 0 || possibleCauses.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {confirmedFacts.length > 0 && (
              <div className="bg-emerald-50/50 rounded-2xl p-4 sm:p-5 border border-emerald-200/80">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <h3 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                    Confirmed Facts
                  </h3>
                </div>
                <p className="text-[11px] text-emerald-800/90 mb-2.5">
                  Directly reported in your answers. Unchecked items are never treated as confirmed.
                </p>
                <ul className="space-y-1.5">
                  {confirmedFacts.map((fact, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-slate-800 flex items-start gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{fact}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {possibleCauses.length > 0 && (
              <div className="bg-amber-50/50 rounded-2xl p-4 sm:p-5 border border-amber-200/80">
                <div className="flex items-center gap-2 mb-1">
                  <HelpCircle className="w-4 h-4 text-amber-700 shrink-0" />
                  <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                    Possible Causes (Needs Verification)
                  </h3>
                </div>
                <p className="text-[11px] text-amber-900/90 mb-2.5">
                  Potential explanations to verify below — not confirmed diagnoses until checked.
                </p>
                <ul className="space-y-1.5">
                  {possibleCauses.map((cause, idx) => (
                    <li
                      key={idx}
                      className="text-xs text-slate-800 flex items-start gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{cause}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {providerVerifiedFacts.length > 0 && (
          <div className="bg-blue-50/50 rounded-2xl p-4 sm:p-5 border border-blue-200/80 mb-6">
            <div className="flex items-center gap-2 mb-1">
              <Info className="w-4 h-4 text-blue-700 shrink-0" />
              <h3 className="text-xs font-bold text-blue-950 uppercase tracking-wider">
                Provider-Documented Policies &amp; References
              </h3>
            </div>
            <p className="text-[11px] text-blue-900/90 mb-2.5">
              Official timeframes, recovery rules, APN guidance, and roaming rules verified (or explicitly flagged as unpublished) for {providerDisplayName}.
            </p>
            <ul className="space-y-1.5">
              {providerVerifiedFacts.map((fact, idx) => (
                <li
                  key={idx}
                  className="text-xs text-slate-800 flex items-start gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0 mt-1.5" />
                  <span className="leading-relaxed">{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Device & Profile Technical Specs Quick Reference */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              Host Core Network
            </span>
            <strong className="text-slate-900 block font-semibold truncate">
              {providerMeta.hostNetwork || 'Standard Carrier'}
            </strong>
          </div>

          <div
            className="p-3 bg-slate-50 rounded-xl border border-slate-100"
            title={providerMeta.apnNote || undefined}
          >
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              {session.problem === 'cant_install' ||
              session.problem === 'qr_code_error' ||
              session.problem === 'wont_activate'
                ? 'APN (Data Only)'
                : `APN (${
                    hasVerifiedApn
                      ? 'Verified'
                      : hasPartiallyVerifiedApn
                      ? 'Partially Verified'
                      : providerMeta.apnStatus === 'automatic'
                      ? 'Automatic'
                      : 'Unverified'
                  })`}
            </span>
            <strong className="text-slate-900 block font-semibold truncate font-mono">
              {session.problem === 'cant_install' ||
              session.problem === 'qr_code_error' ||
              session.problem === 'wont_activate'
                ? 'Not used for activation'
                : hasVerifiedApn
                ? providerMeta.defaultApn
                : hasPartiallyVerifiedApn
                ? `${providerMeta.defaultApn} (Varies)`
                : providerMeta.apnStatus === 'automatic'
                ? 'Automatic (Carrier)'
                : 'Auto / Check official docs'}
            </strong>
          </div>

          <div
            className="p-3 bg-slate-50 rounded-xl border border-slate-100"
            title={providerMeta.roamingProfile?.nationalRoamingNote || undefined}
          >
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              Data Roaming Req.
            </span>
            <strong className="text-slate-900 block font-semibold">
              {isTravelProvider
                ? 'YES (Travel eSIM)'
                : isManualProvider
                ? isAbroadSession
                  ? 'YES (When Abroad)'
                  : 'Varies by Plan'
                : isAbroadSession
                ? 'YES (Abroad + Pass)'
                : providerMeta.roamingProfile?.domesticPolicy === 'conditional_domestic_extended'
                ? 'ON for Extended / Partner Coverage'
                : 'Standard OFF (See notes)'}
            </strong>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              VoLTE Calling
            </span>
            <strong className="text-slate-900 block font-semibold">
              {providerMeta.volteRequired ? 'Mandatory (Post-3G)' : 'Recommended'}
            </strong>
          </div>
        </div>

        {evaluation.providerSpecificNote && (
          <div className="mt-4 p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block mb-0.5">
                {providerDisplayName} Specific Note:
              </strong>
              <p className="text-amber-800 leading-relaxed">
                {evaluation.providerSpecificNote}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Contextual Diagnostic Warnings & Critical Safety Alerts */}
      {(shouldShowDoNotDeleteWarning ||
        sortedContextualWarnings.length > 0 ||
        evaluation.severity === 'critical') && (
        <div className="mb-6 space-y-2.5">
          {shouldShowDoNotDeleteWarning && (
            <DiagnosticWarningPanel
              severity="critical"
              title="DO NOT DELETE YOUR eSIM PROFILE"
              message={SAFE_DEFAULT_DELETE_WARNING}
              detail={
                providerMeta.activationPolicy?.reinstallPolicySummary ||
                `Only remove or reinstall an eSIM if ${providerDisplayName} support explicitly instructs you to and you have verified their reinstallation/reissue policy.`
              }
            />
          )}

          {sortedContextualWarnings.map((warning) => (
            <DiagnosticWarningPanel
              key={warning.id}
              severity={warning.severity}
              title={
                warning.stepNumber
                  ? `${warning.title} (See Step ${warning.stepNumber})`
                  : warning.title
              }
              message={warning.message}
              detail={warning.detail}
            />
          ))}

          {sortedContextualWarnings.length === 0 &&
            !shouldShowDoNotDeleteWarning &&
            evaluation.severity === 'critical' && (
              <DiagnosticWarningPanel
                severity={evaluation.severity}
                title={evaluation.title}
                message={evaluation.summaryReason}
              />
            )}
        </div>
      )}

      {/* Tailored Visual Troubleshooting Flow Diagram (Single Relevant Flow Only) */}
      <div className="mb-6 w-full min-w-0">
        <DiagnosticFlowDiagram
          key={evaluation.diagramType || evaluation.id}
          session={session}
          evaluation={evaluation}
        />
      </div>

      {/* Customer Safety Rules Card */}
      <div className="mb-6 p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-950 shadow-2xs">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold block mb-0.5 text-emerald-900">
            Customer Safety Guidelines:
          </strong>
          <ul className="text-emerald-800 list-disc list-inside space-y-0.5 leading-relaxed text-[11px]">
            {!shouldShowDoNotDeleteWarning && (
              <li><strong>{SAFE_DEFAULT_DELETE_WARNING}</strong></li>
            )}
            <li>No premature network resets are recommended as a first step — follow the structured troubleshooting checks below.</li>
          </ul>
        </div>
      </div>

      {/* Troubleshooting Action Flow */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              Troubleshooting Action Flow
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Practical sequence calibrated for your {model || brandMeta.name} on {providerDisplayName}.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
            {Object.values(completedSteps).filter(Boolean).length} / {planSteps.length} Steps Complete
          </span>
        </div>

        <div className="space-y-4">
          {planSteps.map((step) => {
            const isDone = !!completedSteps[step.stepNumber];
            return (
              <div
                key={step.stepNumber}
                className={`p-5 rounded-2xl border transition-all duration-200 ${
                  isDone
                    ? 'bg-slate-50/70 border-slate-200 opacity-80'
                    : 'bg-white border-slate-200 shadow-xs hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <button
                      id={`step-check-${step.stepNumber}`}
                      onClick={() => toggleStepDone(step.stepNumber)}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-colors cursor-pointer ${
                        isDone
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                      title={isDone ? 'Mark as incomplete' : 'Mark as completed'}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : step.stepNumber}
                    </button>

                    <h3
                      className={`text-sm sm:text-base font-bold ${
                        isDone ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {step.title}
                    </h3>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs sm:text-sm pl-0 sm:pl-10">
                  {/* 1. What to check */}
                  <div>
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block mb-0.5">
                      1. What to Check / Action:
                    </span>
                    <p className="text-slate-800 leading-relaxed font-medium">
                      {step.whatToCheck}
                    </p>
                  </div>

                  {/* 2. Exact Path */}
                  {step.devicePath && (
                    <div className="py-1">
                      <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block mb-1">
                        2. Exact Device Menu Path:
                      </span>
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] bg-slate-100 text-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold max-w-full overflow-x-auto">
                        <span className="text-blue-600 font-bold">Path:</span> {step.devicePath}
                      </div>
                    </div>
                  )}

                  {/* Copyable value if applicable */}
                  {step.copyableValue && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <code className="px-3 py-1 bg-blue-50 border border-blue-200 rounded-lg text-blue-900 font-mono text-xs font-bold">
                        {step.copyableValue}
                      </code>
                      <button
                        id={`copy-val-${step.stepNumber}`}
                        onClick={() =>
                          handleCopy(step.copyableValue!, `step-${step.stepNumber}`)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        {copiedKey === `step-${step.stepNumber}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                            <span>Copy {step.copyableLabel || 'Value'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* 3. Expected Result */}
                  <div className="pt-1">
                    <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block mb-0.5">
                      3. Expected Result:
                    </span>
                    <p className="text-slate-700 leading-relaxed">
                      {step.expectedResult}
                    </p>
                  </div>

                  {/* 4 & 5. If it works vs if it does not work */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1.5">
                    <div className="p-3 bg-emerald-50/70 border border-emerald-200/70 rounded-xl">
                      <span className="text-emerald-800 font-bold uppercase tracking-wider text-[10px] block mb-1">
                        ✓ If it works:
                      </span>
                      <p className="text-emerald-950 font-medium text-xs leading-relaxed">
                        {step.ifItWorks}
                      </p>
                    </div>

                    <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl">
                      <span className="text-amber-800 font-bold uppercase tracking-wider text-[10px] block mb-1">
                        ✗ If it does not work:
                      </span>
                      <p className="text-amber-950 font-medium text-xs leading-relaxed">
                        {step.ifItDoesNotWork}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Escalation & Customer/Provider Message Block */}
      {evaluation.escalationMessage && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-md mb-8">
          <div className="flex items-center gap-2.5 mb-3 text-slate-900">
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold">When to Escalate & Provider Message</h3>
              <p className="text-xs text-slate-500">
                Ready-to-use message for customer service chat or support tickets.
              </p>
            </div>
          </div>

          {evaluation.whenToEscalate && (
            <div className="mb-3 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
              <strong className="text-slate-900 block font-semibold mb-0.5">When to Escalate:</strong>
              <p>{evaluation.whenToEscalate}</p>
            </div>
          )}

          <div className="relative bg-slate-900 text-slate-100 p-4 rounded-2xl border border-slate-800 font-mono text-xs leading-relaxed">
            <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-800 text-[11px] text-slate-400 font-sans">
              <span className="font-semibold text-slate-300">Customer Support Message</span>
              <button
                id="copy-escalation-msg-btn"
                onClick={() => handleCopy(evaluation.escalationMessage!, 'escalation-msg')}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {copiedKey === 'escalation-msg' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copy Message</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-slate-200 whitespace-pre-wrap">
              "{evaluation.escalationMessage}"
            </p>
          </div>
        </div>
      )}

      {/* Contact Your Network Provider (Verified Support Directory / Manual Lookup) */}
      <div className="mb-8">
        <ProviderSupportDirectory
          provider={providerMeta}
          customProviderName={session.provider.customName}
          selectedCountryName={session.provider.countryName}
        />
      </div>

      {/* Prevention Advice / Tip */}
      {evaluation.preventionAdvice && (
        <div className="mb-8 p-4 bg-blue-50/60 border border-blue-200/60 rounded-2xl flex items-start gap-3 text-xs text-slate-700">
          <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <strong className="text-blue-950 font-semibold block mb-0.5">
              Proactive Prevention Tip:
            </strong>
            <p className="text-slate-600 leading-relaxed">
              {evaluation.preventionAdvice}
            </p>
          </div>
        </div>
      )}

      {/* Bottom Action Footer Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-6 border-t border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="edit-answers-btn"
            onClick={onEditAnswers}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors shadow-2xs cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Edit Answers</span>
          </button>

          <button
            id="start-over-btn"
            onClick={onTryAgain}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors shadow-2xs cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Start New Diagnosis</span>
          </button>

          {onOpenConnectivityTest && (
            <button
              id="result-connectivity-test-btn"
              type="button"
              onClick={onOpenConnectivityTest}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-semibold rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>Test My Internet</span>
            </button>
          )}
        </div>

        <button
          id="open-report-btn"
          onClick={onOpenReport}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span>View Technical Diagnostic Audit Report</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
