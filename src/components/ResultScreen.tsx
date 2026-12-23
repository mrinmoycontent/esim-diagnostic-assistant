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
          expectedResult: 'Setting is verified or updated as instructed.',
          ifItWorks: 'Connection restored. Verify the affected service.',
          ifItDoesNotWork: 'Continue to the next step.',
          copyableValue: s.copyableValue,
          copyableLabel: s.copyableLabel,
        }));

  const planSteps = rawPlanSteps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));

  const primaryRecommendedStep = planSteps[0] ?? null;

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
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Medium':
        return 'bg-[#E8F2EF] text-[#087E78] border-[#C9DED8]';
      default:
        return 'bg-amber-50 text-amber-900 border-amber-200';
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
          classes: 'bg-amber-50 text-amber-900 border-amber-200',
          label: 'Caution Required',
          Icon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          classes: 'bg-[#EDF2EF] text-[#536273] border-[#DFE5E1]',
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
    if (
      session.location === 'home_country' ||
      session.answers.is_traveling_abroad === 'home_country' ||
      session.answers.is_traveling_abroad === 'domestic'
    ) {
      return 'In Provider Home Country';
    }
    if (
      session.location === 'international' ||
      session.answers.is_traveling_abroad === 'international' ||
      session.answers.is_traveling_abroad === 'traveling'
    ) {
      return 'Traveling Internationally Abroad';
    }
    return 'Location Context Unspecified';
  };

  const getCategoryStyle = (category: string) => {
    switch (category) {
      case 'Device compatibility problem':
      case 'Possible provider outage':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      case 'Activation problem':
      case 'Carrier/network registration problem':
        return 'bg-amber-50 text-amber-900 border-amber-200';
      case 'APN/configuration problem':
      case 'Roaming problem':
      case 'Mobile data configuration problem':
        return 'bg-[#E8F2EF] text-[#087E78] border-[#C9DED8]';
      default:
        return 'bg-[#EDF2EF] text-[#182635] border-[#DFE5E1]';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* 1. Reported Problem & Session Context */}
      <section
        aria-labelledby="result-reported-problem-heading"
        className="bg-white rounded-xl border border-[#DFE5E1] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#DFE5E1]">
          <h2
            id="result-reported-problem-heading"
            className="text-xs font-bold uppercase tracking-wider text-[#087E78]"
          >
            1. Reported Problem &amp; Context
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#536273]">
            <MapPin className="w-3.5 h-3.5 text-[#087E78]" />
            <span>{getLocationLabel()}</span>
          </span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-[#788593] mb-0.5">
              Device
            </dt>
            <dd className="font-bold text-[#182635]">
              {model || brandMeta.name} ({brandMeta.osName})
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-[#788593] mb-0.5">
              Provider / Carrier
            </dt>
            <dd className="font-bold text-[#182635]">
              {providerDisplayName} ({providerCountryLabel})
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold uppercase tracking-wider text-[#788593] mb-0.5">
              Selected Symptom
            </dt>
            <dd className="font-bold text-[#182635]">{issueMeta.title}</dd>
          </div>
        </dl>
      </section>

      {/* 2. Assessment & 3. Supporting Evidence */}
      <section
        aria-labelledby="result-assessment-heading"
        className="bg-white rounded-xl border border-[#DFE5E1] p-6 sm:p-7 space-y-6"
      >
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#087E78] block mb-2">
            2. Assessment
          </span>

          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded border ${getCategoryStyle(
                evaluation.category
              )}`}
            >
              {evaluation.category}
            </span>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded border inline-flex items-center gap-1.5 ${getEvidenceStrengthBadge()}`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{evaluation.evidenceStrength || 'High'} Evidence Assessment</span>
            </span>
            {severityMeta && (
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded border inline-flex items-center gap-1.5 ${severityMeta.classes}`}
              >
                <severityMeta.Icon className="w-3.5 h-3.5" />
                <span>{severityMeta.label}</span>
              </span>
            )}
          </div>

          <h1
            id="result-assessment-heading"
            className="text-2xl sm:text-3xl font-extrabold text-[#182635] tracking-tight mb-2.5"
          >
            {evaluation.title}
          </h1>

          <p className="text-sm sm:text-base text-[#536273] leading-relaxed">
            {evaluation.summaryReason}
          </p>

          <p className="text-xs text-[#788593] mt-2">
            Rule-based assessment derived from your responses and reference rules — not an independently confirmed carrier fault diagnosis.
          </p>
        </div>

        {/* Why This Was Assessed */}
        <div className="bg-[#F5F6F3] rounded-lg p-4 border border-[#DFE5E1]">
          <h3 className="text-xs font-bold text-[#182635] uppercase tracking-wider mb-2">
            Assessment Basis
          </h3>
          <ul className="space-y-1.5">
            {evaluation.whyIdentified.map((reason, idx) => (
              <li
                key={idx}
                className="text-xs sm:text-sm text-[#536273] flex items-start gap-2.5"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#087E78] shrink-0 mt-2" />
                <span className="leading-relaxed">{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 3. Supporting Evidence (User-Reported vs Provider-Documented vs Possible Causes) */}
        <div className="pt-4 border-t border-[#DFE5E1] space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#087E78]">
            3. Supporting Evidence &amp; Reference Parameters
          </h2>

          {(confirmedFacts.length > 0 || possibleCauses.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {confirmedFacts.length > 0 && (
                <div className="bg-[#F5F6F3] rounded-lg p-4 border border-[#DFE5E1] border-l-4 border-l-emerald-700">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <h3 className="text-xs font-bold text-[#182635] uppercase tracking-wider">
                      Customer-Reported Facts
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#788593] mb-2.5">
                    Directly supplied in your answers. Unanswered items are never assumed confirmed.
                  </p>
                  <ul className="space-y-1.5">
                    {confirmedFacts.map((fact, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-[#182635] flex items-start gap-2"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-700 shrink-0 mt-1.5" />
                        <span className="leading-relaxed">{fact}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {possibleCauses.length > 0 && (
                <div className="bg-[#F5F6F3] rounded-lg p-4 border border-[#DFE5E1] border-l-4 border-l-amber-600">
                  <div className="flex items-center gap-2 mb-1">
                    <HelpCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <h3 className="text-xs font-bold text-[#182635] uppercase tracking-wider">
                      Possible Causes (Needs Verification)
                    </h3>
                  </div>
                  <p className="text-[11px] text-[#788593] mb-2.5">
                    Unconfirmed explanations to check in the steps below — not verified faults.
                  </p>
                  <ul className="space-y-1.5">
                    {possibleCauses.map((cause, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-[#182635] flex items-start gap-2"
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
            <div className="bg-[#F5F6F3] rounded-lg p-4 border border-[#DFE5E1] border-l-4 border-l-[#087E78]">
              <div className="flex items-center gap-2 mb-1">
                <Info className="w-4 h-4 text-[#087E78] shrink-0" />
                <h3 className="text-xs font-bold text-[#182635] uppercase tracking-wider">
                  Provider-Documented Policies &amp; References
                </h3>
              </div>
              <p className="text-[11px] text-[#788593] mb-2.5">
                Official timeframes, recovery rules, APN guidance, and roaming rules verified (or explicitly flagged as unpublished) for {providerDisplayName}.
              </p>
              <ul className="space-y-1.5">
                {providerVerifiedFacts.map((fact, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-[#182635] flex items-start gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#087E78] shrink-0 mt-1.5" />
                    <span className="leading-relaxed">{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Reference Spec Grid */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
            <div className="p-3 bg-[#EDF2EF] rounded-lg border border-[#DFE5E1]">
              <dt className="text-[#788593] font-bold uppercase tracking-wider text-[10px] mb-1">
                Host Core Network
              </dt>
              <dd className="text-[#182635] font-semibold truncate">
                {providerMeta.hostNetwork || 'Standard Carrier'}
              </dd>
            </div>

            <div
              className="p-3 bg-[#EDF2EF] rounded-lg border border-[#DFE5E1]"
              title={providerMeta.apnNote || undefined}
            >
              <dt className="text-[#788593] font-bold uppercase tracking-wider text-[10px] mb-1">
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
              </dt>
              <dd className="text-[#182635] font-semibold truncate font-mono">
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
              </dd>
            </div>

            <div
              className="p-3 bg-[#EDF2EF] rounded-lg border border-[#DFE5E1]"
              title={providerMeta.roamingProfile?.nationalRoamingNote || undefined}
            >
              <dt className="text-[#788593] font-bold uppercase tracking-wider text-[10px] mb-1">
                Data Roaming Req.
              </dt>
              <dd className="text-[#182635] font-semibold">
                {isTravelProvider
                  ? 'YES (Travel eSIM)'
                  : isManualProvider
                  ? isAbroadSession
                    ? 'YES (When Abroad)'
                    : 'Varies by Plan'
                  : isAbroadSession
                  ? 'YES (Abroad + Pass)'
                  : providerMeta.roamingProfile?.domesticPolicy ===
                    'conditional_domestic_extended'
                  ? 'ON for Extended / Partner Coverage'
                  : 'Standard OFF (See notes)'}
              </dd>
            </div>

            <div className="p-3 bg-[#EDF2EF] rounded-lg border border-[#DFE5E1]">
              <dt className="text-[#788593] font-bold uppercase tracking-wider text-[10px] mb-1">
                VoLTE Calling
              </dt>
              <dd className="text-[#182635] font-semibold">
                {providerMeta.volteRequired ? 'Mandatory (Post-3G)' : 'Recommended'}
              </dd>
            </div>
          </dl>

          {evaluation.providerSpecificNote && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2.5 text-xs text-amber-950">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong className="font-semibold block mb-0.5">
                  {providerDisplayName} Specific Note:
                </strong>
                <p className="leading-relaxed">{evaluation.providerSpecificNote}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Critical Profile Protection & Contextual Warnings */}
      {(shouldShowDoNotDeleteWarning ||
        sortedContextualWarnings.length > 0 ||
        evaluation.severity === 'critical') && (
        <div className="space-y-2.5">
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

      {/* 4. Recommended Action & 5. Expected Outcome */}
      {primaryRecommendedStep && (
        <section
          aria-labelledby="result-recommended-action-heading"
          className="bg-white rounded-xl border border-[#DFE5E1] border-l-4 border-l-[#087E78] p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#087E78] block mb-1">
                4. Recommended Next Action (Step 1)
              </span>
              <h2
                id="result-recommended-action-heading"
                className="text-base sm:text-lg font-bold text-[#182635] mb-1.5"
              >
                {primaryRecommendedStep.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#536273] leading-relaxed">
                {primaryRecommendedStep.whatToCheck}
              </p>
              {primaryRecommendedStep.devicePath && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[11px] bg-[#EDF2EF] text-[#182635] px-2.5 py-1 rounded border border-[#DFE5E1] max-w-full overflow-x-auto">
                  <span className="text-[#087E78] font-bold">Path:</span>{' '}
                  {primaryRecommendedStep.devicePath}
                </div>
              )}
            </div>

            <div className="bg-[#F5F6F3] rounded-lg border border-[#DFE5E1] p-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#182635] block mb-1">
                5. Expected Outcome to Observe
              </span>
              <p className="text-xs sm:text-sm text-[#536273] leading-relaxed mb-2">
                {primaryRecommendedStep.expectedResult}
              </p>
              <p className="text-[11px] text-[#788593]">
                Verify this change directly on your phone before assuming the issue is resolved.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Tailored Visual Flow Diagram */}
      <div className="w-full min-w-0">
        <DiagnosticFlowDiagram
          key={evaluation.diagramType || evaluation.id}
          session={session}
          evaluation={evaluation}
        />
      </div>

      {/* Customer Safety Guideline Banner */}
      <div className="p-4 bg-[#EDF2EF] border border-[#DFE5E1] rounded-xl flex items-start gap-3 text-xs text-[#182635]">
        <ShieldCheck className="w-4 h-4 text-[#087E78] shrink-0 mt-0.5" />
        <div>
          <strong className="font-bold block mb-0.5">
            Profile Safety Rules:
          </strong>
          <ul className="text-[#536273] list-disc list-inside space-y-0.5 leading-relaxed">
            {!shouldShowDoNotDeleteWarning && (
              <li>
                <strong className="text-[#182635]">{SAFE_DEFAULT_DELETE_WARNING}</strong>
              </li>
            )}
            <li>
              Avoid premature network resets or deleting profiles before verifying the checks in sequence below.
            </li>
          </ul>
        </div>
      </div>

      {/* 6. Further Troubleshooting Sequence */}
      <section aria-labelledby="result-troubleshooting-heading">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#087E78] block mb-0.5">
              6. Further Troubleshooting Sequence
            </span>
            <h2
              id="result-troubleshooting-heading"
              className="text-lg sm:text-xl font-extrabold text-[#182635]"
            >
              Step-by-Step Verification Plan
            </h2>
            <p className="text-xs text-[#536273] mt-0.5">
              Tailored for {model || brandMeta.name} on {providerDisplayName}.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#182635] bg-white px-3 py-1 rounded-md border border-[#DFE5E1] tabular-nums">
            {Object.values(completedSteps).filter(Boolean).length} / {planSteps.length} Checked
          </span>
        </div>

        <div className="space-y-3.5">
          {planSteps.map((step) => {
            const isDone = !!completedSteps[step.stepNumber];
            return (
              <div
                key={step.stepNumber}
                className={`p-5 rounded-xl border transition-colors ${
                  isDone
                    ? 'bg-[#EDF2EF] border-[#DFE5E1] opacity-85'
                    : 'bg-white border-[#DFE5E1]'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <button
                      id={`step-check-${step.stepNumber}`}
                      type="button"
                      onClick={() => toggleStepDone(step.stepNumber)}
                      aria-pressed={isDone}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 transition-colors cursor-pointer ${
                        isDone
                          ? 'bg-[#087E78] text-white'
                          : 'bg-[#EDF2EF] text-[#182635] hover:bg-[#E4EBE7] border border-slate-300'
                      }`}
                      title={isDone ? 'Mark as incomplete' : 'Mark step checked'}
                    >
                      {isDone ? <Check className="w-4 h-4" /> : step.stepNumber}
                    </button>

                    <h3
                      className={`text-sm sm:text-base font-bold ${
                        isDone ? 'text-[#788593] line-through' : 'text-[#182635]'
                      }`}
                    >
                      {step.title}
                    </h3>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs sm:text-sm pl-0 sm:pl-10">
                  <div>
                    <span className="text-[#788593] font-bold uppercase tracking-wider text-[10px] block mb-0.5">
                      1. Action / Check:
                    </span>
                    <p className="text-[#182635] leading-relaxed font-medium">
                      {step.whatToCheck}
                    </p>
                  </div>

                  {step.devicePath && (
                    <div className="py-0.5">
                      <span className="text-[#788593] font-bold uppercase tracking-wider text-[10px] block mb-1">
                        2. Device Settings Path:
                      </span>
                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] bg-[#EDF2EF] text-[#182635] px-3 py-1.5 rounded-md border border-[#DFE5E1] font-semibold max-w-full overflow-x-auto">
                        <span className="text-[#087E78] font-bold">Path:</span>{' '}
                        {step.devicePath}
                      </div>
                    </div>
                  )}

                  {step.copyableValue && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <code className="px-3 py-1 bg-[#E8F2EF] border border-[#C9DED8] rounded-md text-[#05524C] font-mono text-xs font-bold">
                        {step.copyableValue}
                      </code>
                      <button
                        id={`copy-val-${step.stepNumber}`}
                        type="button"
                        onClick={() =>
                          handleCopy(step.copyableValue!, `step-${step.stepNumber}`)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1 bg-[#EDF2EF] hover:bg-[#E4EBE7] text-[#182635] border border-[#DFE5E1] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                      >
                        {copiedKey === `step-${step.stepNumber}` ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span className="text-emerald-800">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#788593]" />
                            <span>Copy {step.copyableLabel || 'Value'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="pt-1">
                    <span className="text-[#788593] font-bold uppercase tracking-wider text-[10px] block mb-0.5">
                      3. Expected Observation:
                    </span>
                    <p className="text-[#536273] leading-relaxed">
                      {step.expectedResult}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-lg">
                      <span className="text-emerald-900 font-bold uppercase tracking-wider text-[10px] block mb-1">
                        If It Works:
                      </span>
                      <p className="text-emerald-950 font-medium text-xs leading-relaxed">
                        {step.ifItWorks}
                      </p>
                    </div>

                    <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-lg">
                      <span className="text-amber-900 font-bold uppercase tracking-wider text-[10px] block mb-1">
                        If It Does Not Work:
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
      </section>

      {/* 7. Carrier Escalation Guidance & Provider Contacts */}
      <section aria-labelledby="result-escalation-heading" className="space-y-6">
        {evaluation.escalationMessage && (
          <div className="bg-white rounded-xl p-6 sm:p-7 border border-[#DFE5E1]">
            <div className="flex items-center gap-2.5 mb-3 text-[#182635]">
              <div className="w-8 h-8 rounded-lg bg-[#E8F2EF] border border-[#C9DED8] text-[#087E78] flex items-center justify-center shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#087E78] block">
                  7. Carrier Escalation Guidance
                </span>
                <h2 id="result-escalation-heading" className="text-base font-bold">
                  When to Contact {providerDisplayName} &amp; Summary to Share
                </h2>
              </div>
            </div>

            {evaluation.whenToEscalate && (
              <div className="mb-3 text-xs text-[#536273] bg-[#F5F6F3] p-3.5 rounded-lg border border-[#DFE5E1]">
                <strong className="text-[#182635] block font-semibold mb-0.5">
                  When to Escalate:
                </strong>
                <p className="leading-relaxed">{evaluation.whenToEscalate}</p>
              </div>
            )}

            <div className="bg-[#F5F6F3] text-[#182635] p-4 rounded-lg border border-slate-300 font-mono text-xs leading-relaxed">
              <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-[#DFE5E1] text-[11px] text-[#536273] font-sans">
                <span className="font-semibold text-[#182635]">
                  Support Summary to Copy
                </span>
                <button
                  id="copy-escalation-msg-btn"
                  type="button"
                  onClick={() =>
                    handleCopy(evaluation.escalationMessage!, 'escalation-msg')
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                >
                  {copiedKey === 'escalation-msg' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span className="text-emerald-800">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#788593]" />
                      <span>Copy Message</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[#182635] whitespace-pre-wrap">
                &ldquo;{evaluation.escalationMessage}&rdquo;
              </p>
            </div>
          </div>
        )}

        <ProviderSupportDirectory
          provider={providerMeta}
          customProviderName={session.provider.customName}
          selectedCountryName={session.provider.countryName}
        />

        {evaluation.preventionAdvice && (
          <div className="p-4 bg-[#F5F6F3] border border-[#DFE5E1] rounded-xl flex items-start gap-3 text-xs text-[#536273]">
            <ShieldCheck className="w-4 h-4 text-[#087E78] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#182635] font-semibold block mb-0.5">
                Preventive Guidance:
              </strong>
              <p className="leading-relaxed">{evaluation.preventionAdvice}</p>
            </div>
          </div>
        )}
      </section>

      {/* Bottom Action Footer Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-6 border-t border-[#DFE5E1]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="edit-answers-btn"
            type="button"
            onClick={onEditAnswers}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Edit Answers</span>
          </button>

          <button
            id="start-over-btn"
            type="button"
            onClick={onTryAgain}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Start New Diagnosis</span>
          </button>

          {onOpenConnectivityTest && (
            <button
              id="result-connectivity-test-btn"
              type="button"
              onClick={onOpenConnectivityTest}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] bg-[#E8F2EF] hover:bg-[#C9DED8]/60 border border-[#C9DED8] text-[#087E78] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Activity className="w-4 h-4" />
              <span>Test Internet Connectivity</span>
            </button>
          )}
        </div>

        <button
          id="open-report-btn"
          type="button"
          onClick={onOpenReport}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] bg-[#087E78] hover:bg-[#06665F] active:bg-[#05524C] text-white text-sm font-bold rounded-lg transition-colors cursor-pointer"
        >
          <FileText className="w-4 h-4" />
          <span>View Technical Diagnostic Audit Report</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
