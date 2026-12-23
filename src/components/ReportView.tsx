import React, { useState, useMemo, useRef } from 'react';
import {
  Printer,
  Download,
  Mail,
  Loader2,
  Copy,
  Check,
  ArrowLeft,
  FileCheck2,
  AlertCircle,
  CheckCircle2,
  MapPin,
  MessageSquare,
  AlertTriangle,
  AlertOctagon,
  Info,
  HelpCircle,
} from 'lucide-react';
import {
  DiagnosticEvaluation,
  DiagnosticQuestion,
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
import {
  generateDiagnosticReportPdf,
  downloadOrOpenPdfBlob,
} from '../utils/pdfExport';
import { shareOrEmailDiagnosticReport } from '../utils/emailReportShare';

interface ReportViewProps {
  session: DiagnosticSession;
  snapshotSession?: DiagnosticSession | null;
  evaluation: DiagnosticEvaluation;
  questions: DiagnosticQuestion[];
  onBackToResult: () => void;
  onRestartDiagnosis: () => void;
  reportTimestamp?: string;
}

export const ReportView: React.FC<ReportViewProps> = ({
  session,
  snapshotSession,
  evaluation,
  questions,
  onBackToResult,
  onRestartDiagnosis,
  reportTimestamp,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isEmailingReport, setIsEmailingReport] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [emailStatusMessage, setEmailStatusMessage] = useState<string | null>(null);
  const generatingPdfRef = useRef(false);
  const emailingReportRef = useRef(false);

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
  const providerCountryLabel =
    session.provider.countryName ||
    providerMeta.countryOrRegion ||
    providerMeta.countryRegion ||
    'Global / Travel';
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
    session.answers.is_traveling_abroad === 'international' ||
    session.answers.is_traveling_abroad === 'traveling';
  const isHomeDomesticSession =
    (session.location === 'home_country' ||
      session.answers.is_traveling_abroad === 'home_country' ||
      session.answers.is_traveling_abroad === 'domestic') &&
    !isTravelProvider;
  const issueMeta =
    ESIM_ISSUES.find((i) => i.id === session.problem) || ESIM_ISSUES[0];

  const deviceDisplayName = model
    ? model.toLowerCase().startsWith(brandMeta.name.toLowerCase())
      ? model
      : `${brandMeta.name} ${model}`
    : brandMeta.name;

  const providerFullDisplayName = `${providerDisplayName} (${providerCountryLabel})`;

  const rawPlanSteps =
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

  const planSteps = rawPlanSteps.map((step, index) => ({
    ...step,
    stepNumber: index + 1,
  }));

  const generatedTimestamp = useMemo(() => {
    if (reportTimestamp && reportTimestamp.trim()) return reportTimestamp;
    return new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [reportTimestamp]);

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

  const sortedContextualWarnings = useMemo(() => {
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

  const getSeverityBadgeMeta = (severity?: WarningSeverity) => {
    switch (severity) {
      case 'critical':
        return {
          classes: 'bg-rose-100 text-rose-800 border-rose-200',
          label: 'Critical Priority',
          Icon: AlertOctagon,
        };
      case 'caution':
        return {
          classes: 'bg-amber-100 text-amber-800 border-amber-200',
          label: 'Caution Required',
          Icon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          classes: 'bg-[#E8F2EF] text-[#087E78] border-[#C9DED8]',
          label: 'Informational',
          Icon: Info,
        };
    }
  };

  const severityMeta = evaluation.severity
    ? getSeverityBadgeMeta(evaluation.severity)
    : null;

  const getLocationLabel = () => {
    if (session.location === 'home_country' || session.answers.is_traveling_abroad === 'home_country' || session.answers.is_traveling_abroad === 'domestic') {
      return 'Domestic / Home Country';
    }
    if (session.location === 'international' || session.answers.is_traveling_abroad === 'international' || session.answers.is_traveling_abroad === 'traveling') {
      return 'International / Abroad';
    }
    return 'Unspecified';
  };

  const generatePlainTextReport = () => {
    let text = `========================================\n`;
    text += `eSIM DIAGNOSTIC ASSISTANT - AUDIT REPORT\n`;
    text += `Generated: ${generatedTimestamp}\n`;
    text += `========================================\n\n`;

    text += `[DEVICE & SERVICE INFORMATION]\n`;
    text += `• Device Brand & Model: ${deviceDisplayName}\n`;
    text += `• Operating System: ${brandMeta.osName}\n`;
    text += `• eSIM Provider: ${providerFullDisplayName}\n`;
    text += `• Host / Core Network: ${providerMeta.hostNetwork || 'Standard Carrier'}\n`;
    text += `• Provider Type: ${providerMeta.providerType}\n`;
    text += `• APN Status: ${getApnSummaryLabel()}\n`;
    text += `• Location Context: ${getLocationLabel()}\n`;
    text += `• Reported Symptom: ${issueMeta.title}\n\n`;

    if (shouldShowDoNotDeleteWarning || sortedContextualWarnings.length > 0) {
      text += `[WARNINGS & SAFETY ALERTS]\n`;
      if (shouldShowDoNotDeleteWarning) {
        text += `• [CRITICAL] DO NOT DELETE YOUR eSIM PROFILE: ${SAFE_DEFAULT_DELETE_WARNING}${providerMeta.activationPolicy?.reinstallPolicySummary ? ` (${providerMeta.activationPolicy.reinstallPolicySummary})` : ''}\n`;
      }
      sortedContextualWarnings.forEach((w) => {
        text += `• [${w.severity.toUpperCase()}] ${w.title}: ${w.message}${w.detail ? ` (${w.detail})` : ''}\n`;
      });
      text += `\n`;
    }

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
    if (evaluation.severity) {
      text += `• Severity: ${evaluation.severity.toUpperCase()}\n`;
    }
    text += `• Summary: ${evaluation.summaryReason}\n\n`;

    text += `[WHY]\n`;
    evaluation.whyIdentified.forEach((reason) => {
      text += `• ${reason}\n`;
    });
    text += `\n`;

    if (confirmedFacts.length > 0) {
      text += `[CONFIRMED FACTS]\n`;
      confirmedFacts.forEach((fact) => {
        text += `• ${fact}\n`;
      });
      text += `\n`;
    }

    if (providerVerifiedFacts.length > 0) {
      text += `[PROVIDER-DOCUMENTED POLICIES & REFERENCES]\n`;
      providerVerifiedFacts.forEach((fact) => {
        text += `• ${fact}\n`;
      });
      text += `\n`;
    }

    if (possibleCauses.length > 0) {
      text += `[POSSIBLE CAUSES (NEEDS VERIFICATION)]\n`;
      possibleCauses.forEach((cause) => {
        text += `• ${cause}\n`;
      });
      text += `\n`;
    }

    text += `[RECOMMENDED TROUBLESHOOTING STEPS]\n`;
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

    if (evaluation.whenToEscalate || evaluation.escalationMessage) {
      text += `[PROVIDER ESCALATION GUIDANCE]\n`;
      if (evaluation.whenToEscalate) {
        text += `When to Escalate: ${evaluation.whenToEscalate}\n`;
      }
      if (evaluation.escalationMessage) {
        text += `Customer/Provider Message: "${evaluation.escalationMessage}"\n`;
      }
      text += `\n`;
    }

    if (evaluation.providerSpecificNote) {
      text += `[PROVIDER SPECIFIC NOTE]\n${evaluation.providerSpecificNote}\n\n`;
    }

    if (providerMeta.supportDirectory) {
      const dir = providerMeta.supportDirectory;
      const isValidPhoneTollFree = (c: {
        isTollFree?: boolean;
        tollFreeScope?: string;
        status?: string;
      }) => Boolean(c.isTollFree && c.tollFreeScope === 'universal' && c.status === 'verified');
      text += `[CONTACT YOUR NETWORK PROVIDER]\n`;
      text += `• Provider: ${dir.providerName} (${dir.countryOrRegion})\n`;
      if (dir.customerCarePhone?.length) {
        text += `• Customer Care (Domestic): ${dir.customerCarePhone
          .map(
            (c) =>
              `${c.number}${isValidPhoneTollFree(c) ? ' [Toll-Free]' : ''}${c.label ? ` (${c.label})` : ''}${c.callingConditions ? ` — ${c.callingConditions}` : ''}`
          )
          .join('; ')}\n`;
      }
      if (dir.internationalRoamingSupport?.length) {
        text += `• International Roaming Support: ${dir.internationalRoamingSupport
          .map(
            (c) =>
              `${c.number}${isValidPhoneTollFree(c) ? ' [Toll-Free]' : ''}${c.label ? ` (${c.label})` : ''}${c.callingConditions ? ` — ${c.callingConditions}` : ''}`
          )
          .join('; ')}\n`;
      }
      text += `• Official Website: ${dir.officialSupportWebsite || 'Not available in our verified directory'}\n`;
      text += `• Support Email: ${dir.officialSupportEmail || 'Not available in our verified directory'}\n`;
      text += `• WhatsApp Support: ${dir.officialWhatsApp || 'Not available in our verified directory'}\n`;
      text += `• Official App: ${dir.officialMobileApp || 'Not available in our verified directory'}\n`;
      text += `• Network Status Page: ${dir.networkStatusPage || 'Not available in our verified directory'}\n`;
      text += `• Source: ${dir.sourceUrl} (Last verified: ${dir.lastVerifiedDate})\n\n`;
    } else if (providerMeta.supportWebsite) {
      text += `[OFFICIAL SUPPORT PORTAL]\n${providerMeta.supportWebsite}\n\n`;
    } else {
      text += `[CONTACT YOUR NETWORK PROVIDER]\nNot available in our verified directory. Check your purchase confirmation email or search your carrier's official website.\n\n`;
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

  const getApnSummaryLabel = () => {
    if (
      session.problem === 'cant_install' ||
      session.problem === 'qr_code_error' ||
      session.problem === 'wont_activate'
    ) {
      return 'Not used for profile installation or activation (mobile data routing only)';
    }
    if (hasVerifiedApn) {
      return `${providerMeta.defaultApn} (Verified)`;
    }
    if (hasPartiallyVerifiedApn) {
      return `${providerMeta.defaultApn} (Partially verified${providerMeta.apnNote ? ` — ${providerMeta.apnNote}` : ''})`;
    }
    if (providerMeta.apnStatus === 'automatic') {
      return 'Automatic carrier settings (Verify in provider portal)';
    }
    return 'Unverified — Keep automatic defaults / check provider welcome email';
  };

  const buildDiagnosticPdf = () =>
    generateDiagnosticReportPdf({
      session,
      evaluation,
      questions,
      brandMeta,
      providerMeta,
      deviceDisplayName,
      providerDisplayName,
      providerFullDisplayName,
      issueMeta,
      locationLabel: getLocationLabel(),
      apnSummary: getApnSummaryLabel(),
      generatedTimestamp,
      shouldShowDoNotDeleteWarning,
      sortedContextualWarnings,
      confirmedFacts,
      providerVerifiedFacts,
      possibleCauses,
      planSteps,
      isHomeDomesticSession,
      isTravelProvider,
      isAbroadSession,
    });

  const handleDownloadPdf = () => {
    if (generatingPdfRef.current) return;
    generatingPdfRef.current = true;
    setIsGeneratingPdf(true);
    setPdfError(null);
    try {
      const { blob, filename } = buildDiagnosticPdf();
      downloadOrOpenPdfBlob(blob, filename);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to generate PDF in this browser.';
      setPdfError(
        `${msg} You can still use the Print Diagnosis button or Copy for Support Chat as a backup.`
      );
    } finally {
      window.setTimeout(() => {
        generatingPdfRef.current = false;
        setIsGeneratingPdf(false);
      }, 250);
    }
  };

  const handleEmailReport = async () => {
    if (emailingReportRef.current) return;
    emailingReportRef.current = true;
    setIsEmailingReport(true);
    setPdfError(null);
    setEmailStatusMessage(null);
    try {
      const { blob, filename } = buildDiagnosticPdf();
      const firstStep = planSteps[0];
      const recommendedNextAction = firstStep
        ? `${firstStep.title}: ${firstStep.whatToCheck}`
        : evaluation.whenToEscalate || evaluation.summaryReason;

      const result = await shareOrEmailDiagnosticReport({
        summary: {
          deviceDisplayName,
          osName: brandMeta.osName,
          providerDisplayName,
          providerFullDisplayName,
          issueTitle: issueMeta.title,
          mostLikelyCause: evaluation.title,
          category: evaluation.category,
          severity: evaluation.severity,
          recommendedNextAction,
          reportTitle: 'eSIM Diagnostic Report',
        },
        pdfBlob: blob,
        pdfFilename: filename,
        downloadPdf: downloadOrOpenPdfBlob,
      });

      if (result.method === 'web_share') {
        setEmailStatusMessage(
          `Shared "${result.filename}" via your device share sheet.`
        );
      } else if (result.method === 'mailto_fallback') {
        setEmailStatusMessage(
          `PDF downloaded (${result.filename}) and your email app was opened with a summary. Please attach the downloaded PDF before sending for the complete report.`
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to prepare email report in this browser.';
      setPdfError(
        `${msg} You can still use Download PDF, Print Diagnosis, or Copy for Support Chat.`
      );
    } finally {
      window.setTimeout(() => {
        emailingReportRef.current = false;
        setIsEmailingReport(false);
      }, 250);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-6 sm:py-10 print-report-wrapper">
      {/* Top Action Bar (hidden on print) */}
      <div className="flex flex-col gap-2 mb-6 no-print">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <button
            id="back-to-results-btn"
            type="button"
            onClick={onBackToResult}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#536273] hover:text-[#182635] hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Solution View</span>
          </button>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              id="copy-full-report-btn"
              type="button"
              onClick={handleCopyReport}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-[#F5F6F3] border border-slate-300 text-[#182635] text-xs font-semibold rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-[#788593]" />
                  <span>Copy for Support Chat</span>
                </>
              )}
            </button>

            <button
              id="download-report-pdf-btn"
              type="button"
              disabled={isGeneratingPdf}
              onClick={handleDownloadPdf}
              aria-busy={isGeneratingPdf}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#087E78] hover:bg-[#06665F] active:bg-[#05524C] disabled:opacity-60 disabled:cursor-wait text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              {isGeneratingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            <button
              id="email-report-btn"
              type="button"
              disabled={isEmailingReport}
              onClick={handleEmailReport}
              aria-busy={isEmailingReport}
              title="Share PDF via email app or download PDF and open your default email composer"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-[#EDF2EF] disabled:opacity-60 disabled:cursor-wait border border-slate-300 text-[#182635] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {isEmailingReport ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#087E78]" />
                  <span>Preparing Email...</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 text-[#087E78]" />
                  <span>Email Report</span>
                </>
              )}
            </button>

            <button
              id="print-report-btn"
              type="button"
              onClick={handlePrint}
              title="Print diagnosis report or save as A4 PDF using your browser's print dialog"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#087E78]" />
              <span>Print Diagnosis</span>
            </button>
          </div>
        </div>
        {emailStatusMessage && (
          <div
            id="report-email-status"
            role="status"
            className="p-3 rounded-xl bg-[#E8F2EF] border border-[#C9DED8] text-[#182635] text-xs flex items-center justify-between gap-2"
          >
            <span>{emailStatusMessage}</span>
            <button
              type="button"
              onClick={() => setEmailStatusMessage(null)}
              className="text-[#087E78] font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {pdfError && (
          <div
            id="report-pdf-error"
            role="alert"
            className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between gap-2"
          >
            <span>{pdfError}</span>
            <button
              type="button"
              onClick={() => setPdfError(null)}
              className="text-rose-700 font-semibold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Printable Technical Document Sheet */}
      <div className="print-container bg-white rounded-xl border border-[#DFE5E1] p-6 sm:p-9 text-[#182635]">
        {/* Report Header */}
        <div className="border-b border-[#DFE5E1] pb-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#087E78] text-white flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#182635]">
                eSIM Diagnostic &amp; Technical Audit Report
              </h1>
              <p className="text-xs text-[#788593] font-medium mt-0.5">
                Technical Troubleshooting Record • Client-Side Rule Evaluation
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#788593] block mb-0.5">
              Report Generated
            </span>
            <p className="font-mono font-semibold text-[#182635] bg-[#EDF2EF] border border-[#DFE5E1] px-2.5 py-1 rounded inline-block">
              {generatedTimestamp}
            </p>
          </div>
        </div>

        {/* Device, Location & Provider Summary Matrix */}
        <div className="print-avoid-break grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#F5F6F3] border border-[#DFE5E1] rounded-xl p-4 sm:p-5 mb-8 text-xs">
          <div>
            <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
              Device Model
            </span>
            <strong className="text-[#182635] text-sm font-bold block">
              {deviceDisplayName}
            </strong>
            <span className="text-[#536273]">{brandMeta.osName}</span>
          </div>

          <div>
            <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
              eSIM Provider
            </span>
            <strong className="text-[#182635] text-sm font-bold block">
              {providerFullDisplayName}
            </strong>
            <span className="text-[#536273]">
              {providerMeta.hostNetwork || 'Travel Network'}
            </span>
          </div>

          <div>
            <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
              Location Context
            </span>
            <strong className="text-[#182635] text-sm font-bold block">
              {getLocationLabel()}
            </strong>
            <span className="text-[#536273]">
              {session.location === 'international' || session.answers.is_traveling_abroad === 'international' || session.answers.is_traveling_abroad === 'traveling'
                ? 'Foreign Cell Towers'
                : session.location === 'home_country' || session.answers.is_traveling_abroad === 'home_country' || session.answers.is_traveling_abroad === 'domestic'
                ? 'Home Network Coverage'
                : 'Network Coverage Area'}
            </span>
          </div>

          <div>
            <span className="text-[#788593] font-bold uppercase tracking-wider block mb-1">
              Diagnosis Result
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-100/70 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                {evaluation.evidenceStrength || 'High'} Evidence
              </span>
              {severityMeta && (
                <span
                  className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full border ${severityMeta.classes}`}
                >
                  <severityMeta.Icon className="w-3 h-3" />
                  {severityMeta.label}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Section: Contextual Warning Panels & Critical eSIM Safety */}
        {(shouldShowDoNotDeleteWarning ||
          sortedContextualWarnings.length > 0 ||
          evaluation.severity === 'critical') && (
          <div className="mb-8 pb-6 border-b border-[#DFE5E1] space-y-2.5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#182635] mb-3">
              Warnings &amp; Safety Alerts
            </h2>

            {shouldShowDoNotDeleteWarning && (
              <DiagnosticWarningPanel
                severity="critical"
                title="DO NOT DELETE YOUR eSIM PROFILE"
                message={SAFE_DEFAULT_DELETE_WARNING}
                detail={
                  providerMeta.activationPolicy?.reinstallPolicySummary ||
                  `Only remove or reinstall an eSIM if ${providerDisplayName} support explicitly instructs you to and you have verified their reinstallation/reissue policy.`
                }
                compact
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
                compact
              />
            ))}

            {sortedContextualWarnings.length === 0 &&
              !shouldShowDoNotDeleteWarning &&
              evaluation.severity === 'critical' && (
                <DiagnosticWarningPanel
                  severity={evaluation.severity}
                  title={evaluation.title}
                  message={evaluation.summaryReason}
                  compact
                />
              )}
          </div>
        )}

        {/* Section: Most Likely Cause & Diagnosis Evidence */}
        <div className="mb-8 pb-6 border-b border-[#DFE5E1] space-y-4">
          <div className="print-avoid-break">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded bg-[#E8F2EF] border border-[#C9DED8] text-[#087E78] text-[10px] font-bold uppercase tracking-wider">
                {evaluation.category}
              </span>
              <span className="text-xs text-[#788593] font-semibold">• Most Likely Explanation (Rule-Based)</span>
            </div>

            <h2 className="text-xl font-bold text-[#182635] mb-2">
              {evaluation.title}
            </h2>

            <p className="text-sm text-[#536273] leading-relaxed mb-4">
              {evaluation.summaryReason}
            </p>

            <div className="bg-[#F5F6F3] rounded-lg p-4 border border-[#DFE5E1]">
              <span className="text-xs font-bold text-[#182635] uppercase tracking-wider block mb-2">
                Why Identified:
              </span>
              <ul className="space-y-1.5">
                {evaluation.whyIdentified.map((why, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-[#536273] flex items-start gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#087E78] shrink-0 mt-1.5" />
                    <span>{why}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Separate Confirmed Facts & Possible Causes (Needs Verification) */}
          {(confirmedFacts.length > 0 || possibleCauses.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {confirmedFacts.length > 0 && (
                <div className="print-avoid-break bg-emerald-50/50 rounded-xl p-4 border border-emerald-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    <h3 className="text-xs font-bold text-emerald-950 uppercase tracking-wider">
                      Confirmed Facts
                    </h3>
                  </div>
                  <p className="text-[11px] text-emerald-900 mb-2">
                    Reported directly by you. Unchecked items are never treated as confirmed.
                  </p>
                  <ul className="space-y-1.5">
                    {confirmedFacts.map((fact, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-[#182635] flex items-start gap-2"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 shrink-0 mt-1.5" />
                        <span>{fact}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {possibleCauses.length > 0 && (
                <div className="print-avoid-break bg-amber-50/50 rounded-xl p-4 border border-amber-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <HelpCircle className="w-4 h-4 text-amber-700 shrink-0" />
                    <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                      Possible Causes (Needs Verification)
                    </h3>
                  </div>
                  <p className="text-[11px] text-amber-900 mb-2">
                    Unconfirmed explanations requiring verification steps below — not confirmed diagnoses.
                  </p>
                  <ul className="space-y-1.5">
                    {possibleCauses.map((cause, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-[#182635] flex items-start gap-2"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0 mt-1.5" />
                        <span>{cause}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {providerVerifiedFacts.length > 0 && (
            <div className="print-avoid-break bg-[#F5F6F3] rounded-lg p-4 border border-[#DFE5E1] border-l-4 border-l-[#087E78]">
              <div className="flex items-center gap-1.5 mb-1">
                <Info className="w-4 h-4 text-[#087E78] shrink-0" />
                <h3 className="text-xs font-bold text-[#182635] uppercase tracking-wider">
                  Provider-Documented Policies &amp; References
                </h3>
              </div>
              <p className="text-[11px] text-[#788593] mb-2">
                Official timeframes, recovery rules, APN notes, and roaming rules verified (or explicitly flagged as unpublished) for {providerDisplayName}.
              </p>
              <ul className="space-y-1.5">
                {providerVerifiedFacts.map((fact, idx) => (
                  <li
                    key={idx}
                    className="text-xs text-[#182635] flex items-start gap-2"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#087E78] shrink-0 mt-1.5" />
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Section: Tailored Visual Diagnostic Flow Diagram (Single Relevant Flow) */}
        <div className="mb-8 pb-6 border-b border-[#DFE5E1]">
          <DiagnosticFlowDiagram
            key={evaluation.diagramType || evaluation.id}
            session={session}
            evaluation={evaluation}
            printMode
          />
        </div>

        {/* Section: Diagnostic Question Audit Trail */}
        <div className="mb-8 pb-6 border-b border-[#DFE5E1]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#182635] mb-3">
            Diagnostic Question Audit Trail ({questions.length} Checks)
          </h2>
          <div className="space-y-2.5">
            {questions.map((q, idx) => {
              const ansKey = session.answers[q.id];
              const opt = q.options.find((o) => o.id === ansKey);
              let indicator = opt?.indicator;
              let displayValue = opt ? opt.label : ansKey ? ansKey : 'Not answered';

              if (q.id === 'roaming_enabled') {
                const isExtendedDomestic =
                  providerMeta.roamingProfile?.domesticPolicy === 'conditional_domestic_extended';
                if (ansKey === 'yes' && isHomeDomesticSession && isExtendedDomestic) {
                  indicator = 'positive';
                  displayValue = `${displayValue} (Supported for domestic extended/partner coverage)`;
                } else if (ansKey === 'no' && isHomeDomesticSession) {
                  indicator = 'positive';
                  displayValue = isExtendedDomestic
                    ? `${displayValue} (Native towers OK; ON required in Extended zones)`
                    : `${displayValue} (Standard home setting)`;
                } else if (ansKey === 'no' && (isTravelProvider || isAbroadSession)) {
                  indicator = 'negative';
                }
              }

              return (
                <div
                  key={q.id}
                  className="print-avoid-break flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-xl bg-[#F5F6F3] border border-slate-100 print:border-slate-300 text-xs gap-1.5"
                >
                  <span className="text-[#536273] font-medium">
                    {idx + 1}. {q.text}
                  </span>
                  <span
                    className={`font-semibold px-2.5 py-1 rounded-md text-[11px] shrink-0 ${
                      indicator === 'positive'
                        ? 'bg-emerald-100 text-emerald-800'
                        : indicator === 'negative'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-200 text-[#182635]'
                    }`}
                  >
                    {displayValue}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Section: Recommended Troubleshooting Steps */}
        <div className="mb-8 pb-6 border-b border-[#DFE5E1]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#182635] mb-4">
            Recommended Troubleshooting Steps
          </h2>
          <div className="space-y-3.5">
            {planSteps.map((step) => (
              <div
                key={step.stepNumber}
                className="print-avoid-break p-4 rounded-xl border border-[#DFE5E1] text-xs space-y-2"
              >
                <div className="flex items-center gap-2 font-bold text-[#182635]">
                  <span className="w-5 h-5 rounded-md bg-[#087E78] text-white flex items-center justify-center text-[10px]">
                    {step.stepNumber}
                  </span>
                  <span>{step.title}</span>
                </div>

                <div className="pl-7 space-y-1.5">
                  <p className="text-[#182635] font-medium">
                    <strong className="text-[#536273]">Action:</strong> {step.whatToCheck}
                  </p>

                  {step.devicePath && (
                    <p className="font-mono text-[11px] text-[#182635] bg-[#EDF2EF] border border-[#DFE5E1] px-2 py-1 rounded inline-block">
                      <span className="text-[#087E78] font-bold">Path:</span> {step.devicePath}
                    </p>
                  )}

                  {step.copyableValue && (
                    <div className="inline-block ml-2 px-2.5 py-1 bg-[#E8F2EF] border border-[#C9DED8] rounded font-mono font-bold text-[#05524C] text-[11px]">
                      Value: {step.copyableValue}
                    </div>
                  )}

                  <p className="text-[#536273]">
                    <strong className="text-[#536273]">Expected Result:</strong> {step.expectedResult}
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

        {/* Section: Provider Escalation Guidance */}
        {(evaluation.whenToEscalate || evaluation.escalationMessage) && (
          <div className="print-avoid-break mb-8 pb-6 border-b border-[#DFE5E1]">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#182635] mb-3">
              Provider Escalation Guidance
            </h2>

            {evaluation.whenToEscalate && (
              <div className="mb-3 p-3 bg-[#F5F6F3] border border-[#DFE5E1] rounded-xl text-xs">
                <strong className="text-[#182635] block font-semibold mb-1">When to Escalate:</strong>
                <p className="text-[#536273] leading-relaxed">{evaluation.whenToEscalate}</p>
              </div>
            )}

            {evaluation.escalationMessage && (
              <div className="p-4 bg-[#F5F6F3] text-[#182635] print:bg-white print:text-[#182635] rounded-xl border border-slate-300 print:border-slate-400 text-xs font-mono">
                <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-[#DFE5E1] print:border-slate-300 text-[#536273] print:text-[#182635] font-sans font-semibold">
                  <span>Customer/Provider Message</span>
                  <button
                    id="copy-support-msg-report-btn"
                    type="button"
                    onClick={handleCopyMsg}
                    className="no-print inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-[#EDF2EF] border border-slate-300 text-[#182635] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    {copiedMsg ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                        <span className="text-emerald-800">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#788593]" />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[#182635] print:text-[#182635] whitespace-pre-wrap">
                  "{evaluation.escalationMessage}"
                </p>
              </div>
            )}
          </div>
        )}

        {/* Section: Contact Your Network Provider */}
        <div className="mb-8 pb-6 border-b border-[#DFE5E1]">
          <ProviderSupportDirectory
            provider={providerMeta}
            customProviderName={session.provider.customName}
            selectedCountryName={session.provider.countryName}
            printMode
          />
        </div>

        {/* Report Footer Notice */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#788593]">
          <span>
            Generated by eSIM Diagnostic Assistant • Local Rule Evaluation System
          </span>
          <span className="font-mono">Generated: {generatedTimestamp}</span>
        </div>
      </div>
    </div>
  );
};
