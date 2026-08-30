import React, { useState, useMemo } from 'react';
import {
  Printer,
  Copy,
  Check,
  ArrowLeft,
  FileCheck2,
  AlertCircle,
  CheckCircle2,
  MapPin,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import {
  DiagnosticEvaluation,
  DiagnosticQuestion,
  DiagnosticSession,
} from '../types';
import { DEVICE_BRANDS } from '../data/deviceData';
import { getProviderById } from '../data/providerData';
import { ESIM_ISSUES } from '../data/issuesData';

interface ReportViewProps {
  session: DiagnosticSession;
  snapshotSession?: DiagnosticSession | null;
  evaluation: DiagnosticEvaluation;
  questions: DiagnosticQuestion[];
  onBackToResult: () => void;
  onRestartDiagnosis: () => void;
  reportRefId: string;
  reportTimestamp: string;
}

export const ReportView: React.FC<ReportViewProps> = ({
  session,
  snapshotSession,
  evaluation,
  questions,
  onBackToResult,
  onRestartDiagnosis,
  reportRefId,
  reportTimestamp,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  // DATA INTEGRITY CHECK
  const isInconsistent = useMemo(() => {
    if (!session.device.brand || !session.device.model || !session.provider.providerId || !session.problem) {
      return true;
    }
    if (snapshotSession) {
      if (
        session.device.brand !== snapshotSession.device.brand ||
        session.device.model !== snapshotSession.device.model ||
        session.provider.providerId !== snapshotSession.provider.providerId ||
        session.problem !== snapshotSession.problem ||
        session.location !== snapshotSession.location ||
        JSON.stringify(session.answers) !== JSON.stringify(snapshotSession.answers)
      ) {
        return true;
      }
    }
    return false;
  }, [session, snapshotSession]);

  if (isInconsistent) {
    return (
      <div className="w-full max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-8 shadow-sm">
          <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-rose-950 mb-2">
            Data Consistency Alert
          </h2>
          <p className="text-sm text-rose-800 font-semibold mb-6">
            Diagnostic data changed or is inconsistent. Please restart the diagnosis.
          </p>
          <button
            id="inconsistent-restart-btn"
            onClick={onRestartDiagnosis}
            className="inline-flex items-center gap-2 px-6 py-3 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-sm font-bold rounded-xl shadow-md transition-colors cursor-pointer"
          >
            <span>Restart New Diagnosis</span>
          </button>
        </div>
      </div>
    );
  }

  const brand = session.device.brand;
  const model = session.device.model;
  const brandMeta = DEVICE_BRANDS.find((b) => b.id === brand) || DEVICE_BRANDS[0];
  const providerMeta = getProviderById(session.provider.providerId || 'other');
  const providerDisplayName =
    session.provider.providerId === 'other' && session.provider.customName
      ? session.provider.customName
      : providerMeta.providerName || providerMeta.name;
  const issueMeta =
    ESIM_ISSUES.find((i) => i.id === session.problem) || ESIM_ISSUES[0];

  const deviceDisplayName = model
    ? model.toLowerCase().startsWith(brandMeta.name.toLowerCase())
      ? model
      : `${brandMeta.name} ${model}`
    : brandMeta.name;

  const providerFullDisplayName = `${providerDisplayName} (${providerMeta.countryOrRegion || providerMeta.countryRegion || 'Global / Travel'})`;

  const planSteps =
    evaluation.troubleshootingPlan && evaluation.troubleshootingPlan.length > 0
      ? evaluation.troubleshootingPlan
      : evaluation.solutionSteps.map((s) => ({
          stepNumber: s.stepNumber,
          title: s.title,
          whatToCheck: s.instruction,
          devicePath: s.pathBadge,
          expectedResult: 'Setting is verified or updated.',
          ifItWorks: 'Connection restored. Test functionality.',
          ifItDoesNotWork: 'Continue to the next step.',
          copyableValue: s.copyableValue,
          copyableLabel: s.copyableLabel,
        }));

  const getLocationLabel = () => {
    if (session.location === 'home_country' || session.answers.is_traveling_abroad === 'home_country' || session.answers.is_traveling_abroad === 'domestic') {
      return 'Domestic / Home country';
    }
    if (session.location === 'international' || session.answers.is_traveling_abroad === 'international' || session.answers.is_traveling_abroad === 'traveling') {
      return 'International / Abroad';
    }
    return 'Unspecified';
  };

  const generatePlainTextReport = () => {
    let text = `========================================\n`;
    text += `eSIM DIAGNOSTIC ASSISTANT - AUDIT REPORT\n`;
    text += `Ref: ${reportRefId} | Generated: ${reportTimestamp}\n`;
    text += `========================================\n\n`;

    text += `[DEVICE & SERVICE INFORMATION]\n`;
    text += `• Device Brand & Model: ${deviceDisplayName}\n`;
    text += `• Operating System: ${brandMeta.osName}\n`;
    text += `• eSIM Provider: ${providerFullDisplayName}\n`;
    text += `• Host / Core Network: ${providerMeta.hostNetwork || 'Standard Carrier'}\n`;
    text += `• Provider Type: ${providerMeta.providerType}\n`;
    text += `• Default APN: ${providerMeta.defaultApn || 'Automatic'}\n`;
    text += `• Location Context: ${getLocationLabel()}\n`;
    text += `• Reported Symptom: ${issueMeta.title}\n\n`;

    text += `[DIAGNOSTIC QUESTION AUDIT TRAIL]\n`;
    questions.forEach((q, idx) => {
      const ansKey = session.answers[q.id];
      const opt = q.options.find((o) => o.id === ansKey);
      text += `${idx + 1}. ${q.text}\n   Answer: ${opt ? opt.label : ansKey ? ansKey : 'Not answered'}\n`;
    });
    text += `\n`;

    text += `[MOST LIKELY CAUSE]\n`;
    text += `• Cause: ${evaluation.title}\n`;
    text += `• Category: ${evaluation.category}\n`;
    text += `• Evidence Strength: ${evaluation.evidenceStrength || 'High'}\n`;
    text += `• Summary: ${evaluation.summaryReason}\n\n`;

    text += `[WHY]\n`;
    evaluation.whyIdentified.forEach((reason) => {
      text += `• ${reason}\n`;
    });
    text += `\n`;

    text += `[TROUBLESHOOTING ACTION PLAN]\n`;
    planSteps.forEach((s) => {
      text += `Step ${s.stepNumber}: ${s.title}\n`;
      text += `  1. What to check: ${s.whatToCheck}\n`;
      if (s.devicePath) {
        text += `  2. Exact Path: ${s.devicePath}\n`;
      }
      if (s.copyableValue) {
        text += `     Value: ${s.copyableValue}\n`;
      }
      text += `  3. Expected result: ${s.expectedResult}\n`;
      text += `  4. If it works: ${s.ifItWorks}\n`;
      text += `  5. If it does not work: ${s.ifItDoesNotWork}\n\n`;
    });

    if (evaluation.whenToEscalate) {
      text += `[WHEN TO ESCALATE]\n`;
      text += `${evaluation.whenToEscalate}\n\n`;
    }

    if (evaluation.escalationMessage) {
      text += `[CUSTOMER/PROVIDER MESSAGE]\n`;
      text += `"${evaluation.escalationMessage}"\n\n`;
    }

    if (evaluation.providerSpecificNote) {
      text += `[PROVIDER SPECIFIC NOTE]\n${evaluation.providerSpecificNote}\n\n`;
    }

    if (providerMeta.supportWebsite) {
      text += `[OFFICIAL SUPPORT PORTAL]\n${providerMeta.supportWebsite}\n\n`;
    }

    text += `--- End of Diagnostic Report ---`;
    return text;
  };

  const handleCopyReport = () => {
    const plainText = generatePlainTextReport();
    navigator.clipboard.writeText(plainText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyMsg = () => {
    if (evaluation.escalationMessage) {
      navigator.clipboard.writeText(evaluation.escalationMessage);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2500);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-10">
      {/* Top Action Bar (hidden on print) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 no-print">
        <button
          id="back-to-results-btn"
          onClick={onBackToResult}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Solution View</span>
        </button>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            id="copy-full-report-btn"
            onClick={handleCopyReport}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-semibold rounded-xl transition-colors shadow-2xs cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">Copied to Clipboard!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-500" />
                <span>Copy for Support Chat</span>
              </>
            )}
          </button>

          <button
            id="print-report-btn"
            onClick={handlePrint}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold rounded-xl transition-colors shadow-sm shadow-blue-600/20 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Sheet Card */}
      <div className="print-container bg-white rounded-3xl border border-slate-200/90 shadow-lg p-6 sm:p-10 text-slate-900">
        {/* Report Header */}
        <div className="border-b border-slate-200 pb-6 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-950">
                eSIM Diagnostic & Technical Audit Report
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Official Rule-Based Diagnostic Record • Local Deterministic Engine
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs">
            <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-1 rounded block sm:inline-block mb-1">
              REF: {reportRefId}
            </span>
            <p className="text-slate-400">{reportTimestamp}</p>
          </div>
        </div>

        {/* Device, Location & Provider Summary Matrix */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 mb-8 text-xs">
          <div>
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              Device Model
            </span>
            <strong className="text-slate-900 text-sm font-bold block">
              {deviceDisplayName}
            </strong>
            <span className="text-slate-600">{brandMeta.osName}</span>
          </div>

          <div>
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              eSIM Provider
            </span>
            <strong className="text-slate-900 text-sm font-bold block">
              {providerFullDisplayName}
            </strong>
            <span className="text-slate-600">
              {providerMeta.hostNetwork || 'Travel Network'}
            </span>
          </div>

          <div>
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              Location Context
            </span>
            <strong className="text-slate-900 text-sm font-bold block">
              {getLocationLabel()}
            </strong>
            <span className="text-slate-600">
              {session.location === 'international' || session.answers.is_traveling_abroad === 'international' || session.answers.is_traveling_abroad === 'traveling'
                ? 'Foreign Cell Towers'
                : session.location === 'home_country' || session.answers.is_traveling_abroad === 'home_country' || session.answers.is_traveling_abroad === 'domestic'
                ? 'Home Network Coverage'
                : 'Network Coverage Area'}
            </span>
          </div>

          <div>
            <span className="text-slate-400 font-bold uppercase tracking-wider block mb-1">
              Diagnosis Result
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" />
              {evaluation.evidenceStrength || 'High'} Evidence
            </span>
          </div>
        </div>

        {/* Section: Most Likely Cause & Why */}
        <div className="mb-8 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold uppercase tracking-wider">
              {evaluation.category}
            </span>
            <span className="text-xs text-slate-500 font-semibold">• Most Likely Cause</span>
          </div>

          <h2 className="text-xl font-bold text-slate-950 mb-2">
            {evaluation.title}
          </h2>

          <p className="text-sm text-slate-700 leading-relaxed mb-4">
            {evaluation.summaryReason}
          </p>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
              Why Identified:
            </span>
            <ul className="space-y-1.5">
              {evaluation.whyIdentified.map((why, idx) => (
                <li
                  key={idx}
                  className="text-xs text-slate-600 flex items-start gap-2"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0 mt-1.5" />
                  <span>{why}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Section: Diagnostic Question Audit Trail */}
        <div className="mb-8 pb-6 border-b border-slate-200">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">
            Diagnostic Question Audit Trail ({questions.length} Checks)
          </h2>
          <div className="space-y-2.5">
            {questions.map((q, idx) => {
              const ansKey = session.answers[q.id];
              const opt = q.options.find((o) => o.id === ansKey);
              return (
                <div
                  key={q.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs gap-1.5"
                >
                  <span className="text-slate-700 font-medium">
                    {idx + 1}. {q.text}
                  </span>
                  <span
                    className={`font-semibold px-2.5 py-1 rounded-md text-[11px] shrink-0 ${
                      opt?.indicator === 'positive'
                        ? 'bg-emerald-100 text-emerald-800'
                        : opt?.indicator === 'negative'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    {opt ? opt.label : ansKey ? ansKey : 'Not answered'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section: Troubleshooting Action Plan */}
        <div className="mb-8 pb-6 border-b border-slate-200">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-4">
            Troubleshooting Action Plan
          </h2>
          <div className="space-y-3.5">
            {planSteps.map((step) => (
              <div
                key={step.stepNumber}
                className="p-4 rounded-xl border border-slate-200 text-xs space-y-2"
              >
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">
                    {step.stepNumber}
                  </span>
                  <span>{step.title}</span>
                </div>

                <div className="pl-7 space-y-1.5">
                  <p className="text-slate-800 font-medium">
                    <strong className="text-slate-600">Action:</strong> {step.whatToCheck}
                  </p>

                  {step.devicePath && (
                    <p className="font-mono text-[11px] text-slate-700 bg-slate-100 px-2 py-1 rounded inline-block">
                      <span className="text-blue-700 font-bold">Path:</span> {step.devicePath}
                    </p>
                  )}

                  {step.copyableValue && (
                    <div className="inline-block ml-2 px-2.5 py-1 bg-blue-50 border border-blue-200 rounded font-mono font-bold text-blue-950 text-[11px]">
                      Value: {step.copyableValue}
                    </div>
                  )}

                  <p className="text-slate-600">
                    <strong className="text-slate-600">Expected Result:</strong> {step.expectedResult}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <div className="p-2 bg-emerald-50 rounded border border-emerald-200 text-emerald-950">
                      <strong>If it works:</strong> {step.ifItWorks}
                    </div>
                    <div className="p-2 bg-amber-50 rounded border border-amber-200 text-amber-950">
                      <strong>If it does not work:</strong> {step.ifItDoesNotWork}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section: When to Escalate & Provider Message */}
        {(evaluation.whenToEscalate || evaluation.escalationMessage) && (
          <div className="mb-8 pb-6 border-b border-slate-200">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3">
              Escalation & Support Details
            </h2>

            {evaluation.whenToEscalate && (
              <div className="mb-3 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                <strong className="text-slate-900 block font-semibold mb-1">When to Escalate:</strong>
                <p className="text-slate-700 leading-relaxed">{evaluation.whenToEscalate}</p>
              </div>
            )}

            {evaluation.escalationMessage && (
              <div className="p-4 bg-slate-900 text-slate-100 rounded-2xl border border-slate-800 text-xs font-mono">
                <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-800 text-slate-300 font-sans font-semibold">
                  <span>Customer/Provider Message</span>
                  <button
                    id="copy-support-msg-report-btn"
                    onClick={handleCopyMsg}
                    className="no-print inline-flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    {copiedMsg ? (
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
            )}
          </div>
        )}

        {/* Report Footer Notice */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <span>
            Generated by eSIM Diagnostic Assistant • Local Rule Evaluation System
          </span>
          <span className="font-mono">{reportRefId}</span>
        </div>
      </div>
    </div>
  );
};
